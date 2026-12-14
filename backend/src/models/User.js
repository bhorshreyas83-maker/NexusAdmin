import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { query } from '../config/db.js';

const DEFAULT_SETTINGS = {
  theme: 'dark',
  emailNotifications: true,
  securityAlerts: true,
  weeklyDigest: false,
};

function parseJson(val, fallback) {
  if (!val) return fallback;
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return fallback;
    }
  }
  return val;
}

export function formatUser(row, includeSecrets = false) {
  if (!row) return null;
  const user = {
    _id: row.id,
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role,
    isActive: Boolean(row.is_active),
    department: row.department,
    phone: row.phone,
    bio: row.bio,
    avatarColor: row.avatar_color,
    revenueContributed: Number(row.revenue_contributed || 0),
    lastLogin: row.last_login,
    settings: parseJson(row.settings, DEFAULT_SETTINGS),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };

  if (includeSecrets) {
    user.password = row.password;
    user.resetPasswordToken = row.reset_password_token;
    user.resetPasswordExpires = row.reset_password_expires;
  }

  return user;
}

export async function hashPassword(plainPassword) {
  const salt = await bcrypt.genSalt(12);
  return bcrypt.hash(plainPassword, salt);
}

export async function comparePassword(plainPassword, hashedPassword) {
  return bcrypt.compare(plainPassword, hashedPassword);
}

export async function findUserByEmail(email, { includeSecrets = false } = {}) {
  const rows = await query('SELECT * FROM users WHERE email = ? LIMIT 1', [
    email.toLowerCase().trim(),
  ]);
  return formatUser(rows[0], includeSecrets);
}

export async function findUserByEmailExcludingId(email, excludeId) {
  const rows = await query('SELECT * FROM users WHERE email = ? AND id <> ? LIMIT 1', [
    email.toLowerCase().trim(),
    excludeId,
  ]);
  return formatUser(rows[0]);
}

export async function findUserById(id, { includeSecrets = false } = {}) {
  const rows = await query('SELECT * FROM users WHERE id = ? LIMIT 1', [id]);
  return formatUser(rows[0], includeSecrets);
}

export async function findUserByResetToken(hashedToken) {
  const rows = await query(
    'SELECT * FROM users WHERE reset_password_token = ? AND reset_password_expires > UTC_TIMESTAMP(3) LIMIT 1',
    [hashedToken]
  );
  return formatUser(rows[0], true);
}

