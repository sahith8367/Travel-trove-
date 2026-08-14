import Destination from '../models/Destination.js';
import Review from '../models/Review.js';
import {
  generateItinerary,
  chatAssistant,
  summarizeReviews,
} from '../services/aiService.js';

// In-memory summary cache keyed by `${targetType}:${targetId}:${reviewCount}`.
// Review count is part of the key so the cache auto-invalidates when new reviews arrive.
// TTL guard prevents serving very stale summaries even if review count hasn't changed.
// NOTE: This is process-local. A production setup would use Redis or store the
// summary + review count on the Destination/Place document in MongoDB.
const summaryCache = new Map();
const SUMMARY_TTL  = 24 * 60 * 60 * 1000; // 24 hours

// ── POST /api/ai/generate-itinerary ───────────────────────────────────────
export const generateItineraryEndpoint = async (req, res) => {
  try {
    const { destinationId, days = 3, budget, interests = [] } = req.body;

    if (!destinationId) {
      return res.status(400).json({ message: 'destinationId is required.' });
    }

    const parsedDays = Number(days);
    if (!Number.isInteger(parsedDays) || parsedDays < 1 || parsedDays > 14) {
      return res.status(400).json({ message: 'days must be an integer between 1 and 14.' });
    }

    const parsedBudget = budget === '' || budget === null || budget === undefined
      ? undefined
      : Number(budget);

    if (budget !== undefined && budget !== null && budget !== '' && (!Number.isFinite(parsedBudget) || parsedBudget < 0)) {
      return res.status(400).json({ message: 'budget must be a non-negative number when provided.' });
    }

    const normalizedInterests = Array.isArray(interests)
      ? interests
      : typeof interests === 'string'
        ? interests.split(',').map((value) => value.trim()).filter(Boolean)
        : [];

    const destination = await Destination.findById(destinationId).select('name');
    if (!destination) {
      return res.status(404).json({ message: 'Destination not found.' });
    }

    const result = await generateItinerary(
      destination.name,
      parsedDays,
      parsedBudget,
      normalizedInterests,
    );

    // Return WITHOUT saving — the frontend presents this for user review/editing
    // before they explicitly POST to /api/itineraries to create it.
    return res.status(200).json({
      data: {
        suggestedTitle: `${destination.name} — ${parsedDays} Day Itinerary`,
        destinationId: destination._id,
        destinationName: destination.name,
        days: result.days,
      },
      meta: {
        daysCount: result.days.length,
        activityCount: result.days.reduce((sum, day) => sum + day.activities.length, 0),
        note: 'This itinerary has not been saved yet. POST to /api/itineraries to save it.',
      },
    });
  } catch (error) {
    const message = error?.message || 'AI generation failed, please try again';
    if (message.toLowerCase().includes('gemini') || message.toLowerCase().includes('api key')) {
      return res.status(500).json({ message: 'AI generation failed, please try again' });
    }

    return res.status(500).json({ message: 'AI generation failed, please try again' });
  }
};

// ── POST /api/ai/chat ──────────────────────────────────────────────────────
export const chatAssistantEndpoint = async (req, res) => {
  const { message, conversationHistory = [], destinationId } = req.body;

  if (!message || typeof message !== 'string' || message.trim().length === 0) {
    return res.status(400).json({ message: 'message is required.' });
  }

  let contextData = null;
  if (destinationId) {
    const dest = await Destination.findById(destinationId).select(
      'name country tags bestSeasons avgBudgetPerDay'
    );
    if (dest) {
      contextData = {
        destinationName: dest.name,
        country: dest.country,
        tags: dest.tags,
        bestSeasons: dest.bestSeasons,
        avgBudgetPerDay: dest.avgBudgetPerDay,
      };
    }
  }

  const reply = await chatAssistant(message.trim(), conversationHistory, contextData);
  return res.status(200).json({ data: { reply } });
};

// ── POST /api/ai/summarize-reviews ────────────────────────────────────────
export const summarizeReviewsEndpoint = async (req, res) => {
  const { targetType, targetId } = req.body;

  const validTypes = ['destination', 'package', 'itinerary', 'hotel', 'restaurant'];
  if (!targetType || !validTypes.includes(targetType)) {
    return res.status(400).json({
      message: `targetType must be one of: ${validTypes.join(', ')}.`,
    });
  }
  if (!targetId) {
    return res.status(400).json({ message: 'targetId is required.' });
  }

  // Fetch current reviews to get count and texts.
  const reviews = await Review.find({ targetType, targetId })
    .select('text')
    .lean();

  const reviewTexts = reviews.map((r) => r.text).filter(Boolean);

  if (reviewTexts.length < 3) {
    return res.status(200).json({
      data: null,
      meta: {
        reviewCount: reviewTexts.length,
        message: `Not enough reviews to summarize (need at least 3, have ${reviewTexts.length}).`,
      },
    });
  }

  // Check cache: key includes review count so it auto-busts when count changes.
  const cacheKey = `${targetType}:${targetId}:${reviewTexts.length}`;
  const cached   = summaryCache.get(cacheKey);
  const now      = Date.now();

  if (cached && now - cached.cachedAt < SUMMARY_TTL) {
    return res.status(200).json({
      data: cached.summary,
      meta: { reviewCount: reviewTexts.length, fromCache: true, cachedAt: new Date(cached.cachedAt) },
    });
  }

  const summary = await summarizeReviews(reviewTexts);
  summaryCache.set(cacheKey, { summary, cachedAt: now });

  return res.status(200).json({
    data: summary,
    meta: { reviewCount: reviewTexts.length, fromCache: false },
  });
};
