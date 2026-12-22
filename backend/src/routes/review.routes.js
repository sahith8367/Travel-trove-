import { Router } from 'express';
import { body } from 'express-validator';
import {
  createReview,
  getAllReviews,
  getReviewsByTarget,
  markHelpful,
  deleteReview,
} from '../controllers/reviewController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import adminMiddleware from '../middleware/adminMiddleware.js';

const router = Router();

const reviewRules = [
  body('targetType')
    .isIn(['destination', 'package', 'itinerary', 'hotel', 'restaurant'])
    .withMessage('Invalid targetType.'),
  body('targetId').notEmpty().isMongoId().withMessage('A valid targetId is required.'),
  body('rating')
    .isInt({ min: 1, max: 5 })
    .withMessage('rating must be an integer between 1 and 5.'),
  body('text').optional().isString(),
  body('location').optional().isString(),
  body('activity').optional().isString(),
  body('images').optional().isArray(),
];

router.post('/', authMiddleware, reviewRules, createReview);
router.get('/all', authMiddleware, adminMiddleware, getAllReviews);
router.get('/', getReviewsByTarget);
router.post('/:id/helpful', authMiddleware, markHelpful);
router.delete('/:id', authMiddleware, deleteReview);

export default router;
