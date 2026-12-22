import ChatRoom from '../models/ChatRoom.js';
import Message from '../models/Message.js';
import User from '../models/User.js';

// ── Privacy helper ─────────────────────────────────────────────────────────
// Strips the identities of members who have opted out of social features.
// Their slot is counted but their name/avatar is not returned.
const sanitizeMembers = (members) => {
  const visible = [];
  let hiddenCount = 0;
  for (const m of members) {
    if (m.socialOptIn) {
      visible.push({ _id: m._id, name: m.name, avatarUrl: m.avatarUrl });
    } else {
      hiddenCount++;
    }
  }
  return { visible, hiddenCount, total: members.length };
};

// ── Shared socialOptIn guard ──────────────────────────────────────────────
const requireSocialOptIn = async (userId, res) => {
  const user = await User.findById(userId).select('socialOptIn');
  if (!user?.socialOptIn) {
    res.status(403).json({
      message:
        'Social features are disabled on your account. ' +
        'Go to Settings → enable "Allow others to find and connect with me" to use group chat.',
    });
    return false;
  }
  return true;
};

const isBeforeToday = (dateStr) => {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return d < today;
};

// ── GET /api/chatrooms/public ──────────────────────────────────────────────
export const getPublicRooms = async (req, res) => {
  const { destinationId } = req.query;
  const filter = { isPrivate: { $ne: true } };
  if (destinationId) filter.destinationId = destinationId;

  const rooms = await ChatRoom.find(filter)
    .populate('members', 'name avatarUrl socialOptIn')
    .populate('destinationId', 'name country images')
    .populate('packageId', 'title')
    .sort({ createdAt: -1 })
    .limit(50);

  const data = rooms.map((room) => {
    const obj = room.toObject();
    const { visible, hiddenCount, total } = sanitizeMembers(room.members);
    return {
      ...obj,
      members: visible,
      hiddenMembersCount: hiddenCount,
      totalMemberCount: total,
      isMember: req.user?.sub ? room.members.some((m) => m._id.toString() === req.user.sub) : false,
    };
  });

  return res.status(200).json({ data });
};

// ── GET /api/chatrooms/suggested ──────────────────────────────────────────
export const getSuggestedRooms = async (req, res) => {
  const { destinationId, startDate, endDate } = req.query;
  if (!destinationId) return res.status(400).json({ message: 'destinationId is required.' });

  const filter = { destinationId, isPrivate: { $ne: true } };

  // Overlap condition: room starts before query end AND room ends after query start.
  if (startDate && endDate) {
    filter.dateRangeStart = { $lte: new Date(endDate) };
    filter.dateRangeEnd = { $gte: new Date(startDate) };
  }

  const rooms = await ChatRoom.find(filter)
    .populate('members', 'name avatarUrl socialOptIn')
    .populate('destinationId', 'name country')
    .populate('packageId', 'title')
    .sort({ createdAt: -1 });

  const data = rooms.map((room) => {
    const obj = room.toObject();
    const { visible, hiddenCount, total } = sanitizeMembers(room.members);
    return {
      ...obj,
      members: visible,
      hiddenMembersCount: hiddenCount,
      totalMemberCount: total,
    };
  });

  return res.status(200).json({ data });
};

// ── POST /api/chatrooms ────────────────────────────────────────────────────
export const createRoom = async (req, res) => {
  if (!(await requireSocialOptIn(req.user.sub, res))) return;

  const { destinationId, packageId, name, description, isPrivate, dateRangeStart, dateRangeEnd } = req.body;
  if (!destinationId) return res.status(400).json({ message: 'destinationId is required.' });
  if (!name?.trim()) return res.status(400).json({ message: 'Room name is required.' });
  if (isBeforeToday(dateRangeStart)) {
    return res.status(422).json({ message: 'Trip start date cannot be before today.' });
  }
  if (dateRangeStart && dateRangeEnd && new Date(dateRangeEnd) < new Date(dateRangeStart)) {
    return res.status(422).json({ message: 'Trip end date cannot be before the start date.' });
  }

  const room = await ChatRoom.create({
    destinationId,
    packageId: packageId || null,
    name: name.trim(),
    description: description?.trim() || '',
    isPrivate: Boolean(isPrivate),
    createdBy: req.user.sub,
    members: [req.user.sub],
    invitedUsers: [req.user.sub],
    dateRangeStart: dateRangeStart ? new Date(dateRangeStart) : undefined,
    dateRangeEnd: dateRangeEnd ? new Date(dateRangeEnd) : undefined,
  });

  return res.status(201).json({ data: room });
};

