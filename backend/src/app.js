import cors from 'cors';
import express from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import morgan from 'morgan';
import env from './config/env.js';
import { getDBStatus, testDatabaseConnection } from './config/db.js';
import { errorHandler, notFound } from './middleware/errorMiddleware.js';
import activityRoutes from './routes/activityRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import dbRoutes from './routes/dbRoutes.js';
import userRoutes from './routes/userRoutes.js';

const app = express();

// Security HTTP headers
app.use(helmet());

// CORS configuration
const allowedOrigins = (env.clientUrl || 'http://localhost:5173')
  .split(',')
  .map((origin) => origin.trim());

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
  })
);

// Rate limiting on auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: 'Too many authentication requests. Please try again later.',
  },
});

app.use(express.json({ limit: '10kb' }));
app.use(express.urlencoded({ extended: true, limit: '10kb' }));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// Health check (verifies live database connectivity via SELECT NOW())
app.get('/api/health', async (_req, res) => {
  try {
    const db = await testDatabaseConnection();
    return res.json({
      success: true,
      status: 'ok',
      service: 'NexusAdmin API',
      database: db,
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    const status = getDBStatus();
    return res.status(503).json({
      success: false,
      status: 'degraded',
      service: 'NexusAdmin API',
      database: {
        ...status,
        connected: false,
        error: err.message,
      },
      timestamp: new Date().toISOString(),
    });
  }
});

// API Routes
app.use('/api/db', dbRoutes);
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/users', userRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/activities', activityRoutes);

// 404 & global error handlers
app.use(notFound);
app.use(errorHandler);

export default app;
