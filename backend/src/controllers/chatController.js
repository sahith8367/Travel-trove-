import ChatRoom from '../models/ChatRoom.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import {
  isBeforeToday,
  isEndBeforeStart,
  isValidId,
  parsePagination,
} from '../utils/helpers.js';

// ── Privacy helper ─────────────────────────────────────────────────────────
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

const isGroupAdmin = (room, userId) =>
  room.createdBy?.toString() === userId?.toString();

// ── Shared socialOptIn guard ──────────────────────────────────────────────
const requireSocialOptIn = async (userId, res) => {
  const user = await User.findById(userId).select('socialOptIn');
  if (!user?.socialOptIn) {
    res.status(403).json({
      message:
        'Social features are disabled on your account. ' +
        'Go to Profile → enable "Group Chat Participation" to use travel groups.',
    });
    return false;
  }
  return true;
};

// ── GET /api/chatrooms/public ──────────────────────────────────────────────
// Returns ALL travel groups (both public AND private) so every user can see them.
// Uninvited users are blocked when trying to join a private group.
export const getPublicRooms = async (req, res) => {
  const { destinationId } = req.query;
  const filter = {};
  if (destinationId) {
    if (!isValidId(destinationId)) return res.status(400).json({ message: 'Invalid destinationId.' });
    filter.destinationId = destinationId;
  }

  const rooms = await ChatRoom.find(filter)
    .populate('members', 'name avatarUrl socialOptIn')
    .populate('destinationId', 'name country images')
    .populate('packageId', 'title')
    .sort({ createdAt: -1 })
    .limit(50);

  const userId = req.user?.sub?.toString();
  const data = rooms.map((room) => {
    const obj = room.toObject();
    const { visible, hiddenCount, total } = sanitizeMembers(room.members);
    return {
      ...obj,
      members: visible,
      hiddenMembersCount: hiddenCount,
      totalMemberCount: total,
      isMember: userId ? room.members.some((m) => m._id.toString() === userId) : false,
      isPendingInvite: userId ? (room.pendingInvites || []).some((u) => u.toString() === userId) : false,
      isGroupAdmin: userId ? isGroupAdmin(room, userId) : false,
      // Don't expose full invite lists to non-members
      pendingInvites: undefined,
      invitedUsers: undefined,
    };
  });

  return res.status(200).json({ data });
};

// ── GET /api/chatrooms/invitations ─────────────────────────────────────────
// Lists pending invitations addressed to the currently logged-in user.
export const getMyInvitations = async (req, res) => {
  const rooms = await ChatRoom.find({ pendingInvites: req.user.sub })
    .populate('destinationId', 'name country images')
    .populate('createdBy', 'name avatarUrl')
    .sort({ updatedAt: -1 });

  const data = rooms.map((room) => {
    const obj = room.toObject();
    return {
      ...obj,
      totalMemberCount: room.members.length,
      pendingInvites: undefined,
      invitedUsers: undefined,
    };
  });

  return res.status(200).json({ data });
};

// ── GET /api/chatrooms/suggested ──────────────────────────────────────────
export const getSuggestedRooms = async (req, res) => {
  const { destinationId, startDate, endDate } = req.query;
  if (!destinationId) return res.status(400).json({ message: 'destinationId is required.' });
  if (!isValidId(destinationId)) return res.status(400).json({ message: 'Invalid destinationId.' });

  const filter = { destinationId, isPrivate: { $ne: true } };

  if (startDate && endDate) {
    const start = new Date(startDate);
    const end = new Date(endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
      return res.status(400).json({ message: 'startDate and endDate must be valid dates.' });
    }
    filter.dateRangeStart = { $lte: end };
    filter.dateRangeEnd = { $gte: start };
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
  if (!isValidId(destinationId)) return res.status(400).json({ message: 'Invalid destinationId.' });
  if (packageId && !isValidId(packageId)) return res.status(400).json({ message: 'Invalid packageId.' });
  if (!name?.trim()) return res.status(400).json({ message: 'Room name is required.' });
  if (isBeforeToday(dateRangeStart)) {
    return res.status(422).json({ message: 'Trip start date cannot be before today.' });
  }
  if (isEndBeforeStart(dateRangeStart, dateRangeEnd)) {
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
    pendingInvites: [],
    dateRangeStart: dateRangeStart ? new Date(dateRangeStart) : undefined,
    dateRangeEnd: dateRangeEnd ? new Date(dateRangeEnd) : undefined,
  });

  return res.status(201).json({ data: room });
};

