import crypto from 'node:crypto';
import { query } from '../config/db.js';

function parsePermissions(val) {
  if (!val) return [];
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return [];
    }
  }
  return val;
}

export function formatAdmin(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    userId: row.user_id,
    email: row.email,
    adminLevel: row.admin_level,
    permissions: parsePermissions(row.permissions),
    isEnabled: Boolean(row.is_enabled),
    assignedBy: row.assigned_by,
    lastAdminLogin: row.last_admin_login,
    notes: row.notes,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function findAdminByUserId(userId) {
  const rows = await query('SELECT * FROM admins WHERE user_id = ? LIMIT 1', [userId]);
  return formatAdmin(rows[0]);
}

export async function upsertAdmin({
  userId,
  email,
  adminLevel = 'admin',
  permissions = ['view_analytics', 'manage_users', 'manage_roles', 'manage_activities'],
  isEnabled = true,
  assignedBy = null,
  lastAdminLogin = null,
  notes = '',
}) {
  const id = crypto.randomUUID();
  await query(
    `INSERT INTO admins (
      id, user_id, email, admin_level, permissions, is_enabled, assigned_by, last_admin_login, notes
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    ON DUPLICATE KEY UPDATE
      email = VALUES(email),
      admin_level = VALUES(admin_level),
      is_enabled = VALUES(is_enabled),
      last_admin_login = COALESCE(VALUES(last_admin_login), last_admin_login),
      updated_at = CURRENT_TIMESTAMP(3)`,
    [
      id,
      userId,
      email.toLowerCase().trim(),
      adminLevel,
      JSON.stringify(permissions),
      isEnabled ? 1 : 0,
      assignedBy,
      lastAdminLogin,
      notes,
    ]
  );

  return findAdminByUserId(userId);
}

export async function deleteAdminByUserId(userId) {
  await query('DELETE FROM admins WHERE user_id = ?', [userId]);
}

export async function countEnabledAdmins() {
  const rows = await query('SELECT COUNT(*) AS total FROM admins WHERE is_enabled = 1');
  return Number(rows[0].total);
}

export async function findAllAdminsWithUsers() {
  const rows = await query(`
    SELECT
      a.*,
      u.name AS user_name,
      u.role AS user_role,
      u.is_active AS user_is_active,
      u.last_login AS user_last_login,
      u.avatar_color AS user_avatar_color
    FROM admins a
    JOIN users u ON u.id = a.user_id
    ORDER BY a.created_at DESC
  `);

  return rows.map((row) => ({
    ...formatAdmin(row),
    userId: {
      _id: row.user_id,
      name: row.user_name,
      email: row.email,
      role: row.user_role,
      isActive: Boolean(row.user_is_active),
      lastLogin: row.user_last_login,
      avatarColor: row.user_avatar_color,
    },
  }));
}
