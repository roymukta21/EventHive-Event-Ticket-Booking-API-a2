import app from '../src/app';
import { initDB } from '../src/config/db';

// Ensure DB tables are initialized on cold start
let dbInitialized = false;

export default async function handler(req: any, res: any) {
  if (!dbInitialized && process.env.DATABASE_URL) {
    try {
      await initDB();
      dbInitialized = true;
    } catch (err) {
      console.error('Error initializing DB in serverless function:', err);
    }
  }
  return app(req, res);
}
