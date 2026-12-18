import { ActivityLog } from '../models/ActivityLog.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { parsePagination } from '../utils/pagination.js';

export const listActivityLogs = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 25, maxLimit: 100 });
  const filter = {};
  if (req.query.entityType && req.query.entityType !== 'All') {
    filter.entityType = req.query.entityType;
  }

  const [items, total] = await Promise.all([
    ActivityLog.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    ActivityLog.countDocuments(filter),
  ]);

  res.json({
    success: true,
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});
