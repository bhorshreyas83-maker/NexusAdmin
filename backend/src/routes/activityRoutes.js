import express from 'express';
import { getActivities } from '../controllers/activityController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/', authenticate, getActivities);

export default router;
