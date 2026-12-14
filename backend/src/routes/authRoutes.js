import express from 'express';
import { body } from 'express-validator';
import {
  adminLogin,
  forgotPassword,
  getMe,
  getSessions,
  login,
  logout,
  register,
  resetPassword,
  revokeSession,
} from '../controllers/authController.js';
import { authenticate } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

const passwordRules = (fieldName = 'password') =>
  body(fieldName)
    .isLength({ min: 8 })
    .withMessage('Password must be at least 8 characters long')
    .matches(/[A-Za-z]/)
    .withMessage('Password must include at least one letter')
    .matches(/\d/)
    .withMessage('Password must include at least one number');

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Full name must be 2-80 characters'),
    body('email').trim().isEmail().withMessage('Please enter a valid email address').toLowerCase(),
    passwordRules('password'),
    validateRequest,
  ],
  register
);

router.post(
  '/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address').toLowerCase(),
    body('password').notEmpty().withMessage('Password is required'),
    validateRequest,
  ],
  login
);

router.post(
  '/admin/login',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address').toLowerCase(),
    body('password').notEmpty().withMessage('Password is required'),
    validateRequest,
  ],
  adminLogin
);

router.post(
  '/forgot-password',
  [
    body('email').trim().isEmail().withMessage('Please enter a valid email address').toLowerCase(),
    validateRequest,
  ],
  forgotPassword
);

router.post(
  '/reset-password',
  [
    body('token').trim().notEmpty().withMessage('Reset token is required'),
    passwordRules('password'),
    validateRequest,
  ],
  resetPassword
);

router.post('/logout', authenticate, logout);
router.get('/me', authenticate, getMe);
router.get('/sessions', authenticate, getSessions);
router.delete('/sessions/:sessionId', authenticate, revokeSession);

export default router;
