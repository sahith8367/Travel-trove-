import ChatRoom from '../models/ChatRoom.js';
import Itinerary from '../models/Itinerary.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { getIO } from '../config/socket.js';
import {
  isBeforeToday,
  isEndBeforeStart,
  isValidId,
  parsePagination,
} from '../utils/helpers.js';

const formatMembers = (members) =>
  members.map((m) => ({ _id: m._id, name: m.name, avatarUrl: m.avatarUrl }));

const isGroupAdmin = (room, userId) =>
  room.createdBy?.toString() === userId?.toString();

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
    .populate('members', 'name avatarUrl')
    .populate('destinationId', 'name country images')
    .sort({ createdAt: -1 })
    .limit(50);

  const userId = req.user?.sub?.toString();
  const data = rooms.map((room) => {
    const obj = room.toObject();
    return {
      ...obj,
      members: formatMembers(room.members),
      totalMemberCount: room.members.length,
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
    .populate('members', 'name avatarUrl')
    .populate('destinationId', 'name country')
    .sort({ createdAt: -1 });

  const data = rooms.map((room) => {
    const obj = room.toObject();
    return {
      ...obj,
      members: formatMembers(room.members),
      totalMemberCount: room.members.length,
    };
  });

  return res.status(200).json({ data });
};

// ── POST /api/chatrooms ────────────────────────────────────────────────────
export const createRoom = async (req, res) => {
  const { destinationId, name, description, isPrivate, dateRangeStart, dateRangeEnd } = req.body;
  if (!destinationId) return res.status(400).json({ message: 'destinationId is required.' });
  if (!isValidId(destinationId)) return res.status(400).json({ message: 'Invalid destinationId.' });
  if (!name?.trim()) return res.status(400).json({ message: 'Room name is required.' });
  if (isBeforeToday(dateRangeStart)) {
    return res.status(422).json({ message: 'Trip start date cannot be before today.' });
  }
  if (isEndBeforeStart(dateRangeStart, dateRangeEnd)) {
    return res.status(422).json({ message: 'Trip end date cannot be before the start date.' });
  }

  const room = await ChatRoom.create({
    destinationId,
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
    .populate('members', 'name avatarUrl')
    .populate('pendingInvites', 'name email avatarUrl')
    .populate('destinationId', 'name country');
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const isMember = room.members.some((m) => m._id.toString() === req.user.sub);
  if (!isMember) return res.status(403).json({ message: 'Not a member of this room.' });

  const admin = isGroupAdmin(room, req.user.sub);
  const obj = room.toObject();
  return res.status(200).json({
    data: {
      ...obj,
      members: formatMembers(room.members),
      totalMemberCount: room.members.length,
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

  const target = await User.findById(userId).select('name');
  if (!target) return res.status(404).json({ message: 'User not found.' });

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

  const target = await User.findById(userId).select('name');
  if (!target) return res.status(404).json({ message: 'User not found.' });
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
    return res.status(400).json({ message: 'Group admin cannot remove themselves. Delete the group instead.' });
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
// Non-admin members can leave. Group admins cannot leave; they can delete the group.
export const leaveRoom = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Room not found.' });
  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const isMember = room.members.some((m) => m.toString() === req.user.sub);
  if (!isMember) {
    return res.status(400).json({ message: 'You are not a member of this group.' });
  }

  if (isGroupAdmin(room, req.user.sub)) {
    return res.status(403).json({
      message: 'Group admin cannot leave the group. You can delete the group instead.',
    });
  }

  room.members = room.members.filter((m) => m.toString() !== req.user.sub);
  room.pendingInvites = (room.pendingInvites || []).filter((u) => u.toString() !== req.user.sub);
  if (room.isPrivate) {
    room.invitedUsers = (room.invitedUsers || []).filter((u) => u.toString() !== req.user.sub);
  }
  await room.save();

  return res.status(200).json({ message: `You left ${room.name}.` });
};

// ── DELETE /api/chatrooms/:id (Group admin only: delete group & messages) ──
export const deleteRoom = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Room not found.' });
  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  if (!isGroupAdmin(room, req.user.sub)) {
    return res.status(403).json({
      message: 'Permission denied. Only the group admin can delete this group.',
    });
  }

  const roomName = room.name;
  const roomIdStr = room._id.toString();

  await Promise.all([
    Message.deleteMany({ roomId: room._id }),
    room.deleteOne(),
  ]);

  try {
    getIO().to(roomIdStr).emit('room_deleted', { roomId: roomIdStr, roomName });
  } catch {
    // Socket may not be initialized in standalone script contexts.
  }

  return res.status(200).json({ message: `Deleted group "${roomName}".` });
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

// ── POST /api/chatrooms/:id/share-itinerary ────────────────────────────────
// Shares a public travel plan inside a group chat.
export const shareItineraryInRoom = async (req, res) => {
  const { itineraryId } = req.body || {};
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Room not found.' });
  if (!itineraryId || !isValidId(itineraryId)) {
    return res.status(400).json({ message: 'Valid itineraryId is required.' });
  }

  const room = await ChatRoom.findById(req.params.id);
  if (!room) return res.status(404).json({ message: 'Room not found.' });

  const isMember = room.members.some((m) => m.toString() === req.user.sub.toString());
  if (!isMember) return res.status(403).json({ message: 'Not a member of this room.' });

  const itinerary = await Itinerary.findById(itineraryId);
  if (!itinerary) return res.status(404).json({ message: 'Itinerary not found.' });

  const message = await Message.create({
    roomId: room._id,
    senderId: req.user.sub,
    text: `Shared travel plan: ${itinerary.title}`,
    sharedItinerary: {
      itineraryId: itinerary._id,
      title: itinerary.title,
    },
  });
  const populated = await message.populate('senderId', 'name avatarUrl');

  try {
    getIO().to(room._id.toString()).emit('new_message', populated);
  } catch {
    // Socket may not be initialized in standalone script contexts.
  }

  return res.status(201).json({
    message: 'Travel plan shared with the group!',
    data: populated,
  });
};
