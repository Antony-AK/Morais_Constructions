import multer from 'multer';
import { AppError } from './errorHandler.js';

const IMAGE_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const PDF_MIMES = new Set(['application/pdf']);

const storage = multer.memoryStorage();

export const uploadImage = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 }, // 15 MB per image
  fileFilter: (_req, file, cb) => {
    if (IMAGE_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Only JPEG, PNG, WebP, and AVIF images are allowed.', 400));
    }
  },
});

export const uploadPdf = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB for PDFs
  fileFilter: (_req, file, cb) => {
    if (PDF_MIMES.has(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new AppError('Only PDF documents are allowed.', 400));
    }
  },
});
