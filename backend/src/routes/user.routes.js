import { Router } from 'express';
import { searchUsers, getSettings, updateSettings } from '../controllers/userController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

// Static sub-paths before /me/* so Express resolves them first.
router.get('/search', authMiddleware, searchUsers);
router.get('/me/settings', authMiddleware, getSettings);
router.put('/me/settings', authMiddleware, updateSettings);

export default router;
