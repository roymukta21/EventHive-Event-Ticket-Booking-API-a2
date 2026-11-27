import { z } from 'zod';

export const createEventSchema = z.object({
  body: z.object({
    title: z.string({ required_error: 'Title is required' }).min(1, 'Title cannot be empty'),
    description: z
      .string({ required_error: 'Description is required' })
      .min(1, 'Description cannot be empty'),
    category: z
      .string({ required_error: 'Category is required' })
      .min(1, 'Category cannot be empty'),
    date: z
      .string({ required_error: 'Date is required' })
      .refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid date format' }),
    location: z
      .string({ required_error: 'Location is required' })
      .min(1, 'Location cannot be empty'),
    total_seats: z
      .number({ required_error: 'Total seats is required' })
      .int('Total seats must be an integer')
      .positive('Total seats must be greater than 0'),
    price: z
      .number({ required_error: 'Price is required' })
      .min(0, 'Price must be 0 or greater'),
  }),
});

export const updateEventSchema = z.object({
  params: z.object({
    id: z.string().refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
      message: 'Invalid event ID',
    }),
  }),
  body: z
    .object({
      title: z.string().min(1, 'Title cannot be empty').optional(),
      description: z.string().min(1, 'Description cannot be empty').optional(),
      category: z.string().min(1, 'Category cannot be empty').optional(),
      date: z
        .string()
        .refine((val) => !isNaN(Date.parse(val)), { message: 'Invalid date format' })
        .optional(),
      location: z.string().min(1, 'Location cannot be empty').optional(),
      total_seats: z
        .number()
        .int('Total seats must be an integer')
        .positive('Total seats must be greater than 0')
        .optional(),
      price: z.number().min(0, 'Price must be 0 or greater').optional(),
    })
    .refine((data) => Object.keys(data).length > 0, {
      message: 'At least one field must be provided for update',
    }),
});

export const getSingleEventSchema = z.object({
  params: z.object({
    id: z.string().refine((val) => !isNaN(Number(val)) && Number(val) > 0, {
      message: 'Invalid event ID',
    }),
  }),
});
