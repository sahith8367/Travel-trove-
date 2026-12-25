import { Router } from 'express';
import {
  getPlacesByDestination,
  getPlaceById,
  createPlace,
  updatePlace,
  deletePlace,
} from '../controllers/placeController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import adminMiddleware from '../middleware/adminMiddleware.js';
import validate from '../middleware/validate.js';
import { createPlaceRules, updatePlaceRules } from '../middleware/validators.js';

const router = Router();

// Static sub-path before wildcard.
router.get('/destination/:destinationId', getPlacesByDestination);
router.get('/:id', getPlaceById);
router.post('/', authMiddleware, adminMiddleware, createPlaceRules, validate, createPlace);
router.put('/:id', authMiddleware, adminMiddleware, updatePlaceRules, validate, updatePlace);
router.delete('/:id', authMiddleware, adminMiddleware, deletePlace);

export default router;
