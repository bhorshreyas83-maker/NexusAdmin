import crypto from 'node:crypto';
import { findAdminByUserId, upsertAdmin } from '../models/Admin.js';
import {
  comparePassword,
  createUser,
  findUserByEmail,
  findUserById,
  findUserByResetToken,
  updateUserById,
} from '../models/User.js';
import {
  createSession,
  deactivateSessionById,
  findActiveSessionsByUser,
  revokeAllUserSessions,
  revokeSessionForUser,
} from '../models/UserSession.js';
import { getClientIp, logActivity } from '../utils/activityLogger.js';
import { sendPasswordResetEmail } from '../utils/emailService.js';
import {
  createPasswordResetToken,
  generateSessionToken,
  hashResetToken,
} from '../utils/tokenUtils.js';

async function createUserSessionRecord({ user, req, rememberMe = false, loginType = 'user' }) {
  const tokenId = crypto.randomUUID();
  const { token, expiresAt } = generateSessionToken({
    userId: user.id,
    role: user.role,
    tokenId,
    rememberMe,
  });

  const session = await createSession({
    userId: user.id,
    tokenId,
    loginType,
    rememberMe,
    ipAddress: getClientIp(req),
    userAgent: req.headers['user-agent'] || 'unknown',
    expiresAt,
  });

  return { token, expiresAt, session };
}

