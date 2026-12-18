import { Admin } from '../models/Admin.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { clearAuthCookie, setAuthCookie, signAdminToken } from '../middleware/auth.js';
import { logActivity } from '../services/activityService.js';

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;
  const admin = await Admin.findOne({ email: String(email).toLowerCase().trim() }).select('+passwordHash');

  if (!admin || !admin.isActive) {
    throw new AppError('Invalid email or password.', 401);
  }

  const valid = await admin.comparePassword(password);
  if (!valid) {
    throw new AppError('Invalid email or password.', 401);
  }

  admin.lastLoginAt = new Date();
  await admin.save();

  const token = signAdminToken(admin);
  setAuthCookie(res, token);

  await logActivity({
    req,
    admin,
    action: 'LOGIN',
    entityType: 'Admin',
    entityId: admin._id,
    entityTitle: admin.email,
    details: 'Admin signed in',
  });

  res.json({
    success: true,
    admin: {
      id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      lastLoginAt: admin.lastLoginAt,
    },
  });
});

export const logout = asyncHandler(async (req, res) => {
  clearAuthCookie(res);
  if (req.admin) {
    await logActivity({
      req,
      action: 'LOGOUT',
      entityType: 'Admin',
      entityId: req.admin._id,
      entityTitle: req.admin.email,
      details: 'Admin signed out',
    });
  }
  res.json({ success: true, message: 'Signed out successfully.' });
});

export const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    admin: {
      id: req.admin._id,
      name: req.admin.name,
      email: req.admin.email,
      role: req.admin.role,
      lastLoginAt: req.admin.lastLoginAt,
      createdAt: req.admin.createdAt,
    },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, email, currentPassword, newPassword } = req.body;
  const admin = await Admin.findById(req.admin._id).select('+passwordHash');
  if (!admin) throw new AppError('Admin not found.', 404);

  if (name) admin.name = name.trim();
  if (email && email.toLowerCase().trim() !== admin.email) {
    const existing = await Admin.findOne({ email: email.toLowerCase().trim(), _id: { $ne: admin._id } });
    if (existing) throw new AppError('That email is already in use by another admin.', 409);
    admin.email = email.toLowerCase().trim();
  }

  if (newPassword) {
    if (!currentPassword) {
      throw new AppError('Current password is required to set a new password.', 400);
    }
    const ok = await admin.comparePassword(currentPassword);
    if (!ok) {
      throw new AppError('Current password is incorrect.', 400);
    }
    if (newPassword.length < 8) {
      throw new AppError('New password must be at least 8 characters.', 400);
    }
    admin.passwordHash = await Admin.hashPassword(newPassword);
  }

  await admin.save();

  await logActivity({
    req,
    admin,
    action: 'UPDATE',
    entityType: 'Admin',
    entityId: admin._id,
    entityTitle: admin.email,
    details: newPassword ? 'Updated profile and password' : 'Updated profile',
  });

  res.json({
    success: true,
    admin: {
      id: admin._id,
      name: admin.name,
      email: admin.email,
      role: admin.role,
      lastLoginAt: admin.lastLoginAt,
    },
  });
});
