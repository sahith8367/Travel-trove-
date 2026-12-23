import { validationResult } from 'express-validator';
import Place from '../models/Place.js';
import Destination from '../models/Destination.js';
import {
  isValidId,
  parsePagination,
  pickFields,
  sendValidationError,
} from '../utils/helpers.js';

const PLACE_FIELDS = [
  'destinationId',
  'name',
  'type',
  'description',
  'priceRange',
  'rating',
  'location',
  'images',
  'sourceApiId',
];

const PRICE_ORDER = ['$', '$$', '$$$', '$$$$'];

// ── GET /api/places/destination/:destinationId ─────────────────────────────
export const getPlacesByDestination = async (req, res) => {
  const { destinationId } = req.params;
  const { type, minRating, minPriceRange, maxPriceRange } = req.query;

  if (!isValidId(destinationId)) return res.status(404).json({ message: 'Destination not found.' });

  const destExists = await Destination.exists({ _id: destinationId });
  if (!destExists) return res.status(404).json({ message: 'Destination not found.' });

  const filter = { destinationId };

  if (type) {
    if (!['hotel', 'restaurant', 'activity'].includes(type)) {
      return res.status(400).json({ message: 'type must be "hotel", "restaurant", or "activity".' });
    }
    filter.type = type;
  }

  if (minRating !== undefined && minRating !== '') {
    const rating = Number(minRating);
    if (!Number.isFinite(rating)) return res.status(400).json({ message: 'minRating must be a number.' });
    filter.rating = { $gte: rating };
  }

  // priceRange is a string like '$', '$$', '$$$', '$$$$'.
  if (minPriceRange || maxPriceRange) {
    const candidates = PRICE_ORDER.filter((p) => {
      const n = p.length;
      const min = minPriceRange ? PRICE_ORDER.indexOf(minPriceRange) + 1 : 1;
      const max = maxPriceRange ? PRICE_ORDER.indexOf(maxPriceRange) + 1 : 4;
      return n >= min && n <= max;
    });
    filter.priceRange = { $in: candidates };
  }

  const { page, limit, skip } = parsePagination(req.query, 20, 50);

  const [data, total] = await Promise.all([
    Place.find(filter)
      .sort({ rating: -1, name: 1 })
      .skip(skip)
      .limit(limit),
    Place.countDocuments(filter),
  ]);

  return res.status(200).json({
    data,
    pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
  });
};

// ── GET /api/places/:id ────────────────────────────────────────────────────
export const getPlaceById = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Place not found.' });

  const place = await Place.findById(req.params.id).populate('destinationId', 'name country');
  if (!place) return res.status(404).json({ message: 'Place not found.' });
  return res.status(200).json({ data: place });
};

// ── POST /api/places ───────────────────────────────────────────────────────
export const createPlace = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);

  const destExists = await Destination.exists({ _id: req.body.destinationId });
  if (!destExists) return res.status(404).json({ message: 'Destination not found.' });

  const place = await Place.create(pickFields(req.body, PLACE_FIELDS));
  return res.status(201).json({ data: place });
};

// ── PUT /api/places/:id ────────────────────────────────────────────────────
export const updatePlace = async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return sendValidationError(res, errors);
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Place not found.' });

  const updates = pickFields(req.body, PLACE_FIELDS);
  if (updates.destinationId && !(await Destination.exists({ _id: updates.destinationId }))) {
    return res.status(404).json({ message: 'Destination not found.' });
  }

  const place = await Place.findByIdAndUpdate(
    req.params.id,
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );
  if (!place) return res.status(404).json({ message: 'Place not found.' });
  return res.status(200).json({ data: place });
};

// ── DELETE /api/places/:id ─────────────────────────────────────────────────
export const deletePlace = async (req, res) => {
  if (!isValidId(req.params.id)) return res.status(404).json({ message: 'Place not found.' });

  const place = await Place.findByIdAndDelete(req.params.id);
  if (!place) return res.status(404).json({ message: 'Place not found.' });
  return res.status(200).json({ message: 'Place deleted.' });
};
