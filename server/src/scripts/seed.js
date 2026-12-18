import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';
import { connectDB } from '../config/db.js';
import { env, isCloudinaryConfigured } from '../config/env.js';
import { Admin } from '../models/Admin.js';
import { ProjectCategory } from '../models/ProjectCategory.js';
import { Project } from '../models/Project.js';
import { CatalogueCategory } from '../models/CatalogueCategory.js';
import { Catalogue } from '../models/Catalogue.js';
import { Service } from '../models/Service.js';
import { AboutContent } from '../models/AboutContent.js';
import { SiteSettings } from '../models/SiteSettings.js';
import { uploadLocalFile } from '../services/mediaService.js';
import { slugify } from '../utils/slugify.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const REPO_ROOT = path.resolve(__dirname, '../../../');
const ASSETS_DIR = path.join(REPO_ROOT, 'src', 'assests');
const PUBLIC_IMAGES_DIR = path.join(REPO_ROOT, 'public', 'images');

const naturalSort = (a, b) =>
  a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.avif']);

async function getFolderImages(folders) {
  const results = [];
  for (const folder of folders) {
    const dir = path.join(ASSETS_DIR, 'porjects', folder);
    try {
      const entries = await fs.readdir(dir, { withFileTypes: true });
      for (const entry of entries) {
        if (!entry.isFile()) continue;
        const ext = path.extname(entry.name).toLowerCase();
        if (ALLOWED_EXTS.has(ext)) {
          results.push(path.join(dir, entry.name));
        }
      }
    } catch {
      // Folder might not exist
    }
  }
  return results.sort(naturalSort);
}

async function migrateImage(filePath, folder, publicIdHint) {
  try {
    await fs.access(filePath);
    return await uploadLocalFile(filePath, { folder, publicIdHint });
  } catch {
    return { url: '', publicId: '' };
  }
}

async function resolveOptOrPublicImage(archIndex, fallbackPublicName, folder, hint) {
  const candidates = [
    path.join(ASSETS_DIR, 'arch_designs', '_opt', `${archIndex}-1600.webp`),
    path.join(ASSETS_DIR, `img${archIndex}.jpeg`),
    path.join(PUBLIC_IMAGES_DIR, fallbackPublicName),
  ];
  for (const c of candidates) {
    try {
      await fs.access(c);
      return await uploadLocalFile(c, { folder, publicIdHint: hint });
    } catch {
      // try next
    }
  }
  return { url: `/images/${fallbackPublicName}`, publicId: '' };
}

