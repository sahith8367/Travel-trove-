import { Router } from 'express';
import { body } from 'express-validator';
import { searchUsers, updateProfile, getSettings, updateSettings } from '../controllers/userController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

const profileRules = [
  body('name')
    .optional()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage('Name must be between 2 and 80 characters.'),
  body('email')
    .optional()
    .trim()
    .custom((value) => !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
    .withMessage('Invalid email address.'),
  body('phone')
    .optional()
    .trim()
    .custom((value) => !value || /^\+?[1-9]\d{6,14}$/.test(value))
    .withMessage('Invalid phone number (use 7–15 digits, optional leading +).'),
  body('preferences.tripType')
    .optional()
    .isIn(['', 'solo', 'couple', 'family', 'friends'])
    .withMessage('Trip type must be solo, couple, family, or friends.'),
];

// Static sub-paths before /me/* so Express resolves them first.
router.get('/search', authMiddleware, searchUsers);
router.put('/me', authMiddleware, profileRules, updateProfile);
router.get('/me/settings', authMiddleware, getSettings);
router.put('/me/settings', authMiddleware, updateSettings);

export default router;
