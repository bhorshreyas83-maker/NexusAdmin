import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';

function getJwtSecret() {
  return process.env.JWT_SECRET || 'dev_fallback_secret_change_in_production_64chars_min';
}

/**
 * Parse shorthand duration strings like "1d", "30d", "12h" into milliseconds.
 */
export function parseDurationToMs(durationStr) {
  const match = /^(\d+)([smhd])$/.exec(String(durationStr || '1d').trim());
  if (!match) return 24 * 60 * 60 * 1000;
  const value = Number(match[1]);
  const unit = match[2];
  const multipliers = {
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return value * multipliers[unit];
}

export function generateSessionToken({ userId, role, tokenId, rememberMe = false }) {
  const expiresIn = rememberMe
    ? process.env.JWT_REMEMBER_EXPIRES_IN || '30d'
    : process.env.JWT_EXPIRES_IN || '1d';

  const token = jwt.sign(
    {
      sub: String(userId),
      role,
      jti: tokenId,
    },
    getJwtSecret(),
    { expiresIn }
  );

  const expiresAt = new Date(Date.now() + parseDurationToMs(expiresIn));
  return { token, expiresAt };
}

export function verifySessionToken(token) {
  return jwt.verify(token, getJwtSecret());
}

export function createPasswordResetToken() {
  const rawToken = crypto.randomBytes(32).toString('hex');
  const hashedToken = crypto.createHash('sha256').update(rawToken).digest('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 minutes
  return { rawToken, hashedToken, expiresAt };
}

export function hashResetToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}
