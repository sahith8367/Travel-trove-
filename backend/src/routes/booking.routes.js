import { Router } from 'express';
import { body } from 'express-validator';
import {
  createBooking,
  createPaymentOrder,
  cancelBooking,
  getMyBookings,
  getBookingById,
} from '../controllers/bookingController.js';
import authMiddleware from '../middleware/authMiddleware.js';

const router = Router();

const bookingRules = [
  body('numTravelers').optional().isInt({ min: 1 }).withMessage('numTravelers must be >= 1.'),
  body('travelStartDate').optional().isISO8601().withMessage('travelStartDate must be a valid date.'),
  body('travelEndDate').optional().isISO8601().withMessage('travelEndDate must be a valid date.'),
  body('packageId').optional().isMongoId(),
  body('itineraryId').optional().isMongoId(),
  body('destinationId').optional().isMongoId(),
];

// Static sub-paths before /:id wildcard.
router.get('/mine', authMiddleware, getMyBookings);
router.post('/', authMiddleware, bookingRules, createBooking);
router.post('/:id/create-payment', authMiddleware, createPaymentOrder);
router.post('/:id/cancel', authMiddleware, cancelBooking);
router.get('/:id', authMiddleware, getBookingById);

export default router;
