import app from './app';
import env from './config/env';
import { initDB } from './config/db';

const startServer = async () => {
  try {
    // Ensure tables exist
    await initDB();

    app.listen(env.PORT, () => {
      console.log(`EventHive Server running on port ${env.PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
};

startServer();