const EXISTING_PROJECTS = [
  {
    slug: 'jas-decorations-franklin',
    number: '01',
    name: 'Franklin Residence',
    client: 'Mr. Franklin (JAS Decorations)',
    folders: ['frank'],
    location: 'Thoothukudi, India',
    year: '2023',
    blurb:
      'A completed project for Mr. Franklin in Thoothukudi, associated with JAS Decorations. The gallery presents the project imagery supplied for the portfolio.',
    concept:
      'This project is documented through the supplied project photographs. Further details about the design brief, spaces and materials can be added once confirmed by the client.',
  },
  {
    slug: 'thomas-residence',
    number: '02',
    name: 'Thomas Residence',
    client: 'Mr. Thomas',
    folders: ['thomas'],
    location: 'Chennai, India',
    year: '2025',
    blurb:
      'A completed Chennai project for Mr. Thomas, presented through its dedicated collection of project photographs.',
    concept:
      'The portfolio records the completed project and its visual outcome. Specific design features and material selections have been left open until verified.',
  },
  {
    slug: 'jacob-fernando-residence',
    number: '03',
    name: 'Jacob Fernando Residence',
    client: 'Mr. Jacob Fernando',
    folders: ['jacob', 'fernando'],
    location: 'Chennai, India',
    year: '2025',
    blurb:
      'A completed project for Mr. Jacob Fernando in Chennai. Its dedicated gallery brings together the photographs supplied for this project.',
    concept:
      'The project is represented by its completed visual record. Additional information about the brief, layout and finishes can be incorporated when confirmed.',
  },
  {
    slug: 'jaisingh-residence',
    number: '04',
    name: 'Jaisingh Residence',
    client: 'Mr. Jaisingh',
    folders: ['Antony'],
    location: 'Chennai, India',
    year: '2024',
    blurb:
      'A completed Chennai project for Mr. Jaisingh, documented through the photographs stored in the Antony project folder.',
    concept:
      'The supplied project imagery forms the visual record for this completed work. Detailed project specifications have not been assumed.',
  },
  {
    slug: 'balamurugan-residence',
    number: '05',
    name: 'Balamurugan Residence',
    client: 'Mr. Balamurugan',
    folders: ['bala'],
    location: 'Chennai, India',
    year: '2025',
    blurb:
      'A completed project for Mr. Balamurugan in Chennai. The gallery features the project photographs provided for the portfolio.',
    concept:
      'The project is presented through its completed interior imagery. Further details about the design direction and materials can be added after client confirmation.',
  },
  {
    slug: 'vani-soundarya-residence',
    number: '06',
    name: 'Vani Soundarya Residence',
    client: 'Mrs. Vani Soundarya',
    folders: ['vani'],
    location: 'Chennai, India',
    year: '2025',
    blurb:
      'A completed Chennai project for Mrs. Vani Soundarya, with a dedicated gallery of the supplied project photographs.',
    concept:
      'The gallery documents the completed project. Specific room details, design decisions and material information remain subject to confirmation.',
  },
  {
    slug: 'rathinam-residence',
    number: '07',
    name: 'Rathinam Residence',
    client: 'Mr. Rathinam (US Architects)',
    folders: ['rathinam'],
    location: 'Chennai, India',
    year: '2025',
    blurb:
      'A completed project for Mr. Rathinam, associated with US Architects and located in Chennai.',
    concept:
      'The project is represented by the photographs in its dedicated client folder. Further information about the project scope and design approach can be added when verified.',
  },
  {
    slug: 'vasu-residence',
    number: '08',
    name: 'Vasu Residence',
    client: 'Mr. Vasu',
    folders: ['vasu'],
    location: 'Chennai, India',
    year: '2025',
    blurb:
      'A completed Chennai project for Mr. Vasu, presented with its own collection of project photographs.',
    concept:
      'The portfolio entry documents the completed work using the supplied project imagery, without assuming unprovided technical specifications.',
  },
];

async function seedAdmin() {
  if (!env.adminSeed.email || !env.adminSeed.password) {
    console.warn('Skipping Admin seed: ADMIN_EMAIL or ADMIN_PASSWORD not set in .env');
    return;
  }
  const email = env.adminSeed.email.toLowerCase().trim();
  const existing = await Admin.findOne({ email });
  if (existing) {
    console.log(`Admin already exists: ${email}`);
    return;
  }
  const passwordHash = await Admin.hashPassword(env.adminSeed.password);
  await Admin.create({
    name: env.adminSeed.name,
    email,
    passwordHash,
    role: 'super_admin',
    isActive: true,
  });
  console.log(`Seeded initial admin: ${email}`);
}

async function seedProjectCategories() {
  const names = ['Architecture', 'Construction', 'Residential', 'Interiors'];
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    await ProjectCategory.findOneAndUpdate(
      { slug: slugify(name) },
      { name, slug: slugify(name), order: i, isActive: true },
      { upsert: true, new: true }
    );
  }
  console.log(`Seeded ${names.length} project categories`);
}

