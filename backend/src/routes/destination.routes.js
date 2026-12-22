import { Router } from 'express';
import { body } from 'express-validator';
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

const router = Router();

const destRules = [
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('avgBudgetPerDay')
    .optional()
    .isNumeric()
    .withMessage('avgBudgetPerDay must be a number.'),
  body('location.lat')
    .optional()
    .isFloat({ min: -90, max: 90 })
    .withMessage('lat must be between -90 and 90.'),
  body('location.lng')
    .optional()
    .isFloat({ min: -180, max: 180 })
    .withMessage('lng must be between -180 and 180.'),
  body('tags').optional().isArray().withMessage('tags must be an array.'),
  body('bestSeasons').optional().isArray().withMessage('bestSeasons must be an array.'),
  body('images').optional().isArray().withMessage('images must be an array.'),
  body('attractions').optional().isArray().withMessage('attractions must be an array.'),
  body('activities').optional().isArray().withMessage('activities must be an array.'),
  body('history').optional().isString(),
  body('culture').optional().isString(),
];

const updateRules = destRules.map((rule) =>
  // On update, name is not required — override the notEmpty check.
  rule.builder?.fields?.includes('name')
    ? body('name').optional().trim().notEmpty().withMessage('Name cannot be empty.')
    : rule
);

router.get('/', getDestinations);
router.get('/favorites', authMiddleware, getMyFavoriteGuides);
router.get('/:id', getDestinationById);
router.post('/:id/favorite', authMiddleware, toggleFavoriteGuide);
router.post('/', authMiddleware, adminMiddleware, destRules, createDestination);
router.put('/:id', authMiddleware, adminMiddleware, updateRules, updateDestination);
router.delete('/:id', authMiddleware, adminMiddleware, deleteDestination);

export default router;
