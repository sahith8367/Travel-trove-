import { Router } from 'express';
import {
  createReview,
  canReviewTarget,
  getAllReviews,
  getReviewsByTarget,
  markHelpful,
  deleteReview,
} from '../controllers/reviewController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import adminMiddleware from '../middleware/adminMiddleware.js';
import optionalAuth from '../middleware/optionalAuth.js';
import validate from '../middleware/validate.js';
import { reviewRules } from '../middleware/validators.js';

const router = Router();

router.post('/', authMiddleware, reviewRules, validate, createReview);
router.get('/can-review', optionalAuth, canReviewTarget);
router.get('/all', authMiddleware, adminMiddleware, getAllReviews);
router.get('/', getReviewsByTarget);
router.post('/:id/helpful', authMiddleware, markHelpful);
router.delete('/:id', authMiddleware, deleteReview);

export default router;
