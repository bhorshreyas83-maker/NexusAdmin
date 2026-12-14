import express from 'express';
import { body } from 'express-validator';
import { changePassword, updateProfile, updateSettings } from '../controllers/userController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(authenticate);

router.put(
  '/profile',
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
    body('email').optional().trim().isEmail().withMessage('Please provide a valid email'),
    body('department').optional().trim().isLength({ max: 60 }),
    body('phone').optional().trim().isLength({ max: 30 }),
    body('bio').optional().trim().isLength({ max: 400 }),
    validateRequest,
  ],
  updateProfile
);

router.put(
  '/password',
  [
    body('currentPassword').notEmpty().withMessage('Current password is required'),
    body('newPassword')
      .isLength({ min: 8 })
      .withMessage('New password must be at least 8 characters')
      .matches(/[A-Za-z]/)
      .withMessage('New password must include a letter')
      .matches(/\d/)
      .withMessage('New password must include a number'),
    validateRequest,
  ],
  changePassword
);

router.put(
  '/settings',
  [
    body('theme').optional().isIn(['light', 'dark', 'system']).withMessage('Invalid theme option'),
    body('emailNotifications').optional().isBoolean(),
    body('securityAlerts').optional().isBoolean(),
    body('weeklyDigest').optional().isBoolean(),
    validateRequest,
  ],
  updateSettings
);

export default router;
