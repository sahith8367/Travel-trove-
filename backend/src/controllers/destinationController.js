import { validationResult } from 'express-validator';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Itinerary from '../models/Itinerary.js';
import FavoriteGuide from '../models/FavoriteGuide.js';
import {
  escapeRegex,
  isValidId,
  parsePagination,
  pickFields,
  sendValidationError,
} from '../utils/helpers.js';

const DESTINATION_FIELDS = [
  'name',
  'country',
  'description',
  'history',
  'culture',
  'attractions',
  'activities',
  'images',
  'tags',
  'bestSeasons',
  'avgBudgetPerDay',
  'location',
];

// ── GET /api/destinations ──────────────────────────────────────────────────
export const getDestinations = async (req, res) => {
  const { search, country, minBudget, maxBudget, season, tags } = req.query;

  const filter = {};

  if (search) {
    filter.$text = { $search: search };
  }
  if (country?.trim()) {
    filter.country = { $regex: escapeRegex(country.trim()), $options: 'i' };
  }

  const budgetFilter = {};
  if (minBudget !== undefined && minBudget !== '') {
    const min = Number(minBudget);
    if (!Number.isFinite(min)) return res.status(400).json({ message: 'minBudget must be a number.' });
    budgetFilter.$gte = min;
  }
  if (maxBudget !== undefined && maxBudget !== '') {
    const max = Number(maxBudget);
    if (!Number.isFinite(max)) return res.status(400).json({ message: 'maxBudget must be a number.' });
    budgetFilter.$lte = max;
  }
  if (Object.keys(budgetFilter).length) {
    filter.avgBudgetPerDay = budgetFilter;
  }

  if (season?.trim()) {
    filter.bestSeasons = { $in: [new RegExp(escapeRegex(season.trim()), 'i')] };
  }
  if (tags) {
    const tagList = tags.split(',').map((t) => t.trim()).filter(Boolean);
    if (tagList.length) filter.tags = { $in: tagList };
  }

  const { page, limit, skip } = parsePagination(req.query, 12, 50);

  // When doing a text search, also project the relevance score so the most
  // relevant results sort first. Without search, sort by name.
  const projection = search ? { score: { $meta: 'textScore' } } : {};
  const sort = search ? { score: { $meta: 'textScore' } } : { name: 1 };

  let [destinations, total] = await Promise.all([
    Destination.find(filter, projection).sort(sort).skip(skip).limit(limit),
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
      Destination.find(fallbackFilter).sort({ name: 1 }).skip(skip).limit(limit),
      Destination.countDocuments(fallbackFilter),
    ]);
  }

  return res.status(200).json({
    data: destinations,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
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
  if (!isValidId(id)) {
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
  if (!isValidId(id)) {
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

  const destination = await Destination.create(pickFields(req.body, DESTINATION_FIELDS));
  return res.status(201).json({ data: destination });
};

// ── PUT /api/destinations/:id ──────────────────────────────────────────────
export const updateDestination = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Destination not found.' });

  const destination = await Destination.findByIdAndUpdate(
    req.params.id,
    { $set: pickFields(req.body, DESTINATION_FIELDS) },
    { new: true, runValidators: true }
  );
  if (!destination) return res.status(404).json({ message: 'Destination not found.' });
  return res.status(200).json({ data: destination });
};

// ── DELETE /api/destinations/:id ───────────────────────────────────────────
export const deleteDestination = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Destination not found.' });

  const destination = await Destination.findByIdAndDelete(req.params.id);
  if (!destination) return res.status(404).json({ message: 'Destination not found.' });
  return res.status(200).json({ message: 'Destination deleted.' });
};
