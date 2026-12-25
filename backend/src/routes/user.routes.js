import { Router } from 'express';
import { searchUsers, updateProfile } from '../controllers/userController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import validate from '../middleware/validate.js';
import { profileRules } from '../middleware/validators.js';

const router = Router();

router.get('/search', authMiddleware, searchUsers);
router.put('/me', authMiddleware, profileRules, validate, updateProfile);

export default router;
