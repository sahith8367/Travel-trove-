import { validationResult } from 'express-validator';
import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Itinerary from '../models/Itinerary.js';
import Place from '../models/Place.js';
import User from '../models/User.js';

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ── Target existence validators ────────────────────────────────────────────
// Returns true if the target exists and matches the expected type.
const verifyTarget = async (targetType, targetId) => {
  switch (targetType) {
    case 'destination': return Destination.exists({ _id: targetId });
    case 'package':     return Package.exists({ _id: targetId });
    case 'itinerary':   return Itinerary.exists({ _id: targetId });
    case 'hotel':       return Place.exists({ _id: targetId, type: 'hotel' });
    case 'restaurant':  return Place.exists({ _id: targetId, type: 'restaurant' });
    default: return false;
  }
};

// ── POST /api/reviews ──────────────────────────────────────────────────────
// Upsert: if user has already reviewed this target, update it in place.
export const createReview = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ message: 'Validation failed', errors: errors.array() });

  const { targetType, targetId, rating, text, location, activity, images } = req.body;

  const targetExists = await verifyTarget(targetType, targetId);
  if (!targetExists) {
    return res.status(404).json({ message: `No ${targetType} found with that ID.` });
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
  if (location) filter.location = new RegExp(escapeRegex(location.trim()), 'i');
  if (activity) filter.activity = new RegExp(escapeRegex(activity.trim()), 'i');

  const reviews = await Review.find(filter)
    .populate('userId', 'name email avatarUrl')
    .select('-helpfulVoters')
    .sort({ createdAt: -1 })
    .limit(200);

  return res.status(200).json({ data: reviews, totalReviews: reviews.length });
};

// ── GET /api/reviews ───────────────────────────────────────────────────────
export const getReviewsByTarget = async (req, res) => {
  const { targetType, targetId, location, activity, page = '1', limit = '20' } = req.query;
  if (!targetType || !targetId) {
    return res.status(400).json({ message: 'targetType and targetId are required.' });
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, parseInt(limit, 10) || 20);
  const filter = { targetType, targetId };
  if (location?.trim()) filter.location = new RegExp(escapeRegex(location.trim()), 'i');
  if (activity?.trim()) filter.activity = new RegExp(escapeRegex(activity.trim()), 'i');

  const aggMatch = { ...filter, targetId: new mongoose.Types.ObjectId(targetId) };

  const [reviews, total, aggResult] = await Promise.all([
    Review.find(filter)
      .populate('userId', 'name avatarUrl')
      .select('-helpfulVoters')   // don't leak the voter list to clients
      .sort({ helpfulVotes: -1, createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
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
    pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
  });
};

// ── POST /api/reviews/:id/helpful ─────────────────────────────────────────
export const markHelpful = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) return res.status(404).json({ message: 'Review not found.' });

  const userId = req.user.sub;
  const alreadyVoted = review.helpfulVoters.some((v) => v.toString() === userId);

  if (alreadyVoted) {
    return res.status(409).json({ message: 'You have already marked this review as helpful.' });
  }

  review.helpfulVoters.push(userId);
  review.helpfulVotes = review.helpfulVoters.length;
  await review.save();

  return res.status(200).json({ helpfulVotes: review.helpfulVotes });
};

// ── DELETE /api/reviews/:id ────────────────────────────────────────────────
export const deleteReview = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) return res.status(404).json({ message: 'Review not found.' });

  const user = await User.findById(req.user.sub).select('role');
  if (review.userId.toString() !== req.user.sub && user?.role !== 'admin') {
    return res.status(403).json({ message: 'Permission denied' });
  }

  await review.deleteOne();
  return res.status(200).json({ message: 'Review deleted.' });
};
