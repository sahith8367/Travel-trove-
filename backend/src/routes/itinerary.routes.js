import { Router } from 'express';
import { body } from 'express-validator';
import {
  createItinerary,
  getAllItineraries,
  getItineraryById,
  getMyItineraries,
  getMyFollowing,
  getMyCloned,
  getPublicItinerariesByDestination,
  updateItinerary,
  deleteItinerary,
  cloneItinerary,
  toggleFollow,
  toggleFavorite,
  getMyFavorites,
} from '../controllers/itineraryController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import adminMiddleware from '../middleware/adminMiddleware.js';
import optionalAuth from '../middleware/optionalAuth.js';

const router = Router();

// ── Validation ─────────────────────────────────────────────────────────────

const isValidImageRef = (value) => {
  if (!value) return true;
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (v.includes('..')) return false;
  return v.startsWith('/assets/') || /^https?:\/\/.+/i.test(v);
};

const createRules = [
  body('title').trim().notEmpty().withMessage('Title is required.'),
  body('image').optional({ values: 'falsy' }).custom(isValidImageRef).withMessage('image must be a local /assets/ path or valid http(s) URL.'),
  body('destinationId').optional({ nullable: true }).isMongoId().withMessage('Invalid destinationId.'),
  body('days').optional().isArray().withMessage('days must be an array.'),
  body('days.*.dayNumber').optional().isInt({ min: 1 }).withMessage('dayNumber must be a positive integer.'),
  body('days.*.activities').optional().isArray().withMessage('activities must be an array.'),
];

const updateRules = [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty.'),
  body('image').optional({ values: 'falsy' }).custom(isValidImageRef).withMessage('image must be a local /assets/ path or valid http(s) URL.'),
  body('days').optional().isArray().withMessage('days must be an array.'),
  body('days.*.dayNumber').optional().isInt({ min: 1 }).withMessage('dayNumber must be a positive integer.'),
  body('days.*.activities').optional().isArray().withMessage('activities must be an array.'),
];

// ── Routes ─────────────────────────────────────────────────────────────────
// IMPORTANT: static sub-paths (/mine, /favorites, /destination/:id) must be
// registered BEFORE the wildcard (/:id) so Express resolves them first.

router.post('/', authMiddleware, createRules, createItinerary);
router.get('/all', authMiddleware, adminMiddleware, getAllItineraries);
router.get('/mine', authMiddleware, getMyItineraries);
router.get('/following', authMiddleware, getMyFollowing);
router.get('/cloned', authMiddleware, getMyCloned);
router.get('/favorites', authMiddleware, getMyFavorites);
router.get('/destination/:destinationId', optionalAuth, getPublicItinerariesByDestination);
router.get('/:id', optionalAuth, getItineraryById);
router.put('/:id', authMiddleware, updateRules, updateItinerary);
router.delete('/:id', authMiddleware, deleteItinerary);
router.post('/:id/clone', authMiddleware, cloneItinerary);
router.post('/:id/follow', authMiddleware, toggleFollow);
router.post('/:id/favorite', authMiddleware, toggleFavorite);

export default router;
