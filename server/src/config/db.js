const mongoose = require('mongoose');

mongoose.connection.on('error', (err) => {
  console.error('[mongo] Connection error:', err.name);
});

mongoose.connection.on('disconnected', () => {
  console.warn('[mongo] Disconnected from MongoDB');
});

async function connectDB(uri) {
  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000,
  });

  console.log(`[mongo] Connected: ${conn.connection.host}/${conn.connection.name}`);
  return conn;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDB, disconnectDB };
