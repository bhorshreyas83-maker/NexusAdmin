import { deleteAdminByUserId, findAllAdminsWithUsers, upsertAdmin } from '../models/Admin.js';
import {
  createUser as createUserRecord,
  deleteUserById,
  findUserByEmail,
  findUserByEmailExcludingId,
  findUserById,
  findUsersPaginated,
  updateUserById,
} from '../models/User.js';
import { deleteSessionsByUserId, revokeAllUserSessions } from '../models/UserSession.js';
import { getClientIp, logActivity } from '../utils/activityLogger.js';

async function syncAdminRecord(targetUser, actorUserId) {
  const isAdmin = targetUser.role === 'admin' || targetUser.role === 'superadmin';
  if (isAdmin) {
    await upsertAdmin({
      userId: targetUser.id,
      email: targetUser.email,
      adminLevel: targetUser.role,
      isEnabled: targetUser.isActive,
      assignedBy: actorUserId,
      permissions:
        targetUser.role === 'superadmin'
          ? ['view_analytics', 'manage_users', 'manage_roles', 'manage_activities', 'system_settings']
          : ['view_analytics', 'manage_users', 'manage_roles', 'manage_activities'],
    });
  } else {
    await deleteAdminByUserId(targetUser.id);
  }
}

export async function getUsers(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 10));
    const search = (req.query.search || '').trim();
    const role = (req.query.role || '').trim();
    const status = (req.query.status || '').trim();
    const sortBy = ['name', 'email', 'role', 'createdAt', 'revenueContributed', 'lastLogin'].includes(
      req.query.sortBy
    )
      ? req.query.sortBy
      : 'createdAt';
    const sortOrder = req.query.sortOrder === 'asc' ? 'asc' : 'desc';

    const result = await findUsersPaginated({
      page,
      limit,
      search,
      role,
      status,
      sortBy,
      sortOrder,
    });

    res.json({
      success: true,
      data: {
        users: result.users,
        pagination: {
          total: result.total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(result.total / limit)),
        },
        summary: {
          totalFiltered: result.total,
          activeTotal: result.activeTotal,
          adminTotal: result.adminTotal,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function createUser(req, res, next) {
  try {
    const {
      name,
      email,
      password,
      role = 'user',
      isActive = true,
      department = 'General',
      phone = '',
      revenueContributed = 0,
    } = req.body;

    const normalizedEmail = email.toLowerCase().trim();
    const exists = await findUserByEmail(normalizedEmail);
    if (exists) {
      return res.status(409).json({
        success: false,
        message: 'A user with this email already exists.',
      });
    }

    if (role === 'superadmin' && req.user.role !== 'superadmin') {
      return res.status(403).json({
        success: false,
        message: 'Only a Super Admin can create another Super Admin.',
      });
    }

    const user = await createUserRecord({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role,
      isActive: Boolean(isActive),
      department: department.trim(),
      phone: phone.trim(),
      revenueContributed: Number(revenueContributed) || 0,
    });

    await syncAdminRecord(user, req.user.id);

    await logActivity({
      userId: req.user.id,
      actorName: req.user.name,
      actorEmail: req.user.email,
      action: 'User Created',
      category: 'user_management',
      status: 'success',
      description: `Admin ${req.user.name} created user ${user.name} (${user.role})`,
      ipAddress: getClientIp(req),
      revenueAmount: user.revenueContributed,
    });

    res.status(201).json({
      success: true,
      message: 'User created successfully.',
      data: { user },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUser(req, res, next) {
  try {
    const { id } = req.params;
    const { name, email, role, isActive, department, phone, revenueContributed, password } = req.body;

    const target = await findUserById(id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const isSelf = String(target.id) === String(req.user.id);
    if (isSelf && isActive === false) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own currently signed-in account.',
      });
    }
    if (isSelf && role && role !== target.role) {
      return res.status(400).json({
        success: false,
        message: 'You cannot change your own role.',
      });
    }
    if (role === 'superadmin' && req.user.role !== 'superadmin') {
      return res.status(403).json({
        success: false,
        message: 'Only a Super Admin can assign the superadmin role.',
      });
    }

    const updates = {};
    if (email && email.toLowerCase().trim() !== target.email) {
      const normalized = email.toLowerCase().trim();
      const duplicate = await findUserByEmailExcludingId(normalized, target.id);
      if (duplicate) {
        return res.status(409).json({
          success: false,
          message: 'Another user is already registered with this email.',
        });
      }
      updates.email = normalized;
    }

    if (name !== undefined) updates.name = name.trim();
    if (role !== undefined) updates.role = role;
    if (typeof isActive === 'boolean') updates.isActive = isActive;
    if (department !== undefined) updates.department = department.trim();
    if (phone !== undefined) updates.phone = phone.trim();
    if (revenueContributed !== undefined) updates.revenueContributed = Number(revenueContributed) || 0;
    if (password && password.trim().length >= 8) {
      updates.password = password;
    }

    const updatedTarget = await updateUserById(target.id, updates);
    await syncAdminRecord(updatedTarget, req.user.id);

    if (!updatedTarget.isActive) {
      await revokeAllUserSessions(updatedTarget.id);
    }

    await logActivity({
      userId: req.user.id,
      actorName: req.user.name,
      actorEmail: req.user.email,
      action: 'User Updated',
      category: 'user_management',
      status: 'info',
      description: `Admin ${req.user.name} updated user ${updatedTarget.name}`,
      ipAddress: getClientIp(req),
    });

    res.json({
      success: true,
      message: 'User updated successfully.',
      data: { user: updatedTarget },
    });
  } catch (err) {
    next(err);
  }
}

export async function toggleUserStatus(req, res, next) {
  try {
    const { id } = req.params;
    const target = await findUserById(id);
    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (String(target.id) === String(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot deactivate your own account.',
      });
    }

    const nextActive = !target.isActive;
    const updatedTarget = await updateUserById(target.id, { isActive: nextActive });
    await syncAdminRecord(updatedTarget, req.user.id);

    if (!updatedTarget.isActive) {
      await revokeAllUserSessions(updatedTarget.id);
    }

    await logActivity({
      userId: req.user.id,
      actorName: req.user.name,
      actorEmail: req.user.email,
      action: updatedTarget.isActive ? 'Account Activated' : 'Account Deactivated',
      category: 'user_management',
      status: updatedTarget.isActive ? 'success' : 'warning',
      description: `Admin ${req.user.name} ${updatedTarget.isActive ? 'activated' : 'deactivated'} ${updatedTarget.email}`,
      ipAddress: getClientIp(req),
    });

    res.json({
      success: true,
      message: `User account ${updatedTarget.isActive ? 'activated' : 'deactivated'} successfully.`,
      data: { user: updatedTarget },
    });
  } catch (err) {
    next(err);
  }
}

export async function updateUserRole(req, res, next) {
  try {
    const { id } = req.params;
    const { role } = req.body;
    const target = await findUserById(id);

    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (String(target.id) === String(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot modify your own role.',
      });
    }

    if (role === 'superadmin' && req.user.role !== 'superadmin') {
      return res.status(403).json({
        success: false,
        message: 'Only a Super Admin can assign the superadmin role.',
      });
    }

    const previousRole = target.role;
    const updatedTarget = await updateUserById(target.id, { role });
    await syncAdminRecord(updatedTarget, req.user.id);

    await logActivity({
      userId: req.user.id,
      actorName: req.user.name,
      actorEmail: req.user.email,
      action: 'Role Changed',
      category: 'user_management',
      status: 'info',
      description: `Admin ${req.user.name} changed ${updatedTarget.name}'s role from ${previousRole} to ${role}`,
      ipAddress: getClientIp(req),
    });

    res.json({
      success: true,
      message: `User role updated to ${role}.`,
      data: { user: updatedTarget },
    });
  } catch (err) {
    next(err);
  }
}

export async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;
    const target = await findUserById(id);

    if (!target) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    if (String(target.id) === String(req.user.id)) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account while signed in.',
      });
    }

    if (target.role === 'superadmin' && req.user.role !== 'superadmin') {
      return res.status(403).json({
        success: false,
        message: 'Only a Super Admin can delete a Super Admin account.',
      });
    }

    await deleteSessionsByUserId(target.id);
    await deleteAdminByUserId(target.id);
    await deleteUserById(target.id);

    await logActivity({
      userId: req.user.id,
      actorName: req.user.name,
      actorEmail: req.user.email,
      action: 'User Deleted',
      category: 'user_management',
      status: 'warning',
      description: `Admin ${req.user.name} deleted user ${target.name} (${target.email})`,
      ipAddress: getClientIp(req),
    });

    res.json({
      success: true,
      message: 'User deleted permanently.',
    });
  } catch (err) {
    next(err);
  }
}

export async function getAdmins(_req, res, next) {
  try {
    const admins = await findAllAdminsWithUsers();
    res.json({
      success: true,
      data: { admins },
    });
  } catch (err) {
    next(err);
  }
}
