import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import request from 'supertest';
import app from '../src/app.js';
import {
  createPasswordResetToken,
  generateSessionToken,
  hashResetToken,
  parseDurationToMs,
  verifySessionToken,
} from '../src/utils/tokenUtils.js';

describe('Backend Unit & Validation Tests', () => {
  it('parses duration strings accurately', () => {
    assert.equal(parseDurationToMs('30s'), 30 * 1000);
    assert.equal(parseDurationToMs('15m'), 15 * 60 * 1000);
    assert.equal(parseDurationToMs('2h'), 2 * 60 * 60 * 1000);
    assert.equal(parseDurationToMs('30d'), 30 * 24 * 60 * 60 * 1000);
  });

  it('generates and verifies JWT session tokens', () => {
    const { token, expiresAt } = generateSessionToken({
      userId: '507f1f77bcf86cd799439011',
      role: 'admin',
      tokenId: 'session-uuid-1',
      rememberMe: true,
    });

    assert.ok(expiresAt.getTime() > Date.now() + 20 * 24 * 60 * 60 * 1000);
    const decoded = verifySessionToken(token);
    assert.equal(decoded.sub, '507f1f77bcf86cd799439011');
    assert.equal(decoded.role, 'admin');
    assert.equal(decoded.jti, 'session-uuid-1');
  });

  it('creates and hashes password reset tokens deterministically', () => {
    const { rawToken, hashedToken, expiresAt } = createPasswordResetToken();
    assert.equal(rawToken.length, 64);
    assert.equal(hashedToken, hashResetToken(rawToken));
    assert.ok(expiresAt.getTime() > Date.now());
  });

  it('GET /api/health returns 200 OK', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.status, 'ok');
  });

  it('POST /api/auth/register rejects invalid payloads with 400 validation error', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'A',
      email: 'not-an-email',
      password: 'weak',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
    assert.ok(Array.isArray(res.body.errors));
  });

  it('POST /api/auth/login rejects missing password with 400', async () => {
    const res = await request(app).post('/api/auth/login').send({
      email: 'user@example.com',
      password: '',
    });
    assert.equal(res.status, 400);
    assert.equal(res.body.success, false);
  });

  it('Protected routes reject unauthenticated requests with 401', async () => {
    const res = await request(app).get('/api/dashboard/overview');
    assert.equal(res.status, 401);
    assert.equal(res.body.success, false);
  });

  it('Unknown routes return 404 JSON error', async () => {
    const res = await request(app).get('/api/does-not-exist');
    assert.equal(res.status, 404);
    assert.equal(res.body.success, false);
  });
});