export async function createUser({
  name,
  email,
  password,
  role = 'user',
  isActive = true,
  department = 'General',
  phone = '',
  bio = '',
  avatarColor = '#6366f1',
  revenueContributed = 0,
  lastLogin = null,
  createdAt = new Date(),
}) {
  const id = crypto.randomUUID();
  const passwordHash = await hashPassword(password);

  await query(
    `INSERT INTO users (
      id, name, email, password, role, is_active, department, phone, bio,
      avatar_color, revenue_contributed, last_login, settings, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      name.trim(),
      email.toLowerCase().trim(),
      passwordHash,
      role,
      isActive ? 1 : 0,
      department.trim() || 'General',
      phone.trim(),
      bio.trim(),
      avatarColor,
      Number(revenueContributed) || 0,
      lastLogin,
      JSON.stringify(DEFAULT_SETTINGS),
      createdAt,
      createdAt,
    ]
  );

  return findUserById(id);
}

export async function updateUserById(id, updates) {
  const fields = [];
  const values = [];

  const columnMap = {
    name: 'name',
    email: 'email',
    role: 'role',
    department: 'department',
    phone: 'phone',
    bio: 'bio',
    avatarColor: 'avatar_color',
    revenueContributed: 'revenue_contributed',
    lastLogin: 'last_login',
    resetPasswordToken: 'reset_password_token',
    resetPasswordExpires: 'reset_password_expires',
  };

  for (const [key, col] of Object.entries(columnMap)) {
    if (updates[key] !== undefined) {
      let val = updates[key];
      if (key === 'email' && typeof val === 'string') val = val.toLowerCase().trim();
      if (key === 'name' && typeof val === 'string') val = val.trim();
      fields.push(`${col} = ?`);
      values.push(val);
    }
  }

  if (updates.isActive !== undefined) {
    fields.push('is_active = ?');
    values.push(updates.isActive ? 1 : 0);
  }

  if (updates.password !== undefined) {
    const hashed = await hashPassword(updates.password);
    fields.push('password = ?');
    values.push(hashed);
  }

  if (updates.settings !== undefined) {
    fields.push('settings = ?');
    values.push(JSON.stringify(updates.settings));
  }

  if (fields.length === 0) {
    return findUserById(id);
  }

  values.push(id);
  await query(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);

  return findUserById(id);
}

export async function deleteUserById(id) {
  await query('DELETE FROM users WHERE id = ?', [id]);
}

export async function findUsersPaginated({
  page = 1,
  limit = 10,
  search = '',
  role = '',
  status = '',
  sortBy = 'createdAt',
  sortOrder = 'desc',
}) {
  const conditions = [];
  const params = [];

  if (search) {
    const pattern = `%${search.toLowerCase()}%`;
    conditions.push('(LOWER(name) LIKE ? OR LOWER(email) LIKE ? OR LOWER(department) LIKE ?)');
    params.push(pattern, pattern, pattern);
  }

  if (role && role !== 'all') {
    conditions.push('role = ?');
    params.push(role);
  }

  if (status === 'active') {
    conditions.push('is_active = 1');
  } else if (status === 'inactive') {
    conditions.push('is_active = 0');
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const sortColMap = {
    name: 'name',
    email: 'email',
    role: 'role',
    createdAt: 'created_at',
    revenueContributed: 'revenue_contributed',
    lastLogin: 'last_login',
  };
  const sortColumn = sortColMap[sortBy] || 'created_at';
  const orderDir = sortOrder === 'asc' ? 'ASC' : 'DESC';
  const offset = (page - 1) * limit;

  const [listRows, countRows, activeRows, adminRows] = await Promise.all([
    query(
      `SELECT * FROM users ${whereClause} ORDER BY ${sortColumn} ${orderDir} LIMIT ? OFFSET ?`,
      [...params, Number(limit), Number(offset)]
    ),
    query(`SELECT COUNT(*) AS total FROM users ${whereClause}`, params),
    query('SELECT COUNT(*) AS total FROM users WHERE is_active = 1'),
    query("SELECT COUNT(*) AS total FROM users WHERE role IN ('admin', 'superadmin')"),
  ]);

  return {
    users: listRows.map((r) => formatUser(r)),
    total: Number(countRows[0].total),
    activeTotal: Number(activeRows[0].total),
    adminTotal: Number(adminRows[0].total),
  };
}

export async function countAllUsers() {
  const rows = await query('SELECT COUNT(*) AS total FROM users');
  return Number(rows[0].total);
}

export async function getUserOverviewStats() {
  const rows = await query(`
    SELECT
      COUNT(*) AS total_users,
      COALESCE(SUM(CASE WHEN is_active = 1 THEN 1 ELSE 0 END), 0) AS active_users,
      COALESCE(SUM(CASE WHEN is_active = 0 THEN 1 ELSE 0 END), 0) AS inactive_users,
      COALESCE(SUM(revenue_contributed), 0) AS user_revenue
    FROM users
  `);
  const r = rows[0];
  return {
    total_users: Number(r.total_users),
    active_users: Number(r.active_users),
    inactive_users: Number(r.inactive_users),
    user_revenue: Number(r.user_revenue),
  };
}

export async function getRoleDistribution() {
  const rows = await query('SELECT role, COUNT(*) AS count FROM users GROUP BY role');
  return rows.map((r) => ({ role: r.role, count: Number(r.count) }));
}

export async function getUserGrowthTimeline(startDate, range) {
  const format = range === '12m' ? '%Y-%m' : '%Y-%m-%d';
  const rows = await query(
    `SELECT DATE_FORMAT(created_at, ?) AS bucket, COUNT(*) AS count
     FROM users
     WHERE created_at >= ?
     GROUP BY bucket`,
    [format, startDate]
  );
  return rows.map((r) => ({ bucket: r.bucket, count: Number(r.count) }));
}
