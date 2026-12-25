import { Router } from 'express';
import {
  getDestinations,
  getDestinationById,
  getMyFavoriteGuides,
  toggleFavoriteGuide,
  createDestination,
  updateDestination,
  deleteDestination,
} from '../controllers/destinationController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import adminMiddleware from '../middleware/adminMiddleware.js';
import optionalAuth from '../middleware/optionalAuth.js';
import validate from '../middleware/validate.js';
import { createDestinationRules, updateDestinationRules } from '../middleware/validators.js';

const router = Router();

router.get('/', getDestinations);
router.get('/favorites', authMiddleware, getMyFavoriteGuides);
router.get('/:id', optionalAuth, getDestinationById);
router.post('/:id/favorite', authMiddleware, toggleFavoriteGuide);
router.post('/', authMiddleware, adminMiddleware, createDestinationRules, validate, createDestination);
router.put('/:id', authMiddleware, adminMiddleware, updateDestinationRules, validate, updateDestination);
router.delete('/:id', authMiddleware, adminMiddleware, deleteDestination);

export default router;
