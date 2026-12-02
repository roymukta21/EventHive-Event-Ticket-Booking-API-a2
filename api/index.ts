import type { Request, Response } from 'express';
import app from '../src/app';
import { initDB } from '../src/config/db';


let dbReady: Promise<void> | null = null;

export default async function handler(req: Request, res: Response) {
  try {
    dbReady ??= initDB();
    await dbReady;
  } catch (error) {
    dbReady = null; 
    console.error('Database init failed:', error);
    res.status(500).json({
      success: false,
      message: 'Database connection failed. Check DATABASE_URL in Vercel environment variables.',
    });
    return;
  }
  return app(req, res);
}