# NexusAdmin REST API Documentation

**Base URL:** `http://localhost:5000/api`  
**Authentication:** Bearer JWT (`Authorization: Bearer <token>`)

All responses use JSON:
```json
{
  "success": true,
  "message": "Optional human-readable message",
  "data": {}
}
```

---

## 1. Health & Database Diagnostics
- **GET** `/health` (Public)
  - Executes live `SELECT NOW()` against AWS RDS MySQL and returns `{ status: "ok", service: "NexusAdmin API", database, timestamp }`.
- **GET** `/db/test` (Public)
  - Executes `SELECT NOW() AS server_time, DATABASE() AS database_name, VERSION() AS db_version` and returns `{ connected, type, host, port, database, sslMode, sslVerifiedWithCA, serverTime, version, latencyMs }`.
- **GET** `/db/tables` (Protected)
  - Lists tables in the current MySQL schema and their live row counts.

---

## 2. Authentication (`/api/auth`)

### Register User
- **POST** `/auth/register` (Public)
- **Body:**
  ```json
  {
    "name": "Alex Morgan",
    "email": "alex@company.com",
    "password": "Password123",
    "department": "Product"
  }
  ```
- **Response (`201`):** Returns sanitized `user`, JWT `token`, and `expiresAt`. Creates a `user_sessions` row and logs `User Registered` activity.

### User Login
- **POST** `/auth/login` (Public)
- **Body:**
  ```json
  {
    "email": "alex@company.com",
    "password": "Password123",
    "rememberMe": true
  }
  ```
- **Response (`200`):** Returns `user`, `token` (30d expiry if `rememberMe` is true, otherwise 1d), and `expiresAt`.

### Admin Portal Login
- **POST** `/auth/admin/login` (Public, restricted to `admin` / `superadmin`)
- **Body:** `{ "email": "...", "password": "...", "rememberMe": false }`
- **Response (`200`):** Returns `user`, `admin` record from `admins` table, and `token`. Rejects non-admin roles with `403 Forbidden`.

### Forgot Password
- **POST** `/auth/forgot-password` (Public)
- **Body:** `{ "email": "alex@company.com" }`
- **Behavior:** Generates a 32-byte crypto reset token, stores its SHA-256 hash + 15-minute expiry on the user record, and sends an email via SMTP (or returns `devPreview` in non-production when SMTP is unconfigured).

### Reset Password
- **POST** `/auth/reset-password` (Public)
- **Body:** `{ "token": "<raw-reset-token>", "password": "NewPassword456" }`
- **Behavior:** Verifies hashed token & expiry, updates bcrypt password hash, and revokes all active `user_sessions` for that user.

### Get Current User
- **GET** `/auth/me` (Protected)
- **Headers:** `Authorization: Bearer <token>`
- **Response (`200`):** Returns current `user`, `admin` (if applicable), and `currentSessionId`.

### Active Sessions
- **GET** `/auth/sessions` (Protected) — Lists active `user_sessions` for the signed-in user.
- **DELETE** `/auth/sessions/:sessionId` (Protected) — Revokes a specific active session.

### Logout
- **POST** `/auth/logout` (Protected)
- **Behavior:** Marks the current `user_sessions` row inactive (`is_active = 0`) and logs `User Logout`.

---

## 3. Dashboard Analytics (`/api/dashboard`)

### Get Overview Metrics & Charts
- **GET** `/dashboard/overview?range=30d` (Protected)
- **Query Params:** `range` (`7d` | `30d` | `12m`, default `30d`)
- **Response (`200`):** Returns `stats` (`totalUsers`, `activeUsers`, `inactiveUsers`, `activeRate`, `adminCount`, `activeSessions`, `totalRevenue`), `charts` (`timeline`, `roleDistribution`, `activityByCategory`), and `recentActivities`.

---

## 4. User Profile & Settings (`/api/users`)

- **PUT** `/users/profile` (Protected) — `{ name, email, department, phone, bio, avatarColor }`
- **PUT** `/users/password` (Protected) — `{ currentPassword, newPassword }`
- **PUT** `/users/settings` (Protected) — `{ theme: "light"|"dark"|"system", emailNotifications, securityAlerts, weeklyDigest }`

---

## 5. Admin Panel (`/api/admin`)

> All `/api/admin/*` endpoints require `Authorization: Bearer <token>` AND role `admin` or `superadmin`. Non-admins receive `403 Forbidden`.

- **GET** `/admin/users` — Query params: `page`, `limit`, `search`, `role`, `status` (`all` | `active` | `inactive`), `sortBy`, `sortOrder` (`asc` | `desc`).
- **GET** `/admin/admins` — Lists all records from `admins` joined with user details.
- **POST** `/admin/users` — Creates a new user.
- **PUT** `/admin/users/:id` — Updates user details, syncs `admins` table, and revokes active sessions if `isActive` is set to `false`.
- **PATCH** `/admin/users/:id/status` — Toggles `isActive` and revokes sessions when deactivated.
- **PATCH** `/admin/users/:id/role` — Updates role (`user`, `moderator`, `admin`, `superadmin`).
- **DELETE** `/admin/users/:id` — Permanently deletes user, linked `admins` row, and `user_sessions`.

---

## 6. Activity Logs (`/api/activities`)

- **GET** `/activities` (Protected) — Query params: `page`, `limit`, `category`, `status`, `search`.
