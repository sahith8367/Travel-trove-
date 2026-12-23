import { Router } from 'express';
import { body } from 'express-validator';
import {
  signup,
  login,
  refreshToken,
  logout,
  getMe,
} from '../controllers/authController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

// ── validation rule sets ───────────────────────────────────────────────────

const signupRules = [
  body('name').trim().notEmpty().withMessage('Name is required.'),
  body('password')
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters.'),
  body().custom((_, { req }) => {
    if (!req.body.email && !req.body.phone) {
      throw new Error('At least one of email or phone is required.');
    }
    return true;
  }),
  body('email').optional().trim().isEmail().toLowerCase().withMessage('Invalid email.'),
  body('phone')
    .optional()
    .matches(/^\+?[1-9]\d{6,14}$/)
    .withMessage('Invalid phone number.'),
];

const loginRules = [
  body('emailOrPhone').trim().notEmpty().withMessage('Email or phone is required.'),
  body('password').notEmpty().withMessage('Password is required.'),
];

// ── routes ─────────────────────────────────────────────────────────────────

router.post('/signup', signupRules, signup);
router.post('/login', loginRules, login);
router.post('/refresh-token', refreshToken);
router.post('/logout', logout);
router.get('/me', authMiddleware, getMe);

export default router;
