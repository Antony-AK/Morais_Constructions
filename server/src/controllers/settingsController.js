import { SiteSettings } from '../models/SiteSettings.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { logActivity } from '../services/activityService.js';

export const getPublicSettings = asyncHandler(async (_req, res) => {
  let settings = await SiteSettings.findOne({ key: 'primary' }).lean();
  if (!settings) {
    settings = await SiteSettings.create({ key: 'primary' });
  }
  res.json({ success: true, settings });
});

export const adminGetSettings = asyncHandler(async (_req, res) => {
  let settings = await SiteSettings.findOne({ key: 'primary' }).lean();
  if (!settings) {
    settings = await SiteSettings.create({ key: 'primary' });
  }
  res.json({ success: true, settings });
});

export const adminUpdateSettings = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  delete updates._id;
  delete updates.key;

  const settings = await SiteSettings.findOneAndUpdate(
    { key: 'primary' },
    { $set: updates },
    { new: true, upsert: true, runValidators: true }
  ).lean();

  await logActivity({
    req,
    action: 'UPDATE',
    entityType: 'SiteSettings',
    entityId: settings._id,
    entityTitle: 'Website Settings',
  });

  res.json({ success: true, settings });
});
