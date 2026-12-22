import { validationResult } from 'express-validator';
import Place from '../models/Place.js';
import Destination from '../models/Destination.js';

// ── GET /api/places/destination/:destinationId ─────────────────────────────
export const getPlacesByDestination = async (req, res) => {
  const { destinationId } = req.params;
  const { type, minRating, minPriceRange, maxPriceRange, page = '1', limit = '20' } = req.query;

  const destExists = await Destination.exists({ _id: destinationId });
  if (!destExists) return res.status(404).json({ message: 'Destination not found.' });

  const filter = { destinationId };

  if (type) {
    if (!['hotel', 'restaurant', 'activity'].includes(type)) {
      return res.status(400).json({ message: 'type must be "hotel", "restaurant", or "activity".' });
    }
    filter.type = type;
  }

  if (minRating) filter.rating = { $gte: Number(minRating) };

  // priceRange is a string like '$', '$$', '$$$', '$$$$'.
  // Treat its length as a numeric proxy for filtering.
  const priceOrder = ['$', '$$', '$$$', '$$$$'];
  if (minPriceRange || maxPriceRange) {
    const candidates = priceOrder.filter((p) => {
      const n = p.length;
      const min = minPriceRange ? priceOrder.indexOf(minPriceRange) + 1 : 1;
      const max = maxPriceRange ? priceOrder.indexOf(maxPriceRange) + 1 : 4;
      return n >= min && n <= max;
    });
    filter.priceRange = { $in: candidates };
  }

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(50, parseInt(limit, 10) || 20);

  const [data, total] = await Promise.all([
    Place.find(filter)
      .sort({ rating: -1, name: 1 })
      .skip((pageNum - 1) * limitNum)
      .limit(limitNum),
    Place.countDocuments(filter),
  ]);

  return res.status(200).json({
    data,
    pagination: { total, page: pageNum, limit: limitNum, totalPages: Math.ceil(total / limitNum) },
  });
};

// ── GET /api/places/:id ────────────────────────────────────────────────────
export const getPlaceById = async (req, res) => {
  const place = await Place.findById(req.params.id).populate('destinationId', 'name country');
  if (!place) return res.status(404).json({ message: 'Place not found.' });
  return res.status(200).json({ data: place });
};

// ── POST /api/places ───────────────────────────────────────────────────────
export const createPlace = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ message: 'Validation failed', errors: errors.array() });

  const destExists = await Destination.exists({ _id: req.body.destinationId });
  if (!destExists) return res.status(404).json({ message: 'Destination not found.' });

  const place = await Place.create(req.body);
  return res.status(201).json({ data: place });
};

// ── PUT /api/places/:id ────────────────────────────────────────────────────
export const updatePlace = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(422).json({ message: 'Validation failed', errors: errors.array() });

  const place = await Place.findByIdAndUpdate(
    req.params.id,
    { $set: req.body },
    { new: true, runValidators: true }
  );
  if (!place) return res.status(404).json({ message: 'Place not found.' });
  return res.status(200).json({ data: place });
};

// ── DELETE /api/places/:id ─────────────────────────────────────────────────
export const deletePlace = async (req, res) => {
  const place = await Place.findByIdAndDelete(req.params.id);
  if (!place) return res.status(404).json({ message: 'Place not found.' });
  return res.status(200).json({ message: 'Place deleted.' });
};