// ── POST /api/chatrooms/:id/join ───────────────────────────────────────────
export const joinRoom = async (req, res) => {
  if (!(await requireSocialOptIn(req.user.sub, res))) return;
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ message: 'Room not found.' });
  }

  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const alreadyMember = room.members.some((m) => m.toString() === req.user.sub);
  if (alreadyMember) return res.status(200).json({ message: 'Already a member.', data: room });

  if (room.isPrivate) {
    const hasPending = (room.pendingInvites || []).some((u) => u.toString() === req.user.sub);
    if (hasPending) {
      room.pendingInvites = room.pendingInvites.filter((u) => u.toString() !== req.user.sub);
      room.members.push(req.user.sub);
      await room.save();
      return res.status(200).json({ message: 'Invitation accepted. Joined group!', data: room });
    }
    return res.status(403).json({
      message: 'You need an invitation to join this private group.',
    });
  }

  room.members.push(req.user.sub);
  await room.save();
  return res.status(200).json({ message: 'Joined group successfully!', data: room });
};

// ── GET /api/chatrooms/mine ────────────────────────────────────────────────
export const getMyRooms = async (req, res) => {
  const rooms = await ChatRoom.find({ members: req.user.sub })
    .populate('destinationId', 'name country images')
    .populate('packageId', 'title')
    .sort({ updatedAt: -1 });

  const data = rooms.map((room) => ({
    ...room.toObject(),
    isGroupAdmin: isGroupAdmin(room, req.user.sub),
  }));
  return res.status(200).json({ data });
};

// ── GET /api/chatrooms/:id ────────────────────────────────────────────────
export const getRoomById = async (req, res) => {
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ message: 'Room not found.' });
  }
  const room = await ChatRoom.findById(req.params.id)
    .populate('members', 'name avatarUrl socialOptIn')
    .populate('pendingInvites', 'name email avatarUrl')
    .populate('destinationId', 'name country');
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const isMember = room.members.some((m) => m._id.toString() === req.user.sub);
  if (!isMember) return res.status(403).json({ message: 'Not a member of this room.' });

  const admin = isGroupAdmin(room, req.user.sub);
  const obj = room.toObject();
  const { visible, hiddenCount, total } = sanitizeMembers(room.members);
  return res.status(200).json({
    data: {
      ...obj,
      members: visible,
      hiddenMembersCount: hiddenCount,
      totalMemberCount: total,
      isGroupAdmin: admin,
      pendingInvites: admin ? obj.pendingInvites : [],
    },
  });
};

// ── POST /api/chatrooms/:id/invite ────────────────────────────────────────
// Sends a pending invitation so the target user accepts or declines from their account.
export const inviteToRoom = async (req, res) => {
  const { userId } = req.body;
  if (!userId) return res.status(400).json({ message: 'userId is required.' });
  if (!isValidId(userId)) {
    return res.status(400).json({ message: 'Invalid userId.' });
  }
  if (!isValidId(req.params.id)) {
    return res.status(404).json({ message: 'Room not found.' });
  }

  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const isMember = room.members.some((m) => m.toString() === req.user.sub);
  if (!isMember) return res.status(403).json({ message: 'Only room members can invite others.' });

  // For private groups, only the group admin can send invitations.
  if (room.isPrivate && !isGroupAdmin(room, req.user.sub)) {
    return res.status(403).json({ message: 'Only the group admin can invite users to this private group.' });
  }

  if (room.members.some((m) => m.toString() === userId)) {
    return res.status(409).json({ message: 'User is already a member of this group.' });
  }
  if ((room.pendingInvites || []).some((u) => u.toString() === userId)) {
    return res.status(409).json({ message: 'An invitation has already been sent to this user.' });
  }

  const target = await User.findById(userId).select('socialOptIn name');
  if (!target) return res.status(404).json({ message: 'User not found.' });
  if (!target.socialOptIn) {
    return res.status(403).json({ message: 'This user has chat disabled.' });
  }

  if (!room.invitedUsers.some((u) => u.toString() === userId)) {
    room.invitedUsers.push(userId);
  }
  room.pendingInvites.push(userId);
  await room.save();

  return res.status(200).json({
    message: `Invitation sent to ${target.name}. They can accept it from Travel Groups → Invitations.`,
    data: room,
  });
};

