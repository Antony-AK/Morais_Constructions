import { ActivityLog } from '../models/ActivityLog.js';

export async function logActivity({
  req,
  admin,
  action,
  entityType,
  entityId = '',
  entityTitle = '',
  details = '',
}) {
  try {
    const actor = admin || req?.admin;
    await ActivityLog.create({
      adminId: actor?._id || null,
      adminName: actor?.name || 'System',
      adminEmail: actor?.email || '',
      action,
      entityType,
      entityId: String(entityId || ''),
      entityTitle: String(entityTitle || ''),
      details: String(details || ''),
      ipAddress: req?.ip || '',
    });
  } catch (err) {
    console.warn('ActivityLog write warning:', err.message);
  }
}
