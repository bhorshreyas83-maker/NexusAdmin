import crypto from 'node:crypto';
import { query } from '../config/db.js';

function parseMetadata(val) {
  if (!val) return {};
  if (typeof val === 'string') {
    try {
      return JSON.parse(val);
    } catch {
      return {};
    }
  }
  return val;
}

export function formatActivity(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    userId: row.user_id,
    actorName: row.actor_name,
    actorEmail: row.actor_email,
    action: row.action,
    category: row.category,
    status: row.status,
    description: row.description,
    ipAddress: row.ip_address,
    revenueAmount: Number(row.revenue_amount || 0),
    metadata: parseMetadata(row.metadata),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createActivity({
  userId = null,
  actorName = 'System',
  actorEmail = '',
  action,
  category = 'system',
  status = 'info',
  description,
  ipAddress = '',
  revenueAmount = 0,
  metadata = {},
  createdAt = new Date(),
}) {
  const id = crypto.randomUUID();
  await query(
    `INSERT INTO activities (
      id, user_id, actor_name, actor_email, action, category, status,
      description, ip_address, revenue_amount, metadata, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      id,
      userId,
      actorName,
      actorEmail,
      action,
      category,
      status,
      description,
      ipAddress,
      Number(revenueAmount) || 0,
      JSON.stringify(metadata),
      createdAt,
      createdAt,
    ]
  );

  const rows = await query('SELECT * FROM activities WHERE id = ? LIMIT 1', [id]);
  return formatActivity(rows[0]);
}

export async function findRecentActivities(limit = 10) {
  const rows = await query('SELECT * FROM activities ORDER BY created_at DESC LIMIT ?', [
    Number(limit),
  ]);
  return rows.map(formatActivity);
}

export async function findActivitiesPaginated({
  page = 1,
  limit = 15,
  userId = null,
  category = '',
  status = '',
  search = '',
}) {
  const conditions = [];
  const params = [];

  if (userId) {
    conditions.push('user_id = ?');
    params.push(userId);
  }
  if (category && category !== 'all') {
    conditions.push('category = ?');
    params.push(category);
  }
  if (status && status !== 'all') {
    conditions.push('status = ?');
    params.push(status);
  }
  if (search) {
    const pattern = `%${search.toLowerCase()}%`;
    conditions.push('(LOWER(actor_name) LIKE ? OR LOWER(action) LIKE ? OR LOWER(description) LIKE ?)');
    params.push(pattern, pattern, pattern);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const [rows, countRows] = await Promise.all([
    query(`SELECT * FROM activities ${whereClause} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [
      ...params,
      Number(limit),
      Number(offset),
    ]),
    query(`SELECT COUNT(*) AS total FROM activities ${whereClause}`, params),
  ]);

  return {
    activities: rows.map(formatActivity),
    total: Number(countRows[0].total),
  };
}

export async function getActivityRevenueTotal() {
  const rows = await query('SELECT COALESCE(SUM(revenue_amount), 0) AS total FROM activities');
  return Number(rows[0].total);
}

export async function getActivityCategoryCounts() {
  const rows = await query('SELECT category, COUNT(*) AS count FROM activities GROUP BY category');
  return rows.map((r) => ({ category: r.category, count: Number(r.count) }));
}

export async function getActivityTimeline(startDate, range) {
  const format = range === '12m' ? '%Y-%m' : '%Y-%m-%d';
  const rows = await query(
    `SELECT
       DATE_FORMAT(created_at, ?) AS bucket,
       COALESCE(SUM(revenue_amount), 0) AS revenue,
       COUNT(*) AS events
     FROM activities
     WHERE created_at >= ?
     GROUP BY bucket`,
    [format, startDate]
  );
  return rows.map((r) => ({
    bucket: r.bucket,
    revenue: Number(r.revenue),
    events: Number(r.events),
  }));
}