async function seedProjects() {
  for (let i = 0; i < EXISTING_PROJECTS.length; i++) {
    const p = EXISTING_PROJECTS[i];
    const existing = await Project.findOne({ slug: p.slug });
    if (existing && existing.gallery?.length > 0 && existing.img?.src) {
      console.log(`Project already seeded: ${p.name}`);
      continue;
    }

    const imagePaths = await getFolderImages(p.folders);
    const gallery = [];
    for (let idx = 0; idx < imagePaths.length; idx++) {
      const fp = imagePaths[idx];
      const baseName = path.basename(fp, path.extname(fp));
      const uploaded = await migrateImage(
        fp,
        `projects/${p.slug}`,
        `${p.slug}-${String(idx + 1).padStart(2, '0')}-${slugify(baseName)}`
      );
      if (uploaded.url) {
        gallery.push({
          src: uploaded.url,
          alt: `MORAIS completed project — ${baseName}`,
          caption: `Project view ${String(idx + 1).padStart(2, '0')}`,
          publicId: uploaded.publicId,
          order: idx,
        });
      }
    }

    const cover = gallery[0];
    const doc = {
      slug: p.slug,
      number: p.number,
      name: p.name,
      client: p.client,
      location: p.location,
      year: p.year,
      category: 'Interiors',
      scope: ['Interiors'],
      featured: p.number === '01',
      status: 'published',
      order: i,
      has3DModel: false,
      modelConfig: null,
      img: {
        src: cover?.src || '',
        alt: cover?.alt || `${p.name} — project photograph`,
        publicId: cover?.publicId || '',
      },
      blurb: p.blurb,
      concept: p.concept,
      specs: [
        { label: 'Client', value: p.client },
        { label: 'Location', value: p.location },
        { label: 'Year', value: p.year },
        { label: 'Project Status', value: 'Finished' },
        { label: 'Scope', value: 'Interior Design' },
      ],
      materials: [],
      process: [
        {
          phase: '01 / Project Brief',
          text: 'Project information and visual references are presented as supplied for this completed client project.',
        },
        {
          phase: '02 / Design & Execution',
          text: 'The project gallery documents the delivered work. Detailed design and execution specifications can be added when confirmed.',
        },
        {
          phase: '03 / Completion',
          text: 'Project status: Finished.',
        },
      ],
      gallery,
    };

    await Project.findOneAndUpdate({ slug: p.slug }, doc, { upsert: true, new: true });
    console.log(`Seeded project: ${p.name} (${gallery.length} gallery images)`);
  }
}

async function seedCatalogueCategories() {
  const names = [
    'Architectural Monographs',
    'Construction Specifications',
    'Material Palettes',
    'Residential Portfolios',
  ];
  for (let i = 0; i < names.length; i++) {
    const name = names[i];
    await CatalogueCategory.findOneAndUpdate(
      { slug: slugify(name) },
      { name, slug: slugify(name), order: i, isActive: true },
      { upsert: true, new: true }
    );
  }
  console.log(`Seeded ${names.length} catalogue categories`);
}

