import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap } from '../lib/gsap';
import useSplitReveal from '../lib/useSplitReveal';
import { media, gridImages } from '../data/media';

/* ---------------------------------------------------------------
   Dense image grid -> zoom into the centre photo

   - A tight, edge-to-edge grid of photos (8 x 6 on desktop, 4 x 6 on phones, ~4px gaps).
   - The centre is ONE big photo spanning 2 x 2 cells (an even grid has no single centre cell).
   - The section pins; the whole grid zooms until the centre photo fills the screen,
     then a caption rises in. Scroll back up and it reverses.
   - While idle (not zoomed), random side cells periodically flip to a different
     photo via a real 3D rotateY card flip — keeps the grid feeling alive before
     the user even starts scrolling.

   Want a 6 x 6 grid instead? Set DESKTOP = [6, 6]. (6 x 6 cells have the screen's own
   proportions, so the centre photo fits the screen exactly with no extra crop.)
   Both numbers must be even.

   Photos: media.gallery = any list of photos (the more the better; it cycles if you have fewer
   than needed). media.center[0] is the big centre photo (use a large file).
---------------------------------------------------------------- */
const DESKTOP = [8, 6];           // [columns, rows] on screens >= 800px wide
const MOBILE = [4, 6];            // [columns, rows] on phones
const GAP = 4;                    // px gap + outer padding: keep it tiny for the "no gaps" look
const SCROLL = '+=190%';          // pinned scroll length. Smaller = quicker
const HERO = gridImages[5] ?? media.center[0];

const FLIP_MIN_DELAY = 1700;      // ms — fastest gap between flip cycles
const FLIP_MAX_DELAY = 2600;      // ms — slowest gap between flip cycles
const FLIP_MAX_CELLS = 6;         // how many cells can flip at once per cycle
const FLIP_DURATION = 0.35;       // seconds for each half of the flip

const layoutFor = () => (window.innerWidth < 800 ? MOBILE : DESKTOP);

// photos for every cell except the 2 x 2 centre; cycles with a stride so repeats are never neighbours
function buildItems(count) {
  const pool = gridImages
    .filter((image) => image.src !== HERO.src);

  if (!pool.length) return [];

  if (pool.length >= count) return pool.slice(0, count);

  const stride = [3, 5, 7, 11, 13]
    .find((s) => pool.length % s !== 0) ?? 1;

  return Array.from(
    { length: count },
    (_, i) => pool[(i * stride) % pool.length]
  );
}

// scale at which the centre 2 x 2 block exactly covers the stage (works for any screen shape)
function zoomScale(stage, cols, rows) {
  const W = stage.clientWidth, H = stage.clientHeight;
  const cw = (W - 2 * GAP - (cols - 1) * GAP) / cols, ch = (H - 2 * GAP - (rows - 1) * GAP) / rows;
  const bw = 2 * cw + GAP, bh = 2 * ch + GAP;
  return Math.max(W / bw, H / bh) * 1.004;           // 0.4% overscan: no hairline gaps at the edges
}

