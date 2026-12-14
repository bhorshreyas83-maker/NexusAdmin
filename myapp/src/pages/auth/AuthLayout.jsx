import { Lock, Moon, ShieldCheck, Sparkles, Sun, Users } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

const CURRENT_YEAR = new Date().getFullYear();

export default function AuthLayout({ children, badge = 'Enterprise Security', isAdminPortal = false }) {
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Left Showcase Panel (Desktop) */}
      <div
        className={`hidden lg:flex lg:w-[46%] xl:w-[48%] relative overflow-hidden flex-col justify-between p-12 text-white ${
          isAdminPortal
            ? 'bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900'
            : 'bg-gradient-to-br from-indigo-600 via-violet-600 to-indigo-900'
        }`}
      >
        {/* Decorative Blur Blobs */}
        <div className="pointer-events-none absolute -top-24 -left-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -right-24 h-96 w-96 rounded-full bg-cyan-400/20 blur-3xl" />

        <div className="relative z-10 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 backdrop-blur-md border border-white/20 shadow-lg">
            <ShieldCheck className="h-6 w-6 text-white" />
          </div>
          <div>
            <span className="block text-xl font-bold tracking-tight">NexusAdmin</span>
            <span className="block text-xs text-indigo-200">Full-Stack Control Platform</span>
          </div>
        </div>

        <div className="relative z-10 max-w-md space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full bg-white/15 backdrop-blur-md px-3.5 py-1.5 text-xs font-semibold text-indigo-100 border border-white/15">
            <Sparkles className="h-3.5 w-3.5" />
            {badge}
          </div>

          <h2 className="text-3xl xl:text-4xl font-extrabold leading-tight tracking-tight">
            {isAdminPortal
              ? 'Command Center for Administrators.'
              : 'Modern Analytics, Identity & Operations in One Place.'}
          </h2>

          <p className="text-sm xl:text-base text-indigo-100/90 leading-relaxed">
            {isAdminPortal
              ? 'Protected by role-based access control, active MongoDB session tracking, and bcrypt credential hashing.'
              : 'Monitor real-time user growth, revenue metrics, audit logs, and role permissions with enterprise-grade JWT security.'}
          </p>

          <div className="grid grid-cols-2 gap-4 pt-2">
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4">
              <Lock className="h-5 w-5 text-indigo-200 mb-2" />
              <p className="text-sm font-semibold">JWT + Session Store</p>
              <p className="text-xs text-indigo-200/80 mt-0.5">Instant session revocation</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur-md border border-white/15 p-4">
              <Users className="h-5 w-5 text-indigo-200 mb-2" />
              <p className="text-sm font-semibold">Role-Based Access</p>
              <p className="text-xs text-indigo-200/80 mt-0.5">Granular admin controls</p>
            </div>
          </div>
        </div>

        <p className="relative z-10 text-xs text-indigo-200/75">
          &copy; {CURRENT_YEAR} NexusAdmin Suite. Secured with Express &amp; MongoDB.
        </p>
      </div>

      {/* Right Auth Form Panel */}
      <div className="relative flex-1 flex flex-col justify-center px-4 py-10 sm:px-8 lg:px-12">
        <button
          type="button"
          onClick={toggleTheme}
          className="absolute right-5 top-5 flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shadow-sm"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle color theme"
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
        </button>

        <div className="mx-auto w-full max-w-md animate-fade-in">
          {/* Mobile Brand Logo */}
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <span className="block text-lg font-bold">NexusAdmin</span>
              <span className="block text-xs text-slate-500 dark:text-slate-400">{badge}</span>
            </div>
          </div>

          {children}
        </div>
      </div>
    </div>
  );
}
