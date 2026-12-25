import { Router } from 'express';
import {
  getAdminStats,
  listUsers,
  createUser,
  updateUser,
  deleteUser,
  listAllGroups,
  updateGroupAdmin,
  deleteGroupAdmin,
  removeGroupMemberAdmin,
  listGroupMessagesAdmin,
  deleteMessageAdmin,
  updateReviewAdmin,
  uploadImageFile,
} from '../controllers/adminController.js';
import authMiddleware from '../middleware/authMiddleware.js';
import adminMiddleware from '../middleware/adminMiddleware.js';
import validate from '../middleware/validate.js';
import { uploadImage } from '../middleware/upload.js';
import {
  adminCreateUserRules,
  adminUpdateUserRules,
  adminUpdateGroupRules,
  updateReviewRules,
} from '../middleware/validators.js';

const router = Router();

// All admin routes require a valid JWT AND live admin role check.
router.use(authMiddleware, adminMiddleware);

router.get('/stats', getAdminStats);

// Users
router.get('/users', listUsers);
router.post('/users', adminCreateUserRules, validate, createUser);
router.put('/users/:id', adminUpdateUserRules, validate, updateUser);
router.delete('/users/:id', deleteUser);

// Groups & Messages
router.get('/groups', listAllGroups);
router.put('/groups/:id', adminUpdateGroupRules, validate, updateGroupAdmin);
router.delete('/groups/:id', deleteGroupAdmin);
router.delete('/groups/:id/members/:userId', removeGroupMemberAdmin);
router.get('/groups/:id/messages', listGroupMessagesAdmin);
router.delete('/messages/:messageId', deleteMessageAdmin);

// Reviews
router.put('/reviews/:id', updateReviewRules, validate, updateReviewAdmin);

// Guide cover image upload
router.post('/uploads', uploadImage.single('image'), uploadImageFile);

export default router;
