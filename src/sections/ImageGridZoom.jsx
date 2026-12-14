import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { gsap, ScrollTrigger } from '../lib/gsap';
import useSplitReveal from '../lib/useSplitReveal';
import { media, gridImages } from '../data/media';

/* ---------------------------------------------------------------
   Dense image grid -> zoom into the centre photo  (performance build)

   Why the old version lagged with the new client photos:
   - the full-size originals (several MB each) were used in every small cell, so the browser had to decode
     ~45 huge images and keep them in GPU memory while a pinned section scaled them
   - the flip swapped in another full-size photo in the middle of the animation (decode hitch)
   - 43 separate cells had their opacity animated every frame
   - images were lazy-loaded, so they decoded while you scrolled

   What this version does:
   - side cells use small thumbnails (gridImages[i].thumb, ~640px wide webp); only the centre photo is large
   - the next flip photo is fetched AND decoded off-screen before the flip starts
   - flips pause while the section is off-screen or being zoomed
   - the side cells fade through ONE dim layer instead of 43 opacity tweens
   - the grid layer is released (will-change off) near the end of the zoom so the big photo re-rasterises crisp
   - the centre photo is decoded before the pin is measured
---------------------------------------------------------------- */
const DESKTOP = [8, 6];
const MOBILE = [4, 6];
const GAP = 4;
const SCROLL = '+=190%';
const HERO = gridImages[5] ?? media.center[0];
const HERO_SRC = HERO.full ?? HERO.src;
const thumbOf = (g) => g.thumb ?? g.src;

const FLIP_MIN_DELAY = 1700;
const FLIP_MAX_DELAY = 2600;
const FLIP_MAX_CELLS = 4;          // fewer simultaneous flips = smoother
const FLIP_DURATION = 0.35;

const layoutFor = () => (window.innerWidth < 800 ? MOBILE : DESKTOP);

function buildItems(count) {
  const pool = gridImages.filter((image) => image.src !== HERO.src);
  if (!pool.length) return [];
  if (pool.length >= count) return pool.slice(0, count);
  const stride = [3, 5, 7, 11, 13].find((s) => pool.length % s !== 0) ?? 1;
  return Array.from({ length: count }, (_, i) => pool[(i * stride) % pool.length]);
}

function zoomScale(stage, cols, rows) {
  const W = stage.clientWidth, H = stage.clientHeight;
  const cw = (W - 2 * GAP - (cols - 1) * GAP) / cols, ch = (H - 2 * GAP - (rows - 1) * GAP) / rows;
  const bw = 2 * cw + GAP, bh = 2 * ch + GAP;
  return Math.max(W / bw, H / bh) * 1.004;
}

/* fetch + decode an image off-screen so swapping it in never blocks the main thread */
const decoded = new Map();
function preDecode(src) {
  if (!decoded.has(src)) {
    const im = new Image();
    im.decoding = 'async';
    im.src = src;
    decoded.set(src, (im.decode ? im.decode() : Promise.resolve()).catch(() => {}));
  }
  return decoded.get(src);
}