async function seedCatalogues() {
  const items = [
    {
      id: 'cat-monograph-2026',
      number: '01',
      title: 'Selected Residential Works - Volume IV',
      category: 'Architectural Monographs',
      year: '2026',
      pages: 64,
      size: '14.2 MB',
      hasPdf: true,
      coverCfg: [25, 'page-arch.jpg', 'cat-01-cover'],
      summary: 'Complete architectural drawings, solar orientation diagrams, and finished photography across six private residences.',
      specs: ['A4 Landscape Editorial', 'Measured Plans & Sections', 'Material Callouts'],
      previewDefs: [
        { title: '01 — Solar Orientation & Massing', imgCfg: [25, 'page-arch.jpg', 'cat-01-p1'], note: 'Site geometry, wind corridors, and cantilevered shading studies.' },
        { title: '02 — Courtyard Typologies', imgCfg: [26, 'c4.jpg', 'cat-01-p2'], note: 'Inward-looking urban plots balanced with planted water courts.' },
        { title: '03 — Thresholds & Glazing', imgCfg: [27, 'g1.jpg', 'cat-01-p3'], note: 'Recessed thermally broken aluminium frames and timber louvres.' },
      ],
    },
    {
      id: 'cat-construction-standards',
      number: '02',
      title: 'Structural & Envelope Standards',
      category: 'Construction Specifications',
      year: '2026',
      pages: 48,
      size: '9.8 MB',
      hasPdf: true,
      coverCfg: [28, 'page-build.jpg', 'cat-02-cover'],
      summary: 'MORAIS site-execution manual covering reinforced concrete tolerances, waterproofing assemblies, and MEP coordination.',
      specs: ['RCC & Post-Tension Details', 'Monsoon Envelope Assemblies', 'QA/QC Inspection Checklists'],
      previewDefs: [
        { title: '01 — Foundation & Plinth Detailing', imgCfg: [28, 'page-build.jpg', 'cat-02-p1'], note: 'Sulphate-resistant mixes, vapour barriers, and plinth beam tolerances.' },
        { title: '02 — Board-Formed Concrete Spec', imgCfg: [29, 'c5.jpg', 'cat-02-p2'], note: 'Formwork timber grain selection, tie-rod spacing, and curing cycles.' },
      ],
    },
    {
      id: 'cat-material-library',
      number: '03',
      title: 'Tactile Material & Joinery Dossier',
      category: 'Material Palettes',
      year: '2025',
      pages: 52,
      size: '18.5 MB',
      hasPdf: true,
      coverCfg: [30, 'c2.jpg', 'cat-03-cover'],
      summary: 'Curated stone, timber, lime plaster, and bronze hardware pairings tested for coastal and tropical climates.',
      specs: ['Honed & Flamed Stone Samples', 'Kiln-Dried Timber Schedules', 'Mineral Lime Plasters'],
      previewDefs: [
        { title: '01 — Natural Stone & Terrazzo', imgCfg: [30, 'c2.jpg', 'cat-03-p1'], note: 'Kota, Basalt, Travertine, and custom poured micro-cement ratios.' },
        { title: '02 — Bespoke Oak & Teak Millwork', imgCfg: [10, 'about.jpg', 'cat-03-p2'], note: 'Shadow-gap joinery, concealed pivots, and oil-wax finishes.' },
      ],
    },
    {
      id: 'cat-coastal-portfolio',
      number: '04',
      title: 'Coastal & Orchard Retreats',
      category: 'Residential Portfolios',
      year: '2026',
      pages: 38,
      size: '11.4 MB',
      hasPdf: true,
      coverCfg: [14, 'c3.jpg', 'cat-04-cover'],
      summary: 'Low-impact villas and garden pavilions engineered for monsoon resilience, natural cooling, and effortless indoor-outdoor living.',
      specs: ['Coastal Zoning Compliance', 'Marine-Grade Hardware', 'Landscape Integration'],
      previewDefs: [
        { title: '01 — Shoreline Villa Study', imgCfg: [14, 'c3.jpg', 'cat-04-p1'], note: 'Laterite masonry paired with marine-grade stainless steel shutters.' },
        { title: '02 — Monolith Pavilion', imgCfg: [15, 'center.jpg', 'cat-04-p2'], note: 'Elevated concrete deck preserving mature orchard root systems.' },
      ],
    },
    {
      id: 'cat-upcoming-2027',
      number: '05',
      title: 'Commercial & Cultural Commissions (Upcoming)',
      category: 'Architectural Monographs',
      year: '2027',
      pages: 0,
      size: '—',
      hasPdf: false,
      coverCfg: [16, 'center2.jpg', 'cat-05-cover'],
      summary: 'Forthcoming monograph documenting studio, gallery, and boutique hospitality commissions currently in site execution.',
      specs: ['In Production', 'Editable Client Placeholder'],
      previewDefs: [],
    },
  ];

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    const existing = await Catalogue.findOne({ id: item.id });
    if (existing) {
      console.log(`Catalogue already seeded: ${item.title}`);
      continue;
    }

    const cover = await resolveOptOrPublicImage(...item.coverCfg[0] ? [item.coverCfg[0], item.coverCfg[1], 'catalogues', item.coverCfg[2]] : [1, 'hero.jpg', 'catalogues', 'cover']);
    const previewPages = [];
    for (const p of item.previewDefs) {
      const img = await resolveOptOrPublicImage(p.imgCfg[0], p.imgCfg[1], 'catalogues/previews', p.imgCfg[2]);
      previewPages.push({
        title: p.title,
        image: img.url,
        imagePublicId: img.publicId,
        note: p.note,
      });
    }

    await Catalogue.create({
      id: item.id,
      number: item.number,
      title: item.title,
      category: item.category,
      year: item.year,
      pages: item.pages,
      size: item.size,
      hasPdf: item.hasPdf,
      pdfUrl: '',
      pdfPublicId: '',
      cover: cover.url,
      coverPublicId: cover.publicId,
      summary: item.summary,
      specs: item.specs,
      previewPages,
      status: 'published',
      order: i,
    });
    console.log(`Seeded catalogue: ${item.title}`);
  }
}

