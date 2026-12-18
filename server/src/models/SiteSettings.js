import mongoose from 'mongoose';

const navLinkSchema = new mongoose.Schema(
  {
    to: { type: String, required: true, trim: true },
    label: { type: String, required: true, trim: true },
  },
  { _id: false }
);

const socialLinkSchema = new mongoose.Schema(
  {
    label: { type: String, required: true, trim: true },
    url: { type: String, default: '', trim: true },
  },
  { _id: false }
);

const siteSettingsSchema = new mongoose.Schema(
  {
    key: {
      type: String,
      default: 'primary',
      unique: true,
    },
    name: { type: String, default: 'MORAIS', trim: true },
    tagline: { type: String, default: 'Architecture | Interior | Construction', trim: true },
    year: { type: String, default: '2026', trim: true },
    email: { type: String, default: 'moraisconstructions@yahoo.co.in', trim: true },
    phone: { type: String, default: '+91 94431 52708', trim: true },
    contactPerson: { type: String, default: 'Rajesh Morais', trim: true },
    secondaryContactName: { type: String, default: 'Ar. Dasnavis MC Racill Morais', trim: true },
    secondaryPhone: { type: String, default: '+91 90436 46708', trim: true },
    address: {
      type: String,
      default: '314/15, South Cotton Road, Sports Authority Complex, Thoothukudi – 628001, Tamil Nadu, India',
      trim: true,
    },
    socials: {
      type: [socialLinkSchema],
      default: [{ label: 'Instagram', url: '' }],
    },
    navLinks: {
      type: [navLinkSchema],
      default: [
        { to: '/', label: 'HOME' },
        { to: '/about', label: 'ABOUT' },
        { to: '/projects', label: 'PROJECTS' },
        { to: '/services', label: 'SERVICES' },
        { to: '/catalog', label: 'CATALOG' },
        { to: '/contact', label: 'CONTACT' },
      ],
    },
    hero: {
      headlineLine1: { type: String, default: 'Drawn with care.' },
      headlineLine2: { type: String, default: 'Built to last.' },
      subtag: { type: String, default: 'Architecture and construction, under one roof.' },
      metaLeft: { type: String, default: 'Featured residence' },
      metaCenter: { type: String, default: 'Private villa' },
      metaYear: { type: String, default: '2026' },
      image: { type: String, default: '/images/hero.jpg' },
      imagePublicId: { type: String, default: '' },
      imageAlt: { type: String, default: 'Contemporary villa with a floating roof and glowing glass pavilion at dusk' },
    },
    statement: {
      eyebrow: { type: String, default: 'Our belief' },
      line1: { type: String, default: 'Not every home needs to be grand.' },
      line2: { type: String, default: 'Every home needs to be right.' },
    },
    footer: {
      headlineLine1: { type: String, default: 'Built for' },
      headlineLine2: { type: String, default: 'generations.' },
      ctaLabel: { type: String, default: 'Start a project' },
      copyrightNote: { type: String, default: 'Architecture | Interior | Construction' },
    },
  },
  { timestamps: true }
);

export const SiteSettings = mongoose.model('SiteSettings', siteSettingsSchema);
