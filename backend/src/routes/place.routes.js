import { Router } from 'express';
import { body } from 'express-validator';
import {
  getPlacesByDestination,
  getPlaceById,
  createPlace,
  updatePlace,
  deletePlace,
} from '../controllers/placeController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import adminMiddleware from '../middleware/adminMiddleware.js';

const router = Router();

const placeRules = [
  body('destinationId').notEmpty().isMongoId().withMessage('A valid destinationId is required.'),
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('type').isIn(['hotel', 'restaurant', 'activity']).withMessage('type must be "hotel", "restaurant", or "activity".'),
  body('description').optional().isString(),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('rating must be 0–5.'),
  body('priceRange').optional().isIn(['$', '$$', '$$$', '$$$$']).withMessage('priceRange must be $, $$, $$$, or $$$$.'),
  body('location.lat').optional().isFloat({ min: -90, max: 90 }),
  body('location.lng').optional().isFloat({ min: -180, max: 180 }),
];

const updatePlaceRules = [
  body('destinationId').optional().isMongoId().withMessage('Invalid destinationId.'),
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty.'),
  body('type').optional().isIn(['hotel', 'restaurant', 'activity']).withMessage('type must be "hotel", "restaurant", or "activity".'),
  body('description').optional().isString(),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('rating must be 0–5.'),
  body('priceRange').optional().isIn(['$', '$$', '$$$', '$$$$']).withMessage('priceRange must be $, $$, $$$, or $$$$.'),
  body('location.lat').optional().isFloat({ min: -90, max: 90 }),
  body('location.lng').optional().isFloat({ min: -180, max: 180 }),
];

// Static sub-path before wildcard.
router.get('/destination/:destinationId', getPlacesByDestination);
router.get('/:id', getPlaceById);
router.post('/', authMiddleware, adminMiddleware, placeRules, createPlace);
router.put('/:id', authMiddleware, adminMiddleware, updatePlaceRules, updatePlace);
router.delete('/:id', authMiddleware, adminMiddleware, deletePlace);

export default router;
