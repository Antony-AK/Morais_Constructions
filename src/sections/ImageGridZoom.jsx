import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap, ScrollTrigger } from '../lib/gsap';
import useSplitReveal from '../lib/useSplitReveal';
import { api } from '../lib/api';
import { media, gridImages } from '../data/media';
import { projects as localProjects } from '../data/projects';

/* ---------------------------------------------------------------
   Project wall -> zoom into the centre photo
   - every side tile is a photo from a real project
   - tiles flip by themselves to show the project name
   - hover / focus flips a tile; click opens the project page
---------------------------------------------------------------- */
const DESKTOP = [8, 6];
const MOBILE = [4, 6];
const GAP = 4;
const SCROLL = '+=190%';
const HERO = gridImages[5] ?? media.center[0];
const HERO_SRC = HERO.full ?? HERO.src;

const FLIP_EVERY = 1400;   // ms between automatic flips
const NAME_TIME = 2600;    // ms the name stays visible
const FLIP_MAX_CELLS = 3;  // tiles flipped at once
const projectPath = (slug) => `/projects/${slug}`; // change if your route is different

const STYLES = `
.gz-link{display:block;width:100%;height:100%;outline:none}
.gz-flip{position:relative;width:100%;height:100%;transform-style:preserve-3d;transition:transform .7s cubic-bezier(.76,0,.24,1)}
.gz-face{position:absolute;inset:0;overflow:hidden;border-radius:6px;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.gz-back{transform:rotateY(180deg);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:6px;text-align:center;background:#233B78;color:#fff}
.gz-name{font-family:var(--serif);font-size:clamp(12px,1.35vw,22px);line-height:1.15}
.gz-more{font-size:clamp(8px,.7vw,11px);letter-spacing:.14em;text-transform:uppercase;color:#95C9F4}
.gz-link.is-flipped .gz-flip,.gz-link:focus-visible .gz-flip{transform:rotateY(180deg)}
@media(hover:hover){.gz-link:hover .gz-flip{transform:rotateY(180deg)}}
.gz-link:focus-visible .gz-back{box-shadow:inset 0 0 0 2px #95C9F4}
.gz-grid.gz-off .gz-link{pointer-events:none;visibility:hidden}
@media(prefers-reduced-motion:reduce){.gz-flip{transition:none}}
`;

const layoutFor = () => (window.innerWidth < 800 ? MOBILE : DESKTOP);

/* accepts both the API shape and the local data/projects shape */
const normalise = (list) =>
  (list || [])
    .map((p) => {
      const all = [p.img, p.image, p.cover, p.coverImage, ...(p.gallery || p.images || [])]
        .map((g) => (typeof g === 'string' ? g : g?.thumb ?? g?.src ?? g?.url))
        .filter(Boolean);
      return { slug: p.slug, name: p.name || p.title, images: [...new Set(all)] };
    })
    .filter((p) => p.slug && p.name && p.images.length);

/* projects take turns, and each turn uses that project's next photo */
function buildItems(projects, count) {
  if (!projects.length) return [];
  return Array.from({ length: count }, (_, i) => {
    const p = projects[i % projects.length];
    const round = Math.floor(i / projects.length);
    return { slug: p.slug, name: p.name, src: p.images[round % p.images.length] };
  });
}

function zoomScale(stage, cols, rows) {
  const W = stage.clientWidth, H = stage.clientHeight;
  const cw = (W - 2 * GAP - (cols - 1) * GAP) / cols, ch = (H - 2 * GAP - (rows - 1) * GAP) / rows;
  const bw = 2 * cw + GAP, bh = 2 * ch + GAP;
  return Math.max(W / bw, H / bh) * 1.004;
}

