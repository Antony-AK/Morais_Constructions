import mongoose from 'mongoose';

const previewPageSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    image: { type: String, default: '', trim: true },
    imagePublicId: { type: String, default: '' },
    note: { type: String, default: '', trim: true },
  },
  { _id: true }
);

const catalogueSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: [true, 'Catalogue ID/slug is required'],
      unique: true,
      trim: true,
    },
    number: {
      type: String,
      required: [true, 'Edition number is required'],
      trim: true,
    },
    title: {
      type: String,
      required: [true, 'Catalogue title is required'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Catalogue category is required'],
      trim: true,
    },
    year: {
      type: String,
      default: String(new Date().getFullYear()),
      trim: true,
    },
    pages: {
      type: Number,
      default: 0,
      min: 0,
    },
    size: {
      type: String,
      default: '—',
      trim: true,
    },
    hasPdf: {
      type: Boolean,
      default: false,
    },
    pdfUrl: {
      type: String,
      default: '',
      trim: true,
    },
    pdfPublicId: {
      type: String,
      default: '',
    },
    cover: {
      type: String,
      default: '',
      trim: true,
    },
    coverPublicId: {
      type: String,
      default: '',
    },
    summary: {
      type: String,
      default: '',
      trim: true,
    },
    specs: {
      type: [String],
      default: [],
    },
    previewPages: {
      type: [previewPageSchema],
      default: [],
    },
    status: {
      type: String,
      enum: ['published', 'draft'],
      default: 'published',
    },
    order: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

catalogueSchema.index({ status: 1, order: 1, number: 1 });
catalogueSchema.index({ category: 1 });

export const Catalogue = mongoose.model('Catalogue', catalogueSchema);
