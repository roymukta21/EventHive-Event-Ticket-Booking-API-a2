import { z } from 'zod';

export const createBookingSchema = z.object({
  body: z.object({
    event_id: z
      .number({ required_error: 'event_id is required' })
      .int('event_id must be an integer')
      .positive('event_id must be greater than 0'),
    tickets_booked: z
      .number({ required_error: 'tickets_booked is required' })
      .int('tickets_booked must be an integer')
      .positive('tickets_booked must be greater than 0'),
  }),
});

export const cancelBookingSchema = z.object({
  params: z.object({
    id: z.string().refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
      message: 'Invalid booking ID',
    }),
  }),
});