export default function ImageGridZoom() {
  const root = useRef(null);
  const stageRef = useRef(null);
  const title = useRef(null);
  const [[cols, rows], setLayout] = useState(() => (typeof window === 'undefined' ? DESKTOP : layoutFor()));
  const [projects, setProjects] = useState(() => normalise(localProjects));
  useSplitReveal(title, { start: 'top 75%' });

  const visibleRef = useRef(false);
  const zoomRef = useRef(false);
  const linkRefs = useRef([]);

  useEffect(() => {
    let alive = true;
    api.get('/api/public/projects')
      .then((res) => {
        const list = normalise(res.data.projects);
        if (alive && list.length) setProjects(list);
      })
      .catch(() => {}); // keep the local projects
    return () => { alive = false; };
  }, []);

  useEffect(() => {
    let t;
    const on = () => { clearTimeout(t); t = setTimeout(() => setLayout((cur) => { const n = layoutFor(); return n[0] === cur[0] && n[1] === cur[1] ? cur : n; }), 150); };
    window.addEventListener('resize', on);
    return () => { clearTimeout(t); window.removeEventListener('resize', on); };
  }, []);

  const items = useMemo(() => buildItems(projects, cols * rows - 4), [projects, cols, rows]);

  /* decode the centre photo before the pin is measured */
  useEffect(() => {
    const im = new Image();
    im.src = HERO_SRC;
    im.decode?.().then(() => ScrollTrigger.refresh()).catch(() => {});
  }, []);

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

        gsap.from('.gz-cell', { opacity: 0, duration: 0.8, ease: 'power2.out', stagger: { amount: 0.6, from: 'center', grid: [rows, cols] }, scrollTrigger: { trigger: el, start: 'top 85%', once: true } });

        let released = false;
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: el, start: 'top top', end: SCROLL, pin: true, scrub: 0.6, invalidateOnRefresh: true, anticipatePin: 1,
            onUpdate: (self) => {
              zoomRef.current = self.progress > 0.02;
              // once the tiles are fading away they can no longer be clicked
              grid.classList.toggle('gz-off', self.progress > 0.5);
              const near = self.progress > 0.8;
              if (near !== released) { released = near; grid.style.willChange = near ? 'auto' : 'transform'; }
            },
          },
        });
        tl.to(grid, { scale: () => zoomScale(stage(), cols, rows), duration: 2.4, ease: 'power2.inOut', force3D: true }, 0)
          .to(heroCell, { borderRadius: 0, duration: 0.8, ease: 'power1.in' }, 1.6)
          .to(dim, { opacity: 1, duration: 1.1 }, 1.1)
          .to(title.current, { opacity: 0, duration: 0.7 }, 0)
          .to(caption, { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power2.out' }, 2.3)
          .to({}, { duration: 0.6 }, 3.0);
        return () => { tl.scrollTrigger?.kill(); tl.kill(); zoomRef.current = false; grid.classList.remove('gz-off'); };
      });

      mm.add('(prefers-reduced-motion: reduce)', () => {
        gsap.set('.gz-clip', { autoAlpha: 0 });
        gsap.set(['.gz-hero-static', '.gz-caption'], { autoAlpha: 1, y: 0 });
      });
    }, el);
    return () => { mm.revert(); ctx.revert(); };
  }, [cols, rows]);

  /* automatic flip: photo -> project name -> photo */
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const timers = new Set();
    const interval = setInterval(() => {
      if (!visibleRef.current || zoomRef.current || document.hidden || !items.length) return;
      for (let n = 0; n < FLIP_MAX_CELLS; n++) {
        const link = linkRefs.current[Math.floor(Math.random() * items.length)];
        if (!link || link.classList.contains('is-flipped')) continue;
        link.classList.add('is-flipped');
        const t = setTimeout(() => { link.classList.remove('is-flipped'); timers.delete(t); }, NAME_TIME + n * 200);
        timers.add(t);
      }
    }, FLIP_EVERY);
    return () => {
      clearInterval(interval);
      timers.forEach(clearTimeout);
      linkRefs.current.forEach((l) => l?.classList.remove('is-flipped'));
    };
  }, [items]);

  return (
    <section ref={root} className="relative h-screen w-full bg-black" data-nav="light" aria-labelledby="gz-title">
      <style>{STYLES}</style>
      <div ref={stageRef} className="relative h-full w-full overflow-hidden">
        <div className="gz-clip absolute inset-0 overflow-hidden">
          <div
            className="gz-grid absolute inset-0 grid will-change-transform"
            style={{ gridTemplateColumns: `repeat(${cols}, 1fr)`, gridTemplateRows: `repeat(${rows}, 1fr)`, gap: GAP, padding: GAP, backfaceVisibility: 'hidden', transformOrigin: '50% 50%' }}
          >
            <div className="gz-dim pointer-events-none absolute inset-0 z-[5] bg-black" aria-hidden="true" />

            <div className="gz-cell gz-hero relative z-10 overflow-hidden rounded-[6px]" style={{ gridColumn: `${cols / 2} / span 2`, gridRow: `${rows / 2} / span 2` }}>
              <img src={HERO_SRC} alt={HERO.alt ?? ''} width="2000" height="1300" className="block h-full w-full object-cover" loading="eager" decoding="async" fetchPriority="high" />
            </div>

            {items.map((item, i) => {
              const first = i < projects.length; // one keyboard stop per project
              return (
                <div key={`${item.slug}-${i}`} className="gz-cell gz-side min-h-0 min-w-0" style={{ perspective: 900 }}>
                  <Link
                    ref={(node) => { linkRefs.current[i] = node; }}
                    to={projectPath(item.slug)}
                    className="gz-link"
                    aria-label={`View project: ${item.name}`}
                    tabIndex={first ? 0 : -1}
                    aria-hidden={first ? undefined : true}
                  >
                    <span className="gz-flip block">
                      <span className="gz-face">
                        <img src={item.src} alt="" width="400" height="530" className="block h-full w-full object-cover" loading="eager" decoding="async" draggable="false" />
                      </span>
                      <span className="gz-face gz-back">
                        <span className="gz-name">{item.name}</span>
                        <span className="gz-more">View →</span>
                      </span>
                    </span>
                  </Link>
                </div>
              );
            })}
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