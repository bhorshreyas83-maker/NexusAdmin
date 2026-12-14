import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import mysql from 'mysql2/promise';
import env from './env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_RDS_CA_PATH = path.resolve(__dirname, './certs/rds-ap-southeast-2-bundle.pem');

let pool = null;
let lastDbError = null;
let caLoaded = false;

function loadRdsCaCertificate() {
  const customPath = process.env.DB_SSL_CA_PATH
    ? path.resolve(process.cwd(), process.env.DB_SSL_CA_PATH)
    : DEFAULT_RDS_CA_PATH;

  if (fs.existsSync(customPath)) {
    caLoaded = true;
    return fs.readFileSync(customPath, 'utf8');
  }
  caLoaded = false;
  return null;
}

function buildPoolConfig(includeDatabase = true) {
  const { host, port, name, user, password, sslMode } = env.db;

  if (!host || !name || !user) {
    throw new Error(
      'MySQL configuration (DB_HOST, DB_NAME, DB_USER) is missing in backend/.env'
    );
  }

  const useSsl = sslMode && sslMode.toLowerCase() !== 'disable';
  let sslConfig;

  if (useSsl) {
    const caCert = loadRdsCaCertificate();
    sslConfig = caCert
      ? { rejectUnauthorized: true, ca: caCert }
      : { rejectUnauthorized: false };
  }

  return {
    host,
    port,
    ...(includeDatabase ? { database: name } : {}),
    user,
    password,
    ssl: sslConfig,
    timezone: 'Z',
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    connectTimeout: 10000,
  };
}

export function getPool() {
  if (!pool) {
    pool = mysql.createPool(buildPoolConfig(true));
  }
  return pool;
}

export async function query(sql, params = []) {
  try {
    const [rows] = await getPool().query(sql, params);
    lastDbError = null;
    return rows;
  } catch (err) {
    lastDbError = err.message;
    throw err;
  }
}

/**
 * Create required tables if they do not yet exist in AWS RDS MySQL.
 */
export async function initializeSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id CHAR(36) PRIMARY KEY,
      name VARCHAR(120) NOT NULL,
      email VARCHAR(255) NOT NULL UNIQUE,
      password VARCHAR(255) NOT NULL,
      role VARCHAR(32) NOT NULL DEFAULT 'user',
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      department VARCHAR(80) NOT NULL DEFAULT 'General',
      phone VARCHAR(40) NOT NULL DEFAULT '',
      bio TEXT NOT NULL,
      avatar_color VARCHAR(24) NOT NULL DEFAULT '#6366f1',
      revenue_contributed DECIMAL(12, 2) NOT NULL DEFAULT 0,
      last_login DATETIME(3) NULL,
      settings JSON NOT NULL,
      reset_password_token VARCHAR(128) NULL,
      reset_password_expires DATETIME(3) NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX idx_users_role (role),
      INDEX idx_users_is_active (is_active),
      INDEX idx_users_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS admins (
      id CHAR(36) PRIMARY KEY,
      user_id CHAR(36) NOT NULL UNIQUE,
      email VARCHAR(255) NOT NULL UNIQUE,
      admin_level VARCHAR(32) NOT NULL DEFAULT 'admin',
      permissions JSON NOT NULL,
      is_enabled TINYINT(1) NOT NULL DEFAULT 1,
      assigned_by CHAR(36) NULL,
      last_admin_login DATETIME(3) NULL,
      notes TEXT NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      CONSTRAINT fk_admins_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      CONSTRAINT fk_admins_assigned_by FOREIGN KEY (assigned_by) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS activities (
      id CHAR(36) PRIMARY KEY,
      user_id CHAR(36) NULL,
      actor_name VARCHAR(120) NOT NULL,
      actor_email VARCHAR(255) NOT NULL DEFAULT '',
      action VARCHAR(160) NOT NULL,
      category VARCHAR(40) NOT NULL DEFAULT 'system',
      status VARCHAR(24) NOT NULL DEFAULT 'info',
      description TEXT NOT NULL,
      ip_address VARCHAR(64) NOT NULL DEFAULT '',
      revenue_amount DECIMAL(12, 2) NOT NULL DEFAULT 0,
      metadata JSON NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX idx_activities_user_id (user_id),
      INDEX idx_activities_created_at (created_at),
      INDEX idx_activities_category (category),
      CONSTRAINT fk_activities_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await query(`
    CREATE TABLE IF NOT EXISTS user_sessions (
      id CHAR(36) PRIMARY KEY,
      user_id CHAR(36) NOT NULL,
      token_id VARCHAR(128) NOT NULL UNIQUE,
      login_type VARCHAR(24) NOT NULL DEFAULT 'user',
      remember_me TINYINT(1) NOT NULL DEFAULT 0,
      ip_address VARCHAR(64) NOT NULL DEFAULT 'unknown',
      user_agent TEXT NOT NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      last_activity_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      expires_at DATETIME(3) NOT NULL,
      created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
      updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3) ON UPDATE CURRENT_TIMESTAMP(3),
      INDEX idx_user_sessions_user_id (user_id),
      INDEX idx_user_sessions_active_exp (is_active, expires_at),
      CONSTRAINT fk_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

/**
 * Execute SELECT NOW() against AWS RDS MySQL and return connectivity diagnostics.
 */
export async function testDatabaseConnection() {
  const startedAt = Date.now();
  const rows = await query(
    'SELECT NOW() AS server_time, DATABASE() AS database_name, VERSION() AS db_version'
  );
  const latencyMs = Date.now() - startedAt;
  const row = rows[0];

  return {
    connected: true,
    type: 'mysql',
    host: env.db.host,
    port: env.db.port,
    database: row.database_name || env.db.name,
    sslMode: env.db.sslMode,
    sslVerifiedWithCA: caLoaded,
    serverTime: row.server_time,
    version: `MySQL ${row.db_version || ''}`.trim(),
    latencyMs,
  };
}

/**
 * Connect to AWS RDS MySQL (auto-creating the schema DB if missing) and initialize tables.
 */
export async function connectDB() {
  try {
    const rows = await query('SELECT NOW() AS server_time, DATABASE() AS db_name');
    await initializeSchema();

    if (process.env.NODE_ENV !== 'test') {
      console.log(
        `MySQL connected: ${env.db.host}/${rows[0].db_name} (SSL: ${env.db.sslMode}, CA verified: ${caLoaded})`
      );
    }
    return getPool();
  } catch (err) {
    if (err.code === 'ER_BAD_DB_ERROR') {
      // Database does not exist yet on RDS instance — create it cleanly
      const bootstrapConn = await mysql.createConnection(buildPoolConfig(false));
      await bootstrapConn.query(
        `CREATE DATABASE IF NOT EXISTS \`${env.db.name.replace(/`/g, '')}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci`
      );
      await bootstrapConn.end();

      if (pool) {
        await pool.end();
        pool = null;
      }

      const rows = await query('SELECT NOW() AS server_time, DATABASE() AS db_name');
      await initializeSchema();
      if (process.env.NODE_ENV !== 'test') {
        console.log(
          `MySQL database '${env.db.name}' created & connected: ${env.db.host}/${rows[0].db_name}`
        );
      }
      return getPool();
    }

    lastDbError = err.message;
    throw err;
  }
}

export function getDBStatus() {
  return {
    type: 'mysql',
    state: pool && !lastDbError ? 'connected' : 'disconnected',
    host: env.db.host || null,
    port: env.db.port || 3306,
    name: env.db.name || null,
    sslMode: env.db.sslMode,
    sslVerifiedWithCA: caLoaded,
    lastError: lastDbError,
  };
}

export async function disconnectDB() {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