export default function ImageGridZoom() {
  const root = useRef(null);
  const stageRef = useRef(null);
  const title = useRef(null);
  const [[cols, rows], setLayout] = useState(() => (typeof window === 'undefined' ? DESKTOP : layoutFor()));
  useSplitReveal(title, { start: 'top 75%' });

  const visibleRef = useRef(false);   // section is on screen
  const zoomRef = useRef(false);      // the zoom has started: leave the grid alone

  useEffect(() => {
    let t;
    const on = () => { clearTimeout(t); t = setTimeout(() => setLayout((cur) => { const n = layoutFor(); return n[0] === cur[0] && n[1] === cur[1] ? cur : n; }), 150); };
    window.addEventListener('resize', on);
    return () => { clearTimeout(t); window.removeEventListener('resize', on); };
  }, []);

  const items = useMemo(() => buildItems(cols * rows - 4), [cols, rows]);

  const sideImgRefs = useRef([]);
  const currentImageRef = useRef([]);

  /* warm the cache: centre photo first, then the thumbnails */
  useEffect(() => {
    preDecode(HERO_SRC).then(() => ScrollTrigger.refresh());
    items.forEach((g) => preDecode(thumbOf(g)));
  }, [items]);

  /* only flip while the section is actually on screen */
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === 'undefined') { visibleRef.current = true; return undefined; }
    const io = new IntersectionObserver(([e]) => { visibleRef.current = e.isIntersecting; }, { threshold: 0.15 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = root.current; const stage = () => stageRef.current;
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const grid = el.querySelector('.gz-grid');
        const heroCell = el.querySelector('.gz-hero');
        const dim = el.querySelector('.gz-dim');
        const caption = el.querySelector('.gz-caption');
        gsap.set(caption, { autoAlpha: 0, y: 40 });
        gsap.set(dim, { opacity: 0 });

        // entrance: opacity only on the cells (no scale = no re-layout of 44 tiles), and it plays once
        gsap.from('.gz-cell', { opacity: 0, duration: 0.8, ease: 'power2.out', stagger: { amount: 0.6, from: 'center', grid: [rows, cols] }, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });

        let released = false;
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el, start: 'top top', end: SCROLL, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
            onUpdate: (self) => {
              zoomRef.current = self.progress > 0.02;
              // near the end let the browser re-rasterise the big photo at its final size (crisp, no blur)
              const near = self.progress > 0.8;
              if (near !== released) { released = near; grid.style.willChange = near ? 'auto' : 'transform'; }
            },
          },
        });
        tl.to(grid, { scale: () => zoomScale(stage(), cols, rows), duration: 2.4, ease: 'power2.inOut', force3D: true }, 0)
          .to(heroCell, { borderRadius: 0, duration: 0.8, ease: 'power1.in' }, 1.6)
          .to(dim, { opacity: 1, duration: 1.1 }, 1.1)               // ONE layer fades over all side cells
          .to(title.current, { opacity: 0, duration: 0.7 }, 0)
          .to(caption, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out' }, 2.3)
          .to({}, { duration: 0.6 }, 3.0);
        return () => { tl.scrollTrigger?.kill(); tl.kill(); zoomRef.current = false; };
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set('.gz-clip', { autoAlpha: 0 });
        gsap.set(['.gz-hero-static', '.gz-caption'], { autoAlpha: 1, y: 0 });
      });
    }, el);
    return () => { mm.revert(); ctx.revert(); };
  }, [cols, rows]);

  /* ---------------------------------------------------------------
     RANDOM FLIP-SWAP (decode first, then flip; paused when off-screen or zooming)
  ---------------------------------------------------------------- */
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    currentImageRef.current = items.slice();
    let cancelled = false;
    let timeoutId = null;

    const scheduleNext = () => {
      if (cancelled) return;
      timeoutId = setTimeout(runFlipCycle, FLIP_MIN_DELAY + Math.random() * (FLIP_MAX_DELAY - FLIP_MIN_DELAY));
    };

    const flipOne = async (index) => {
      const img = sideImgRefs.current[index];
      if (!img) return;
      const current = currentImageRef.current[index];
      const candidates = gridImages.filter((c) => c.src !== HERO.src && c.src !== current?.src);
      if (!candidates.length) return;
      const next = candidates[Math.floor(Math.random() * candidates.length)];

      await preDecode(thumbOf(next));                       // photo is ready before the card turns
      if (cancelled || !visibleRef.current || zoomRef.current) return;

      gsap.to(img, {
        rotateY: 90, duration: FLIP_DURATION, ease: 'power2.in', force3D: true,
        onComplete: () => {
          img.src = thumbOf(next);
          img.alt = next.alt ?? '';
          currentImageRef.current[index] = next;
          gsap.set(img, { rotateY: -90 });
          gsap.to(img, { rotateY: 0, duration: FLIP_DURATION, ease: 'power2.out', force3D: true });
        },
      });
    };

    const runFlipCycle = () => {
      if (cancelled) return;
      if (!visibleRef.current || zoomRef.current || document.hidden || !items.length) { scheduleNext(); return; }
      const flipCount = Math.min(items.length, 1 + Math.floor(Math.random() * FLIP_MAX_CELLS));
      const chosen = new Set();
      while (chosen.size < flipCount) chosen.add(Math.floor(Math.random() * items.length));
      chosen.forEach((i) => flipOne(i));
      scheduleNext();
    };

    timeoutId = setTimeout(runFlipCycle, 2200);
    return () => { cancelled = true; clearTimeout(timeoutId); };
  }, [items]);

  return (
    <section ref={root} className="relative h-screen w-full bg-black" data-nav="light" aria-labelledby="gz-title">
      <div ref={stageRef} className="relative h-full w-full overflow-hidden">
        <div className="gz-clip absolute inset-0 overflow-hidden">
          <div
            className="gz-grid absolute inset-0 grid will-change-transform"
            style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)`, gap: GAP, padding: GAP, backfaceVisibility: 'hidden', transformOrigin: '50% 50%' }}
          >
            {/* one black layer that fades over every side cell (cheaper than 43 opacity tweens); sits under the centre photo */}
            <div className="gz-dim pointer-events-none absolute inset-0 z-[5] bg-black" aria-hidden="true" />

            {/* the big centre photo: spans the middle 2 x 2 cells */}
            <div className="gz-cell gz-hero relative z-10 overflow-hidden rounded-[6px]" style={{ gridColumn: `${cols / 2} / span 2`, gridRow: `${rows / 2} / span 2` }}>
              <img src={HERO_SRC} alt={HERO.alt ?? ''} width="2000" height="1300" className="block h-full w-full object-cover" loading="eager" decoding="async" fetchPriority="high" />
            </div>

            {items.map((g, i) => (
              <div key={`${g.src}-${i}`} className="gz-cell gz-side overflow-hidden rounded-[6px]" style={{ perspective: 900, contain: 'paint' }}>
                <img
                  ref={(node) => { sideImgRefs.current[i] = node; }}
                  src={thumbOf(g)}
                  alt={g.alt ?? ''}
                  width="400"
                  height="530"
                  className="block h-full w-full object-cover"
                  style={{ backfaceVisibility: 'hidden' }}
                  loading="eager"
                  decoding="async"
                  draggable="false"
                />
              </div>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,rgba(0,0,0,.45),rgba(0,0,0,0)_55%)]" />
          <h2 id="gz-title" ref={title} className="h-md pointer-events-none absolute inset-x-0 bottom-[8vh] z-20 px-6 text-center !text-white">Where drawings<br />become homes</h2>
        </div>

        <img src={HERO_SRC} alt="" className="gz-hero-static invisible absolute inset-0 h-full w-full object-cover" decoding="async" />

        <div className="gz-caption pointer-events-none invisible absolute inset-x-0 bottom-[9vh] z-30 px-[3vw] text-white">
          <span className="eyebrow mb-3 block !text-white/80">Featured residence</span>
          <p className="text-xl max-w-[16ch] !text-white">{HERO.caption ?? HERO.alt}</p>
        </div>
      </div>
    </section>
  );
}