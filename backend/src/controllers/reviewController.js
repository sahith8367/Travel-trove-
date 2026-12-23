import { validationResult } from 'express-validator';
import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Itinerary from '../models/Itinerary.js';
import Place from '../models/Place.js';
import User from '../models/User.js';
import {
  escapeRegex,
  isValidId,
  parsePagination,
  sendValidationError,
} from '../utils/helpers.js';

// ── Target existence validators ────────────────────────────────────────────
// Returns { exists, forbidden } so callers can't review someone else's private itinerary.
const verifyTarget = async (targetType, targetId, userId) => {
  switch (targetType) {
    case 'destination':
      return { exists: Boolean(await Destination.exists({ _id: targetId })), forbidden: false };
    case 'package':
      return { exists: Boolean(await Package.exists({ _id: targetId })), forbidden: false };
    case 'itinerary': {
      const itin = await Itinerary.findById(targetId).select('isPublic ownerId');
      if (!itin) return { exists: false, forbidden: false };
      if (!itin.isPublic && itin.ownerId.toString() !== userId) {
        return { exists: true, forbidden: true };
      }
      return { exists: true, forbidden: false };
    }
    case 'hotel':
      return { exists: Boolean(await Place.exists({ _id: targetId, type: 'hotel' })), forbidden: false };
    case 'restaurant':
      return { exists: Boolean(await Place.exists({ _id: targetId, type: 'restaurant' })), forbidden: false };
    default:
      return { exists: false, forbidden: false };
  }
};

// ── POST /api/reviews ──────────────────────────────────────────────────────
// Upsert: if user has already reviewed this target, update it in place.
export const createReview = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);

  const { targetType, targetId, rating, text, location, activity, images } = req.body;

  const { exists, forbidden } = await verifyTarget(targetType, targetId, req.user.sub);
  if (!exists) {
    return res.status(404).json({ message: `No ${targetType} found with that ID.` });
  }
  if (forbidden) {
    return res.status(403).json({ message: 'Cannot review a private itinerary you do not own.' });
  }

  const existing = await Review.findOne({ userId: req.user.sub, targetType, targetId });

  if (existing) {
    // Update — preserve helpfulVotes/helpfulVoters, only change review content.
    existing.rating = rating;
    if (text !== undefined) existing.text = text;
    if (location !== undefined) existing.location = location;
    if (activity !== undefined) existing.activity = activity;
    if (images !== undefined) existing.images = images;
    await existing.save();
    return res.status(200).json({ data: existing, updated: true });
  }

  const review = await Review.create({
    userId: req.user.sub,
    targetType,
    targetId,
    rating,
    text,
    location: location || '',
    activity: activity || '',
    images: images || [],
  });
  return res.status(201).json({ data: review, updated: false });
};

// ── GET /api/reviews/all (Admin only) ──────────────────────────────────────
export const getAllReviews = async (req, res) => {
  const { targetType, location, activity } = req.query;
  const filter = {};
  if (targetType) filter.targetType = targetType;
  if (location?.trim()) filter.location = new RegExp(escapeRegex(location.trim()), 'i');
  if (activity?.trim()) filter.activity = new RegExp(escapeRegex(activity.trim()), 'i');

  const [reviews, total, aggResult] = await Promise.all([
    Review.find(filter)
      .populate('userId', 'name email avatarUrl')
      .select('-helpfulVoters')
      .sort({ createdAt: -1 })
      .limit(1000),
    Review.countDocuments(filter),
    Review.aggregate([
      { $match: filter },
      { $group: { _id: null, avg: { $avg: '$rating' } } },
    ]),
  ]);

  const avgRating = aggResult[0] ? Math.round(aggResult[0].avg * 10) / 10 : null;

  return res.status(200).json({ data: reviews, totalReviews: total, avgRating });
};

// ── GET /api/reviews ───────────────────────────────────────────────────────
export const getReviewsByTarget = async (req, res) => {
  const { targetType, targetId, location, activity } = req.query;
  if (!targetType || !targetId) {
    return res.status(400).json({ message: 'targetType and targetId are required.' });
  }
  if (!isValidId(targetId)) {
    return res.status(400).json({ message: 'Invalid targetId.' });
  }

  const { page, limit, skip } = parsePagination(req.query, 20, 50);
  const filter = { targetType, targetId };
  if (location?.trim()) filter.location = new RegExp(escapeRegex(location.trim()), 'i');
  if (activity?.trim()) filter.activity = new RegExp(escapeRegex(activity.trim()), 'i');

  const aggMatch = { ...filter, targetId: new mongoose.Types.ObjectId(targetId) };

  const [reviews, total, aggResult] = await Promise.all([
    Review.find(filter)
      .populate('userId', 'name avatarUrl')
      .select('-helpfulVoters')   // don't leak the voter list to clients
      .sort({ createdAt: -1, _id: -1 })
      .skip(skip)
      .limit(limit),
    Review.countDocuments(filter),
    Review.aggregate([
      { $match: aggMatch },
      { $group: { _id: null, avg: { $avg: '$rating' }, count: { $sum: 1 } } },
    ]),
  ]);

  const avgRating = aggResult[0] ? Math.round(aggResult[0].avg * 10) / 10 : null;

  return res.status(200).json({
    data: reviews,
    avgRating,
    totalReviews: total,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
};

// ── POST /api/reviews/:id/helpful ─────────────────────────────────────────
export const markHelpful = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Review not found.' });

  const userId = req.user.sub;
  const updated = await Review.findOneAndUpdate(
    { _id: req.params.id, helpfulVoters: { $ne: userId } },
    { $addToSet: { helpfulVoters: userId }, $inc: { helpfulVotes: 1 } },
    { new: true }
  ).select('helpfulVotes');

  if (!updated) {
    const exists = await Review.exists({ _id: req.params.id });
    if (!exists) return res.status(404).json({ message: 'Review not found.' });
    return res.status(409).json({ message: 'You have already marked this review as helpful.' });
  }

  return res.status(200).json({ helpfulVotes: updated.helpfulVotes });
};

// ── DELETE /api/reviews/:id ────────────────────────────────────────────────
export const deleteReview = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Review not found.' });

  const review = await Review.findById(req.params.id);
  if (!review) return res.status(404).json({ message: 'Review not found.' });

  const user = await User.findById(req.user.sub).select('role');
  if (review.userId.toString() !== req.user.sub && user?.role !== 'admin') {
    return res.status(403).json({ message: 'Permission denied' });
  }

  await review.deleteOne();
  return res.status(200).json({ message: 'Review deleted.' });
};
