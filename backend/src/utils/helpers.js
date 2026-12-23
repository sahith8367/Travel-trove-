import mongoose from 'mongoose';

/**
 * Shared pure helper functions used across controllers (no DB imports).
 */

// Returns true when id is a valid MongoDB ObjectId string or instance.
export const isValidId = (id) => mongoose.isValidObjectId(id);

// Escapes special regex characters so user search text is matched literally.
export const escapeRegex = (text = '') =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// Parses "YYYY-MM-DD" as local midnight so timezone offsets don't shift the day.
const toDate = (value) => {
  if (!value) return null;
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const [y, m, d] = value.split('-').map(Number);
    return new Date(y, m - 1, d);
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
};

// Returns true if the given date is strictly before today (local midnight).
export const isBeforeToday = (value) => {
  const date = toDate(value);
  if (!date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);
  return date < today;
};

// Returns true if endDate is strictly before startDate.
export const isEndBeforeStart = (startValue, endValue) => {
  const start = toDate(startValue);
  const end = toDate(endValue);
  if (!start || !end) return false;
  return end < start;
};

// Parses safe positive page/limit query params.
export const parsePagination = (query = {}, defaultLimit = 20, maxLimit = 50) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawLimit = parseInt(query.limit, 10);
  const limit = Math.min(maxLimit, Math.max(1, Number.isNaN(rawLimit) ? defaultLimit : rawLimit));
  return { page, limit, skip: (page - 1) * limit };
};

// Copies only allow-listed defined keys from req.body (prevents mass assignment).
export const pickFields = (source = {}, allowedKeys = []) => {
  const out = {};
  for (const key of allowedKeys) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out;
};

// Sends a consistent 422 validation error response from express-validator.
export const sendValidationError = (res, errors) =>
  res.status(422).json({ message: 'Validation failed', errors: errors.array() });

// Converts an Itinerary doc/object to a public payload with follower metadata,
// stripping the raw followers ID list for privacy.
export const serializeItinerary = (doc, userId) => {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const list = Array.isArray(obj.followers) ? obj.followers : [];
  const uid = userId?.toString();
  obj.followersCount = list.length;
  obj.isFollowing = Boolean(uid && list.some((f) => (f?._id ?? f)?.toString() === uid));
  delete obj.followers;
  return obj;
};
