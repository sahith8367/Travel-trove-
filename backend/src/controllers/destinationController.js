import { validationResult } from 'express-validator';
import mongoose from 'mongoose';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Itinerary from '../models/Itinerary.js';
import FavoriteGuide from '../models/FavoriteGuide.js';

const sendValidationError = (res, errors) =>
  res.status(422).json({ message: 'Validation failed', errors: errors.array() });

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ── GET /api/destinations ──────────────────────────────────────────────────
export const getDestinations = async (req, res) => {
  const {
    search,
    country,
    minBudget,
    maxBudget,
    season,
    tags,
    page = '1',
    limit = '12',
  } = req.query;

  const filter = {};

  if (search) {
    filter.$text = { $search: search };
  }
  if (country) {
    filter.country = { $regex: country, $options: 'i' };
  }
  if (minBudget || maxBudget) {
    filter.avgBudgetPerDay = {};
    if (minBudget) filter.avgBudgetPerDay.$gte = Number(minBudget);
    if (maxBudget) filter.avgBudgetPerDay.$lte = Number(maxBudget);
  }
  if (season) {
    filter.bestSeasons = { $in: [new RegExp(season, 'i')] };
  }
  if (tags) {
    const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean);
    if (tagList.length) filter.tags = { $in: tagList };
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10) || 12));
  const skip = (pageNum - 1) * limitNum;

  // When doing a text search, also project the relevance score so the most
  // relevant results sort first. Without search, sort by name.
  const projection = search ? { score: { $meta: 'textScore' } } : {};
  const sort = search ? { score: { $meta: 'textScore' } } : { name: 1 };

  let [destinations, total] = await Promise.all([
    Destination.find(filter, projection).sort(sort).skip(skip).limit(limitNum),
    Destination.countDocuments(filter),
  ]);

  // Partial-match fallback so queries like "beach" match "beaches" or "jap" match "Japan".
  if (search && total === 0) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    const fallbackFilter = { ...filter };
    delete fallbackFilter.$text;
    fallbackFilter.$or = [
      { name: regex },
      { country: regex },
      { description: regex },
      { tags: regex },
      { activities: regex },
      { attractions: regex },
    ];
    [destinations, total] = await Promise.all([
      Destination.find(fallbackFilter).sort({ name: 1 }).skip(skip).limit(limitNum),
      Destination.countDocuments(fallbackFilter),
    ]);
  }

  return res.status(200).json({
    data: destinations,
    pagination: {
      total,
      page: pageNum,
      limit: limitNum,
      totalPages: Math.ceil(total / limitNum),
    },
  });
};

// ── GET /api/destinations/favorites ────────────────────────────────────────
export const getMyFavoriteGuides = async (req, res) => {
  const favs = await FavoriteGuide.find({ userId: req.user.sub })
    .populate('destinationId')
    .sort({ createdAt: -1 });
  const data = favs.filter((f) => f.destinationId != null).map((f) => f.destinationId);
  return res.status(200).json({ data });
};

// ── POST /api/destinations/:id/favorite ────────────────────────────────────
export const toggleFavoriteGuide = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: 'This guide is unavailable.' });
  }
  const dest = await Destination.exists({ _id: id });
  if (!dest) return res.status(404).json({ message: 'This guide is unavailable.' });

  const existing = await FavoriteGuide.findOne({ userId: req.user.sub, destinationId: id });
  if (existing) {
    await existing.deleteOne();
    return res.status(200).json({ favorited: false, message: 'Removed from favourite guides.' });
  }
  await FavoriteGuide.create({ userId: req.user.sub, destinationId: id });
  return res.status(200).json({ favorited: true, message: 'Saved to favourite guides.' });
};

// ── GET /api/destinations/:id ──────────────────────────────────────────────
export const getDestinationById = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: 'This guide is unavailable.' });
  }

  const destination = await Destination.findById(id);
  if (!destination) return res.status(404).json({ message: 'This guide is unavailable.' });

  const [packages, publicItineraries] = await Promise.all([
    Package.find({ destinationId: id }).select('-__v'),
    Itinerary.find({ destinationId: id, isPublic: true })
      .select('title image isTemplate favoritesCount ownerId createdAt')
      .populate('ownerId', 'name avatarUrl')
      .limit(20),
  ]);

  return res.status(200).json({
    data: { ...destination.toObject(), packages, publicItineraries },
  });
};

// ── POST /api/destinations ─────────────────────────────────────────────────
export const createDestination = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);

  const destination = await Destination.create(req.body);
  return res.status(201).json({ data: destination });
};

// ── PUT /api/destinations/:id ──────────────────────────────────────────────
export const updateDestination = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);

  const destination = await Destination.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!destination) return res.status(404).json({ message: 'Destination not found.' });
  return res.status(200).json({ data: destination });
};

// ── DELETE /api/destinations/:id ───────────────────────────────────────────
export const deleteDestination = async (req, res) => {
  const destination = await Destination.findByIdAndDelete(req.params.id);
  if (!destination) return res.status(404).json({ message: 'Destination not found.' });
  return res.status(200).json({ message: 'Destination deleted.' });
};
