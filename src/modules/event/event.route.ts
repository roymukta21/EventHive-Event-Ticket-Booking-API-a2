import { Router } from 'express';
import { EventController } from './event.controller';
import { validateRequest } from '../../middleware/error.middleware';
import {
  createEventSchema,
  updateEventSchema,
  getSingleEventSchema,
} from './event.validation';
import { authenticate, authorize } from '../../middleware/auth.middleware';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('organizer'),
  validateRequest(createEventSchema),
  EventController.createEvent
);

router.get('/', EventController.getAllEvents);

router.get('/:id', validateRequest(getSingleEventSchema), EventController.getEventById);

router.patch(
  '/:id',
  authenticate,
  authorize('organizer'),
  validateRequest(updateEventSchema),
  EventController.updateEvent
);

router.delete(
  '/:id',
  authenticate,
  authorize('organizer'),
  validateRequest(getSingleEventSchema),
  EventController.deleteEvent
);

export const EventRoutes = router;
