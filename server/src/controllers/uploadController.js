import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { uploadAssetBuffer } from '../services/mediaService.js';

export const uploadSingleImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('No image file provided.', 400);
  const folder = String(req.body.folder || 'general').replace(/[^a-zA-Z0-9_-]/g, '');
  const result = await uploadAssetBuffer(req.file.buffer, {
    folder,
    resourceType: 'image',
    originalName: req.file.originalname,
  });
  res.status(201).json({ success: true, file: result });
});

export const uploadMultipleImages = asyncHandler(async (req, res) => {
  const files = req.files || [];
  if (!files.length) throw new AppError('No image files provided.', 400);
  const folder = String(req.body.folder || 'projects/gallery').replace(/[^a-zA-Z0-9_/-]/g, '');

  const uploaded = await Promise.all(
    files.map((file) =>
      uploadAssetBuffer(file.buffer, {
        folder,
        resourceType: 'image',
        originalName: file.originalname,
      })
    )
  );
  res.status(201).json({ success: true, files: uploaded });
});

export const uploadSinglePdf = asyncHandler(async (req, res) => {
  if (!req.file) throw new AppError('No PDF file provided.', 400);
  const folder = String(req.body.folder || 'catalogues/pdfs').replace(/[^a-zA-Z0-9_/-]/g, '');
  const result = await uploadAssetBuffer(req.file.buffer, {
    folder,
    resourceType: 'raw',
    originalName: req.file.originalname,
  });
  const sizeMb = `${(req.file.size / (1024 * 1024)).toFixed(1)} MB`;
  res.status(201).json({
    success: true,
    file: { ...result, sizeLabel: sizeMb, originalName: req.file.originalname },
  });
});