async function seedServices() {
  const services = [
    {
      num: '01',
      name: 'Painting',
      category: 'Finishing & Protection',
      summary:
        'Choosing Morais Constructions means partnering with a company committed to quality, reliability, and customer satisfaction. With over two decades of experience since our establishment in 1998.',
      imgCfg: [3, 'p2.jpg', 'service-01-painting'],
    },
    {
      num: '02',
      name: 'Plumbing',
      category: 'MEP & Infrastructure',
      summary:
        'Choosing Morais Constructions means partnering with a company committed to quality, reliability, and customer satisfaction. With over two decades of experience since our establishment in 1998.',
      imgCfg: [6, 'p4.jpg', 'service-02-plumbing'],
    },
    {
      num: '03',
      name: 'Remodeling',
      category: 'Renovation & Interiors',
      summary:
        'Choosing Morais Constructions means partnering with a company committed to quality, reliability, and customer satisfaction. With over two decades of experience since our establishment in 1998.',
      imgCfg: [9, 'c5.jpg', 'service-03-remodeling'],
    },
    {
      num: '04',
      name: 'Demolishing',
      category: 'Site Preparation',
      summary:
        'Choosing Morais Constructions means partnering with a company committed to quality, reliability, and customer satisfaction. With over two decades of experience since our establishment in 1998.',
      imgCfg: [12, 'center.jpg', 'service-04-demolishing'],
    },
  ];

  for (let i = 0; i < services.length; i++) {
    const s = services[i];
    const slug = slugify(s.name);
    const existing = await Service.findOne({ slug });
    if (existing) {
      console.log(`Service already seeded: ${s.name}`);
      continue;
    }
    const img = await resolveOptOrPublicImage(s.imgCfg[0], s.imgCfg[1], 'services', s.imgCfg[2]);
    await Service.create({
      num: s.num,
      name: s.name,
      slug,
      category: s.category,
      summary: s.summary,
      image: img.url,
      imagePublicId: img.publicId,
      order: i,
      status: 'published',
    });
    console.log(`Seeded service: ${s.name}`);
  }
}

