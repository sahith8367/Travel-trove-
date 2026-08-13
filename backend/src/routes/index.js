import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import destinationRoutes from './destination.routes.js';
import packageRoutes from './package.routes.js';
import itineraryRoutes from './itinerary.routes.js';
import chatRoutes from './chat.routes.js';
import userRoutes from './user.routes.js';
import placeRoutes from './place.routes.js';
import reviewRoutes from './review.routes.js';
import bookingRoutes from './booking.routes.js';
import aiRoutes from './ai.routes.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/destinations', destinationRoutes);
router.use('/packages', packageRoutes);
router.use('/itineraries', itineraryRoutes);
router.use('/chatrooms', chatRoutes);
router.use('/users', userRoutes);
router.use('/places', placeRoutes);
router.use('/reviews', reviewRoutes);
router.use('/bookings', bookingRoutes);
router.use('/ai', aiRoutes);

export default router;
