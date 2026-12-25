import { Router } from 'express';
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
import validate from '../middleware/validate.js';
import { createItineraryRules, updateItineraryRules } from '../middleware/validators.js';

const router = Router();

// Static sub-paths must be registered before wildcard (/:id).
router.post('/', authMiddleware, createItineraryRules, validate, createItinerary);
router.get('/all', authMiddleware, adminMiddleware, getAllItineraries);
router.get('/mine', authMiddleware, getMyItineraries);
router.get('/following', authMiddleware, getMyFollowing);
router.get('/cloned', authMiddleware, getMyCloned);
router.get('/favorites', authMiddleware, getMyFavorites);
router.get('/destination/:destinationId', optionalAuth, getPublicItinerariesByDestination);
router.get('/:id', optionalAuth, getItineraryById);
router.put('/:id', authMiddleware, updateItineraryRules, validate, updateItinerary);
router.delete('/:id', authMiddleware, deleteItinerary);
router.post('/:id/clone', authMiddleware, cloneItinerary);
router.post('/:id/follow', authMiddleware, toggleFollow);
router.post('/:id/favorite', authMiddleware, toggleFavorite);

export default router;
