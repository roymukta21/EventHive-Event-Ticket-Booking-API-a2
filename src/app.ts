import express, { Application, Request, Response } from 'express';
import cors from 'cors';
import { AppRoutes } from './routes';
import { errorHandler, notFoundHandler } from './middleware/error.middleware';

const app: Application = express();

// Middlewares
app.use(cors());
app.use(express.json());

// Root / Health check route
app.get('/', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to EventHive – Event & Ticket Booking API',
  });
});

// Application Routes
app.use('/api/v1', AppRoutes);

// 404 Route Handler
app.use(notFoundHandler);

// Centralized Error Handler
app.use(errorHandler);

export default app;