export default function ImageGridZoom() {
  const root = useRef(null);
  const stageRef = useRef(null);
  const title = useRef(null);
  const [[cols, rows], setLayout] = useState(() => (typeof window === 'undefined' ? DESKTOP : layoutFor()));
  useSplitReveal(title, { start: 'top 75%' });

  useEffect(() => {                                    // switch grid shape when crossing the phone breakpoint
    const on = () => setLayout((cur) => { const n = layoutFor(); return n[0] === cur[0] && n[1] === cur[1] ? cur : n; });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);

  const items = useMemo(() => buildItems(cols * rows - 4), [cols, rows]);

  // DOM refs to each side-cell <img>, and which image object each one
  // currently shows — kept outside React state so swapping a photo never
  // triggers a re-render or disturbs ScrollTrigger's measurements.
  const sideImgRefs = useRef([]);
  const currentImageRef = useRef([]);

  useLayoutEffect(() => {
    const el = root.current; const stage = () => stageRef.current;
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const grid = el.querySelector('.gz-grid');
        const heroCell = el.querySelector('.gz-hero');
        const caption = el.querySelector('.gz-caption');
        gsap.set(caption, { autoAlpha: 0, y: 40 });

        // cells arrive from the centre outwards when the section approaches
        gsap.from('.gz-cell', { opacity: 0, scale: 0.92, duration: 0.9, ease: 'power3.out', stagger: { amount: 0.7, from: 'center', grid: [rows, cols] }, scrollTrigger: { trigger: el, start: 'top 80%', once: true } });

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: el, start: 'top top', end: SCROLL, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1 },
        });
        tl.to(grid, { scale: () => zoomScale(stage(), cols, rows), duration: 2.4, ease: 'power2.inOut' }, 0)
          .to(heroCell, { borderRadius: 0, duration: 0.8, ease: 'power1.in' }, 1.6)
          .to('.gz-side', { opacity: 0, duration: 1.1 }, 1.1)
          .to(title.current, { opacity: 0, duration: 0.7 }, 0)
          .to(caption, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out' }, 2.3)
          .to({}, { duration: 0.6 }, 3.0);                // short hold, then it unpins
        return () => { tl.scrollTrigger?.kill(); tl.kill(); };
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {   // no motion: show the centre photo with its caption, no pin
        gsap.set('.gz-clip', { autoAlpha: 0 });
        gsap.set(['.gz-hero-static', '.gz-caption'], { autoAlpha: 1, y: 0 });
      });
    }, el);
    return () => { mm.revert(); ctx.revert(); };
  }, [cols, rows]);

  /* ---------------------------------------------------------------
     RANDOM FLIP-SWAP

     Every ~2s (randomised between FLIP_MIN_DELAY / FLIP_MAX_DELAY so
     it doesn't feel metronomic), a small number of random side cells
     flip to a different photo via a real 3D rotateY turn:

       1. rotate the <img> 0deg -> 90deg (it foreshortens to an edge)
       2. at the midpoint, swap its src/alt to a new photo
       3. snap it to -90deg (same visual position, opposite facing)
       4. rotate -90deg -> 0deg to reveal the new photo

     Steps 3/4 are what stop the swap from ever showing a mirrored
     "back" of the previous image — the element is edge-on (invisible)
     exactly when the src changes.

     Skipped entirely under prefers-reduced-motion.
  ---------------------------------------------------------------- */

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    // Reset the "currently shown" tracking whenever the grid layout
    // (and therefore the item list) changes.
    currentImageRef.current = items.slice();

    let cancelled = false;
    let timeoutId = null;

    const scheduleNext = () => {
      if (cancelled) return;
      const delay = FLIP_MIN_DELAY + Math.random() * (FLIP_MAX_DELAY - FLIP_MIN_DELAY);
      timeoutId = setTimeout(runFlipCycle, delay);
    };

    const runFlipCycle = () => {
      if (cancelled) return;

      const total = items.length;

      if (total === 0) {
        scheduleNext();
        return;
      }

      const flipCount = Math.min(total, 1 + Math.floor(Math.random() * FLIP_MAX_CELLS));
      const chosenIndices = new Set();

      while (chosenIndices.size < flipCount) {
        chosenIndices.add(Math.floor(Math.random() * total));
      }

      chosenIndices.forEach((index) => {
        const img = sideImgRefs.current[index];
        if (!img) return;

        const current = currentImageRef.current[index];

        const candidates = gridImages.filter(
          (candidate) => candidate.src !== HERO.src && candidate.src !== current?.src
        );

        if (!candidates.length) return;

        const next = candidates[Math.floor(Math.random() * candidates.length)];

        gsap.to(img, {
          rotateY: 90,
          duration: FLIP_DURATION,
          ease: 'power2.in',
          onComplete: () => {
            img.src = next.src;
            img.alt = next.alt ?? '';
            currentImageRef.current[index] = next;

            gsap.set(img, { rotateY: -90 });

            gsap.to(img, {
              rotateY: 0,
              duration: FLIP_DURATION,
              ease: 'power2.out',
            });
          },
        });
      });

      scheduleNext();
    };

    // Give the entrance animation room to finish before the first flip.
    timeoutId = setTimeout(runFlipCycle, 2200);

    return () => {
      cancelled = true;
      clearTimeout(timeoutId);
    };
  }, [items]);

  return (
    <section ref={root} className="relative h-screen w-full bg-black" data-nav="light" aria-labelledby="gz-title">
      <div ref={stageRef} className="relative h-full w-full overflow-hidden">
        <div className="gz-clip absolute inset-0 overflow-hidden">
          <div
            className="gz-grid absolute inset-0 grid will-change-transform"
            style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)`, gap: GAP, padding: GAP }}
          >
            {/* the big centre photo: spans the middle 2 x 2 cells */}
            <div className="gz-cell gz-hero relative z-10 overflow-hidden rounded-[6px]" style={{ gridColumn: `${cols / 2} / span 2`, gridRow: `${rows / 2} / span 2` }}>
              <img src={HERO.src} alt={HERO.alt ?? ''} width="2000" height="1300" className="block h-full w-full object-cover" loading="eager" decoding="async" />
            </div>
            {items.map((g, i) => (
              <div
                key={`${g.src}-${i}`}
                className="gz-cell gz-side overflow-hidden rounded-[6px]"
                style={{ perspective: 900 }}
              >
                <img
                  ref={(node) => { sideImgRefs.current[i] = node; }}
                  src={g.src}
                  alt={g.alt ?? ''}
                  width="600"
                  height="800"
                  className="block h-full w-full object-cover"
                  style={{ backfaceVisibility: 'hidden' }}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,.45),rgba(0,0,0,0)_55%)]" />
          <h2 id="gz-title" ref={title} className="h-md pointer-events-none absolute inset-x-0 bottom-[8vh] z-20 px-6 text-center !text-white">Where drawings<br />become homes</h2>
        </div>

        {/* only used when the visitor prefers reduced motion */}
        <img src={HERO.src} alt="" className="gz-hero-static invisible absolute inset-0 h-full w-full object-cover" />

        <div className="gz-caption pointer-events-none invisible absolute inset-x-0 bottom-[9vh] z-30 px-[3vw] text-white">
          <span className="eyebrow mb-3 block !text-white/80">Featured residence</span>
          <p className="text-xl max-w-[16ch] !text-white">{HERO.caption ?? HERO.alt}</p>
        </div>
      </div>
    </section>
  );
}