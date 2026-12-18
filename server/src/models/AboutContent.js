import mongoose from 'mongoose';

const reasonSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    text: { type: String, required: true, trim: true },
    image: { type: String, default: '', trim: true },
    imagePublicId: { type: String, default: '' },
  },
  { _id: false }
);

const disciplineSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true },
    text: { type: String, required: true, trim: true },
    points: { type: [String], default: [] },
    image: { type: String, default: '', trim: true },
    imagePublicId: { type: String, default: '' },
    to: { type: String, default: '/architecture', trim: true },
    cta: { type: String, default: 'Discover', trim: true },
  },
  { _id: false }
);

const milestoneSchema = new mongoose.Schema(
  {
    year: { type: String, required: true, trim: true },
    title: { type: String, required: true, trim: true },
    text: { type: String, required: true, trim: true },
    image: { type: String, default: '', trim: true },
    alt: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const aboutContentSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'primary',
      unique: true,
    },
    heroTitleLines: {
      type: [String],
      default: ['Built with', 'care, since', '1998.'],
    },
    heroIntro: {
      type: String,
      default: '',
      trim: true,
    },
    heroTags: {
      type: [String],
      default: ['Residential', 'Commercial', 'Since 1998', 'Thoothukudi'],
    },
    heroMainImage: { type: String, default: '' },
    heroMainImagePublicId: { type: String, default: '' },
    heroSecondaryImage: { type: String, default: '' },
    heroSecondaryImagePublicId: { type: String, default: '' },
    badgeText: {
      type: String,
      default: 'MORAIS CONSTRUCTIONS · THOOTHUKUDI · 1998 · ',
    },
    aboutTitle: { type: String, default: 'About us' },
    ownerName: { type: String, default: 'Rajesh Morais' },
    ownerRole: { type: String, default: 'Owner & contractor' },
    ownerImage: { type: String, default: '' },
    ownerImagePublicId: { type: String, default: '' },
    aboutLead: { type: String, default: '' },
    aboutBody: { type: String, default: '' },
    vision: { type: String, default: '' },
    mission: { type: String, default: '' },
    whyTitle: { type: String, default: 'Why choose us?' },
    whySubtitle: { type: String, default: '' },
    reasons: {
      type: [reasonSchema],
      default: [],
    },
    disciplinesTitle: {
      type: String,
      default: 'Two disciplines, one team, from the first idea to the finished building.',
    },
    disciplines: {
      type: [disciplineSchema],
      default: [],
    },
    milestones: {
      type: [milestoneSchema],
      default: [],
    },
    ctaTitle: { type: String, default: 'Let’s shape something enduring.' },
    ctaText: {
      type: String,
      default: 'Whether you have a plot, a concept sketch, or a turnkey build in mind, our architects and builders are ready to talk.',
    },
  },
  { timestamps: true }
);

export const AboutContent = mongoose.model('AboutContent', aboutContentSchema);
