import { validationResult } from 'express-validator';
import mongoose from 'mongoose';
import Itinerary from '../models/Itinerary.js';
import Favorite from '../models/Favorite.js';
import User from '../models/User.js';

const sendValidation = (res, errors) =>
  res.status(422).json({ message: 'Validation failed', errors: errors.array() });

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

const isBeforeToday = (dateStr) => {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  d.setHours(0, 0, 0, 0);
  return d < today;
};

// ── POST /api/itineraries ──────────────────────────────────────────────────
export const createItinerary = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidation(res, errors);

  const { title, image, destinationId, startDate, endDate, preferences, days, isPublic } = req.body;
  if (isBeforeToday(startDate)) {
    return res.status(422).json({ message: 'Trip start date cannot be before today.' });
  }
  if (startDate && endDate && new Date(endDate) < new Date(startDate)) {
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
  const itinerary = await Itinerary.findById(req.params.id)
    .populate('ownerId', 'name avatarUrl')
    .populate('destinationId', 'name country images');

  if (!itinerary) return res.status(404).json({ message: 'Itinerary not found.' });

  if (!itinerary.isPublic) {
    if (!req.user?.sub) return res.status(401).json({ message: 'Login required to view private itineraries.' });
    if (!isOwner(itinerary, req.user.sub)) return res.status(403).json({ message: 'This itinerary is private.' });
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
  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(20, parseInt(req.query.limit, 10) || 10);

  const [data, total] = await Promise.all([
    Itinerary.find({ destinationId, isPublic: true })
      .select('title image ownerId favoritesCount isTemplate clonedFrom createdAt')
      .populate('ownerId', 'name avatarUrl')
      .sort({ favoritesCount: -1, createdAt: -1 })
      .skip((page - 1) * limit)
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
  if (!errors.isEmpty()) return sendValidation(res, errors);

  const itinerary = await Itinerary.findById(req.params.id);
  if (!itinerary) return res.status(404).json({ message: 'Itinerary not found.' });
  const admin = await isAdminUser(req.user.sub);
  if (!isOwner(itinerary, req.user.sub) && !admin)
    return res.status(403).json({ message: 'Permission denied' });

  const { title, image, destinationId, startDate, endDate, preferences, days, isPublic } = req.body;
  if (startDate !== undefined && isBeforeToday(startDate)) {
    return res.status(422).json({ message: 'Trip start date cannot be before today.' });
  }
  const effectiveStart = startDate !== undefined ? startDate : itinerary.startDate;
  const effectiveEnd = endDate !== undefined ? endDate : itinerary.endDate;
  if (effectiveStart && effectiveEnd && new Date(effectiveEnd) < new Date(effectiveStart)) {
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

  const itinerary = await Itinerary.findById(itineraryId);
  if (!itinerary) return res.status(404).json({ message: 'Itinerary not found.' });

  // Private itineraries that aren't yours cannot be favorited.
  if (!itinerary.isPublic && !isOwner(itinerary, userId)) {
    return res.status(403).json({ message: 'Cannot favorite a private itinerary.' });
  }

  const existing = await Favorite.findOne({ userId, itineraryId });

  if (existing) {
    // Un-favorite: remove doc and decrement counter atomically.
    await Promise.all([
      existing.deleteOne(),
      Itinerary.updateOne({ _id: itineraryId }, { $inc: { favoritesCount: -1 } }),
    ]);
    const updated = await Itinerary.findById(itineraryId).select('favoritesCount');
    return res.status(200).json({
      favorited: false,
      isFavorited: false,
      favoritesCount: updated.favoritesCount,
    });
  }

  // Favorite: insert doc and increment counter atomically.
  // The compound unique index guards against a concurrent duplicate — catch it gracefully.
  try {
    await Promise.all([
      Favorite.create({ userId, itineraryId }),
      Itinerary.updateOne({ _id: itineraryId }, { $inc: { favoritesCount: 1 } }),
    ]);
  } catch (err) {
    if (err.code === 11000) {
      // Race condition: already favorited between the findOne check and the create.
      return res.status(409).json({ message: 'Already favorited.' });
    }
    throw err;
  }

  const updated = await Itinerary.findById(itineraryId).select('favoritesCount');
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
