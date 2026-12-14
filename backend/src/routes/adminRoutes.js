import express from 'express';
import { body } from 'express-validator';
import {
  createUser,
  deleteUser,
  getAdmins,
  getUsers,
  toggleUserStatus,
  updateUser,
  updateUserRole,
} from '../controllers/adminController.js';
import { authenticate, authorizeRoles } from '../middleware/authMiddleware.js';
import { validateRequest } from '../middleware/validateMiddleware.js';

const router = express.Router();

router.use(authenticate, authorizeRoles('admin', 'superadmin'));

router.get('/users', getUsers);
router.get('/admins', getAdmins);

router.post(
  '/users',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
    body('email').trim().isEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 8 })
      .withMessage('Password must be at least 8 characters')
      .matches(/\d/)
      .withMessage('Password must include at least one number'),
    body('role')
      .optional()
      .isIn(['user', 'moderator', 'admin', 'superadmin'])
      .withMessage('Invalid role'),
    body('revenueContributed').optional().isFloat({ min: 0 }).withMessage('Revenue must be 0 or greater'),
    validateRequest,
  ],
  createUser
);

router.put(
  '/users/:id',
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }).withMessage('Name must be 2-80 characters'),
    body('email').optional().trim().isEmail().withMessage('Valid email is required'),
    body('role')
      .optional()
      .isIn(['user', 'moderator', 'admin', 'superadmin'])
      .withMessage('Invalid role'),
    body('isActive').optional().isBoolean(),
    body('revenueContributed').optional().isFloat({ min: 0 }),
    body('password').optional({ checkFalsy: true }).isLength({ min: 8 }).withMessage('Password must be 8+ characters'),
    validateRequest,
  ],
  updateUser
);

router.patch('/users/:id/status', toggleUserStatus);

router.patch(
  '/users/:id/role',
  [
    body('role').isIn(['user', 'moderator', 'admin', 'superadmin']).withMessage('Invalid role specified'),
    validateRequest,
  ],
  updateUserRole
);

router.delete('/users/:id', deleteUser);

export default router;
