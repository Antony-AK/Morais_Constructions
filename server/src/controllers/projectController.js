import { Project } from '../models/Project.js';
import { ProjectCategory } from '../models/ProjectCategory.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { parsePagination } from '../utils/pagination.js';
import { slugify } from '../utils/slugify.js';
import { safeDeleteAsset } from '../services/mediaService.js';
import { logActivity } from '../services/activityService.js';

export const getPublicProjects = asyncHandler(async (req, res) => {
  const filter = { status: 'published' };
  if (req.query.category && req.query.category !== 'All') {
    filter.$or = [{ category: req.query.category }, { scope: req.query.category }];
  }
  if (req.query.featured === 'true') {
    filter.featured = true;
  }

  const [projects, categories] = await Promise.all([
    Project.find(filter).sort({ order: 1, number: 1, createdAt: 1 }).lean(),
    ProjectCategory.find({ isActive: true }).sort({ order: 1, name: 1 }).lean(),
  ]);

  res.json({
    success: true,
    projects,
    filters: ['All', ...categories.map((c) => c.name)],
  });
});

export const getPublicProjectBySlug = asyncHandler(async (req, res) => {
  const project = await Project.findOne({ slug: req.params.slug, status: 'published' }).lean();
  if (!project) throw new AppError('Project not found.', 404);

  const allPublished = await Project.find({ status: 'published' })
    .sort({ order: 1, number: 1, createdAt: 1 })
    .select('slug number name location year category img')
    .lean();

  const idx = allPublished.findIndex((p) => p.slug === project.slug);
  const nextProject = allPublished.length > 0 ? allPublished[(idx + 1) % allPublished.length] : null;
  const related = allPublished.filter((p) => p.slug !== project.slug).slice(0, 2);

  res.json({
    success: true,
    project,
    nextProject,
    related,
  });
});

export const adminListProjects = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};

  if (req.query.status && req.query.status !== 'All') {
    filter.status = req.query.status;
  }
  if (req.query.category && req.query.category !== 'All') {
    filter.category = req.query.category;
  }
  if (req.query.featured === 'true') filter.featured = true;
  if (req.query.featured === 'false') filter.featured = false;
  if (req.query.search) {
    const rx = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: rx }, { client: rx }, { location: rx }, { number: rx }, { slug: rx }];
  }

  const [items, total] = await Promise.all([
    Project.find(filter).sort({ order: 1, number: 1, createdAt: -1 }).skip(skip).limit(limit).lean(),
    Project.countDocuments(filter),
  ]);

  res.json({
    success: true,
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const adminGetProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id).lean();
  if (!project) throw new AppError('Project not found.', 404);
  res.json({ success: true, project });
});

export const adminCreateProject = asyncHandler(async (req, res) => {
  const data = { ...req.body };
  data.slug = slugify(data.slug || data.name);
  if (!data.slug) throw new AppError('A valid project name or slug is required.', 400);

  if (!data.number) {
    const count = await Project.countDocuments();
    data.number = String(count + 1).padStart(2, '0');
  }

  const project = await Project.create(data);

  await logActivity({
    req,
    action: 'CREATE',
    entityType: 'Project',
    entityId: project._id,
    entityTitle: project.name,
    details: `Created project #${project.number} (${project.status})`,
  });

  res.status(201).json({ success: true, project });
});

export const adminUpdateProject = asyncHandler(async (req, res) => {
  const existing = await Project.findById(req.params.id);
  if (!existing) throw new AppError('Project not found.', 404);

  const updates = { ...req.body };
  if (updates.slug) updates.slug = slugify(updates.slug);

  const oldCoverPublicId = existing.img?.publicId;
  const newCoverPublicId = updates.img?.publicId;

  const oldGalleryIds = new Set((existing.gallery || []).map((g) => g.publicId).filter(Boolean));
  const newGalleryIds = new Set((updates.gallery || existing.gallery || []).map((g) => g.publicId).filter(Boolean));

  Object.assign(existing, updates);
  await existing.save();

  // Safely clean up orphaned Cloudinary/local assets
  if (oldCoverPublicId && newCoverPublicId !== undefined && oldCoverPublicId !== newCoverPublicId) {
    await safeDeleteAsset(oldCoverPublicId, 'image');
  }
  if (updates.gallery) {
    for (const pid of oldGalleryIds) {
      if (!newGalleryIds.has(pid)) {
        await safeDeleteAsset(pid, 'image');
      }
    }
  }

  await logActivity({
    req,
    action: 'UPDATE',
    entityType: 'Project',
    entityId: existing._id,
    entityTitle: existing.name,
    details: `Updated project #${existing.number}`,
  });

  res.json({ success: true, project: existing });
});

export const adminDeleteProject = asyncHandler(async (req, res) => {
  const project = await Project.findById(req.params.id);
  if (!project) throw new AppError('Project not found.', 404);

  const publicIds = [
    project.img?.publicId,
    ...(project.gallery || []).map((g) => g.publicId),
  ].filter(Boolean);

  await project.deleteOne();

  for (const pid of publicIds) {
    await safeDeleteAsset(pid, 'image');
  }

  await logActivity({
    req,
    action: 'DELETE',
    entityType: 'Project',
    entityId: project._id,
    entityTitle: project.name,
    details: `Deleted project #${project.number}`,
  });

  res.json({ success: true, message: 'Project deleted.' });
});
