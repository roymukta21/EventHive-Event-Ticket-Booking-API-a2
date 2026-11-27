import { Router } from 'express';
import { AuthRoutes } from '../modules/auth/auth.route';
import { EventRoutes } from '../modules/event/event.route';
import { BookingRoutes } from '../modules/booking/booking.route';

const router = Router();

router.use('/auth', AuthRoutes);
router.use('/events', EventRoutes);
router.use('/bookings', BookingRoutes);

export const AppRoutes = router;