// ── POST /api/chatrooms/:id/join ───────────────────────────────────────────
export const joinRoom = async (req, res) => {
  if (!(await requireSocialOptIn(req.user.sub, res))) return;

  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const alreadyMember = room.members.some((m) => m.toString() === req.user.sub);
  if (alreadyMember) return res.status(200).json({ message: 'Already a member.', data: room });

  if (room.isPrivate) {
    const isInvited = (room.invitedUsers || []).some((u) => u.toString() === req.user.sub);
    if (!isInvited) {
      return res.status(403).json({
        message: 'Permission denied. This is a private group and requires an invitation.',
      });
    }
  }

  room.members.push(req.user.sub);
  await room.save();
  return res.status(200).json({ data: room });
};

// ── GET /api/chatrooms/mine ────────────────────────────────────────────────
export const getMyRooms = async (req, res) => {
  const rooms = await ChatRoom.find({ members: req.user.sub })
    .populate('destinationId', 'name country images')
    .populate('packageId', 'title')
    .sort({ updatedAt: -1 });
  return res.status(200).json({ data: rooms });
};

// ── GET /api/chatrooms/:id ────────────────────────────────────────────────
export const getRoomById = async (req, res) => {
  const room = await ChatRoom.findById(req.params.id)
    .populate('members', 'name avatarUrl socialOptIn')
    .populate('destinationId', 'name country');
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const isMember = room.members.some((m) => m._id.toString() === req.user.sub);
  if (!isMember) return res.status(403).json({ message: 'Not a member of this room.' });

  const obj = room.toObject();
  const { visible, hiddenCount, total } = sanitizeMembers(room.members);
  return res.status(200).json({
    data: { ...obj, members: visible, hiddenMembersCount: hiddenCount, totalMemberCount: total },
  });
};

// ── POST /api/chatrooms/:id/invite ────────────────────────────────────────
export const inviteToRoom = async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ message: 'userId is required.' });

  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const isMember = room.members.some((m) => m.toString() === req.user.sub);
  if (!isMember) return res.status(403).json({ message: 'Only room members can invite others.' });

  const alreadyMember = room.members.some((m) => m.toString() === userId);
  if (alreadyMember) return res.status(409).json({ message: 'User is already a member of this room.' });

  const target = await User.findById(userId).select('socialOptIn name');
  if (!target) return res.status(404).json({ message: 'User not found.' });
  if (!target.socialOptIn) {
    return res.status(403).json({ message: 'This user has chat disabled.' });
  }

  if (!room.invitedUsers.some((u) => u.toString() === userId)) {
    room.invitedUsers.push(userId);
  }
  room.members.push(userId);
  await room.save();

  return res.status(200).json({ message: `${target.name} added to the room.`, data: room });
};

// ── GET /api/chatrooms/:id/messages ───────────────────────────────────────
export const getRoomMessages = async (req, res) => {
  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const isMember = room.members.some((m) => m.toString() === req.user.sub);
  if (!isMember) return res.status(403).json({ message: 'Not a member of this room.' });

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 30);

  const [messages, total] = await Promise.all([
    Message.find({ roomId: req.params.id })
      .populate('senderId', 'name avatarUrl')
      .sort({ createdAt: -1 }) // newest first so the client can reverse if needed
      .skip((page - 1) * limit)
      .limit(limit),
    Message.countDocuments({ roomId: req.params.id }),
  ]);

  return res.status(200).json({
    data: messages,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
};