// ── POST /api/chatrooms/:id/accept-invite ──────────────────────────────────
export const acceptInvite = async (req, res) => {
  if (!(await requireSocialOptIn(req.user.sub, res))) return;
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Room not found.' });

  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const hasPending = (room.pendingInvites || []).some((u) => u.toString() === req.user.sub);
  if (!hasPending) {
    return res.status(403).json({ message: 'You do not have a pending invitation for this group.' });
  }

  room.pendingInvites = room.pendingInvites.filter((u) => u.toString() !== req.user.sub);
  if (!room.members.some((m) => m.toString() === req.user.sub)) {
    room.members.push(req.user.sub);
  }
  await room.save();

  return res.status(200).json({ message: `You joined ${room.name}!`, data: room });
};

// ── POST /api/chatrooms/:id/decline-invite ─────────────────────────────────
export const declineInvite = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Room not found.' });
  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  room.pendingInvites = (room.pendingInvites || []).filter((u) => u.toString() !== req.user.sub);
  room.invitedUsers = (room.invitedUsers || []).filter((u) => u.toString() !== req.user.sub);
  await room.save();

  return res.status(200).json({ message: 'Invitation declined.' });
};

// ── POST /api/chatrooms/:id/members (Group admin only: add directly) ───────
export const addMember = async (req, res) => {
  const { userId } = req.body;
  if (!userId || !isValidId(userId)) {
    return res.status(400).json({ message: 'Valid userId is required.' });
  }
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Room not found.' });

  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  if (!isGroupAdmin(room, req.user.sub)) {
    return res.status(403).json({ message: 'Permission denied. Only the group admin can add members.' });
  }

  const target = await User.findById(userId).select('socialOptIn name');
  if (!target) return res.status(404).json({ message: 'User not found.' });
  if (!target.socialOptIn) {
    return res.status(403).json({ message: 'This user has chat disabled.' });
  }
  if (room.members.some((m) => m.toString() === userId)) {
    return res.status(409).json({ message: 'User is already a member of this group.' });
  }

  room.pendingInvites = (room.pendingInvites || []).filter((u) => u.toString() !== userId);
  if (!room.invitedUsers.some((u) => u.toString() === userId)) {
    room.invitedUsers.push(userId);
  }
  room.members.push(userId);
  await room.save();

  return res.status(200).json({ message: `${target.name} added to the group.`, data: room });
};

// ── DELETE /api/chatrooms/:id/members/:userId (Group admin only: remove) ───
export const removeMember = async (req, res) => {
  const { userId } = req.params;
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Room not found.' });
  if (!isValidId(userId)) return res.status(400).json({ message: 'Invalid userId.' });
  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  if (!isGroupAdmin(room, req.user.sub)) {
    return res.status(403).json({ message: 'Permission denied. Only the group admin can remove members.' });
  }
  if (userId === req.user.sub) {
    return res.status(400).json({ message: 'Use Leave Group to remove yourself.' });
  }
  if (!room.members.some((m) => m.toString() === userId)) {
    return res.status(404).json({ message: 'User is not a member of this group.' });
  }

  room.members = room.members.filter((m) => m.toString() !== userId);
  room.invitedUsers = (room.invitedUsers || []).filter((u) => u.toString() !== userId);
  room.pendingInvites = (room.pendingInvites || []).filter((u) => u.toString() !== userId);
  await room.save();

  return res.status(200).json({ message: 'Member removed from group.', data: room });
};

// ── POST /api/chatrooms/:id/leave ──────────────────────────────────────────
// Any member can leave. If the group admin leaves, admin passes to the next member.
export const leaveRoom = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Room not found.' });
  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const isMember = room.members.some((m) => m.toString() === req.user.sub);
  if (!isMember) {
    return res.status(400).json({ message: 'You are not a member of this group.' });
  }

  room.members = room.members.filter((m) => m.toString() !== req.user.sub);
  room.pendingInvites = (room.pendingInvites || []).filter((u) => u.toString() !== req.user.sub);
  if (room.isPrivate) {
    room.invitedUsers = (room.invitedUsers || []).filter((u) => u.toString() !== req.user.sub);
  }
  if (isGroupAdmin(room, req.user.sub)) {
    room.createdBy = room.members[0] || null;
  }
  await room.save();

  return res.status(200).json({ message: `You left ${room.name}.` });
};

// ── GET /api/chatrooms/:id/messages ───────────────────────────────────────
export const getRoomMessages = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Room not found.' });
  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const isMember = room.members.some((m) => m.toString() === req.user.sub);
  if (!isMember) return res.status(403).json({ message: 'Not a member of this room.' });

  const { page, limit, skip } = parsePagination(req.query, 30, 50);

  const [messages, total] = await Promise.all([
    Message.find({ roomId: req.params.id })
      .populate('senderId', 'name avatarUrl')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Message.countDocuments({ roomId: req.params.id }),
  ]);

  return res.status(200).json({
    data: messages,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
};
