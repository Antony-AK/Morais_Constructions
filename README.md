# ORIEL — architects & builders (premium scroll-story website)

React + Vite + GSAP (ScrollTrigger, SplitText) + Lenis + Three.js + React Router. Plain CSS, no Tailwind.
Brand name, images and the 3D model are placeholders: swap them in three files (below).

## Run
```bash
npm install
npm run dev            # http://localhost:5173
npm run build && npm run preview
```
`vercel.json` and `public/_redirects` handle refresh-on-route when hosting.

## Replace with the client's content
1. **Brand, contact, socials** -> `src/data/site.js` (rename ORIEL here, then search the repo for "ORIEL" in page titles).
2. **Photos** -> put files in `public/images/` and edit paths in `src/data/media.js` (and `projects.js`). The shipped images are generated placeholders (`npm run art` regenerates them). Update alt text to match.
3. **3D model** -> export the client's home as `.glb` to `public/models/house.glb` and set `modelUrl = '/models/house.glb'` in `src/data/media.js`.
   Name meshes/objects so the explorer can isolate each layer: `foundation`, `wall`/`column`/`beam`, `floor`/`slab`, `roof`, `stair`, `window`/`door`/`glass`, `frame`.
   Unnamed meshes go to "walls". Keep it under ~5 MB (Draco/meshopt compression, merged materials). If loading fails it falls back to the built-in procedural house.
4. **Copy** -> section text lives in the section components in `src/sections` and pages in `src/pages`.

## Where each effect lives
| Effect | File |
|---|---|
| Hero line-mask headline, slow zoom, fog/mist | `sections/Hero.jsx` |
| Scattered collage -> expanding centre card -> shrink to About card + word reveal | `sections/CollageAbout.jsx` |
| Pinned 3D structure explorer (7 steps, drag to rotate, progress, dots) | `sections/Explorer.jsx`, `lib/ExplorerScene.js`, `lib/house.js` |
| Stacked rounded division cards | `sections/Divisions.jsx` |
| Cream -> white statement | `sections/Statement.jsx` |
| Pinned gallery (full-bleed -> card, per-slide bg) | `sections/InsideGallery.jsx` |
| Rounded footer with line-draw | `components/Footer.jsx` |
| Menu overlay, adaptive nav colour | `components/Nav.jsx` |

## Notes
- Reduced-motion: pinned scenes jump to their final state; no smooth scroll.
- Touch: vertical swipes scroll the page, horizontal swipes rotate the 3D model.
- The 3D render loop only runs while the explorer is on screen.
- Fonts (Instrument Serif, Inter Tight) load from Google Fonts.
- Project cards are not yet linked to detail pages; add `/projects/:slug` when the client has case-study content.

## Retiming the collage -> About sequence
`src/sections/CollageAbout.jsx` has one table of times near the timeline:
`const T = { expandEnd, textIn, textHold, textOut, shrink, sideIn, sideOut, zoom, about }`.
1 unit is roughly a third of a screen of scroll; total pin length is `end: '+=620%'`. Change those numbers to speed up or slow down any beat.
Card poses (start / full / small / about) live in `poses()` at the top of the same file.
Why real box sizes and not clip-path: browsers re-serialise `inset()` values, which made GSAP pair numbers wrongly and skew the card to one side.
