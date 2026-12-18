import { Enquiry } from '../models/Enquiry.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';
import { parsePagination } from '../utils/pagination.js';
import { logActivity } from '../services/activityService.js';
import { sendEnquiryNotification } from '../services/emailService.js';

export const submitPublicEnquiry = asyncHandler(async (req, res) => {
  const {
    name,
    email,
    phone = '',
    service,
    budget,
    message,
    sourcePage = '/contact',
  } = req.body || {};

  // Server-side validation
  if (
    typeof name !== 'string' ||
    typeof email !== 'string' ||
    typeof service !== 'string' ||
    typeof budget !== 'string' ||
    typeof message !== 'string'
  ) {
    throw new AppError('Please complete all required fields.', 400);
  }

  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  const cleanPhone = typeof phone === 'string' ? phone.trim() : '';
  const cleanService = service.trim();
  const cleanBudget = budget.trim();
  const cleanMessage = message.trim();

  if (cleanName.length < 2 || cleanName.length > 100) {
    throw new AppError('Please enter a valid name.', 400);
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(cleanEmail) || cleanEmail.length > 254) {
    throw new AppError('Please enter a valid email address.', 400);
  }

  if (cleanPhone.length > 30) {
    throw new AppError('Please enter a valid phone number.', 400);
  }

  if (!cleanService || cleanService.length > 100) {
    throw new AppError('Please select a valid service.', 400);
  }

  if (!cleanBudget || cleanBudget.length > 100) {
    throw new AppError('Please select an approximate budget.', 400);
  }

  if (cleanMessage.length < 20 || cleanMessage.length > 5000) {
    throw new AppError('Project description must be between 20 and 5000 characters.', 400);
  }

  // 1. Save the enquiry first. MongoDB is the source of truth.
  const enquiry = await Enquiry.create({
    name: cleanName,
    email: cleanEmail,
    phone: cleanPhone,
    service: cleanService,
    budget: cleanBudget,
    message: cleanMessage,
    sourcePage: typeof sourcePage === 'string'
      ? sourcePage.slice(0, 200)
      : '/contact',
    status: 'New',
  });

  // 2. Send the email notification.
  // Email failure must not undo the saved enquiry.
try {
  const emailResult = await sendEnquiryNotification(enquiry);

  console.log('MORAIS enquiry email sent:', emailResult?.id);
} catch (emailError) {
  console.error('MORAIS EMAIL ERROR:', emailError);
}

  // 3. Respond successfully because the enquiry is safely stored.
  res.status(201).json({
    success: true,
    message: 'Your enquiry has been received. Our studio team will get back to you shortly.',
    enquiry: {
      id: enquiry._id,
      name: enquiry.name,
      service: enquiry.service,
      createdAt: enquiry.createdAt,
    },
  });
});


export const adminListEnquiries = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { page: 1, limit: 20, maxLimit: 100 });
  const filter = {};
  if (req.query.status && req.query.status !== 'All') filter.status = req.query.status;
  if (req.query.service && req.query.service !== 'All') filter.service = req.query.service;
  if (req.query.search) {
    const rx = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: rx }, { email: rx }, { service: rx }, { message: rx }];
  }

  const [items, total] = await Promise.all([
    Enquiry.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit).lean(),
    Enquiry.countDocuments(filter),
  ]);

  res.json({
    success: true,
    items,
    pagination: { page, limit, total, pages: Math.ceil(total / limit) },
  });
});

export const adminGetEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findById(req.params.id).lean();
  if (!enquiry) throw new AppError('Enquiry not found.', 404);
  res.json({ success: true, enquiry });
});

export const adminUpdateEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findById(req.params.id);
  if (!enquiry) throw new AppError('Enquiry not found.', 404);

  const { status, internalNotes } = req.body;
  if (status !== undefined) enquiry.status = status;
  if (internalNotes !== undefined) enquiry.internalNotes = internalNotes;

  await enquiry.save();

  await logActivity({
    req,
    action: 'UPDATE',
    entityType: 'Enquiry',
    entityId: enquiry._id,
    entityTitle: `${enquiry.name} (${enquiry.service})`,
    details: `Status: ${enquiry.status}`,
  });

  res.json({ success: true, enquiry });
});

export const adminDeleteEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.findById(req.params.id);
  if (!enquiry) throw new AppError('Enquiry not found.', 404);

  await enquiry.deleteOne();
  await logActivity({
    req,
    action: 'DELETE',
    entityType: 'Enquiry',
    entityId: enquiry._id,
    entityTitle: `${enquiry.name} (${enquiry.email})`,
  });

  res.json({ success: true, message: 'Enquiry deleted.' });
});
