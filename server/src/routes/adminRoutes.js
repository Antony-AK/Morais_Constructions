import { Router } from 'express';
import { body } from 'express-validator';
import { requireAdmin } from '../middleware/auth.js';
import { uploadImage, uploadPdf } from '../middleware/upload.js';
import { validateRequest } from '../middleware/validate.js';
import { getDashboardStats } from '../controllers/dashboardController.js';
import {
  adminListProjects,
  adminGetProject,
  adminCreateProject,
  adminUpdateProject,
  adminDeleteProject,
} from '../controllers/projectController.js';
import {
  listProjectCategories,
  createProjectCategory,
  updateProjectCategory,
  deleteProjectCategory,
} from '../controllers/projectCategoryController.js';
import {
  adminListCatalogues,
  adminCreateCatalogue,
  adminUpdateCatalogue,
  adminDeleteCatalogue,
} from '../controllers/catalogueController.js';
import {
  listCatalogueCategories,
  createCatalogueCategory,
  updateCatalogueCategory,
  deleteCatalogueCategory,
} from '../controllers/catalogueCategoryController.js';
import {
  adminListServices,
  adminCreateService,
  adminUpdateService,
  adminDeleteService,
} from '../controllers/serviceController.js';
import { adminGetAbout, adminUpdateAbout } from '../controllers/aboutController.js';
import { adminGetSettings, adminUpdateSettings } from '../controllers/settingsController.js';
import {
  adminListEnquiries,
  adminGetEnquiry,
  adminUpdateEnquiry,
  adminDeleteEnquiry,
} from '../controllers/enquiryController.js';
import { listActivityLogs } from '../controllers/activityController.js';
import {
  uploadSingleImage,
  uploadMultipleImages,
  uploadSinglePdf,
} from '../controllers/uploadController.js';

const router = Router();

router.use(requireAdmin);

// Dashboard
router.get('/dashboard', getDashboardStats);

// Projects
router.get('/projects', adminListProjects);
router.get('/projects/:id', adminGetProject);
router.post(
  '/projects',
  [body('name').trim().notEmpty().withMessage('Project name is required.')],
  validateRequest,
  adminCreateProject
);
router.put('/projects/:id', adminUpdateProject);
router.delete('/projects/:id', adminDeleteProject);

// Project Categories
router.get('/project-categories', listProjectCategories);
router.post(
  '/project-categories',
  [body('name').trim().notEmpty().withMessage('Category name is required.')],
  validateRequest,
  createProjectCategory
);
router.put('/project-categories/:id', updateProjectCategory);
router.delete('/project-categories/:id', deleteProjectCategory);

// Catalogues
router.get('/catalogues', adminListCatalogues);
router.post(
  '/catalogues',
  [
    body('title').trim().notEmpty().withMessage('Catalogue title is required.'),
    body('category').trim().notEmpty().withMessage('Catalogue category is required.'),
  ],
  validateRequest,
  adminCreateCatalogue
);
router.put('/catalogues/:id', adminUpdateCatalogue);
router.delete('/catalogues/:id', adminDeleteCatalogue);

// Catalogue Categories
router.get('/catalogue-categories', listCatalogueCategories);
router.post(
  '/catalogue-categories',
  [body('name').trim().notEmpty().withMessage('Category name is required.')],
  validateRequest,
  createCatalogueCategory
);
router.put('/catalogue-categories/:id', updateCatalogueCategory);
router.delete('/catalogue-categories/:id', deleteCatalogueCategory);

// Services
router.get('/services', adminListServices);
router.post(
  '/services',
  [body('name').trim().notEmpty().withMessage('Service name is required.')],
  validateRequest,
  adminCreateService
);
router.put('/services/:id', adminUpdateService);
router.delete('/services/:id', adminDeleteService);

// About Content
router.get('/about', adminGetAbout);
router.put('/about', adminUpdateAbout);

// Site Settings
router.get('/settings', adminGetSettings);
router.put('/settings', adminUpdateSettings);

// Enquiries
router.get('/enquiries', adminListEnquiries);
router.get('/enquiries/:id', adminGetEnquiry);
router.put(
  '/enquiries/:id',
  [
    body('status')
      .optional()
      .isIn(['New', 'Contacted', 'In Progress', 'Completed'])
      .withMessage('Invalid enquiry status.'),
  ],
  validateRequest,
  adminUpdateEnquiry
);
router.delete('/enquiries/:id', adminDeleteEnquiry);

// Activity Logs
router.get('/activity', listActivityLogs);

// Media Uploads
router.post('/uploads/image', uploadImage.single('file'), uploadSingleImage);
router.post('/uploads/images', uploadImage.array('files', 25), uploadMultipleImages);
router.post('/uploads/pdf', uploadPdf.single('file'), uploadSinglePdf);

export default router;
