import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import { cloudinary, isCloudinaryConfigured } from '../config/cloudinary.js';
import { env } from '../config/env.js';
import { Project } from '../models/Project.js';
import { Catalogue } from '../models/Catalogue.js';
import { Service } from '../models/Service.js';
import { AboutContent } from '../models/AboutContent.js';
import { SiteSettings } from '../models/SiteSettings.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_ROOT = path.resolve(__dirname, '../../uploads');

function uploadBufferToCloudinary(buffer, options) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (err, result) => {
      if (err) return reject(err);
      return resolve(result);
    });
    stream.end(buffer);
  });
}

export async function uploadAssetBuffer(buffer, { folder = 'general', resourceType = 'image', originalName = 'file' } = {}) {
  const safeExt = path.extname(originalName || '').toLowerCase() || (resourceType === 'raw' ? '.pdf' : '.jpg');
  const uniqueName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;

  if (isCloudinaryConfigured()) {
    const fullFolder = `${env.cloudinary.folder}/${folder}`;
    const result = await uploadBufferToCloudinary(buffer, {
      folder: fullFolder,
      resource_type: resourceType,
      public_id: resourceType === 'raw' ? `${uniqueName}${safeExt}` : uniqueName,
      overwrite: false,
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
      bytes: result.bytes,
      resourceType,
    };
  }

  // Local fallback storage when Cloudinary env vars are not yet configured
  const targetDir = path.join(UPLOADS_ROOT, folder);
  await fs.mkdir(targetDir, { recursive: true });
  const fileName = `${uniqueName}${safeExt}`;
  await fs.writeFile(path.join(targetDir, fileName), buffer);
  return {
    url: `/uploads/${folder}/${fileName}`,
    publicId: `local:${folder}/${fileName}`,
    bytes: buffer.length,
    resourceType,
  };
}

export async function uploadLocalFile(filePath, { folder = 'seed', publicIdHint = '' } = {}) {
  if (isCloudinaryConfigured()) {
    const fullFolder = `${env.cloudinary.folder}/${folder}`;
    const result = await cloudinary.uploader.upload(filePath, {
      folder: fullFolder,
      public_id: publicIdHint || undefined,
      overwrite: true,
      unique_filename: !publicIdHint,
      resource_type: 'image',
    });
    return {
      url: result.secure_url,
      publicId: result.public_id,
    };
  }

  // Local fallback: copy into server/uploads/<folder>/
  const ext = path.extname(filePath);
  const base = publicIdHint ? `${publicIdHint}${ext}` : path.basename(filePath);
  const targetDir = path.join(UPLOADS_ROOT, folder);
  await fs.mkdir(targetDir, { recursive: true });
  await fs.copyFile(filePath, path.join(targetDir, base));
  return {
    url: `/uploads/${folder}/${base}`,
    publicId: `local:${folder}/${base}`,
  };
}

async function isPublicIdStillReferenced(publicId) {
  if (!publicId) return false;
  const [projCount, catCount, svcCount, aboutCount, settingsCount] = await Promise.all([
    Project.countDocuments({
      $or: [{ 'img.publicId': publicId }, { 'gallery.publicId': publicId }],
    }),
    Catalogue.countDocuments({
      $or: [{ coverPublicId: publicId }, { pdfPublicId: publicId }, { 'previewPages.imagePublicId': publicId }],
    }),
    Service.countDocuments({ imagePublicId: publicId }),
    AboutContent.countDocuments({
      $or: [
        { heroMainImagePublicId: publicId },
        { heroSecondaryImagePublicId: publicId },
        { ownerImagePublicId: publicId },
        { 'reasons.imagePublicId': publicId },
        { 'disciplines.imagePublicId': publicId },
      ],
    }),
    SiteSettings.countDocuments({ 'hero.imagePublicId': publicId }),
  ]);

  return projCount + catCount + svcCount + aboutCount + settingsCount > 0;
}

export async function safeDeleteAsset(publicId, resourceType = 'image') {
  if (!publicId) return false;
  const stillUsed = await isPublicIdStillReferenced(publicId);
  if (stillUsed) return false;

  if (publicId.startsWith('local:')) {
    const rel = publicId.slice(6);
    const fullPath = path.join(UPLOADS_ROOT, rel);
    try {
      await fs.unlink(fullPath);
      return true;
    } catch {
      return false;
    }
  }

  if (isCloudinaryConfigured()) {
    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
      return true;
    } catch (err) {
      console.warn('Cloudinary destroy warning:', err.message);
      return false;
    }
  }
  return false;
}
