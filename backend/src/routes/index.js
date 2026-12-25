import { Router } from 'express';
import healthRoutes from './health.routes.js';
import authRoutes from './auth.routes.js';
import destinationRoutes from './destination.routes.js';
import itineraryRoutes from './itinerary.routes.js';
import chatRoutes from './chat.routes.js';
import userRoutes from './user.routes.js';
import placeRoutes from './place.routes.js';
import reviewRoutes from './review.routes.js';
import adminRoutes from './admin.routes.js';
import { seedDatabase } from '../scripts/seed.js';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/destinations', destinationRoutes);
router.use('/itineraries', itineraryRoutes);
router.use('/chatrooms', chatRoutes);
router.use('/users', userRoutes);
router.use('/places', placeRoutes);
router.use('/reviews', reviewRoutes);
router.use('/admin', adminRoutes);

router.get('/seed', async (_req, res) => {
  const counts = await seedDatabase();
  return res.status(200).json({
    status: 'ok',
    message: 'Seed data loaded successfully.',
    counts,
    accounts: {
      user: 'demo@traveltrove.com / Demo@1234',
      admin: 'admin@traveltrove.com / Admin@1234',
    },
  });
});

export default router;
