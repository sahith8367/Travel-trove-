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

// ── GET /api/chatrooms/suggested ──────────────────────────────────────────
export const getSuggestedRooms = async (req, res) => {
  const { destinationId, startDate, endDate } = req.query;
  if (!destinationId) return res.status(400).json({ message: 'destinationId is required.' });

  const filter = { destinationId };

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

  const { destinationId, packageId, name, dateRangeStart, dateRangeEnd } = req.body;
  if (!destinationId) return res.status(400).json({ message: 'destinationId is required.' });
  if (!name?.trim()) return res.status(400).json({ message: 'Room name is required.' });

  const room = await ChatRoom.create({
    destinationId,
    packageId: packageId || null,
    name: name.trim(),
    members: [req.user.sub],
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
