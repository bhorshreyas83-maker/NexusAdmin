import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import request from 'supertest';
import app from '../src/app.js';
import { connectDB, disconnectDB, query } from '../src/config/db.js';
import { upsertAdmin } from '../src/models/Admin.js';
import { createUser } from '../src/models/User.js';

const runIntegration = Boolean(process.env.TEST_MYSQL === 'true');

let adminToken;
let userToken;
let createdUserId;
let resetTokenPreview;

describe('NexusAdmin MySQL API Integration Tests', { skip: !runIntegration }, () => {
  before(async () => {
    await connectDB();
    await query('DELETE FROM activities');
    await query('DELETE FROM user_sessions');
    await query('DELETE FROM admins');
    await query('DELETE FROM users');

    const admin = await createUser({
      name: 'Test Admin',
      email: 'admin@test.dev',
      password: 'Password123',
      role: 'superadmin',
      isActive: true,
      revenueContributed: 5000,
    });
    await upsertAdmin({
      userId: admin.id,
      email: admin.email,
      adminLevel: 'superadmin',
      isEnabled: true,
    });
  });

  after(async () => {
    await disconnectDB();
  });

  it('GET /api/db/test returns connected MySQL status', async () => {
    const res = await request(app).get('/api/db/test');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.data.connected, true);
  });

  it('POST /api/auth/register creates a standard user and session', async () => {
    const res = await request(app).post('/api/auth/register').send({
      name: 'Jane Doe',
      email: 'jane@example.com',
      password: 'Password123',
      department: 'Product',
    });

    assert.equal(res.status, 201);
    assert.ok(res.body.data.token);
    assert.equal(res.body.data.user.role, 'user');
    userToken = res.body.data.token;
    createdUserId = res.body.data.user._id;
  });

  it('POST /api/auth/admin/login blocks non-admin and allows superadmin', async () => {
    const denied = await request(app).post('/api/auth/admin/login').send({
      email: 'jane@example.com',
      password: 'Password123',
    });
    assert.equal(denied.status, 403);

    const allowed = await request(app).post('/api/auth/admin/login').send({
      email: 'admin@test.dev',
      password: 'Password123',
    });
    assert.equal(allowed.status, 200);
    adminToken = allowed.body.data.token;
  });

  it('GET /api/dashboard/overview returns stats and charts', async () => {
    const res = await request(app)
      .get('/api/dashboard/overview?range=7d')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(res.status, 200);
    assert.equal(res.body.data.stats.totalUsers, 2);
  });

  it('Forgot & Reset password flow works end-to-end', async () => {
    const forgotRes = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'jane@example.com' });
    assert.equal(forgotRes.status, 200);
    resetTokenPreview = forgotRes.body.devPreview?.resetToken;
    assert.ok(resetTokenPreview);

    const resetRes = await request(app).post('/api/auth/reset-password').send({
      token: resetTokenPreview,
      password: 'NewPassword456',
    });
    assert.equal(resetRes.status, 200);
    assert.ok(createdUserId);
    assert.ok(userToken);
  });
});
