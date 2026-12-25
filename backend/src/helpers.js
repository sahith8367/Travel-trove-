import mongoose from 'mongoose';

/**
 * Shared helper functions used across controllers and middleware.
 */

export const isValidId = (id) => mongoose.isValidObjectId(id);

export const escapeRegex = (text = '') =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const hasId = (list = [], id) =>
  list.some((item) => (item?._id ?? item)?.toString() === id?.toString());

export const removeId = (list = [], id) =>
  (list || []).filter((item) => (item?._id ?? item)?.toString() !== id?.toString());

// Finds a document by ObjectId or sends a consistent 404 response.
export const findByIdOr404 = async (Model, id, res, label = 'Resource') => {
  if (!isValidId(id)) {
    res.status(404).json({ message: `${label} not found.` });
    return null;
  }
  const doc = await Model.findById(id);
  if (!doc) {
    res.status(404).json({ message: `${label} not found.` });
    return null;
  }
  return doc;
};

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

export const isBeforeToday = (value) => {
  const date = toDate(value);
  if (!date) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  date.setHours(0, 0, 0, 0);
  return date < today;
};

export const isEndBeforeStart = (startValue, endValue) => {
  const start = toDate(startValue);
  const end = toDate(endValue);
  if (!start || !end) return false;
  return end < start;
};

export const parsePagination = (query = {}, defaultLimit = 20, maxLimit = 50) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const rawLimit = parseInt(query.limit, 10);
  const limit = Math.min(maxLimit, Math.max(1, Number.isNaN(rawLimit) ? defaultLimit : rawLimit));
  return { page, limit, skip: (page - 1) * limit };
};

export const pickFields = (source = {}, allowedKeys = []) => {
  const out = {};
  for (const key of allowedKeys) {
    if (source[key] !== undefined) out[key] = source[key];
  }
  return out;
};

// Validates and builds MongoDB $set/$unset update operators for user profile fields.
export const buildUserUpdateDoc = async (UserModel, current, body = {}) => {
  const $set = {};
  const $unset = {};
  const id = current._id;

  if (body.name !== undefined) $set.name = body.name.trim();

  let nextEmail = current.email;
  if (body.email !== undefined) {
    const trimmed = body.email.trim().toLowerCase();
    if (!trimmed) {
      nextEmail = undefined;
      $unset.email = 1;
    } else {
      if (await UserModel.exists({ _id: { $ne: id }, email: trimmed })) {
        return { error: { status: 409, message: 'That email address is already in use.' } };
      }
      nextEmail = trimmed;
      $set.email = trimmed;
    }
  }

  let nextPhone = current.phone;
  if (body.phone !== undefined) {
    const trimmed = body.phone.trim();
    if (!trimmed) {
      nextPhone = undefined;
      $unset.phone = 1;
    } else {
      if (await UserModel.exists({ _id: { $ne: id }, phone: trimmed })) {
        return { error: { status: 409, message: 'That phone number is already in use.' } };
      }
      nextPhone = trimmed;
      $set.phone = trimmed;
    }
  }

  if (!nextEmail && !nextPhone) {
    return { error: { status: 422, message: 'At least one of email or phone is required.' } };
  }

  if (body.avatarUrl !== undefined) $set.avatarUrl = body.avatarUrl;
  if (body.preferences?.tripType !== undefined) {
    $set['preferences.tripType'] = body.preferences.tripType || '';
  }

  return { $set, $unset };
};

// Converts an Itinerary doc/object to a public payload with follower metadata.
export const serializeItinerary = (doc, userId) => {
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const list = Array.isArray(obj.followers) ? obj.followers : [];
  obj.followersCount = list.length;
  obj.isFollowing = Boolean(userId && hasId(list, userId));
  delete obj.followers;
  return obj;
};

// ── Avatar allocation (1–50, repeating from 51–100, etc.) ──────────────────
const AVATAR_COUNT = 50;

export const getAvatarUrlByNumber = (num) => {
  const index = ((Math.max(1, num) - 1) % AVATAR_COUNT) + 1;
  return `/assets/avatars/avatar-${String(index).padStart(2, '0')}.svg`;
};

export const isValidAvatarUrl = (value) =>
  typeof value === 'string' &&
  /^\/assets\/avatars\/avatar-(0[1-9]|[1-4]\d|50)\.svg$/.test(value);

// Atomically increments a counter in MongoDB so concurrent signups get sequential avatars.
export const assignNextAvatar = async () => {
  const result = await mongoose.connection.db
    .collection('counters')
    .findOneAndUpdate(
      { _id: 'userAvatar' },
      { $inc: { seq: 1 } },
      { upsert: true, returnDocument: 'after' }
    );
  const seq = result?.seq ?? result?.value?.seq ?? 1;
  return getAvatarUrlByNumber(seq);
};
