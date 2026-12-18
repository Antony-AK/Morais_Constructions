import { Service } from '../models/Service.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { slugify } from '../utils/slugify.js';
import { safeDeleteAsset } from '../services/mediaService.js';
import { logActivity } from '../services/activityService.js';
import { sendEnquiryNotification } from '../services/emailService.js';

export const getPublicServices = asyncHandler(async (_req, res) => {
  const services = await Service.find({ status: 'published' })
    .sort({ order: 1, num: 1, createdAt: 1 })
    .lean();
  res.json({ success: true, services });
});

export const adminListServices = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
  if (req.query.category && req.query.category !== 'All') filter.category = req.query.category;
  if (req.query.search) {
    const rx = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: rx }, { summary: rx }, { category: rx }];
  }

  const services = await Service.find(filter).sort({ order: 1, num: 1, createdAt: 1 }).lean();
  res.json({ success: true, items: services });
});

export const adminCreateService = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  data.slug = slugify(data.slug || data.name);
  if (!data.slug) throw new AppError('Service name is required.', 400);
  if (!data.num) {
    const count = await Service.countDocuments();
    data.num = String(count + 1).padStart(2, '0');
  }
  if (data.order === undefined) {
    data.order = await Service.countDocuments();
  }

  const service = await Service.create(data);
  await logActivity({
    req,
    action: 'CREATE',
    entityType: 'Service',
    entityId: service._id,
    entityTitle: service.name,
  });
  res.status(201).json({ success: true, service });
});

export const adminUpdateService = asyncHandler(async (req, res) => {
  const existing = await Service.findById(req.params.id);
  if (!existing) throw new AppError('Service not found.', 404);

  const oldImgId = existing.imagePublicId;
  const updates = { ...req.body };
  if (updates.slug) updates.slug = slugify(updates.slug);

  Object.assign(existing, updates);
  await existing.save();

  if (oldImgId && updates.imagePublicId !== undefined && oldImgId !== updates.imagePublicId) {
    await safeDeleteAsset(oldImgId, 'image');
  }

  await logActivity({
    req,
    action: 'UPDATE',
    entityType: 'Service',
    entityId: existing._id,
    entityTitle: existing.name,
  });
  res.json({ success: true, service: existing });
});

export const adminDeleteService = asyncHandler(async (req, res) => {
  const service = await Service.findById(req.params.id);
  if (!service) throw new AppError('Service not found.', 404);
  const imgId = service.imagePublicId;

  await service.deleteOne();
  if (imgId) await safeDeleteAsset(imgId, 'image');

  await logActivity({
    req,
    action: 'DELETE',
    entityType: 'Service',
    entityId: service._id,
    entityTitle: service.name,
  });
  res.json({ success: true, message: 'Service deleted.' });
});