async function seedAbout() {
  const existing = await AboutContent.findOne({ key: 'primary' });
  if (existing) {
    console.log('AboutContent already seeded');
    return;
  }

  const heroMain = await resolveOptOrPublicImage(13, 'hero.jpg', 'about', 'about-hero-main');
  const heroSec = await resolveOptOrPublicImage(3, 'c2.jpg', 'about', 'about-hero-secondary');
  const ownerImg = await resolveOptOrPublicImage(10, 'about.jpg', 'about', 'about-owner');
  const archImg = await resolveOptOrPublicImage(1, 'page-arch.jpg', 'about', 'about-disc-arch');
  const buildImg = await resolveOptOrPublicImage(7, 'page-build.jpg', 'about', 'about-disc-build');

  const reasonsData = [
    { title: 'Quality', text: 'We bring deep industry knowledge and craftsmanship to every project.', idx: 2 },
    { title: 'Reliability', text: 'Over two decades of experience since our establishment in 1998.', idx: 4 },
    { title: 'Timely delivery', text: 'Our team ensures timely project delivery on every site we take on.', idx: 6 },
    { title: 'Safety', text: 'Strict safety standards are maintained from the first day to handover.', idx: 8 },
    { title: 'Clear communication', text: 'Transparent communication with you throughout the project.', idx: 9 },
  ];

  const reasons = [];
  for (const r of reasonsData) {
    const img = await resolveOptOrPublicImage(r.idx, 'hero.jpg', 'about/reasons', `reason-${slugify(r.title)}`);
    reasons.push({ title: r.title, text: r.text, image: img.url, imagePublicId: img.publicId });
  }

  await AboutContent.create({
    key: 'primary',
    heroTitleLines: ['Built with', 'care, since', '1998.'],
    heroIntro:
      'Morais Constructions is established in 1998 in Thoothukudi and has grown into a trusted name in providing construction services including residential and commercial projects.',
    heroTags: ['Residential', 'Commercial', 'Since 1998', 'Thoothukudi'],
    heroMainImage: heroMain.url,
    heroMainImagePublicId: heroMain.publicId,
    heroSecondaryImage: heroSec.url,
    heroSecondaryImagePublicId: heroSec.publicId,
    badgeText: 'MORAIS CONSTRUCTIONS · THOOTHUKUDI · 1998 · ',
    aboutTitle: 'About us',
    ownerName: 'Rajesh Morais',
    ownerRole: 'Owner & contractor',
    ownerImage: ownerImg.url,
    ownerImagePublicId: ownerImg.publicId,
    aboutLead:
      'I am Rajesh Morais, the proud owner and contractor of Morais Constructions, established in 1998 and located in Thoothukudi.',
    aboutBody:
      'Over the years, we have built a solid reputation for delivering high-quality residential and commercial construction projects with a commitment to excellence, safety, and client satisfaction.',
    vision:
      'To craft enduring residential and commercial spaces that honour climate, proportion, and honest construction.',
    mission:
      'Bringing architecture, interiors, and site execution under one accountable studio with transparent timelines and craftsmanship.',
    whyTitle: 'Why choose us?',
    whySubtitle:
      'Choosing Morais Constructions means partnering with a company committed to quality, reliability, and customer satisfaction, with over two decades of experience since our establishment in 1998.',
    reasons,
    disciplinesTitle: 'Two disciplines, one team, from the first idea to the finished building.',
    disciplines: [
      {
        title: 'Architecture',
        text: 'Our architects study the site, the climate and the way people live before a single line is drawn, bringing spatial thinking, material intelligence and construction knowledge together from the start.',
        points: ['Site & climate analysis', 'Spatial planning & 3D studies', 'Statutory approvals', 'Bespoke interior architecture'],
        image: archImg.url,
        imagePublicId: archImg.publicId,
        to: '/architecture',
        cta: 'Discover architecture',
      },
      {
        title: 'Construction',
        text: 'A design is only as strong as its execution. Our engineers, supervisors and craftspeople protect quality, budgets and the intent behind every project.',
        points: ['RCC & structural execution', 'Waterproofing & building envelopes', 'Stone & timber craftsmanship', 'Quality and site reporting'],
        image: buildImg.url,
        imagePublicId: buildImg.publicId,
        to: '/construction',
        cta: 'Discover construction',
      },
    ],
    milestones: [
      {
        year: '2002',
        title: 'The Beginning',
        text: 'The foundation of MORAIS Construction and its vision: to build honest, lasting work with care for every detail.',
        image: '/images/c1.jpg',
        alt: 'Early MORAIS construction site',
      },
      {
        year: '2006',
        title: 'Building Foundations',
        text: 'The first major construction projects and growing experience that shaped our methods and our team.',
        image: '/images/c2.jpg',
        alt: 'Foundation works on a MORAIS project',
      },
      {
        year: '2010',
        title: 'Expanding Horizons',
        text: 'Growth in architectural design and construction capabilities, taking on larger and more varied commissions.',
        image: '/images/c3.jpg',
        alt: 'Completed MORAIS building from 2010',
      },
      {
        year: '2014',
        title: 'A New Perspective',
        text: 'Expanding into more ambitious residential and architectural projects with a sharper design language.',
        image: '/images/c4.jpg',
        alt: 'MORAIS residential project',
      },
      {
        year: '2018',
        title: 'Design Meets Construction',
        text: 'Bringing architecture, interiors and construction together under one roof, from first sketch to final handover.',
        image: '/images/c5.jpg',
        alt: 'Integrated architecture and interior project',
      },
    ],
    ctaTitle: 'Let’s shape something enduring.',
    ctaText:
      'Whether you have a plot, a concept sketch, or a turnkey build in mind, our architects and builders are ready to talk.',
  });
  console.log('Seeded AboutContent');
}

