

import img1 from '../assests/img1.jpeg';
import img2 from '../assests/img2.jpeg';
import img3 from '../assests/img3.jpeg';
import img4 from '../assests/img4.jpeg';
import img5 from '../assests/img5.jpeg';
import img6 from '../assests/img6.jpeg';
import img7 from '../assests/img7.jpeg';
import img8 from '../assests/img8.jpeg';
import img9 from '../assests/img9.jpeg';
import img10 from '../assests/img10.jpeg';
import img11 from '../assests/img11.jpeg';
import img12 from '../assests/img12.jpeg';
import img13 from '../assests/img13.jpeg';
import img14 from '../assests/img14.jpeg';
import img15 from '../assests/img15.jpeg';
import img16 from '../assests/img16.jpeg';
import img17 from '../assests/img17.jpeg';
import img18 from '../assests/img18.jpeg';
import img20 from '../assests/img20.jpeg';
import img21 from '../assests/img21.jpeg';
import img22 from '../assests/img22.jpeg';
import img23 from '../assests/img23.jpeg';
import img24 from '../assests/img24.jpeg';
import img25 from '../assests/img25.jpeg';
import img26 from '../assests/img26.jpeg';
import img27 from '../assests/img27.jpeg';
import img28 from '../assests/img28.jpeg';
import img29 from '../assests/img29.jpeg';
import img30 from '../assests/img30.jpeg';

import imge1 from '../assests/arch_designs/1.png';
import imge2 from '../assests/arch_designs/2.jpeg';
import imge3 from '../assests/arch_designs/3.jpeg';
import imge4 from '../assests/arch_designs/4.jpeg';
import imge5 from '../assests/arch_designs/5.png';
import imge6 from '../assests/arch_designs/6.png';
import imge7 from '../assests/arch_designs/7.jpeg';
import imge8 from '../assests/arch_designs/8.jpeg';
import imge9 from '../assests/arch_designs/9.jpeg';
import imge10 from '../assests/arch_designs/10.jpeg';
import imge11 from '../assests/arch_designs/16.jpeg';
import imge12 from '../assests/arch_designs/12.jpeg';
import imge13 from '../assests/arch_designs/13.jpeg';
import imge14 from '../assests/arch_designs/14.jpeg';
import imge15 from '../assests/arch_designs/15.jpeg';


const OPT = import.meta.glob('../assests/arch_designs/_opt/*.webp', { eager: true, query: '?url', import: 'default' });
const opt = (id, size) => OPT[`../assests/arch_designs/_opt/${id}-${size}.webp`];

const ARCH = [
  [1, imge1], [2, imge2], [3, imge3], [4, imge4], [5, imge5],
  [6, imge6], [7, imge7], [8, imge8], [9, imge9], [10, imge10],
  [16, imge11], [12, imge12], [13, imge13], [14, imge14], [15, imge15],
  [17, img17], [18, img18], [20, img20], [21, img21], [22, img22],
  [23, img23], [24, img24], [25, img25], [26, img26], [27, img27],
  [28, img28], [29, img29], [30, img30]
];

export const gridImages = ARCH.map(([id, original], index) => ({
  src: opt(id, 1600) ?? original,       // normal use
  thumb: opt(id, 640) ?? original,      // small grid cells
  full: opt(id, 2400) ?? original,      // the big centre photo
  alt: `MORAIS architectural project ${index + 1}`,
}));


const i = (n) => `/images/${n}.jpg`;



