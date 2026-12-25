import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import Destination from '../models/Destination.js';
import Place from '../models/Place.js';
import Itinerary from '../models/Itinerary.js';
import ChatRoom from '../models/ChatRoom.js';
import Message from '../models/Message.js';
import Review from '../models/Review.js';
import Favorite from '../models/Favorite.js';
import FavoriteGuide from '../models/FavoriteGuide.js';
import {
  escapeRegex,
  isValidId,
  isEndBeforeStart,
  findByIdOr404,
  removeId,
  buildUserUpdateDoc,
  assignNextAvatar,
} from '../helpers.js';

// ── GET /api/admin/stats ───────────────────────────────────────────────────
export const getAdminStats = async (_req, res) => {
  const [destinations, places, itineraries, users, groups, messages, reviews, favorites, favoriteGuides] =
    await Promise.all([
      Destination.countDocuments(),
      Place.countDocuments(),
      Itinerary.countDocuments(),
      User.countDocuments(),
      ChatRoom.countDocuments(),
      Message.countDocuments(),
      Review.countDocuments(),
      Favorite.countDocuments(),
      FavoriteGuide.countDocuments(),
    ]);

  return res.status(200).json({
    data: { destinations, places, itineraries, users, groups, messages, reviews, favorites, favoriteGuides },
  });
};

// ── USERS ──────────────────────────────────────────────────────────────────
export const listUsers = async (req, res) => {
  const search = (req.query.search ?? '').trim();
  const filter = search
    ? { $or: ['name', 'email', 'phone'].map((k) => ({ [k]: new RegExp(escapeRegex(search), 'i') })) }
    : {};

  const users = await User.find(filter).select('-passwordHash').sort({ createdAt: -1 }).limit(500);
  return res.status(200).json({ data: users });
};

