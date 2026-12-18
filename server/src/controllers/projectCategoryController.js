import { ProjectCategory } from '../models/ProjectCategory.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { slugify } from '../utils/slugify.js';
import { logActivity } from '../services/activityService.js';

export const listProjectCategories = asyncHandler(async (_req, res) => {
  const categories = await ProjectCategory.find().sort({ order: 1, name: 1 }).lean();
  res.json({ success: true, categories });
});

export const createProjectCategory = asyncHandler(async (req, res) => {
  const { name, description = '', order = 0, isActive = true } = req.body;
  const slug = slugify(req.body.slug || name);
  if (!name || !slug) throw new AppError('Category name is required.', 400);

  const category = await ProjectCategory.create({ name: name.trim(), slug, description, order, isActive });
  await logActivity({
    req,
    action: 'CREATE',
    entityType: 'ProjectCategory',
    entityId: category._id,
    entityTitle: category.name,
  });
  res.status(201).json({ success: true, category });
});

export const updateProjectCategory = asyncHandler(async (req, res) => {
  const category = await ProjectCategory.findById(req.params.id);
  if (!category) throw new AppError('Category not found.', 404);

  if (req.body.name) category.name = req.body.name.trim();
  if (req.body.slug || req.body.name) category.slug = slugify(req.body.slug || category.name);
  if (req.body.description !== undefined) category.description = req.body.description;
  if (req.body.order !== undefined) category.order = req.body.order;
  if (req.body.isActive !== undefined) category.isActive = req.body.isActive;

  await category.save();
  await logActivity({
    req,
    action: 'UPDATE',
    entityType: 'ProjectCategory',
    entityId: category._id,
    entityTitle: category.name,
  });
  res.json({ success: true, category });
});

export const deleteProjectCategory = asyncHandler(async (req, res) => {
  const category = await ProjectCategory.findById(req.params.id);
  if (!category) throw new AppError('Category not found.', 404);
  await category.deleteOne();
  await logActivity({
    req,
    action: 'DELETE',
    entityType: 'ProjectCategory',
    entityId: category._id,
    entityTitle: category.name,
  });
  res.json({ success: true, message: 'Category deleted.' });
});
