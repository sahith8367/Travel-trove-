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

const router = Router();

const placeRules = [
  body('destinationId').notEmpty().isMongoId().withMessage('A valid destinationId is required.'),
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('type').isIn(['hotel', 'restaurant']).withMessage('type must be "hotel" or "restaurant".'),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('rating must be 0–5.'),
  body('priceRange').optional().isIn(['$', '$$', '$$$', '$$$$']).withMessage('priceRange must be $, $$, $$$, or $$$$.'),
  body('location.lat').optional().isFloat({ min: -90, max: 90 }),
  body('location.lng').optional().isFloat({ min: -180, max: 180 }),
];

const updateRules = placeRules
  .map((r) => (r.builder?.fields?.includes?.('destinationId') || r.builder?.fields?.includes?.('name') || r.builder?.fields?.includes?.('type')
    ? r.optional()
    : r));

// Static sub-path before wildcard.
router.get('/destination/:destinationId', getPlacesByDestination);
router.get('/:id', getPlaceById);
router.post('/', authMiddleware, placeRules, createPlace);
router.put('/:id', authMiddleware, updateRules, updatePlace);
router.delete('/:id', authMiddleware, deletePlace);

export default router;
