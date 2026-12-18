import mongoose from 'mongoose';

const specSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    value: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const materialSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    detail: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const processStepSchema = new mongoose.Schema(
  {
    phase: { type: String, required: true, trim: true },
    text: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const galleryImageSchema = new mongoose.Schema(
  {
    src: { type: String, required: true, trim: true },
    alt: { type: String, default: '', trim: true },
    caption: { type: String, default: '', trim: true },
    publicId: { type: String, default: '' },
    order: { type: Number, default: 0 },
  },
  { _id: true }
);

const projectSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: [true, 'Project slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    number: {
      type: String,
      required: [true, 'Project number is required'],
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
    },
    client: {
      type: String,
      default: '',
      trim: true,
    },
    location: {
      type: String,
      default: '',
      trim: true,
    },
    year: {
      type: String,
      default: '',
      trim: true,
    },
    category: {
      type: String,
      default: 'Interiors',
      trim: true,
    },
    scope: {
      type: [String],
      default: ['Interiors'],
    },
    featured: {
      type: Boolean,
      default: false,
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
    has3DModel: {
      type: Boolean,
      default: false,
    },
    modelConfig: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    img: {
      src: { type: String, default: '' },
      alt: { type: String, default: '' },
      publicId: { type: String, default: '' },
    },
    blurb: {
      type: String,
      default: '',
      trim: true,
    },
    concept: {
      type: String,
      default: '',
      trim: true,
    },
    specs: {
      type: [specSchema],
      default: [],
    },
    materials: {
      type: [materialSchema],
      default: [],
    },
    process: {
      type: [processStepSchema],
      default: [],
    },
    gallery: {
      type: [galleryImageSchema],
      default: [],
    },
  },
  { timestamps: true }
);

projectSchema.index({ status: 1, order: 1, number: 1 });
projectSchema.index({ category: 1, featured: 1 });
projectSchema.index({ name: 'text', client: 'text', location: 'text', blurb: 'text' });

export const Project = mongoose.model('Project', projectSchema);
