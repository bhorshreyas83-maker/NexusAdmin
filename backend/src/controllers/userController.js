import {
  comparePassword,
  findUserByEmailExcludingId,
  findUserById,
  updateUserById,
} from '../models/User.js';
import { revokeAllUserSessions } from '../models/UserSession.js';
import { getClientIp, logActivity } from '../utils/activityLogger.js';

export async function updateProfile(req, res, next) {
  try {
    const { name, email, phone, department, bio, avatarColor } = req.body;
    const user = await findUserById(req.user.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const updates = {};
    if (email && email.toLowerCase().trim() !== user.email) {
      const normalized = email.toLowerCase().trim();
      const exists = await findUserByEmailExcludingId(normalized, user.id);
      if (exists) {
        return res.status(409).json({
          success: false,
          message: 'Another account is already using this email address.',
        });
      }
      updates.email = normalized;
    }

    if (name !== undefined) updates.name = name.trim();
    if (phone !== undefined) updates.phone = phone.trim();
    if (department !== undefined) updates.department = department.trim();
    if (bio !== undefined) updates.bio = bio.trim();
    if (avatarColor !== undefined) updates.avatarColor = avatarColor;

    const updatedUser = await updateUserById(user.id, updates);

    await logActivity({
      userId: updatedUser.id,
      actorName: updatedUser.name,
      actorEmail: updatedUser.email,
      action: 'Profile Updated',
      category: 'profile',
      status: 'success',
      description: `${updatedUser.name} updated their profile details`,
      ipAddress: getClientIp(req),
    });

    res.json({
      success: true,
      message: 'Profile updated successfully.',
      data: { user: updatedUser },
    });
  } catch (err) {
    next(err);
  }
}

export async function changePassword(req, res, next) {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await findUserById(req.user.id, { includeSecrets: true });

    const isMatch = await comparePassword(currentPassword, user.password);
    if (!isMatch) {
      return res.status(400).json({
        success: false,
        message: 'Current password is incorrect.',
      });
    }

    await updateUserById(user.id, { password: newPassword });
    await revokeAllUserSessions(user.id, req.session.id);

    await logActivity({
      userId: user.id,
      actorName: user.name,
      actorEmail: user.email,
      action: 'Password Changed',
      category: 'security',
      status: 'success',
      description: `${user.name} changed their account password`,
      ipAddress: getClientIp(req),
    });

    res.json({
      success: true,
      message: 'Password changed successfully. Other sessions have been signed out.',
    });
  } catch (err) {
    next(err);
  }
}

export async function updateSettings(req, res, next) {
  try {
    const { theme, emailNotifications, securityAlerts, weeklyDigest } = req.body;
    const user = await findUserById(req.user.id);
    const nextSettings = { ...user.settings };

    if (theme && ['light', 'dark', 'system'].includes(theme)) {
      nextSettings.theme = theme;
    }
    if (typeof emailNotifications === 'boolean') {
      nextSettings.emailNotifications = emailNotifications;
    }
    if (typeof securityAlerts === 'boolean') {
      nextSettings.securityAlerts = securityAlerts;
    }
    if (typeof weeklyDigest === 'boolean') {
      nextSettings.weeklyDigest = weeklyDigest;
    }

    const updatedUser = await updateUserById(user.id, { settings: nextSettings });

    await logActivity({
      userId: updatedUser.id,
      actorName: updatedUser.name,
      actorEmail: updatedUser.email,
      action: 'Settings Updated',
      category: 'profile',
      status: 'info',
      description: `${updatedUser.name} updated workspace preferences`,
      ipAddress: getClientIp(req),
    });

    res.json({
      success: true,
      message: 'Settings saved successfully.',
      data: { settings: updatedUser.settings, user: updatedUser },
    });
  } catch (err) {
    next(err);
  }
}
