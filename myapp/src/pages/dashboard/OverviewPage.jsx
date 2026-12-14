import {
  Activity as ActivityIcon,
  ArrowUpRight,
  DollarSign,
  RefreshCw,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ActivityEventsChart,
  RevenueGrowthChart,
  RoleDistributionChart,
} from '../../components/charts/DashboardCharts';
import { DatabaseStatusCard } from '../../components/common/DatabaseStatusCard';
import { LoadingSpinner, StatCardSkeleton } from '../../components/common/LoadingSpinner';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { dashboardAPI, extractErrorMessage } from '../../services/api';

const STATUS_BADGE = {
  success: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
  warning: 'bg-amber-500/10 text-amber-600 dark:text-amber-400',
  error: 'bg-rose-500/10 text-rose-600 dark:text-rose-400',
  info: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
};

function formatRelativeTime(dateStr) {
  const diffSec = Math.floor((Date.now() - new Date(dateStr).getTime()) / 1000);
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export default function OverviewPage() {
  const { user, isAdmin } = useAuth();
  const toast = useToast();

  const [range, setRange] = useState('30d');
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadOverview = useCallback(
    async (selectedRange, isManualRefresh = false) => {
      if (isManualRefresh) setRefreshing(true);
      else setLoading(true);

      try {
        const res = await dashboardAPI.getOverview(selectedRange);
        setData(res.data.data);
      } catch (err) {
        toast.error(extractErrorMessage(err, 'Failed to load dashboard metrics.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    loadOverview(range);
  }, [range, loadOverview]);

  const stats = data?.stats || {
    totalUsers: 0,
    activeUsers: 0,
    inactiveUsers: 0,
    activeRate: 0,
    adminCount: 0,
    activeSessions: 0,
    totalRevenue: 0,
  };

  const statCards = [
    {
      label: 'Total Users',
      value: stats.totalUsers.toLocaleString(),
      subtext: `${stats.adminCount} administrators`,
      icon: Users,
      accent: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    },
    {
      label: 'Total Revenue',
      value: `$${stats.totalRevenue.toLocaleString()}`,
      subtext: 'Cumulative platform revenue',
      icon: DollarSign,
      accent: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
    {
      label: 'Active Users',
      value: stats.activeUsers.toLocaleString(),
      subtext: `${stats.activeRate}% active accounts (${stats.inactiveUsers} paused)`,
      icon: UserCheck,
      accent: 'bg-sky-500/10 text-sky-600 dark:text-sky-400',
    },
    {
      label: 'Active Sessions',
      value: stats.activeSessions.toLocaleString(),
      subtext: 'Authenticated JWT sessions',
      icon: ShieldCheck,
      accent: 'bg-violet-500/10 text-violet-600 dark:text-violet-400',
    },
  ];

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl border border-slate-200 dark:border-slate-800 bg-gradient-to-r from-indigo-600 via-violet-600 to-indigo-700 p-6 sm:p-8 text-white shadow-xl shadow-indigo-600/15">
        <div className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold capitalize backdrop-blur-sm">
              {user?.role} workspace
            </span>
            <h2 className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight">
              Welcome back, {user?.name}!
            </h2>
            <p className="mt-1 text-sm text-indigo-100 max-w-2xl">
              Here is a real-time snapshot of user growth, revenue metrics, active sessions, and recent
              platform activity from AWS RDS MySQL.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex rounded-xl bg-white/15 p-1 backdrop-blur-sm">
              {[
                { id: '7d', label: '7D' },
                { id: '30d', label: '30D' },
                { id: '12m', label: '12M' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setRange(opt.id)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-all ${
                    range === opt.id
                      ? 'bg-white text-indigo-700 shadow-sm'
                      : 'text-indigo-100 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => loadOverview(range, true)}
              disabled={refreshing}
              className="inline-flex items-center gap-2 rounded-xl bg-white/15 hover:bg-white/25 px-3.5 py-2 text-xs font-semibold text-white backdrop-blur-sm transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Refresh
            </button>

            {isAdmin && (
              <Link
                to="/dashboard/users"
                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-bold text-indigo-700 hover:bg-indigo-50 transition-colors shadow-sm"
              >
                Manage Users
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            )}
          </div>
        </div>
      </div>

      {/* KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5">
        {loading
          ? [1, 2, 3, 4].map((n) => <StatCardSkeleton key={n} />)
          : statCards.map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500 dark:text-slate-400">
                      {card.label}
                    </span>
                    <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <p className="mt-3 text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
                    {card.value}
                  </p>
                  <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">{card.subtext}</p>
                </div>
              );
            })}
      </div>

      {/* Live AWS RDS PostgreSQL Connectivity Card */}
      <DatabaseStatusCard showTables />

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="xl:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">
                Revenue &amp; User Growth
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Revenue contribution and new registrations over time
              </p>
            </div>
          </div>
          {loading ? (
            <div className="h-72 flex items-center justify-center">
              <LoadingSpinner label="Rendering chart..." />
            </div>
          ) : (
            <RevenueGrowthChart timeline={data?.charts?.timeline || []} />
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">Users by Role</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              RBAC distribution across registered accounts
            </p>
          </div>
          {loading ? (
            <div className="h-64 flex items-center justify-center">
              <LoadingSpinner label="Loading roles..." />
            </div>
          ) : (
            <RoleDistributionChart roleDistribution={data?.charts?.roleDistribution || []} />
          )}
        </div>
      </div>

      {/* Bottom Row: Activity Chart + Recent Activities */}
      <div className="grid grid-cols-1 xl:grid-cols-5 gap-5">
        <div className="xl:col-span-2 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
          <div className="mb-4">
            <h3 className="text-base font-bold text-slate-900 dark:text-white">
              Recent Event Volume
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Audited actions recorded in MongoDB
            </p>
          </div>
          {loading ? (
            <div className="h-64 flex items-center justify-center">
              <LoadingSpinner />
            </div>
          ) : (
            <ActivityEventsChart timeline={data?.charts?.timeline || []} />
          )}
        </div>

        <div className="xl:col-span-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 dark:text-white">Recent Activities</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Latest security, billing, and user management events
              </p>
            </div>
            <Link
              to="/dashboard/activities"
              className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
            >
              View all &rarr;
            </Link>
          </div>

          {loading ? (
            <div className="py-12 flex justify-center">
              <LoadingSpinner label="Loading recent activities..." />
            </div>
          ) : data?.recentActivities?.length ? (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {data.recentActivities.slice(0, 6).map((item) => (
                <div key={item._id} className="flex items-start justify-between gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        STATUS_BADGE[item.status] || STATUS_BADGE.info
                      }`}
                    >
                      <ActivityIcon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {item.action}
                      </p>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-1">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span className="block text-xs font-medium text-slate-500 dark:text-slate-400">
                      {formatRelativeTime(item.createdAt)}
                    </span>
                    {item.revenueAmount > 0 && (
                      <span className="inline-block text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        +${item.revenueAmount.toLocaleString()}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">
              No activities recorded yet.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
