import { validationResult } from 'express-validator';
import Itinerary from '../models/Itinerary.js';
import Favorite from '../models/Favorite.js';
import User from '../models/User.js';
import {
  isBeforeToday,
  isEndBeforeStart,
  isValidId,
  parsePagination,
  sendValidationError,
} from '../utils/helpers.js';

const isOwner = (itinerary, userId) => {
  // ownerId may be populated (User doc) or raw ObjectId — handle both
  const id = itinerary.ownerId?._id ?? itinerary.ownerId;
  return id?.toString() === userId?.toString();
};

const isAdminUser = async (userId) => {
  if (!userId) return false;
  const u = await User.findById(userId).select('role');
  return u?.role === 'admin';
};

const toDateKey = (value) => {
  if (!value) return '';
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '' : d.toISOString().slice(0, 10);
};

// ── POST /api/itineraries ──────────────────────────────────────────────────
export const createItinerary = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);

  const { title, image, destinationId, startDate, endDate, preferences, days, isPublic } = req.body;
  if (isBeforeToday(startDate)) {
    return res.status(422).json({ message: 'Trip start date cannot be before today.' });
  }
  if (isEndBeforeStart(startDate, endDate)) {
    return res.status(422).json({ message: 'Trip end date cannot be before the start date.' });
  }

  const itinerary = await Itinerary.create({
    ownerId: req.user.sub,
    title,
    image: image || '',
    destinationId: destinationId || null,
    startDate: startDate || undefined,
    endDate: endDate || undefined,
    preferences: Array.isArray(preferences) ? preferences : [],
    days: days || [],
    isPublic: isPublic ?? false,
  });
  return res.status(201).json({ data: itinerary });
};

// ── GET /api/itineraries/all (Admin only) ──────────────────────────────────
export const getAllItineraries = async (_req, res) => {
  const itineraries = await Itinerary.find({})
    .populate('ownerId', 'name email avatarUrl')
    .populate('destinationId', 'name country images')
    .sort({ updatedAt: -1 });
  return res.status(200).json({ data: itineraries });
};

// ── GET /api/itineraries/:id ───────────────────────────────────────────────
export const getItineraryById = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Itinerary not found.' });

  const itinerary = await Itinerary.findById(req.params.id)
    .populate('ownerId', 'name avatarUrl')
    .populate('destinationId', 'name country images');

  if (!itinerary) return res.status(404).json({ message: 'Itinerary not found.' });

  if (!itinerary.isPublic) {
    if (!req.user?.sub) return res.status(401).json({ message: 'Login required to view private itineraries.' });
    if (!isOwner(itinerary, req.user.sub) && !(await isAdminUser(req.user.sub))) {
      return res.status(403).json({ message: 'This itinerary is private.' });
    }
  }

  return res.status(200).json({ data: itinerary });
};

// ── GET /api/itineraries/mine ──────────────────────────────────────────────
export const getMyItineraries = async (req, res) => {
  const itineraries = await Itinerary.find({ ownerId: req.user.sub })
    .populate('destinationId', 'name country images')
    .sort({ updatedAt: -1 });
  return res.status(200).json({ data: itineraries });
};

