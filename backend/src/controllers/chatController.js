import ChatRoom from '../models/ChatRoom.js';
import Itinerary from '../models/Itinerary.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import {
  isBeforeToday,
  isEndBeforeStart,
  isValidId,
  parsePagination,
  findByIdOr404,
  hasId,
  removeId,
} from '../helpers.js';

const formatMembers = (members) =>
  members.map((m) => ({ _id: m._id, name: m.name, avatarUrl: m.avatarUrl }));

const isGroupAdmin = (room, userId) =>
  room.createdBy?.toString() === userId?.toString();

const findMemberRoom = async (roomId, userId, res) => {
  const room = await findByIdOr404(ChatRoom, roomId, res, 'Room');
  if (!room) return null;
  if (!hasId(room.members, userId)) {
    res.status(403).json({ message: 'Not a member of this room.' });
    return null;
  }
  return room;
};

const buildSharedItinerary = (itinerary) => {
  const days = Array.isArray(itinerary.days) ? itinerary.days : [];
  let activitiesCount = 0;
  let totalCost = 0;
  for (const day of days) {
    const acts = Array.isArray(day?.activities) ? day.activities : [];
    activitiesCount += acts.length;
    for (const act of acts) {
      const cost = Number(act?.cost);
      if (Number.isFinite(cost) && cost > 0) totalCost += cost;
    }
  }
  return {
    itineraryId: itinerary._id,
    title: itinerary.title,
    image: itinerary.image || itinerary.destinationId?.images?.[0] || '',
    destinationName: itinerary.destinationId?.name || '',
    daysCount: days.length,
    activitiesCount,
    totalCost,
    startDate: itinerary.startDate || undefined,
    endDate: itinerary.endDate || undefined,
  };
};

// ── GET /api/chatrooms/public ──────────────────────────────────────────────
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
  const data = rooms.map((room) => ({
    ...room.toObject(),
    members: formatMembers(room.members),
    totalMemberCount: room.members.length,
    isMember: Boolean(userId && hasId(room.members, userId)),
    isPendingInvite: Boolean(userId && hasId(room.pendingInvites, userId)),
    isGroupAdmin: Boolean(userId && isGroupAdmin(room, userId)),
    pendingInvites: undefined,
    invitedUsers: undefined,
  }));

  return res.status(200).json({ data });
};

// ── GET /api/chatrooms/invitations ─────────────────────────────────────────
export const getMyInvitations = async (req, res) => {
  const rooms = await ChatRoom.find({ pendingInvites: req.user.sub })
    .populate('destinationId', 'name country images')
    .populate('createdBy', 'name avatarUrl')
    .sort({ updatedAt: -1 });

  const data = rooms.map((room) => ({
    ...room.toObject(),
    totalMemberCount: room.members.length,
    pendingInvites: undefined,
    invitedUsers: undefined,
  }));
  return res.status(200).json({ data });
};

