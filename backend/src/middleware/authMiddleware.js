import { findAdminByUserId } from '../models/Admin.js';
import { findUserById } from '../models/User.js';
import { findActiveSession, touchSessionActivity } from '../models/UserSession.js';
import { verifySessionToken } from '../utils/tokenUtils.js';

/**
 * Verifies JWT signature, active PostgreSQL user_sessions row, and active User account.
 */
export async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required. Please log in.',
      });
    }

    let decoded;
    try {
      decoded = verifySessionToken(token);
    } catch {
      return res.status(401).json({
        success: false,
        message: 'Session token is invalid or expired. Please log in again.',
      });
    }

    const session = await findActiveSession({
      tokenId: decoded.jti,
      userId: decoded.sub,
    });

    if (!session) {
      return res.status(401).json({
        success: false,
        message: 'Your session has expired or been revoked. Please log in again.',
      });
    }

    const user = await findUserById(decoded.sub);
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User account no longer exists.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact an administrator.',
      });
    }

    touchSessionActivity(session.id).catch(() => {});

    req.user = user;
    req.session = session;
    next();
  } catch (err) {
    next(err);
  }
}

/**
 * Restricts route access to specified user roles.
 */
export function authorizeRoles(...allowedRoles) {
  return async (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, message: 'Unauthorized' });
      }

      if (!allowedRoles.includes(req.user.role)) {
        return res.status(403).json({
          success: false,
          message: 'Access denied. Insufficient role permissions.',
        });
      }

      if (req.user.role === 'admin' || req.user.role === 'superadmin') {
        const adminRecord = await findAdminByUserId(req.user.id);
        if (adminRecord && !adminRecord.isEnabled) {
          return res.status(403).json({
            success: false,
            message: 'Administrator privileges are currently disabled for this account.',
          });
        }
        req.adminRecord = adminRecord;
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}