// ── GET /api/itineraries/destination/:destinationId ────────────────────────
export const getPublicItinerariesByDestination = async (req, res) => {
  const { destinationId } = req.params;
  if (!isValidId(destinationId)) return res.status(404).json({ message: 'Destination not found.' });

  const { page, limit, skip } = parsePagination(req.query, 10, 20);

  const [data, total] = await Promise.all([
    Itinerary.find({ destinationId, isPublic: true })
      .select('title image ownerId favoritesCount isTemplate clonedFrom createdAt')
      .populate('ownerId', 'name avatarUrl')
      .sort({ favoritesCount: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit),
    Itinerary.countDocuments({ destinationId, isPublic: true }),
  ]);

  return res.status(200).json({
    data,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
};

// ── PUT /api/itineraries/:id ───────────────────────────────────────────────
export const updateItinerary = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Itinerary not found.' });

  const itinerary = await Itinerary.findById(req.params.id);
  if (!itinerary) return res.status(404).json({ message: 'Itinerary not found.' });
  const admin = await isAdminUser(req.user.sub);
  if (!isOwner(itinerary, req.user.sub) && !admin)
    return res.status(403).json({ message: 'Permission denied' });

  const { title, image, destinationId, startDate, endDate, preferences, days, isPublic } = req.body;
  const startChanged = startDate !== undefined && toDateKey(startDate) !== toDateKey(itinerary.startDate);
  if (startChanged && isBeforeToday(startDate)) {
    return res.status(422).json({ message: 'Trip start date cannot be before today.' });
  }
  const effectiveStart = startDate !== undefined ? startDate : itinerary.startDate;
  const effectiveEnd = endDate !== undefined ? endDate : itinerary.endDate;
  if (isEndBeforeStart(effectiveStart, effectiveEnd)) {
    return res.status(422).json({ message: 'Trip end date cannot be before the start date.' });
  }

  if (title !== undefined) itinerary.title = title;
  if (image !== undefined) itinerary.image = image;
  if (destinationId !== undefined) itinerary.destinationId = destinationId || null;
  if (startDate !== undefined) itinerary.startDate = startDate || undefined;
  if (endDate !== undefined) itinerary.endDate = endDate || undefined;
  if (preferences !== undefined) itinerary.preferences = Array.isArray(preferences) ? preferences : [];
  if (days !== undefined) itinerary.days = days;
  if (isPublic !== undefined) itinerary.isPublic = isPublic;

  await itinerary.save();
  return res.status(200).json({ data: itinerary });
};

// ── DELETE /api/itineraries/:id ────────────────────────────────────────────
export const deleteItinerary = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Itinerary not found.' });

  const itinerary = await Itinerary.findById(req.params.id);
  if (!itinerary) return res.status(404).json({ message: 'Itinerary not found.' });
  const admin = await isAdminUser(req.user.sub);
  if (!isOwner(itinerary, req.user.sub) && !admin)
    return res.status(403).json({ message: 'Permission denied' });

  await itinerary.deleteOne();
  return res.status(200).json({ message: 'Itinerary deleted.' });
};

// ── POST /api/itineraries/:id/clone ───────────────────────────────────────
export const cloneItinerary = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Itinerary not found.' });

  const original = await Itinerary.findById(req.params.id);
  if (!original) return res.status(404).json({ message: 'Itinerary not found.' });

  // Cannot clone someone else's private itinerary.
  if (!original.isPublic && !isOwner(original, req.user.sub)) {
    return res.status(403).json({ message: 'Cannot clone a private itinerary you do not own.' });
  }

  const clone = await Itinerary.create({
    ownerId: req.user.sub,
    destinationId: original.destinationId,
    title: `Copy of ${original.title}`,
    image: original.image || '',
    isPublic: false,
    isTemplate: false,
    clonedFrom: original._id,
    days: original.days,
    favoritesCount: 0,
  });

  return res.status(201).json({ data: clone });
};

// ── POST /api/itineraries/:id/favorite ────────────────────────────────────
export const toggleFavorite = async (req, res) => {
  const itineraryId = req.params.id;
  const userId = req.user.sub;
  if (!isValidId(itineraryId)) return res.status(404).json({ message: 'Itinerary not found.' });

  const itinerary = await Itinerary.findById(itineraryId);
  if (!itinerary) return res.status(404).json({ message: 'Itinerary not found.' });

  // Private itineraries that aren't yours cannot be favorited.
  if (!itinerary.isPublic && !isOwner(itinerary, userId)) {
    return res.status(403).json({ message: 'Cannot favorite a private itinerary.' });
  }

  const removed = await Favorite.findOneAndDelete({ userId, itineraryId });
  if (removed) {
    const updated = await Itinerary.findByIdAndUpdate(
      itineraryId,
      { $inc: { favoritesCount: -1 } },
      { new: true }
    ).select('favoritesCount');
    return res.status(200).json({
      favorited: false,
      isFavorited: false,
      favoritesCount: Math.max(0, updated.favoritesCount),
    });
  }

  // Create Favorite first so a duplicate-key race never double-increments favoritesCount.
  try {
    await Favorite.create({ userId, itineraryId });
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ message: 'Already favorited.' });
    }
    throw err;
  }

  const updated = await Itinerary.findByIdAndUpdate(
    itineraryId,
    { $inc: { favoritesCount: 1 } },
    { new: true }
  ).select('favoritesCount');
  return res.status(200).json({
    favorited: true,
    isFavorited: true,
    favoritesCount: updated.favoritesCount,
  });
};

// ── GET /api/itineraries/favorites ────────────────────────────────────────
export const getMyFavorites = async (req, res) => {
  const favorites = await Favorite.find({ userId: req.user.sub })
    .populate({
      path: 'itineraryId',
      select: 'title image isPublic isTemplate favoritesCount ownerId destinationId createdAt',
      populate: [
        { path: 'ownerId', select: 'name avatarUrl' },
        { path: 'destinationId', select: 'name country images' },
      ],
    })
    .sort({ createdAt: -1 });

  // Filter out any orphaned favorites where the itinerary was deleted.
  const data = favorites
    .filter((f) => f.itineraryId != null)
    .map((f) => f.itineraryId);

  return res.status(200).json({ data });
};
