import crypto from 'node:crypto';
import { query } from '../config/db.js';

export function formatSession(row) {
  if (!row) return null;
  return {
    _id: row.id,
    id: row.id,
    userId: row.user_id,
    loginType: row.login_type,
    rememberMe: Boolean(row.remember_me),
    ipAddress: row.ip_address,
    userAgent: row.user_agent,
    isActive: Boolean(row.is_active),
    lastActivityAt: row.last_activity_at,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function createSession({
  userId,
  tokenId,
  loginType = 'user',
  rememberMe = false,
  ipAddress = 'unknown',
  userAgent = 'unknown',
  expiresAt,
}) {
  const id = crypto.randomUUID();
  await query(
    `INSERT INTO user_sessions (
      id, user_id, token_id, login_type, remember_me, ip_address, user_agent, is_active, last_activity_at, expires_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, UTC_TIMESTAMP(3), ?)`,
    [id, userId, tokenId, loginType, rememberMe ? 1 : 0, ipAddress, userAgent, expiresAt]
  );

  const rows = await query('SELECT * FROM user_sessions WHERE id = ? LIMIT 1', [id]);
  return formatSession(rows[0]);
}

export async function findActiveSession({ tokenId, userId }) {
  const rows = await query(
    `SELECT * FROM user_sessions
     WHERE token_id = ? AND user_id = ? AND is_active = 1 AND expires_at > UTC_TIMESTAMP(3)
     LIMIT 1`,
    [tokenId, userId]
  );
  return formatSession(rows[0]);
}

export async function touchSessionActivity(sessionId) {
  await query('UPDATE user_sessions SET last_activity_at = UTC_TIMESTAMP(3) WHERE id = ?', [
    sessionId,
  ]);
}

export async function findActiveSessionsByUser(userId) {
  const rows = await query(
    `SELECT * FROM user_sessions
     WHERE user_id = ? AND is_active = 1 AND expires_at > UTC_TIMESTAMP(3)
     ORDER BY last_activity_at DESC`,
    [userId]
  );
  return rows.map(formatSession);
}

export async function revokeSessionForUser(sessionId, userId) {
  await query('UPDATE user_sessions SET is_active = 0 WHERE id = ? AND user_id = ?', [
    sessionId,
    userId,
  ]);
  const rows = await query('SELECT * FROM user_sessions WHERE id = ? AND user_id = ? LIMIT 1', [
    sessionId,
    userId,
  ]);
  return formatSession(rows[0]);
}

export async function deactivateSessionById(sessionId) {
  await query('UPDATE user_sessions SET is_active = 0 WHERE id = ?', [sessionId]);
}

export async function revokeAllUserSessions(userId, exceptSessionId = null) {
  if (exceptSessionId) {
    await query(
      'UPDATE user_sessions SET is_active = 0 WHERE user_id = ? AND id <> ? AND is_active = 1',
      [userId, exceptSessionId]
    );
  } else {
    await query('UPDATE user_sessions SET is_active = 0 WHERE user_id = ? AND is_active = 1', [
      userId,
    ]);
  }
}

export async function deleteSessionsByUserId(userId) {
  await query('DELETE FROM user_sessions WHERE user_id = ?', [userId]);
}

export async function countActiveSessions() {
  const rows = await query(
    'SELECT COUNT(*) AS total FROM user_sessions WHERE is_active = 1 AND expires_at > UTC_TIMESTAMP(3)'
  );
  return Number(rows[0].total);
}
