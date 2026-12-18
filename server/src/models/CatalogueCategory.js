import mongoose from 'mongoose';

const catalogueCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Catalogue category name is required'],
      unique: true,
      trim: true,
    },
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: '',
      trim: true,
    },
    order: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

catalogueCategorySchema.index({ order: 1, name: 1 });

export const CatalogueCategory = mongoose.model('CatalogueCategory', catalogueCategorySchema);
