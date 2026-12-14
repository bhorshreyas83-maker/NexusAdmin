# NexusAdmin — Full Stack Admin Dashboard Application

A production-ready, full-stack web application featuring secure JWT + bcrypt authentication, AWS RDS MySQL database integration with SSL CA verification, session tracking, Role-Based Access Control (RBAC), interactive Chart.js analytics, Dark/Light mode, and a complete Admin User Management panel.

## Project Structure

```text
project/
├── package.json                    # Root convenience scripts
├── README.md                       # Setup, database, and usage guide
├── API_DOCS.md                     # Complete REST API reference
├── backend/                        # Node.js + Express + AWS RDS MySQL API
│   ├── .env.example                # Backend environment template
│   ├── package.json
│   ├── src/
│   │   ├── app.js                  # Express app, security middleware, routes
│   │   ├── server.js               # Server entry point & graceful shutdown
│   │   ├── config/
│   │   │   ├── env.js              # Centralized dotenv loader
│   │   │   ├── db.js               # mysql2 pool, RDS SSL CA, auto-schema, SELECT NOW() test
│   │   │   ├── checkDB.js          # CLI DB connectivity test (`npm run db:check`)
│   │   │   └── certs/              # AWS RDS Root CA certificate bundle
│   │   ├── models/
│   │   │   ├── User.js             # Users table repository (auth, profile, settings, reset tokens)
│   │   │   ├── Admin.js            # Admins table repository (admin privileges & permissions)
│   │   │   ├── Activity.js         # Activities table repository (audit trail & revenue events)
│   │   │   └── UserSession.js      # User sessions repository (JWT tokenId, IP, expiry)
│   │   ├── middleware/
│   │   │   ├── authMiddleware.js   # JWT + active session verification + RBAC
│   │   │   ├── errorMiddleware.js  # 404 & global error formatter
│   │   │   └── validateMiddleware.js
│   │   ├── controllers/
│   │   │   ├── authController.js
│   │   │   ├── dashboardController.js
│   │   │   ├── userController.js
│   │   │   ├── adminController.js
│   │   │   ├── activityController.js
│   │   │   └── dbController.js     # /api/db/test & /api/db/tables
│   │   ├── routes/
│   │   │   ├── authRoutes.js
│   │   │   ├── dashboardRoutes.js
│   │   │   ├── userRoutes.js
│   │   │   ├── adminRoutes.js
│   │   │   ├── activityRoutes.js
│   │   │   └── dbRoutes.js
│   │   ├── utils/
│   │   │   ├── tokenUtils.js       # JWT & crypto reset token helpers
│   │   │   ├── activityLogger.js   # Audit activity writer
│   │   │   └── emailService.js     # Nodemailer SMTP / dev preview logger
│   │   └── seed/
│   │       └── seedData.js         # Idempotent initial database seeder
│   └── tests/
│       ├── unit.test.js            # Unit & validation tests
│       └── api.test.js             # End-to-end API integration tests
└── myapp/                          # React + Vite + Tailwind CSS + Chart.js Frontend
    ├── .env.example                # Frontend environment template
    ├── package.json
    ├── vite.config.js              # Vite + Tailwind v4 + /api dev proxy
    └── src/
        ├── App.jsx                 # Route definitions & protected guards
        ├── config/env.js           # Frontend environment config
        ├── services/api.js         # Axios client + JWT interceptors + endpoint wrappers
        ├── context/
        │   ├── AuthContext.jsx     # Real auth lifecycle & Remember Me persistence
        │   ├── ThemeContext.jsx    # Dark / Light / System mode state
        │   └── ToastContext.jsx    # Toast notification queue
        ├── components/
        │   ├── admin/UserFormModal.jsx
        │   ├── charts/DashboardCharts.jsx
        │   ├── common/             # DatabaseStatusCard, LoadingSpinner, Modal, ConfirmDialog, ProtectedRoute
        │   └── layout/             # DashboardLayout, Sidebar, Topbar
        └── pages/
            ├── auth/               # Login, AdminLogin, Register, ForgotPassword, ResetPassword
            └── dashboard/          # Overview, AdminUsers, Activities, Profile, Settings
```

---

## Database Setup Instructions (AWS RDS MySQL / Local MySQL)

The backend uses **`mysql2/promise`** with 4 auto-initialized InnoDB tables:
1. `users` — Registered user accounts, bcrypt password hashes (`cost=12`), roles (`user`, `moderator`, `admin`, `superadmin`), revenue, preferences, and hashed password reset tokens.
2. `admins` — Administrator privilege records linked to `users`, storing `admin_level`, granular `permissions`, `is_enabled`, and `last_admin_login`.
3. `activities` — Real-time audit trail for logins, registrations, role changes, password resets, and revenue-generating events.
4. `user_sessions` — Active JWT session tracking (`token_id` / `jti`, IP address, User-Agent, `remember_me`, `is_active`, and `expires_at`).

When `connectDB()` runs, it connects via SSL (verified against the AWS RDS CA bundle in `backend/src/config/certs/rds-ap-southeast-2-bundle.pem`), creates the target database if it does not exist, and creates all tables automatically.

---

## Installation & Running Locally

### 1. Install Dependencies
```bash
cd backend
npm install

cd ../myapp
npm install
```

### 2. Configure Environment Variables
Copy the `.env.example` files and fill in your credentials:
```bash
cp backend/.env.example backend/.env
cp myapp/.env.example myapp/.env
```

### 3. Verify Database & Seed Initial Data
```bash
cd backend
npm run db:check
npm run seed
```

### 4. Start Backend & Frontend
Open two terminals:

**Terminal 1 — Backend API (`http://localhost:5000`):**
```bash
cd backend
npm run dev
```

**Terminal 2 — React Frontend (`http://localhost:5173`):**
```bash
cd myapp
npm run dev
```

Visit **`http://localhost:5173`** in your browser.
