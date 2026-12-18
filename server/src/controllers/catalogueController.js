import { Catalogue } from '../models/Catalogue.js';
import { CatalogueCategory } from '../models/CatalogueCategory.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { parsePagination } from '../utils/pagination.js';
import { slugify } from '../utils/slugify.js';
import { safeDeleteAsset } from '../services/mediaService.js';
import { logActivity } from '../services/activityService.js';

export const getPublicCatalogues = asyncHandler(async (req, res) => {
  const filter = { status: 'published' };
  if (req.query.category && req.query.category !== 'All') {
    filter.category = req.query.category;
  }
  if (req.query.hasPdf === 'true') {
    filter.hasPdf = true;
  }

  const [catalogs, categories] = await Promise.all([
    Catalogue.find(filter).sort({ order: 1, number: 1, createdAt: 1 }).lean(),
    CatalogueCategory.find({ isActive: true }).sort({ order: 1, name: 1 }).lean(),
  ]);

  res.json({
    success: true,
    catalogs,
    categories: ['All', ...categories.map((c) => c.name)],
  });
});

export const adminListCatalogues = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};
  if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
  if (req.query.category && req.query.category !== 'All') filter.category = req.query.category;
  if (req.query.search) {
    const rx = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ title: rx }, { number: rx }, { category: rx }, { summary: rx }];
  }

  const [items, total] = await Promise.all([
    Catalogue.find(filter).sort({ order: 1, number: 1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    Catalogue.countDocuments(filter),
  ]);

  res.json({
    success: true,
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const adminCreateCatalogue = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  data.id = slugify(data.id || `cat-${data.title}`);
  if (!data.id) throw new AppError('Catalogue title or ID is required.', 400);
  if (!data.number) {
    const count = await Catalogue.countDocuments();
    data.number = String(count + 1).padStart(2, '0');
  }
  if (data.pdfUrl) data.hasPdf = true;

  const catalogue = await Catalogue.create(data);
  await logActivity({
    req,
    action: 'CREATE',
    entityType: 'Catalogue',
    entityId: catalogue._id,
    entityTitle: catalogue.title,
    details: `Created catalogue #${catalogue.number}`,
  });
  res.status(201).json({ success: true, catalogue });
});

export const adminUpdateCatalogue = asyncHandler(async (req, res) => {
  const existing = await Catalogue.findById(req.params.id);
  if (!existing) throw new AppError('Catalogue not found.', 404);

  const oldCoverId = existing.coverPublicId;
  const oldPdfId = existing.pdfPublicId;
  const oldPreviewIds = new Set((existing.previewPages || []).map((p) => p.imagePublicId).filter(Boolean));

  const updates = { ...req.body };
  if (updates.id) updates.id = slugify(updates.id);
  if (updates.pdfUrl && updates.hasPdf === undefined) updates.hasPdf = true;

  Object.assign(existing, updates);
  await existing.save();

  if (oldCoverId && updates.coverPublicId !== undefined && oldCoverId !== updates.coverPublicId) {
    await safeDeleteAsset(oldCoverId, 'image');
  }
  if (oldPdfId && updates.pdfPublicId !== undefined && oldPdfId !== updates.pdfPublicId) {
    await safeDeleteAsset(oldPdfId, 'raw');
  }
  if (updates.previewPages) {
    const newPreviewIds = new Set(updates.previewPages.map((p) => p.imagePublicId).filter(Boolean));
    for (const pid of oldPreviewIds) {
      if (!newPreviewIds.has(pid)) await safeDeleteAsset(pid, 'image');
    }
  }

  await logActivity({
    req,
    action: 'UPDATE',
    entityType: 'Catalogue',
    entityId: existing._id,
    entityTitle: existing.title,
    details: `Updated catalogue #${existing.number}`,
  });

  res.json({ success: true, catalogue: existing });
});

export const adminDeleteCatalogue = asyncHandler(async (req, res) => {
  const catalogue = await Catalogue.findById(req.params.id);
  if (!catalogue) throw new AppError('Catalogue not found.', 404);

  const imgIds = [
    catalogue.coverPublicId,
    ...(catalogue.previewPages || []).map((p) => p.imagePublicId),
  ].filter(Boolean);
  const pdfId = catalogue.pdfPublicId;

  await catalogue.deleteOne();

  for (const pid of imgIds) await safeDeleteAsset(pid, 'image');
  if (pdfId) await safeDeleteAsset(pdfId, 'raw');

  await logActivity({
    req,
    action: 'DELETE',
    entityType: 'Catalogue',
    entityId: catalogue._id,
    entityTitle: catalogue.title,
  });

  res.json({ success: true, message: 'Catalogue deleted.' });
});
