import { Router } from 'express';
import { BookingController } from './booking.controller';
import { validateRequest } from '../../middleware/error.middleware';
import { createBookingSchema, cancelBookingSchema } from './booking.validation';
import { authenticate } from '../../middleware/auth.middleware';

const router = Router();

router.post(
  '/',
  authenticate,
  validateRequest(createBookingSchema),
  BookingController.createBooking
);

router.get('/', authenticate, BookingController.getUserBookings);

router.patch(
  '/:id/cancel',
  authenticate,
  validateRequest(cancelBookingSchema),
  BookingController.cancelBooking
);

export const BookingRoutes = router;
