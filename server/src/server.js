const { PORT, MONGO_URI } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');
const { createApp } = require('./app');

async function start() {
  try {
    await connectDB(MONGO_URI);
    const app = createApp();

    const server = app.listen(PORT, () => {
      console.log(`[server] ExpenseLens API running on http://localhost:${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`\n[server] Received ${signal}. Closing gracefully...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (err) {
    console.error('[server] Failed to start:', err.message);
    process.exit(1);
  }
}

start();
