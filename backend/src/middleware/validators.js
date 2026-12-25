import { body } from 'express-validator';
import { isValidAvatarUrl } from '../helpers.js';

// ── Auth ───────────────────────────────────────────────────────────────────
export const signupRules = [
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  body().custom((_, { req }) => {
    if (!req.body.email && !req.body.phone) {
      throw new Error('At least one of email or phone is required.');
    }
    return true;
  }),
  body('email').optional().trim().isEmail().toLowerCase().withMessage('Invalid email.'),
  body('phone').optional().matches(/^\+?[1-9]\d{6,14}$/).withMessage('Invalid phone number.'),
];

export const loginRules = [
  body('emailOrPhone').trim().notEmpty().withMessage('Email or phone is required.'),
  body('password').notEmpty().withMessage('Password is required.'),
];

// ── Destinations ───────────────────────────────────────────────────────────
const destinationOptionalRules = [
  body('avgBudgetPerDay').optional().isFloat({ min: 0 }).withMessage('avgBudgetPerDay must be a non-negative number.'),
  body('location.lat').optional().isFloat({ min: -90, max: 90 }).withMessage('lat must be between -90 and 90.'),
  body('location.lng').optional().isFloat({ min: -180, max: 180 }).withMessage('lng must be between -180 and 180.'),
  body('tags').optional().isArray().withMessage('tags must be an array.'),
  body('bestSeasons').optional().isArray().withMessage('bestSeasons must be an array.'),
  body('images').optional().isArray().withMessage('images must be an array.'),
  body('attractions').optional().isArray().withMessage('attractions must be an array.'),
  body('activities').optional().isArray().withMessage('activities must be an array.'),
  body('history').optional().isString(),
  body('culture').optional().isString(),
];

export const createDestinationRules = [
  body('name').trim().notEmpty().withMessage('Name is required.'),
  ...destinationOptionalRules,
];

export const updateDestinationRules = [
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty.'),
  ...destinationOptionalRules,
];

// ── Itineraries ────────────────────────────────────────────────────────────
const isValidImageRef = (value) => {
  if (!value) return true;
  if (typeof value !== 'string') return false;
  const v = value.trim();
  return !v.includes('..') && (v.startsWith('/assets/') || v.startsWith('/uploads/') || /^https?:\/\/.+/i.test(v));
};

const itinerarySharedRules = [
  body('image').optional({ values: 'falsy' }).custom(isValidImageRef).withMessage('image must be a local /assets/ path or valid http(s) URL.'),
  body('days').optional().isArray().withMessage('days must be an array.'),
  body('days.*.dayNumber').optional().isInt({ min: 1 }).withMessage('dayNumber must be a positive integer.'),
  body('days.*.activities').optional().isArray().withMessage('activities must be an array.'),
];

export const createItineraryRules = [
  body('title').trim().notEmpty().withMessage('Title is required.'),
  body('destinationId').optional({ nullable: true }).isMongoId().withMessage('Invalid destinationId.'),
  ...itinerarySharedRules,
];

export const updateItineraryRules = [
  body('title').optional().trim().notEmpty().withMessage('Title cannot be empty.'),
  ...itinerarySharedRules,
];

// ── Places ─────────────────────────────────────────────────────────────────
const PLACE_TYPES = ['hotel', 'restaurant', 'activity'];
const PRICE_RANGES = ['$', '$$', '$$$', '$$$$'];

const placeSharedRules = [
  body('description').optional().isString(),
  body('rating').optional().isFloat({ min: 0, max: 5 }).withMessage('rating must be 0–5.'),
  body('priceRange').optional().isIn(PRICE_RANGES).withMessage('priceRange must be $, $$, $$$, or $$$$.'),
  body('location.lat').optional().isFloat({ min: -90, max: 90 }),
  body('location.lng').optional().isFloat({ min: -180, max: 180 }),
];

export const createPlaceRules = [
  body('destinationId').notEmpty().isMongoId().withMessage('A valid destinationId is required.'),
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('type').isIn(PLACE_TYPES).withMessage('type must be "hotel", "restaurant", or "activity".'),
  ...placeSharedRules,
];

export const updatePlaceRules = [
  body('destinationId').optional().isMongoId().withMessage('Invalid destinationId.'),
  body('name').optional().trim().notEmpty().withMessage('Name cannot be empty.'),
  body('type').optional().isIn(PLACE_TYPES).withMessage('type must be "hotel", "restaurant", or "activity".'),
  ...placeSharedRules,
];

// ── Reviews ────────────────────────────────────────────────────────────────
export const reviewRules = [
  body('targetType').isIn(['destination', 'itinerary', 'hotel', 'restaurant']).withMessage('Invalid targetType.'),
  body('targetId').notEmpty().isMongoId().withMessage('A valid targetId is required.'),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('rating must be an integer between 1 and 5.'),
  body('text').optional().isString(),
  body('location').optional().isString(),
  body('activity').optional().isString(),
  body('images').optional().isArray(),
];

// ── Users ──────────────────────────────────────────────────────────────────
const tripTypeRule = body('preferences.tripType')
  .optional()
  .isIn(['', 'solo', 'couple', 'family', 'friends'])
  .withMessage('Trip type must be solo, couple, family, or friends.');

const avatarUrlRule = body('avatarUrl')
  .optional()
  .custom((value) => isValidAvatarUrl(value))
  .withMessage('Please select a valid avatar from the avatar gallery.');

export const profileRules = [
  body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
  body('email').optional().trim().custom((value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)).withMessage('Invalid email address.'),
  body('phone').optional().trim().custom((value) => !value || /^\+?[1-9]\d{6,14}$/.test(value)).withMessage('Invalid phone number (use 7–15 digits, optional leading +).'),
  avatarUrlRule,
  tripTypeRule,
];

// ── Admin ──────────────────────────────────────────────────────────────────
export const adminCreateUserRules = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters.'),
  body('password').isLength({ min: 8 }).withMessage('Password must be at least 8 characters.'),
  body('email').optional().trim().custom((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)).withMessage('Invalid email address.'),
  body('phone').optional().trim().custom((v) => !v || /^\+?[1-9]\d{6,14}$/.test(v)).withMessage('Invalid phone number.'),
  body('role').optional().isIn(['user', 'admin']).withMessage('Role must be user or admin.'),
  avatarUrlRule,
  tripTypeRule,
];

export const adminUpdateUserRules = [
  ...profileRules,
  body('role').optional().isIn(['user', 'admin']).withMessage('Role must be user or admin.'),
  body('password').optional({ values: 'falsy' }).isLength({ min: 8 }).withMessage('New password must be at least 8 characters.'),
];

export const adminUpdateGroupRules = [
  body('name').optional().trim().notEmpty().withMessage('Group name cannot be empty.'),
  body('description').optional().isString(),
  body('destinationId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid destinationId.'),
  body('isPrivate').optional().isBoolean(),
];

export const updateReviewRules = [
  body('rating').optional().isInt({ min: 1, max: 5 }).withMessage('rating must be between 1 and 5.'),
  body('text').optional().isString(),
  body('location').optional().isString(),
  body('activity').optional().isString(),
];
