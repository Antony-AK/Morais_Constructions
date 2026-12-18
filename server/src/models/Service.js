import mongoose from 'mongoose';

const serviceSchema = new mongoose.Schema(
  {
    num: {
      type: String,
      required: [true, 'Service number is required'],
      trim: true,
    },
    name: {
      type: String,
      required: [true, 'Service name is required'],
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    category: {
      type: String,
      default: 'Construction & Trades',
      trim: true,
    },
    summary: {
      type: String,
      default: '',
      trim: true,
    },
    image: {
      type: String,
      default: '',
      trim: true,
    },
    imagePublicId: {
      type: String,
      default: '',
    },
    order: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ['published', 'draft'],
      default: 'published',
    },
  },
  { timestamps: true }
);

serviceSchema.index({ status: 1, order: 1, num: 1 });

export const Service = mongoose.model('Service', serviceSchema);
