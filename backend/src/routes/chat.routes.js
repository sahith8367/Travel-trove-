import { Router } from 'express';
import {
  getSuggestedRooms,
  createRoom,
  joinRoom,
  inviteToRoom,
  getMyRooms,
  getRoomById,
  getRoomMessages,
} from '../controllers/chatController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

// Static sub-paths before wildcards.
router.get('/suggested', authMiddleware, getSuggestedRooms);
router.get('/mine', authMiddleware, getMyRooms);
router.post('/', authMiddleware, createRoom);
router.post('/:id/join', authMiddleware, joinRoom);
router.post('/:id/invite', authMiddleware, inviteToRoom);
router.get('/:id/messages', authMiddleware, getRoomMessages);
router.get('/:id', authMiddleware, getRoomById);

export default router;
