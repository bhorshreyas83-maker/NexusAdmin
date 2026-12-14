import env from './config/env.js';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';

const PORT = env.port;

async function startServer() {
  try {
    await connectDB();
  } catch (err) {
    console.error('Initial MySQL connection warning:', err.message);
    console.error('Server will start so /api/health and /api/db/test can report status.');
  }

  const server = app.listen(PORT, () => {
    console.log(`NexusAdmin API server running in ${env.nodeEnv} mode on port ${PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n${signal} received. Closing server gracefully...`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer();
