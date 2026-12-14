import { createActivity } from '../models/Activity.js';

export function getClientIp(req) {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket?.remoteAddress || 'unknown';
}

export async function logActivity({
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
}) {
  try {
    await createActivity({
      userId,
      actorName,
      actorEmail,
      action,
      category,
      status,
      description,
      ipAddress,
      revenueAmount,
      metadata,
    });
  } catch (err) {
    console.error('Activity logging error:', err.message);
  }
}
