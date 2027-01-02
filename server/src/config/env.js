const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from server/.env regardless of cwd
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const PORT = Number(process.env.PORT) || 5000;
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/expenselens';
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || '7d';

let JWT_SECRET = process.env.JWT_SECRET;
if (!JWT_SECRET || JWT_SECRET.length < 16) {
  if (NODE_ENV === 'production') {
    throw new Error('FATAL: JWT_SECRET must be set to a strong string (16+ chars) in production.');
  }
  console.warn(
    '[env] WARNING: Using a development fallback JWT_SECRET. Set JWT_SECRET in server/.env before deploying.'
  );
  JWT_SECRET = require('node:crypto').randomBytes(32).toString('hex');
}

const CLIENT_ORIGINS = (process.env.CLIENT_URL || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim().replace(/\/$/, ''))
  .filter(Boolean);

module.exports = {
  NODE_ENV,
  PORT,
  MONGO_URI,
  JWT_SECRET,
  JWT_EXPIRES_IN,
  CLIENT_ORIGINS,
  IS_PROD: NODE_ENV === 'production',
};
