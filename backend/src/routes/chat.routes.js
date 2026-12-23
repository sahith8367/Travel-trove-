import { Router } from 'express';
import {
  getPublicRooms,
  getMyInvitations,
  getSuggestedRooms,
  createRoom,
  joinRoom,
  inviteToRoom,
  acceptInvite,
  declineInvite,
  addMember,
  removeMember,
  leaveRoom,
  deleteRoom,
  getMyRooms,
  getRoomById,
  getRoomMessages,
  shareItineraryInRoom,
} from '../controllers/chatController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import optionalAuth from '../middleware/optionalAuth.js';

const router = Router();

// Static sub-paths before wildcards.
router.get('/public', optionalAuth, getPublicRooms);
router.get('/invitations', authMiddleware, getMyInvitations);
router.get('/suggested', authMiddleware, getSuggestedRooms);
router.get('/mine', authMiddleware, getMyRooms);
router.post('/', authMiddleware, createRoom);
router.post('/:id/join', authMiddleware, joinRoom);
router.post('/:id/invite', authMiddleware, inviteToRoom);
router.post('/:id/accept-invite', authMiddleware, acceptInvite);
router.post('/:id/decline-invite', authMiddleware, declineInvite);
router.post('/:id/members', authMiddleware, addMember);
router.delete('/:id/members/:userId', authMiddleware, removeMember);
router.post('/:id/leave', authMiddleware, leaveRoom);
router.get('/:id/messages', authMiddleware, getRoomMessages);
router.post('/:id/share-itinerary', authMiddleware, shareItineraryInRoom);
router.delete('/:id', authMiddleware, deleteRoom);
router.get('/:id', authMiddleware, getRoomById);

export default router;