async function seedSiteSettings() {
  const existing = await SiteSettings.findOne({ key: 'primary' });
  if (existing) {
    console.log('SiteSettings already seeded');
    return;
  }

  const heroImg = await migrateImage(path.join(PUBLIC_IMAGES_DIR, 'hero.jpg'), 'site', 'site-hero');

  await SiteSettings.create({
    key: 'primary',
    name: 'MORAIS',
    tagline: 'Architecture | Interior | Construction',
    year: '2026',
    email: 'moraisconstructions@yahoo.co.in',
    phone: '+91 94431 52708',
    contactPerson: 'Rajesh Morais',
    secondaryContactName: 'Ar. Dasnavis MC Racill Morais',
    secondaryPhone: '+91 90436 46708',
    address: '314/15, South Cotton Road, Sports Authority Complex, Thoothukudi – 628001, Tamil Nadu, India',
    socials: [{ label: 'Instagram', url: '' }],
    navLinks: [
      { to: '/', label: 'HOME' },
      { to: '/about', label: 'ABOUT' },
      { to: '/projects', label: 'PROJECTS' },
      { to: '/services', label: 'SERVICES' },
      { to: '/catalog', label: 'CATALOG' },
      { to: '/contact', label: 'CONTACT' },
    ],
    hero: {
      headlineLine1: 'Drawn with care.',
      headlineLine2: 'Built to last.',
      subtag: 'Architecture and construction, under one roof.',
      metaLeft: 'Featured residence',
      metaCenter: 'Private villa',
      metaYear: '2026',
      image: heroImg.url || '/images/hero.jpg',
      imagePublicId: heroImg.publicId || '',
      imageAlt: 'Contemporary villa with a floating roof and glowing glass pavilion at dusk',
    },
    statement: {
      eyebrow: 'Our belief',
      line1: 'Not every home needs to be grand.',
      line2: 'Every home needs to be right.',
    },
    footer: {
      headlineLine1: 'Built for',
      headlineLine2: 'generations.',
      ctaLabel: 'Start a project',
      copyrightNote: 'Architecture | Interior | Construction',
    },
  });
  console.log('Seeded SiteSettings');
}

async function main() {
  console.log(`Starting MORAIS CMS seed (Cloudinary ${isCloudinaryConfigured() ? 'ENABLED' : 'local fallback'})...`);
  await connectDB();
  await seedAdmin();
  await seedProjectCategories();
  await seedProjects();
  await seedCatalogueCategories();
  await seedCatalogues();
  await seedServices();
  await seedAbout();
  await seedSiteSettings();
  console.log('Seed completed successfully.');
  process.exit(0);
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
