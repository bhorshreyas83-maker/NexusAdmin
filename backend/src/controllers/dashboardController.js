import {
  findRecentActivities,
  getActivityCategoryCounts,
  getActivityRevenueTotal,
  getActivityTimeline,
} from '../models/Activity.js';
import { countEnabledAdmins } from '../models/Admin.js';
import {
  getRoleDistribution,
  getUserGrowthTimeline,
  getUserOverviewStats,
} from '../models/User.js';
import { countActiveSessions } from '../models/UserSession.js';

function getDateBuckets(range) {
  const now = new Date();
  const buckets = [];

  if (range === '12m') {
    for (let i = 11; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const key = d.toISOString().slice(0, 7);
      const label = d.toLocaleDateString('en-US', {
        month: 'short',
        year: '2-digit',
        timeZone: 'UTC',
      });
      buckets.push({ key, label, start: d });
    }
    return { buckets, startDate: buckets[0].start };
  }

  const days = range === '7d' ? 7 : 30;
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i));
    const key = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      timeZone: 'UTC',
    });
    buckets.push({ key, label, start: d });
  }
  return { buckets, startDate: buckets[0].start };
}

export async function getDashboardOverview(req, res, next) {
  try {
    const range = ['7d', '30d', '12m'].includes(req.query.range) ? req.query.range : '30d';
    const { buckets, startDate } = getDateBuckets(range);

    const [
      userStats,
      adminCount,
      activeSessions,
      activityRevenue,
      roleDistributionRows,
      activityCategoryRows,
      userGrowthRows,
      revenueSeriesRows,
      recentActivities,
    ] = await Promise.all([
      getUserOverviewStats(),
      countEnabledAdmins(),
      countActiveSessions(),
      getActivityRevenueTotal(),
      getRoleDistribution(),
      getActivityCategoryCounts(),
      getUserGrowthTimeline(startDate, range),
      getActivityTimeline(startDate, range),
      findRecentActivities(10),
    ]);

    const totalUsers = userStats.total_users || 0;
    const activeUsers = userStats.active_users || 0;
    const inactiveUsers = userStats.inactive_users || 0;
    const totalRevenue = Math.max(userStats.user_revenue || 0, activityRevenue || 0);

    const growthMap = new Map(userGrowthRows.map((item) => [item.bucket, item.count]));
    const revMap = new Map(revenueSeriesRows.map((item) => [item.bucket, item]));

    const timeline = buckets.map((bucket) => {
      const revEntry = revMap.get(bucket.key);
      return {
        label: bucket.label,
        dateKey: bucket.key,
        newUsers: growthMap.get(bucket.key) || 0,
        revenue: revEntry?.revenue || 0,
        activities: revEntry?.events || 0,
      };
    });

    const roleDistribution = ['user', 'moderator', 'admin', 'superadmin'].map((role) => ({
      role,
      count: roleDistributionRows.find((r) => r.role === role)?.count || 0,
    }));

    const activityByCategory = activityCategoryRows.map((item) => ({
      category: item.category,
      count: item.count,
    }));

    const activeRate = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 0;

    res.json({
      success: true,
      data: {
        range,
        stats: {
          totalUsers,
          activeUsers,
          inactiveUsers,
          activeRate,
          adminCount,
          activeSessions,
          totalRevenue,
        },
        charts: {
          timeline,
          roleDistribution,
          activityByCategory,
        },
        recentActivities,
      },
    });
  } catch (err) {
    next(err);
  }
}
