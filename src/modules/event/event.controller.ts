import { Request, Response } from 'express';
import catchAsync from '../../utils/catchAsync';
import sendResponse from '../../utils/sendResponse';
import { EventService } from './event.service';
import AppError from '../../utils/AppError';

const createEvent = catchAsync(async (req: Request, res: Response) => {
  const organizerId = req.user!.id;
  const result = await EventService.createEvent({
    ...req.body,
    organizer_id: organizerId,
  });

  sendResponse(res, {
    statusCode: 201,
    success: true,
    message: 'Event created successfully',
    data: result,
  });
});

const getAllEvents = catchAsync(async (req: Request, res: Response) => {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const result = await EventService.getAllEvents(search);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Events retrieved successfully',
    data: result,
  });
});

const getEventById = catchAsync(async (req: Request, res: Response) => {
  const idStr = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(idStr, 10);
  if (isNaN(id) || id <= 0) {
    throw new AppError('Invalid event ID', 400);
  }

  const result = await EventService.getEventById(id);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Event retrieved successfully',
    data: result,
  });
});

const updateEvent = catchAsync(async (req: Request, res: Response) => {
  const idStr = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(idStr, 10);
  if (isNaN(id) || id <= 0) {
    throw new AppError('Invalid event ID', 400);
  }

  const userId = req.user!.id;
  const result = await EventService.updateEvent(id, userId, req.body);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Event updated successfully',
    data: result,
  });
});

const deleteEvent = catchAsync(async (req: Request, res: Response) => {
  const idStr = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
  const id = parseInt(idStr, 10);
  if (isNaN(id) || id <= 0) {
    throw new AppError('Invalid event ID', 400);
  }

  const userId = req.user!.id;
  await EventService.deleteEvent(id, userId);

  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Event deleted successfully',
    data: null,
  });
});

export const EventController = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
};