// ── POST /api/chatrooms ────────────────────────────────────────────────────
export const createRoom = async (req, res) => {
  const { destinationId, name, description, isPrivate, dateRangeStart, dateRangeEnd } = req.body;
  if (!destinationId || !isValidId(destinationId)) {
    return res.status(400).json({ message: 'Valid destinationId is required.' });
  }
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
  const room = await findByIdOr404(ChatRoom, req.params.id, res, 'Room');
  if (!room) return;
  if (hasId(room.members, req.user.sub)) {
    return res.status(200).json({ message: 'Already a member.', data: room });
  }

  if (room.isPrivate) {
    if (!hasId(room.pendingInvites, req.user.sub)) {
      return res.status(403).json({ message: 'You need an invitation to join this private group.' });
    }
    room.pendingInvites = removeId(room.pendingInvites, req.user.sub);
    room.members.push(req.user.sub);
    await room.save();
    return res.status(200).json({ message: 'Invitation accepted. Joined group!', data: room });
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

  return res.status(200).json({
    data: rooms.map((room) => ({ ...room.toObject(), isGroupAdmin: isGroupAdmin(room, req.user.sub) })),
  });
};

// ── GET /api/chatrooms/:id ────────────────────────────────────────────────
export const getRoomById = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Room not found.' });
  const room = await ChatRoom.findById(req.params.id)
    .populate('members', 'name avatarUrl')
    .populate('pendingInvites', 'name email avatarUrl')
    .populate('destinationId', 'name country');
  if (!room) return res.status(404).json({ message: 'Room not found.' });
  if (!hasId(room.members, req.user.sub)) {
    return res.status(403).json({ message: 'Not a member of this room.' });
  }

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
export const inviteToRoom = async (req, res) => {
  const { userId } = req.body;
  if (!userId || !isValidId(userId)) {
    return res.status(400).json({ message: 'Valid userId is required.' });
  }

  const room = await findByIdOr404(ChatRoom, req.params.id, res, 'Room');
  if (!room) return;
  if (!hasId(room.members, req.user.sub)) {
    return res.status(403).json({ message: 'Only room members can invite others.' });
  }
  if (room.isPrivate && !isGroupAdmin(room, req.user.sub)) {
    return res.status(403).json({ message: 'Only the group admin can invite users to this private group.' });
  }
  if (hasId(room.members, userId)) {
    return res.status(409).json({ message: 'User is already a member of this group.' });
  }
  if (hasId(room.pendingInvites, userId)) {
    return res.status(409).json({ message: 'An invitation has already been sent to this user.' });
  }

  const target = await User.findById(userId).select('name');
  if (!target) return res.status(404).json({ message: 'User not found.' });

  if (!hasId(room.invitedUsers, userId)) room.invitedUsers.push(userId);
  room.pendingInvites.push(userId);
  await room.save();

  return res.status(200).json({
    message: `Invitation sent to ${target.name}. They can accept it from Travel Groups → Invitations.`,
    data: room,
  });
};

// ── POST /api/chatrooms/:id/accept-invite ──────────────────────────────────
export const acceptInvite = async (req, res) => {
  const room = await findByIdOr404(ChatRoom, req.params.id, res, 'Room');
  if (!room) return;
  if (!hasId(room.pendingInvites, req.user.sub)) {
    return res.status(403).json({ message: 'You do not have a pending invitation for this group.' });
  }

  room.pendingInvites = removeId(room.pendingInvites, req.user.sub);
  if (!hasId(room.members, req.user.sub)) room.members.push(req.user.sub);
  await room.save();
  return res.status(200).json({ message: `You joined ${room.name}!`, data: room });
};

// ── POST /api/chatrooms/:id/decline-invite ─────────────────────────────────
export const declineInvite = async (req, res) => {
  const room = await findByIdOr404(ChatRoom, req.params.id, res, 'Room');
  if (!room) return;

  room.pendingInvites = removeId(room.pendingInvites, req.user.sub);
  room.invitedUsers = removeId(room.invitedUsers, req.user.sub);
  await room.save();
  return res.status(200).json({ message: 'Invitation declined.' });
};

// ── DELETE /api/chatrooms/:id/members/:userId (Group admin only) ──────────
export const removeMember = async (req, res) => {
  const { userId } = req.params;
  if (!isValidId(userId)) return res.status(400).json({ message: 'Invalid userId.' });

  const room = await findByIdOr404(ChatRoom, req.params.id, res, 'Room');
  if (!room) return;
  if (!isGroupAdmin(room, req.user.sub)) {
    return res.status(403).json({ message: 'Permission denied. Only the group admin can remove members.' });
  }
  if (userId === req.user.sub) {
    return res.status(400).json({ message: 'Group admin cannot remove themselves. Delete the group instead.' });
  }
  if (!hasId(room.members, userId)) {
    return res.status(404).json({ message: 'User is not a member of this group.' });
  }

  room.members = removeId(room.members, userId);
  room.invitedUsers = removeId(room.invitedUsers, userId);
  room.pendingInvites = removeId(room.pendingInvites, userId);
  await room.save();
  return res.status(200).json({ message: 'Member removed from group.', data: room });
};

// ── POST /api/chatrooms/:id/leave ──────────────────────────────────────────
export const leaveRoom = async (req, res) => {
  const room = await findByIdOr404(ChatRoom, req.params.id, res, 'Room');
  if (!room) return;
  if (!hasId(room.members, req.user.sub)) {
    return res.status(400).json({ message: 'You are not a member of this group.' });
  }
  if (isGroupAdmin(room, req.user.sub)) {
    return res.status(403).json({
      message: 'Group admin cannot leave the group. You can delete the group instead.',
    });
  }

  room.members = removeId(room.members, req.user.sub);
  room.pendingInvites = removeId(room.pendingInvites, req.user.sub);
  if (room.isPrivate) room.invitedUsers = removeId(room.invitedUsers, req.user.sub);
  await room.save();
  return res.status(200).json({ message: `You left ${room.name}.` });
};

// ── DELETE /api/chatrooms/:id (Group admin only) ──────────────────────────
export const deleteRoom = async (req, res) => {
  const room = await findByIdOr404(ChatRoom, req.params.id, res, 'Room');
  if (!room) return;
  if (!isGroupAdmin(room, req.user.sub)) {
    return res.status(403).json({ message: 'Permission denied. Only the group admin can delete this group.' });
  }

  const roomName = room.name;
  await Promise.all([Message.deleteMany({ roomId: room._id }), room.deleteOne()]);
  return res.status(200).json({ message: `Deleted group "${roomName}".` });
};

// ── GET /api/chatrooms/:id/messages ───────────────────────────────────────
export const getRoomMessages = async (req, res) => {
  const room = await findMemberRoom(req.params.id, req.user.sub, res);
  if (!room) return;

  const { page, limit, skip } = parsePagination(req.query, 30, 50);
  const [messages, total] = await Promise.all([
    Message.find({ roomId: room._id })
      .populate('senderId', 'name avatarUrl')
      .populate({
        path: 'sharedItinerary.itineraryId',
        select: 'title image destinationId days startDate endDate',
        populate: { path: 'destinationId', select: 'name images' },
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Message.countDocuments({ roomId: room._id }),
  ]);

  const data = messages.map((msg) => {
    const obj = msg.toObject();
    const liveItin = obj.sharedItinerary?.itineraryId;
    if (liveItin && typeof liveItin === 'object' && liveItin._id) {
      const saved = Object.fromEntries(
        Object.entries(obj.sharedItinerary).filter(([k, v]) => k !== 'itineraryId' && v !== undefined && v !== '')
      );
      obj.sharedItinerary = { ...buildSharedItinerary(liveItin), ...saved, itineraryId: liveItin._id };
    }
    return obj;
  });

  return res.status(200).json({
    data,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
};

// ── POST /api/chatrooms/:id/messages ──────────────────────────────────────
export const sendRoomMessage = async (req, res) => {
  const { text, imageUrl } = req.body || {};
  const trimmedText = typeof text === 'string' ? text.trim() : '';
  if (!trimmedText && !imageUrl) {
    return res.status(400).json({ message: 'Message must have text or an image.' });
  }

  const room = await findMemberRoom(req.params.id, req.user.sub, res);
  if (!room) return;

  const message = await Message.create({
    roomId: room._id,
    senderId: req.user.sub,
    ...(trimmedText ? { text: trimmedText } : {}),
    ...(imageUrl ? { imageUrl } : {}),
  });
  return res.status(201).json({ data: await message.populate('senderId', 'name avatarUrl') });
};

// ── POST /api/chatrooms/:id/share-itinerary ────────────────────────────────
export const shareItineraryInRoom = async (req, res) => {
  const { itineraryId } = req.body || {};
  if (!itineraryId || !isValidId(itineraryId)) {
    return res.status(400).json({ message: 'Valid itineraryId is required.' });
  }

  const room = await findMemberRoom(req.params.id, req.user.sub, res);
  if (!room) return;

  const itinerary = await Itinerary.findById(itineraryId).populate('destinationId', 'name images');
  if (!itinerary) return res.status(404).json({ message: 'Itinerary not found.' });

  const message = await Message.create({
    roomId: room._id,
    senderId: req.user.sub,
    text: `Shared travel plan: ${itinerary.title}`,
    sharedItinerary: buildSharedItinerary(itinerary),
  });
  return res.status(201).json({
    message: 'Travel plan shared with the group!',
    data: await message.populate('senderId', 'name avatarUrl'),
  });
};
