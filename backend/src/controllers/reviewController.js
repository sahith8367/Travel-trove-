import { validationResult } from 'express-validator';
import mongoose from 'mongoose';
import Review from '../models/Review.js';
import Destination from '../models/Destination.js';
import Package from '../models/Package.js';
import Itinerary from '../models/Itinerary.js';
import Place from '../models/Place.js';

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

  const { targetType, targetId, rating, text, images } = req.body;

  const targetExists = await verifyTarget(targetType, targetId);
  if (!targetExists) {
    return res.status(404).json({ message: `No ${targetType} found with that ID.` });
  }

  const existing = await Review.findOne({ userId: req.user.sub, targetType, targetId });

  if (existing) {
    // Update — preserve helpfulVotes/helpfulVoters, only change review content.
    existing.rating = rating;
    if (text !== undefined) existing.text = text;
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
    images: images || [],
  });
  return res.status(201).json({ data: review, updated: false });
};

// ── GET /api/reviews ───────────────────────────────────────────────────────
export const getReviewsByTarget = async (req, res) => {
  const { targetType, targetId, page = '1', limit = '20' } = req.query;
  if (!targetType || !targetId) {
    return res.status(400).json({ message: 'targetType and targetId are required.' });
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, parseInt(limit, 10) || 20);
  const filter = { targetType, targetId };

  const [reviews, total, aggResult] = await Promise.all([
    Review.find(filter)
      .populate('userId', 'name avatarUrl')
      .select('-helpfulVoters')   // don't leak the voter list to clients
      .sort({ helpfulVotes: -1, createdAt: -1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Review.countDocuments(filter),
    Review.aggregate([
      { $match: { targetType, targetId: new mongoose.Types.ObjectId(targetId) } },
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

  if (review.userId.toString() !== req.user.sub) {
    return res.status(403).json({ message: 'Not authorized to delete this review.' });
  }

  await review.deleteOne();
  return res.status(200).json({ message: 'Review deleted.' });
};
