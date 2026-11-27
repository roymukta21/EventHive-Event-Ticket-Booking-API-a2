import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import env from '../config/env';
import AppError from '../utils/AppError';
import { JwtUserPayload } from '../types';

export const authenticate = (req: Request, res: Response, next: NextFunction): void => {
  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next(new AppError('Unauthorized access: Missing authorization token', 401));
  }

  // Accept both `Authorization: Bearer <token>` and `Authorization: <token>`
  let token = authHeader;
  if (authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  }

  if (!token || token.trim() === '') {
    return next(new AppError('Unauthorized access: Invalid token format', 401));
  }

  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as JwtUserPayload;
    if (!decoded || !decoded.id || !decoded.role) {
      return next(new AppError('Unauthorized access: Malformed token payload', 401));
    }
    req.user = decoded;
    next();
  } catch (error) {
    return next(new AppError('Unauthorized access: Invalid or expired token', 401));
  }
};

export const authorize = (...allowedRoles: Array<'attendee' | 'organizer'>) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      return next(new AppError('Unauthorized access: User not authenticated', 401));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError('Forbidden: You do not have permission to perform this action', 403)
      );
    }

    next();
  };
};
