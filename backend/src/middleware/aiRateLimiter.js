// In-memory per-user rate limiter for AI routes.
// AI API calls cost real money — enforce a hard ceiling of 10 requests/hour/user.
// For multi-process deployments this needs to move to Redis; fine for single-process MVP.

const AI_LIMIT      = 10;
const AI_WINDOW_MS  = 60 * 60 * 1000; // 1 hour

const store = new Map(); // userId → { count, windowStart }

export const aiRateLimiter = (req, res, next) => {
  const userId = req.user.sub;
  const now    = Date.now();
  const entry  = store.get(userId);

  if (!entry || now - entry.windowStart >= AI_WINDOW_MS) {
    store.set(userId, { count: 1, windowStart: now });
    return next();
  }

  if (entry.count >= AI_LIMIT) {
    const resetInMs   = AI_WINDOW_MS - (now - entry.windowStart);
    const resetInMins = Math.ceil(resetInMs / 60_000);
    return res.status(429).json({
      message: `AI rate limit reached. You have ${AI_LIMIT} AI requests per hour. Try again in ${resetInMins} minute(s).`,
      limit: AI_LIMIT,
      retryAfterMinutes: resetInMins,
    });
  }

  entry.count++;
  return next();
};
