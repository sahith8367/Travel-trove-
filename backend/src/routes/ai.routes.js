import { Router } from 'express';
import authMiddleware from '../middleware/authMiddleware.js';
import { aiRateLimiter } from '../middleware/aiRateLimiter.js';
import {
  generateItineraryEndpoint,
  chatAssistantEndpoint,
  summarizeReviewsEndpoint,
} from '../controllers/aiController.js';

const router = Router();

// All AI routes require authentication + per-user rate limiting.
router.use(authMiddleware, aiRateLimiter);

router.post('/generate-itinerary', generateItineraryEndpoint);
router.post('/chat',               chatAssistantEndpoint);
router.post('/summarize-reviews',  summarizeReviewsEndpoint);

export default router;
