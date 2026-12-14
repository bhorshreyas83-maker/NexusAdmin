import express from 'express';
import { getDbTablesEndpoint, testDbEndpoint } from '../controllers/dbController.js';
import { authenticate } from '../middleware/authMiddleware.js';

const router = express.Router();

router.get('/test', testDbEndpoint);
router.get('/tables', authenticate, getDbTablesEndpoint);

export default router;
