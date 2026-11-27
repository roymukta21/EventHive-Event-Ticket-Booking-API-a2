import { Request, Response } from 'express';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { BookingService } from './booking.service';
import AppError from '../../utils/AppError';

const createBooking = catchAsync(async (req: Request, res: Response) => {
  const attendeeId = req.user!.id;
  const result = await BookingService.createBooking({
    ...req.body,
    attendee_id: attendeeId,
  });

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: 'Tickets booked successfully',
    data: result,
  });
});

const getUserBookings = catchAsync(async (req: Request, res: Response) => {
  const userId = req.user!.id;
  const result = await BookingService.getUserBookings(userId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Bookings retrieved successfully',
    data: result,
  });
});

const cancelBooking = catchAsync(async (req: Request, res: Response) => {
  const idStr = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(idStr, 10);
  if (isNaN(id) || id <= 0) {
    throw new AppError('Invalid booking ID', 400);
  }

  const userId = req.user!.id;
  const result = await BookingService.cancelBooking(id, userId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Booking cancelled successfully',
    data: result,
  });
});

export const BookingController = {
  createBooking,
  getUserBookings,
  cancelBooking,
};
