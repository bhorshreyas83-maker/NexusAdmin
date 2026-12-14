import { findActivitiesPaginated } from '../models/Activity.js';

export async function getActivities(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 15));
    const category = (req.query.category || '').trim();
    const status = (req.query.status || '').trim();
    const search = (req.query.search || '').trim();

    const isAdmin = req.user.role === 'admin' || req.user.role === 'superadmin';
    const result = await findActivitiesPaginated({
      page,
      limit,
      userId: isAdmin ? null : req.user.id,
      category,
      status,
      search,
    });

    res.json({
      success: true,
      data: {
        activities: result.activities,
        pagination: {
          total: result.total,
          page,
          limit,
          totalPages: Math.max(1, Math.ceil(result.total / limit)),
        },
      },
    });
  } catch (err) {
    next(err);
  }
}
