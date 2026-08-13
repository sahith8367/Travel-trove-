import { Router } from 'express';
import { body } from 'express-validator';
import {
  createItinerary,
  getItineraryById,
  getMyItineraries,
  getPublicItinerariesByDestination,
  updateItinerary,
  deleteItinerary,
  cloneItinerary,
  toggleFavorite,
  getMyFavorites,
} from '../controllers/itineraryController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import optionalAuth from '../middleware/optionalAuth.js';

const router = Router();

// ── Validation ─────────────────────────────────────────────────────────────

const createRules = [
  body('title').trim().notEmpty().withMessage('Title is required.'),
  body('destinationId').optional({ nullable: true }).isMongoId().withMessage('Invalid destinationId.'),
  body('isPublic').optional().isBoolean().withMessage('isPublic must be a boolean.'),
  body('days').optional().isArray().withMessage('days must be an array.'),
  body('days.*.dayNumber').optional().isInt({ min: 1 }).withMessage('dayNumber must be a positive integer.'),
  body('days.*.activities').optional().isArray().withMessage('activities must be an array.'),
];

const updateRules = [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty.'),
  body('isPublic').optional().isBoolean().withMessage('isPublic must be a boolean.'),
  body('days').optional().isArray().withMessage('days must be an array.'),
  body('days.*.dayNumber').optional().isInt({ min: 1 }).withMessage('dayNumber must be a positive integer.'),
  body('days.*.activities').optional().isArray().withMessage('activities must be an array.'),
];

// ── Routes ─────────────────────────────────────────────────────────────────
// IMPORTANT: static sub-paths (/mine, /favorites, /destination/:id) must be
// registered BEFORE the wildcard (/:id) so Express resolves them first.

router.post('/', authMiddleware, createRules, createItinerary);
router.get('/mine', authMiddleware, getMyItineraries);
router.get('/favorites', authMiddleware, getMyFavorites);
router.get('/destination/:destinationId', getPublicItinerariesByDestination);
router.get('/:id', optionalAuth, getItineraryById);
router.put('/:id', authMiddleware, updateRules, updateItinerary);
router.delete('/:id', authMiddleware, deleteItinerary);
router.post('/:id/clone', authMiddleware, cloneItinerary);
router.post('/:id/favorite', authMiddleware, toggleFavorite);

export default router;
