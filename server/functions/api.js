const serverless = require('serverless-http');
const mongoose = require('mongoose');

// Netlify provides the site's canonical URL at runtime.
process.env.NODE_ENV = 'production';
process.env.CLIENT_URL ||= process.env.URL;

const { createApp } = require('../src/app');
const { connectDB } = require('../src/config/db');
const { MONGO_URI } = require('../src/config/env');

const handleRequest = serverless(createApp(), {
  // Netlify supplies the client address in a header instead of a socket.
  request(req) {
    req.ip = req.headers['x-nf-client-connection-ip'] || req.ip;
  },
});
let connecting;

exports.handler = async (event, context) => {
  context.callbackWaitsForEmptyEventLoop = false;
  if (!process.env.MONGO_URI) {
    return unavailable('Database configuration is missing.');
  }

  // Reuse the pool between warm invocations and share any in-flight connection.
  if (mongoose.connection.readyState !== 1) {
    try {
      connecting ||= connectDB(MONGO_URI).finally(() => { connecting = undefined; });
      await connecting;
    } catch {
      return unavailable('The database is temporarily unavailable.');
    }
  }
  return handleRequest(event, context);
};

function unavailable(message) {
  return {
    statusCode: 503,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ success: false, message }),
  };
}
