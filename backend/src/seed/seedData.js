import '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import { createActivity } from '../models/Activity.js';
import { upsertAdmin } from '../models/Admin.js';
import { countAllUsers, createUser } from '../models/User.js';

const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000);

async function seedDatabase() {
  await connectDB();

  const existingUsers = await countAllUsers();
  if (existingUsers > 0) {
    console.log(
      `Database already contains ${existingUsers} users. Skipping seed to preserve existing data.`
    );
    await disconnectDB();
    return;
  }

  const adminName = process.env.SEED_ADMIN_NAME || 'Alex Morgan';
  const adminEmail = (process.env.SEED_ADMIN_EMAIL || 'admin@nexusadmin.dev').toLowerCase();
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Admin@12345';

  const superAdmin = await createUser({
    name: adminName,
    email: adminEmail,
    password: adminPassword,
    role: 'superadmin',
    isActive: true,
    department: 'Executive',
    phone: '+1 (415) 555-0101',
    bio: 'Platform Super Administrator overseeing security, analytics, and user operations.',
    avatarColor: '#6366f1',
    revenueContributed: 18400,
    lastLogin: daysAgo(0),
    createdAt: daysAgo(29),
  });

  const opsAdmin = await createUser({
    name: 'Sarah Chen',
    email: 'sarah.chen@nexusadmin.dev',
    password: adminPassword,
    role: 'admin',
    isActive: true,
    department: 'Operations',
    phone: '+1 (415) 555-0102',
    bio: 'Operations Admin managing customer onboarding and billing workflows.',
    avatarColor: '#0ea5e9',
    revenueContributed: 12950,
    lastLogin: daysAgo(1),
    createdAt: daysAgo(26),
  });

  await upsertAdmin({
    userId: superAdmin.id,
    email: superAdmin.email,
    adminLevel: 'superadmin',
    permissions: ['view_analytics', 'manage_users', 'manage_roles', 'manage_activities', 'system_settings'],
    isEnabled: true,
    lastAdminLogin: daysAgo(0),
    notes: 'Primary seeded super administrator',
  });

  await upsertAdmin({
    userId: opsAdmin.id,
    email: opsAdmin.email,
    adminLevel: 'admin',
    permissions: ['view_analytics', 'manage_users', 'manage_roles', 'manage_activities'],
    isEnabled: true,
    assignedBy: superAdmin.id,
    lastAdminLogin: daysAgo(1),
  });

  const sampleUsersData = [
    { name: 'Marcus Vance', email: 'marcus.vance@acme.io', role: 'moderator', department: 'Engineering', revenue: 8400, days: 24, active: true, color: '#10b981' },
    { name: 'Elena Rostova', email: 'elena.rostova@acme.io', role: 'user', department: 'Sales', revenue: 15200, days: 22, active: true, color: '#f59e0b' },
    { name: 'Devon Brooks', email: 'devon.brooks@acme.io', role: 'user', department: 'Product', revenue: 6750, days: 20, active: true, color: '#8b5cf6' },
    { name: 'Priya Patel', email: 'priya.patel@acme.io', role: 'moderator', department: 'Security', revenue: 9100, days: 18, active: true, color: '#ec4899' },
    { name: 'Lucas Meyer', email: 'lucas.meyer@acme.io', role: 'user', department: 'Marketing', revenue: 5400, days: 15, active: false, color: '#0ea5e9' },
    { name: 'Hannah Abbott', email: 'hannah.abbott@acme.io', role: 'user', department: 'Finance', revenue: 11300, days: 13, active: true, color: '#6366f1' },
    { name: 'Noah Takahashi', email: 'noah.takahashi@acme.io', role: 'user', department: 'Engineering', revenue: 4900, days: 11, active: true, color: '#10b981' },
    { name: 'Camille Laurent', email: 'camille.laurent@acme.io', role: 'user', department: 'Sales', revenue: 14600, days: 9, active: true, color: '#f59e0b' },
    { name: 'Omar Farooq', email: 'omar.farooq@acme.io', role: 'user', department: 'Product', revenue: 7300, days: 7, active: true, color: '#8b5cf6' },
    { name: 'Chloe Bennett', email: 'chloe.bennett@acme.io', role: 'user', department: 'Marketing', revenue: 3800, days: 5, active: false, color: '#ec4899' },
    { name: 'Liam OConnor', email: 'liam.oconnor@acme.io', role: 'user', department: 'Engineering', revenue: 6200, days: 3, active: true, color: '#0ea5e9' },
    { name: 'Sofia Alvarez', email: 'sofia.alvarez@acme.io', role: 'user', department: 'Sales', revenue: 10850, days: 1, active: true, color: '#6366f1' },
  ];

  const createdUsers = [];
  for (const u of sampleUsersData) {
    const doc = await createUser({
      name: u.name,
      email: u.email,
      password: 'User@12345',
      role: u.role,
      isActive: u.active,
      department: u.department,
      avatarColor: u.color,
      revenueContributed: u.revenue,
      lastLogin: u.active ? daysAgo(Math.max(0, u.days - 2)) : null,
      createdAt: daysAgo(u.days),
    });
    createdUsers.push(doc);
  }

  const activitySeeds = [
    { actor: superAdmin, action: 'Enterprise Subscription Renewed', category: 'billing', status: 'success', desc: 'Annual enterprise license renewed by Acme Corp', rev: 18400, days: 28 },
    { actor: opsAdmin, action: 'Team Onboarding Batch', category: 'user_management', status: 'success', desc: 'Onboarded Operations & Sales workspace members', rev: 12950, days: 25 },
    { actor: createdUsers[0], action: 'Moderator Role Assigned', category: 'user_management', status: 'info', desc: 'Marcus Vance promoted to Engineering Moderator', rev: 8400, days: 22 },
    { actor: createdUsers[1], action: 'Q4 Deal Closed', category: 'billing', status: 'success', desc: 'Elena Rostova closed annual SaaS contract', rev: 15200, days: 19 },
    { actor: createdUsers[3], action: 'Security Audit Passed', category: 'security', status: 'success', desc: 'Priya Patel completed quarterly JWT & RBAC audit', rev: 9100, days: 16 },
    { actor: createdUsers[4], action: 'Account Deactivated', category: 'security', status: 'warning', desc: 'Lucas Meyer account temporarily paused after offboarding', rev: 5400, days: 14 },
    { actor: createdUsers[5], action: 'Quarterly Invoice Settled', category: 'billing', status: 'success', desc: 'Hannah Abbott reconciled finance billing cycle', rev: 11300, days: 12 },
    { actor: createdUsers[7], action: 'Expansion Upgrade', category: 'billing', status: 'success', desc: 'Camille Laurent upgraded client tier to Pro Plus', rev: 14600, days: 8 },
    { actor: createdUsers[8], action: 'Profile Updated', category: 'profile', status: 'info', desc: 'Omar Farooq updated workspace notification settings', rev: 7300, days: 5 },
    { actor: createdUsers[10], action: 'API Integration Verified', category: 'system', status: 'success', desc: 'Liam OConnor connected production webhook monitor', rev: 6200, days: 3 },
    { actor: createdUsers[11], action: 'New Enterprise Seat Added', category: 'billing', status: 'success', desc: 'Sofia Alvarez provisioned 25 additional seats', rev: 10850, days: 1 },
    { actor: superAdmin, action: 'System Health Check', category: 'system', status: 'info', desc: 'Automated database & session index check passed', rev: 0, days: 0 },
  ];

  for (const a of activitySeeds) {
    await createActivity({
      userId: a.actor.id,
      actorName: a.actor.name,
      actorEmail: a.actor.email,
      action: a.action,
      category: a.category,
      status: a.status,
      description: a.desc,
      revenueAmount: a.rev,
      ipAddress: '127.0.0.1',
      createdAt: daysAgo(a.days),
    });
  }

  console.log('Seeded MySQL database successfully!');
  console.log(`SuperAdmin login -> Email: ${adminEmail} | Password: ${adminPassword}`);
  console.log('Standard User login -> Email: elena.rostova@acme.io | Password: User@12345');

  await disconnectDB();
}

seedDatabase().catch(async (err) => {
  console.error('Seed error:', err);
  await disconnectDB();
  process.exit(1);
});
