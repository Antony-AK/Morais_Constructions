
import { media, projectImagesByClient  } from './media';

// Automatically load project images from each client's folder.
const projectAssetModules = import.meta.glob(
  '../assests/projects/**/*.{jpg,jpeg,png,webp,avif}',
  {
    eager: true,
    query: '?url',
    import: 'default',
  }
);

const getProjectImages = (folder) =>
  projectImagesByClient[folder] || [];

const makeProject = ({
  slug,
  number,
  name,
  client,
  folder,
  location,
  year,
  description,
  concept,
}) => {
  const gallery = getProjectImages(folder);
  const cover = gallery[0];

  return {
    slug,
    number,
    name,
    location,
    year,
    category: 'Interiors',
    scope: ['Interiors'],
    featured: number === '01',
    has3DModel: false,
    modelConfig: null,

    img: {
      src: cover?.src || '',
      alt: cover?.alt || `${name} — project photograph`,
    },

    blurb: description,
    concept,

    specs: [
      { label: 'Client', value: client },
      { label: 'Location', value: location },
      { label: 'Year', value: year },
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
};

export const projectFilters = [
  'All',
  'Architecture',
  'Construction',
  'Residential',
  'Interiors',
];

export const projects = [

  // 01 — FRANKLIN / JAS DECORATIONS
  makeProject({
    slug: 'jas-decorations-franklin',
    number: '01',
    name: 'Franklin Residence',
    client: 'Mr. Franklin (JAS Decorations)',
    folder: 'frank',
    location: 'Thoothukudi, India',
    year: '2023',

    description:
      'A completed project for Mr. Franklin in Thoothukudi, associated with JAS Decorations. The gallery presents the project imagery supplied for the portfolio.',

    concept:
      'This project is documented through the supplied project photographs. Further details about the design brief, spaces and materials can be added once confirmed by the client.',
  }),

  // 02 — THOMAS
  makeProject({
    slug: 'thomas-residence',
    number: '02',
    name: 'Thomas Residence',
    client: 'Mr. Thomas',
    folder: 'thomas',
    location: 'Chennai, India',
    year: '2025',

    description:
      'A completed Chennai project for Mr. Thomas, presented through its dedicated collection of project photographs.',

    concept:
      'The portfolio records the completed project and its visual outcome. Specific design features and material selections have been left open until verified.',
  }),

  // 03 — JACOB FERNANDO
  makeProject({
    slug: 'jacob-fernando-residence',
    number: '03',
    name: 'Jacob Fernando Residence',
    client: 'Mr. Jacob Fernando',
    folder: 'jacob',
    location: 'Chennai, India',
    year: '2025',

    description:
      'A completed project for Mr. Jacob Fernando in Chennai. Its dedicated gallery brings together the photographs supplied for this project.',

    concept:
      'The project is represented by its completed visual record. Additional information about the brief, layout and finishes can be incorporated when confirmed.',
  }),

  // 04 — JAISINGH
  makeProject({
    slug: 'jaisingh-residence',
    number: '04',
    name: 'Jaisingh Residence',
    client: 'Mr. Jaisingh',
    folder: 'Antony',
    location: 'Chennai, India',
    year: '2024',

    description:
      'A completed Chennai project for Mr. Jaisingh, documented through the photographs stored in the Antony project folder.',

    concept:
      'The supplied project imagery forms the visual record for this completed work. Detailed project specifications have not been assumed.',
  }),

  // 05 — BALAMURUGAN
  makeProject({
    slug: 'balamurugan-residence',
    number: '05',
    name: 'Balamurugan Residence',
    client: 'Mr. Balamurugan',
    folder: 'bala',
    location: 'Chennai, India',
    year: '2025',

    description:
      'A completed project for Mr. Balamurugan in Chennai. The gallery features the project photographs provided for the portfolio.',

    concept:
      'The project is presented through its completed interior imagery. Further details about the design direction and materials can be added after client confirmation.',
  }),

  // 06 — VANI SOUNDARYA
  makeProject({
    slug: 'vani-soundarya-residence',
    number: '06',
    name: 'Vani Soundarya Residence',
    client: 'Mrs. Vani Soundarya',
    folder: 'vani',
    location: 'Chennai, India',
    year: '2025',

    description:
      'A completed Chennai project for Mrs. Vani Soundarya, with a dedicated gallery of the supplied project photographs.',

    concept:
      'The gallery documents the completed project. Specific room details, design decisions and material information remain subject to confirmation.',
  }),

  // 07 — RATHINAM / US ARCHITECTS
  makeProject({
    slug: 'rathinam-residence',
    number: '07',
    name: 'Rathinam Residence',
    client: 'Mr. Rathinam (US Architects)',
    folder: 'rathinam',
    location: 'Chennai, India',
    year: '2025',

    description:
      'A completed project for Mr. Rathinam, associated with US Architects and located in Chennai.',

    concept:
      'The project is represented by the photographs in its dedicated client folder. Further information about the project scope and design approach can be added when verified.',
  }),

  // 08 — VASU
  makeProject({
    slug: 'vasu-residence',
    number: '08',
    name: 'Vasu Residence',
    client: 'Mr. Vasu',
    folder: 'vasu',
    location: 'Chennai, India',
    year: '2025',

    description:
      'A completed Chennai project for Mr. Vasu, presented with its own collection of project photographs.',

    concept:
      'The portfolio entry documents the completed work using the supplied project imagery, without assuming unprovided technical specifications.',
  }),

];

export { media };
