import '../src/config/env.js';
import app from '../src/app.js';
import { connectDB } from '../src/config/db.js';

let initPromise = null;

async function ensureDatabaseReady() {
  if (!initPromise) {
    initPromise = connectDB().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export default async function handler(req, res) {
  try {
    await ensureDatabaseReady();
  } catch (err) {
    console.error('Vercel DB initialization warning:', err.message);
  }
  return app(req, res);
}
