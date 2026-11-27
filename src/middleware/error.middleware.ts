import { Request, Response, NextFunction } from 'express';
import { ZodError, ZodType } from 'zod';
import AppError from '../utils/AppError';

export const validateRequest = (schema: ZodType) => {
  return async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      await schema.parseAsync({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      next(error);
    }
  };
};

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction
): void => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  let errors: Array<{ field: string; message: string }> | undefined = undefined;

  // Handle Zod validation error
  if (err instanceof ZodError) {
    statusCode = 400;
    message = 'Validation Error';
    errors = err.errors.map((e) => {
      // Path usually is ['body', 'field_name']
      const pathParts = e.path.filter((p) => p !== 'body' && p !== 'query' && p !== 'params');
      return {
        field: pathParts.join('.') || String(e.path[e.path.length - 1] ?? 'unknown'),
        message: e.message,
      };
    });
  }
  // Handle PostgreSQL duplicate key / unique constraint error
  else if (err.code === '23505') {
    statusCode = 409;
    message = 'Email already registered';
  }
  // Handle PostgreSQL foreign key error
  else if (err.code === '23503') {
    statusCode = 400;
    message = 'Referenced resource does not exist';
  }
  // Handle PostgreSQL invalid input syntax (e.g. integer parsing)
  else if (err.code === '22P02') {
    statusCode = 400;
    message = 'Invalid ID or input syntax';
  }
  // Handle PostgreSQL check constraint error
  else if (err.code === '23514') {
    statusCode = 400;
    message = 'Validation error: database constraint violated';
  }
  // Handle SyntaxError for bad JSON body
  else if (err instanceof SyntaxError && 'body' in err) {
    statusCode = 400;
    message = 'Invalid JSON in request body';
  }

  // Response structure per assignment specification
  if (errors) {
    res.status(statusCode).json({
      success: false,
      message,
      errors,
    });
  } else {
    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};

export const notFoundHandler = (req: Request, res: Response): void => {
  res.status(404).json({
    success: false,
    message: 'Route not found',
  });
};
