import { AboutContent } from '../models/AboutContent.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { logActivity } from '../services/activityService.js';

export const getPublicAbout = asyncHandler(async (_req, res) => {
  let about = await AboutContent.findOne({ key: 'primary' }).lean();
  if (!about) {
    about = await AboutContent.create({ key: 'primary' });
  }
  res.json({ success: true, about });
});

export const adminGetAbout = asyncHandler(async (_req, res) => {
  let about = await AboutContent.findOne({ key: 'primary' }).lean();
  if (!about) {
    about = await AboutContent.create({ key: 'primary' });
  }
  res.json({ success: true, about });
});

export const adminUpdateAbout = asyncHandler(async (req, res) => {
  const updates = { ...req.body };
  delete updates._id;
  delete updates.key;

  const about = await AboutContent.findOneAndUpdate(
    { key: 'primary' },
    { $set: updates },
    { new: true, upsert: true, runValidators: true }
  ).lean();

  await logActivity({
    req,
    action: 'UPDATE',
    entityType: 'AboutContent',
    entityId: about._id,
    entityTitle: 'About Page Content',
  });

  res.json({ success: true, about });
});
