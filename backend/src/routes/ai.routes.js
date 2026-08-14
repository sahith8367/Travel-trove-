import { Router } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import authMiddleware from '../middleware/authMiddleware.js';
import { aiRateLimiter } from '../middleware/aiRateLimiter.js';
import {
  generateItineraryEndpoint,
  chatAssistantEndpoint,
  summarizeReviewsEndpoint,
} from '../controllers/aiController.js';

const router = Router();
const generateItineraryLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    message: 'AI rate limit reached. You have 10 AI requests per hour. Try again later.',
    limit: 10,
    retryAfterMinutes: 60,
  },
  keyGenerator: (req) => req.user?.sub || ipKeyGenerator(req),
});

// All AI routes require authentication + per-user rate limiting.
router.use(authMiddleware, aiRateLimiter);

router.post('/generate-itinerary', generateItineraryLimiter, generateItineraryEndpoint);
router.post('/chat',               chatAssistantEndpoint);
router.post('/summarize-reviews',  summarizeReviewsEndpoint);

export default router;