export async function register(req, res, next) {
  try {
    const { name, email, password, department } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const existingUser = await findUserByEmail(normalizedEmail);
    if (existingUser) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }

    const avatarPalette = ['#6366f1', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6'];
    const avatarColor = avatarPalette[Math.floor(Math.random() * avatarPalette.length)];

    const user = await createUser({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: 'user',
      department: department?.trim() || 'General',
      avatarColor,
      lastLogin: new Date(),
    });

    const { token, expiresAt } = await createUserSessionRecord({
      user,
      req,
      rememberMe: false,
      loginType: 'user',
    });

    await logActivity({
      userId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      action: 'User Registered',
      category: 'auth',
      status: 'success',
      description: `${user.name} created a new account`,
      ipAddress: getClientIp(req),
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully.',
      data: {
        user,
        token,
        expiresAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password, rememberMe = false } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await findUserByEmail(normalizedEmail, { includeSecrets: true });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (!user.isActive) {
      await logActivity({
        userId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        action: 'Blocked Login Attempt',
        category: 'security',
        status: 'warning',
        description: `Deactivated account ${user.email} attempted to sign in`,
        ipAddress: getClientIp(req),
      });

      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Please contact an administrator.',
      });
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      await logActivity({
        userId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        action: 'Failed Login Attempt',
        category: 'security',
        status: 'error',
        description: `Invalid password entered for ${user.email}`,
        ipAddress: getClientIp(req),
      });

      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    const updatedUser = await updateUserById(user.id, { lastLogin: new Date() });

    const loginType = user.role === 'admin' || user.role === 'superadmin' ? 'admin' : 'user';
    if (loginType === 'admin') {
      await upsertAdmin({
        userId: user.id,
        email: user.email,
        adminLevel: user.role,
        lastAdminLogin: new Date(),
      });
    }

    const { token, expiresAt } = await createUserSessionRecord({
      user: updatedUser,
      req,
      rememberMe: Boolean(rememberMe),
      loginType,
    });

    await logActivity({
      userId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      action: 'User Login',
      category: 'auth',
      status: 'success',
      description: `${user.name} signed in${rememberMe ? ' (Remember Me enabled)' : ''}`,
      ipAddress: getClientIp(req),
    });

    res.json({
      success: true,
      message: 'Signed in successfully.',
      data: {
        user: updatedUser,
        token,
        expiresAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function adminLogin(req, res, next) {
  try {
    const { email, password, rememberMe = false } = req.body;
    const normalizedEmail = email.toLowerCase().trim();

    const user = await findUserByEmail(normalizedEmail, { includeSecrets: true });
    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator credentials.',
      });
    }

    const isAdminRole = user.role === 'admin' || user.role === 'superadmin';
    if (!isAdminRole) {
      await logActivity({
        userId: user.id,
        actorName: user.name,
        actorEmail: user.email,
        action: 'Unauthorized Admin Portal Access',
        category: 'security',
        status: 'warning',
        description: `Non-admin user ${user.email} attempted admin portal login`,
        ipAddress: getClientIp(req),
      });

      return res.status(403).json({
        success: false,
        message: 'Access denied. This portal is restricted to administrators.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'This administrator account has been deactivated.',
      });
    }

    const isMatch = await comparePassword(password, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid administrator credentials.',
      });
    }

    const existingAdmin = await findAdminByUserId(user.id);
    if (existingAdmin && !existingAdmin.isEnabled) {
      return res.status(403).json({
        success: false,
        message: 'Administrator privileges are disabled for this account.',
      });
    }

    const adminRecord = await upsertAdmin({
      userId: user.id,
      email: user.email,
      adminLevel: user.role,
      lastAdminLogin: new Date(),
    });

    const sanitizedUser = await updateUserById(user.id, { lastLogin: new Date() });

    const { token, expiresAt } = await createUserSessionRecord({
      user: sanitizedUser,
      req,
      rememberMe: Boolean(rememberMe),
      loginType: 'admin',
    });

    await logActivity({
      userId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      action: 'Admin Login',
      category: 'auth',
      status: 'success',
      description: `Administrator ${user.name} signed in via Admin Portal`,
      ipAddress: getClientIp(req),
    });

    res.json({
      success: true,
      message: 'Administrator signed in successfully.',
      data: {
        user: sanitizedUser,
        admin: adminRecord,
        token,
        expiresAt,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function logout(req, res, next) {
  try {
    if (req.session) {
      await deactivateSessionById(req.session.id);
    }

    await logActivity({
      userId: req.user.id,
      actorName: req.user.name,
      actorEmail: req.user.email,
      action: 'User Logout',
      category: 'auth',
      status: 'info',
      description: `${req.user.name} signed out`,
      ipAddress: getClientIp(req),
    });

    res.json({
      success: true,
      message: 'Signed out successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req, res, next) {
  try {
    let adminProfile = null;
    if (req.user.role === 'admin' || req.user.role === 'superadmin') {
      adminProfile = await findAdminByUserId(req.user.id);
    }

    res.json({
      success: true,
      data: {
        user: req.user,
        admin: adminProfile,
        currentSessionId: req.session?.id,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getSessions(req, res, next) {
  try {
    const sessions = await findActiveSessionsByUser(req.user.id);
    res.json({
      success: true,
      data: {
        sessions,
        currentSessionId: req.session?.id,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function revokeSession(req, res, next) {
  try {
    const { sessionId } = req.params;
    const revoked = await revokeSessionForUser(sessionId, req.user.id);

    if (!revoked) {
      return res.status(404).json({
        success: false,
        message: 'Session not found.',
      });
    }

    await logActivity({
      userId: req.user.id,
      actorName: req.user.name,
      actorEmail: req.user.email,
      action: 'Session Revoked',
      category: 'security',
      status: 'info',
      description: `${req.user.name} revoked an active session`,
      ipAddress: getClientIp(req),
    });

    res.json({
      success: true,
      message: 'Session revoked successfully.',
    });
  } catch (err) {
    next(err);
  }
}

export async function forgotPassword(req, res, next) {
  try {
    const { email } = req.body;
    const normalizedEmail = email.toLowerCase().trim();
    const user = await findUserByEmail(normalizedEmail);

    if (!user) {
      return res.json({
        success: true,
        message: 'If an account exists with that email, password reset instructions have been sent.',
      });
    }

    const { rawToken, hashedToken, expiresAt } = createPasswordResetToken();
    await updateUserById(user.id, {
      resetPasswordToken: hashedToken,
      resetPasswordExpires: expiresAt,
    });

    const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
    const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

    const mailResult = await sendPasswordResetEmail({
      to: user.email,
      name: user.name,
      resetUrl,
    });

    await logActivity({
      userId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      action: 'Password Reset Requested',
      category: 'security',
      status: 'info',
      description: `Password reset requested for ${user.email}`,
      ipAddress: getClientIp(req),
    });

    const isDevPreview = process.env.NODE_ENV !== 'production' && !mailResult.delivered;

    res.json({
      success: true,
      message: 'If an account exists with that email, password reset instructions have been sent.',
      ...(isDevPreview && {
        devPreview: {
          resetToken: rawToken,
          resetUrl,
          note: 'Shown only in non-production when SMTP is not configured.',
        },
      }),
    });
  } catch (err) {
    next(err);
  }
}

export async function resetPassword(req, res, next) {
  try {
    const { token, password } = req.body;
    const hashedToken = hashResetToken(token);

    const user = await findUserByResetToken(hashedToken);
    if (!user) {
      return res.status(400).json({
        success: false,
        message: 'Password reset token is invalid or has expired.',
      });
    }

    await updateUserById(user.id, {
      password,
      resetPasswordToken: null,
      resetPasswordExpires: null,
    });

    await revokeAllUserSessions(user.id);

    await logActivity({
      userId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      action: 'Password Reset Completed',
      category: 'security',
      status: 'success',
      description: `${user.name} successfully reset their password`,
      ipAddress: getClientIp(req),
    });

    res.json({
      success: true,
      message: 'Password has been reset successfully. You can now sign in with your new password.',
    });
  } catch (err) {
    next(err);
  }
}