export const createUser = async (req, res) => {
  const { name, email, phone, password, role = 'user', preferences } = req.body;
  const cleanEmail = email?.trim().toLowerCase() || undefined;
  const cleanPhone = phone?.trim() || undefined;

  if (!cleanEmail && !cleanPhone) {
    return res.status(422).json({ message: 'At least one of email or phone is required.' });
  }

  const conflict = await User.exists({
    $or: [...(cleanEmail ? [{ email: cleanEmail }] : []), ...(cleanPhone ? [{ phone: cleanPhone }] : [])],
  });
  if (conflict) {
    return res.status(409).json({ message: 'A user with that email or phone already exists.' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const avatarUrl = req.body.avatarUrl || (await assignNextAvatar());
  const user = await User.create({
    name: name.trim(),
    ...(cleanEmail ? { email: cleanEmail } : {}),
    ...(cleanPhone ? { phone: cleanPhone } : {}),
    passwordHash,
    role: role === 'admin' ? 'admin' : 'user',
    avatarUrl,
    preferences: { tripType: preferences?.tripType || '' },
  });

  const safe = user.toObject();
  delete safe.passwordHash;
  return res.status(201).json({ data: safe, message: 'User created.' });
};

export const updateUser = async (req, res) => {
  const current = await findByIdOr404(User, req.params.id, res, 'User');
  if (!current) return;

  const { $set, $unset, error } = await buildUserUpdateDoc(User, current, req.body);
  if (error) return res.status(error.status).json({ message: error.message });

  if (req.body.role !== undefined) {
    if (req.params.id === req.user.sub && req.body.role !== 'admin') {
      return res.status(400).json({ message: 'You cannot remove your own admin role.' });
    }
    $set.role = req.body.role;
  }
  if (req.body.password) {
    $set.passwordHash = await bcrypt.hash(req.body.password, 10);
  }

  const updateDoc = {};
  if (Object.keys($set).length) updateDoc.$set = $set;
  if (Object.keys($unset).length) updateDoc.$unset = $unset;
  if (!Object.keys(updateDoc).length) return res.status(200).json({ data: current });

  const updated = await User.findByIdAndUpdate(
    req.params.id,
    updateDoc,
    { returnDocument: 'after', runValidators: true }
  ).select('-passwordHash');
  return res.status(200).json({ data: updated, message: 'User updated.' });
};

export const deleteUser = async (req, res) => {
  if (req.params.id === req.user.sub) {
    return res.status(400).json({ message: 'You cannot delete your own admin account.' });
  }
  const user = await findByIdOr404(User, req.params.id, res, 'User');
  if (!user) return;

  const id = user._id;
  const itinIds = (await Itinerary.find({ ownerId: id }).select('_id')).map((i) => i._id);
  const itinFilter = itinIds.length ? [{ itineraryId: { $in: itinIds } }] : [];
  const revItinFilter = itinIds.length ? [{ targetType: 'itinerary', targetId: { $in: itinIds } }] : [];

  await Promise.all([
    Favorite.deleteMany({ $or: [{ userId: id }, ...itinFilter] }),
    FavoriteGuide.deleteMany({ userId: id }),
    Review.deleteMany({ $or: [{ userId: id }, ...revItinFilter] }),
    Message.deleteMany({ senderId: id }),
    Itinerary.deleteMany({ ownerId: id }),
    Itinerary.updateMany({ followers: id }, { $pull: { followers: id } }),
    ChatRoom.updateMany({}, { $pull: { members: id, invitedUsers: id, pendingInvites: id } }),
    ChatRoom.updateMany({ createdBy: id }, { $set: { createdBy: null } }),
    user.deleteOne(),
  ]);

  return res.status(200).json({ message: `Deleted user "${user.name}".` });
};

// ── TRAVEL GROUPS & MESSAGES ───────────────────────────────────────────────
export const listAllGroups = async (_req, res) => {
  const [rooms, msgCounts] = await Promise.all([
    ChatRoom.find({})
      .populate('destinationId', 'name country')
      .populate('createdBy', 'name email')
      .populate('members', 'name email')
      .sort({ createdAt: -1 }),
    Message.aggregate([{ $group: { _id: '$roomId', count: { $sum: 1 } } }]),
  ]);

  const countMap = new Map(msgCounts.map((r) => [r._id.toString(), r.count]));
  const data = rooms.map((room) => ({
    ...room.toObject(),
    messageCount: countMap.get(room._id.toString()) ?? 0,
  }));
  return res.status(200).json({ data });
};

export const updateGroupAdmin = async (req, res) => {
  const room = await findByIdOr404(ChatRoom, req.params.id, res, 'Group');
  if (!room) return;

  const { name, description, destinationId, isPrivate, dateRangeStart, dateRangeEnd } = req.body;
  const effStart = dateRangeStart !== undefined ? dateRangeStart : room.dateRangeStart;
  const effEnd = dateRangeEnd !== undefined ? dateRangeEnd : room.dateRangeEnd;
  if (isEndBeforeStart(effStart, effEnd)) {
    return res.status(422).json({ message: 'End date cannot be before start date.' });
  }

  if (name !== undefined) room.name = name.trim();
  if (description !== undefined) room.description = description.trim();
  if (destinationId !== undefined) room.destinationId = destinationId || undefined;
  if (isPrivate !== undefined) room.isPrivate = Boolean(isPrivate);
  if (dateRangeStart !== undefined) room.dateRangeStart = dateRangeStart ? new Date(dateRangeStart) : undefined;
  if (dateRangeEnd !== undefined) room.dateRangeEnd = dateRangeEnd ? new Date(dateRangeEnd) : undefined;

  await room.save();
  return res.status(200).json({ data: room, message: 'Group updated.' });
};

export const deleteGroupAdmin = async (req, res) => {
  const room = await findByIdOr404(ChatRoom, req.params.id, res, 'Group');
  if (!room) return;

  const roomName = room.name;
  await Promise.all([Message.deleteMany({ roomId: room._id }), room.deleteOne()]);
  return res.status(200).json({ message: `Deleted group "${roomName}".` });
};

export const removeGroupMemberAdmin = async (req, res) => {
  if (!isValidId(req.params.userId)) return res.status(400).json({ message: 'Invalid userId.' });
  const room = await findByIdOr404(ChatRoom, req.params.id, res, 'Group');
  if (!room) return;

  room.members = removeId(room.members, req.params.userId);
  room.invitedUsers = removeId(room.invitedUsers, req.params.userId);
  room.pendingInvites = removeId(room.pendingInvites, req.params.userId);
  await room.save();
  return res.status(200).json({ message: 'Member removed from group.' });
};

export const listGroupMessagesAdmin = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Group not found.' });
  const messages = await Message.find({ roomId: req.params.id })
    .populate('senderId', 'name email')
    .sort({ createdAt: -1 })
    .limit(200);
  return res.status(200).json({ data: messages });
};

export const deleteMessageAdmin = async (req, res) => {
  const msg = await findByIdOr404(Message, req.params.messageId, res, 'Message');
  if (!msg) return;
  await msg.deleteOne();
  return res.status(200).json({ message: 'Message deleted.' });
};

// ── REVIEWS ────────────────────────────────────────────────────────────────
export const updateReviewAdmin = async (req, res) => {
  const review = await findByIdOr404(Review, req.params.id, res, 'Review');
  if (!review) return;

  for (const field of ['rating', 'text', 'location', 'activity']) {
    if (req.body[field] !== undefined) review[field] = req.body[field];
  }
  await review.save();
  return res.status(200).json({ data: review, message: 'Review updated.' });
};

// ── GUIDE IMAGE UPLOAD ─────────────────────────────────────────────────────
export const uploadImageFile = async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Please select an image file to upload.' });
  }
  return res.status(201).json({
    message: 'Image uploaded.',
    data: {
      filename: req.file.filename,
      url: `/uploads/${req.file.filename}`,
      size: req.file.size,
      createdAt: new Date().toISOString(),
    },
  });
};
