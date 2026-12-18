import { Router } from 'express';
import { body } from 'express-validator';
import rateLimit from 'express-rate-limit';
import { getPublicProjects, getPublicProjectBySlug } from '../controllers/projectController.js';
import { getPublicCatalogues } from '../controllers/catalogueController.js';
import { getPublicServices } from '../controllers/serviceController.js';
import { getPublicAbout } from '../controllers/aboutController.js';
import { getPublicSettings } from '../controllers/settingsController.js';
import { submitPublicEnquiry } from '../controllers/enquiryController.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

const enquiryLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many enquiries submitted. Please wait a few minutes and try again.' },
});

router.get('/projects', getPublicProjects);
router.get('/projects/:slug', getPublicProjectBySlug);
router.get('/catalogues', getPublicCatalogues);
router.get('/services', getPublicServices);
router.get('/about', getPublicAbout);
router.get('/settings', getPublicSettings);

router.post(
  '/enquiries',
  enquiryLimiter,
  [
    body('name').trim().isLength({ min: 2, max: 120 }).withMessage('Enter your full name (at least 2 characters).'),
    body('email').trim().isEmail().withMessage('Enter a valid email address.'),
    body('service').trim().notEmpty().withMessage('Please select a service.'),
    body('budget').trim().notEmpty().withMessage('Please select an approximate budget.'),
    body('message').trim().isLength({ min: 20, max: 5000 }).withMessage('Tell us a little more (at least 20 characters).'),
  ],
  validateRequest,
  submitPublicEnquiry
);

export default router;