export const media = {
  hero: { src: i('hero'), alt: 'Contemporary villa with a floating roof and glowing glass pavilion at dusk' },
  collage: [
    { src: i('c1'), alt: 'Modern villa in daylight', pos: { x: -33, y: -12, r: -7, s: 0.85 } },
    { src: i('c2'), alt: 'Warm timber and stone interior', pos: { x: 33, y: -24, r: 6, s: 0.8 } },
    { src: i('c3'), alt: 'Coastal house at the water’s edge', pos: { x: -35, y: 26, r: 5, s: 0.9 } },
    { src: i('c4'), alt: 'Arched courtyard wall in warm light', pos: { x: 36, y: 24, r: -6, s: 0.85 } },
    { src: i('c5'), alt: 'Stepped concrete detail', pos: { x: -8, y: 42, r: -4, s: 0.55 } },
    { src: i('c6'), alt: 'Villa beside a calm pool', pos: { x: 13, y: -44, r: 4, s: 0.55 } },
  ],
  center: [
    { src: i('center'), alt: 'Light-filled villa exterior' },
    { src: i('center2'), alt: 'Open-plan living interior' },
    { src: i('center3'), alt: 'Coastal residence at golden hour' },
  ],
  about: { src: i('about'), alt: 'Sunlit interior with oak joinery' },
  thumb: { src: i('thumb'), alt: 'Villa at night' },
  architecture: { src: i('arch'), alt: 'Plastered courtyard with an arched opening' },
  construction: { src: i('build'), alt: 'Stepped concrete and stone construction detail' },
  gallery: [
    { src: i('g1'), alt: 'Living room with large windows', thumb: i('g2') },
    { src: i('g2'), alt: 'Dining space in evening light', thumb: i('g3') },
    { src: i('g3'), alt: 'Villa exterior at night', thumb: i('g1') },
  ],
  pageArch: { src: i('page-arch'), alt: 'Courtyard architecture with arched openings' },
  pageBuild: { src: i('page-build'), alt: 'Concrete and stone detailing' },
};

// Optional: set to a GLB path (e.g. '/models/house.glb') to use the client's real 3D model
// in the structure explorer. Name meshes with: foundation, wall, floor, roof, stair, window/door/glass.
export const modelUrl = null;
// Bridges MarqueeReveal -> Explorer. Same file in both, so the hand-off is seamless.
export const bridgeImage = media.marquee ?? media.center[2];


/* ==========================================
   MORAIS — CLIENT PROJECT IMAGE LOADER
========================================== */

// Automatically import all client project images.
// Supports JPEG, JPG, PNG, WEBP and AVIF.
const projectAssetModules = import.meta.glob(
  '../assests/porjects/**/*.{jpeg,jpg,png,webp,avif}',
  {
    eager: true,
    query: '?url',
    import: 'default',
  }
);

// Natural filename sorting:
// thomas1, thomas2 ... thomas9, thomas10, thomas11.
const naturalSort = (a, b) =>
  a.localeCompare(b, undefined, {
    numeric: true,
    sensitivity: 'base',
  });

// Get images from one or more client folders.
export const getProjectGallery = (...folders) => {
  const normalizedFolders = folders.map(folder =>
    folder.toLowerCase()
  );

  return Object.entries(projectAssetModules)
    .filter(([path]) => {
      const normalizedPath = path.toLowerCase();

      return normalizedFolders.some(folder =>
        normalizedPath.includes(`/porjects/${folder}/`)
      );
    })
    .sort(([a], [b]) => naturalSort(a, b))
    .map(([path, src], index) => {
      const filename = path.split('/').pop().replace(/\.[^.]+$/, '');

      return {
        src,
        alt: `MORAIS completed project — ${filename}`,
        caption: `Project view ${String(index + 1).padStart(2, '0')}`,
      };
    });
};

// All eight client project galleries.
export const projectImagesByClient = {
  frank: getProjectGallery('frank'),

  thomas: getProjectGallery('thomas'),

  jacob: getProjectGallery('jacob', 'fernando'),

  Antony: getProjectGallery('Antony'),

  bala: getProjectGallery('bala'),

  vani: getProjectGallery('vani'),

  rathinam: getProjectGallery('rathinam'),

  vasu: getProjectGallery('vasu'),
};

// Development check: see how many images were loaded.
console.table(
  Object.entries(projectImagesByClient).map(([client, images]) => ({
    client,
    imagesLoaded: images.length,
  }))
);
