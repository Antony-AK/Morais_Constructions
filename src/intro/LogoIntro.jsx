import { useEffect, useId, useRef } from 'react';
import { gsap } from 'gsap';
import { MARK, MARK_W, MARK_H } from './logoPolys';
import './intro.css';

/* ---------------------------------------------------------------
   MC logo intro, Klimart-style, slow + smooth.

   What changed (page-transition fix + smoothness):
   1. It plays ONCE per full page load. Client-side navigation back to Home no longer replays it
      (module-level flag), so it can never collide with the SiteDock curtain.
   2. If a SiteDock page transition is running when this mounts (window.__ptActive), it is skipped.
   3. The flag is only set when the drawing actually finishes, so React StrictMode's double effect run is safe.
   4. The heavy work is moved off the animation's critical moments:
        - the nav-logo pixel scan runs a moment after the first paint, not during it
        - the fly-to-nav starts only after the hero photo is decoded AND two frames have painted
        - the flying mark is promoted to its own GPU layer only while it flies
   5. Every timer / tween is cleaned up on unmount.
---------------------------------------------------------------- */
const CONSTRUCT = 1.65;     // seconds the drawing takes
const DISSOLVE = 0.6;       // seconds white -> site
const FLY = 0.85;           // seconds the mark takes to fly into the navbar logo
const FLY_DELAY = 0.08;     // tiny beat after the drawing ends
const FEATHER = 9;          // softness of the drawing edge (mark units); 0 = hard edge
const SITE_WAIT_MAX = 700;  // ms: never wait longer than this for the hero photo

let introPlayed = false;    // survives client-side navigation, resets on a full reload

const W = MARK_W, H = MARK_H;
const CUT1 = 21.5, CUT2 = 134.5, OVERLAP = 0.8;
const R_H = W + 80, R_V = H + 80;

const PIECES = [
  { id: 'bar', poly: 'M',    region: [0, CUT1 + OVERLAP],              dir: 'up',    from: H,        to: -FEATHER,       at: 0.00, dur: 0.55 },
  { id: 'v',   poly: 'M',    region: [CUT1 - OVERLAP, CUT2 + OVERLAP], dir: 'right', from: CUT1 - 2, to: CUT2 + FEATHER, at: 0.22, dur: 0.80 },
  { id: 'rb',  poly: 'M',    region: [CUT2 - OVERLAP, W],              dir: 'down',  from: 0,        to: H + FEATHER,    at: 0.78, dur: 0.42 },
  { id: 'k',   poly: 'K',    region: null,                             dir: 'right', from: 134,      to: 221 + FEATHER,  at: 0.84, dur: 0.55 },
  { id: 'ct',  poly: 'Ctop', region: null,                             dir: 'right', from: 160,      to: W + FEATHER,    at: 0.98, dur: 0.62 },
  { id: 'cb',  poly: 'Cbot', region: null,                             dir: 'right', from: 207,      to: W + FEATHER,    at: 1.05, dur: 0.60 },
];
const attrAt = (p, edge) => (p.dir === 'right' ? { x: edge - R_H } : p.dir === 'down' ? { y: edge - R_V } : { y: edge });

/* Reads the real navbar logo image: where its artwork sits inside the <img> (object-fit: cover aware)
   and its average colour, so the flying mark can land pixel-exact and match its colour. */
async function readNavLogo(sel) {
  const img = document.querySelector(sel);
  if (!img) return null;
  try { if (!img.complete) await img.decode(); } catch (e) { /* ignore */ }
  const nw = img.naturalWidth, nh = img.naturalHeight;
  if (!nw || !nh) return null;
  let bbox = [0, 0, 1, 1], color = null;
  try {
    const k = Math.min(1, 256 / Math.max(nw, nh));
    const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(nw * k)); c.height = Math.max(1, Math.round(nh * k));
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(img, 0, 0, c.width, c.height);
    const d = x.getImageData(0, 0, c.width, c.height).data;
    let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1, n = 0, r = 0, g = 0, b = 0;
    for (let i = 0, p = 0; i < d.length; i += 4, p++) {
      if (d[i + 3] > 24) {
        const px = p % c.width, py = (p / c.width) | 0;
        if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
        n++; r += d[i]; g += d[i + 1]; b += d[i + 2];
      }
    }
    if (n && n < 0.97 * (d.length / 4)) {
      bbox = [x0 / c.width, y0 / c.height, (x1 + 1) / c.width, (y1 + 1) / c.height];
      color = `rgb(${Math.round(r / n)},${Math.round(g / n)},${Math.round(b / n)})`;
    }
  } catch (e) { /* tainted canvas etc: fall back to the whole image box */ }
  return { img, nw, nh, bbox, color };
}

function navLogoRect({ img, nw, nh, bbox }) {
  const r = img.getBoundingClientRect();
  if (!r.width || !r.height) return null;
  const s = Math.max(r.width / nw, r.height / nh);
  const ox = r.left + (r.width - nw * s) / 2, oy = r.top + (r.height - nh * s) / 2;
  return { left: ox + bbox[0] * nw * s, top: oy + bbox[1] * nh * s, width: (bbox[2] - bbox[0]) * nw * s, height: (bbox[3] - bbox[1]) * nh * s };
}

const raf2 = () => new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res)));

export default function LogoIntro({ preload, onReveal, onDone, readySelector = '.hero-img img', navLogoSelector = '.brand img' }) {
  const root = useRef(null);
  const uid = useId().replace(/:/g, '');
  const cb = useRef({ onReveal, onDone });
  cb.current = { onReveal, onDone };

  useEffect(() => {
    const el = root.current;
    const q = (s) => el.querySelector(s);
    let revealed = false, finished = false, dead = false;
    const timers = [];
    let tl = null, tl2 = null;

    const reveal = () => { if (revealed) return; revealed = true; cb.current.onReveal?.(); };
    const finish = () => {
      if (finished) return; finished = true;
      const mark = q('.li-mark'); if (mark) mark.style.willChange = '';
      el.style.display = 'none';
      cb.current.onDone?.();
    };

    /* ---- arriving by client-side navigation / during a page-transition curtain: do not play ---- */
    if (introPlayed || window.__ptActive) {
      document.documentElement.classList.remove('intro-lock');
      document.body.dataset.intro = 'landed';      // real nav logo visible, Hero does not wait for an intro
      el.style.display = 'none';
      revealed = true; finished = true;
      cb.current.onReveal?.();
      cb.current.onDone?.();
      return undefined;
    }

    if (preload) { const i = new Image(); i.src = preload; i.decode?.().catch(() => {}); }

    const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

    /* nav-logo scan: after the first frames have painted, never during them */
    let navLogo = null;
    if (!reduce) {
      timers.push(setTimeout(() => { readNavLogo(navLogoSelector).then((v) => { navLogo = v; }); }, 160));
    }

    const dissolve = async () => {
      if (dead) return;
      introPlayed = true;                           // only now: the drawing really finished
      document.body.dataset.intro = 'reveal';       // flag BEFORE the site mounts so Hero skips its own reveal
      reveal();                                     // site mounts (the heavy part) while the mark is still on screen
      document.documentElement.classList.remove('intro-lock');
      el.style.pointerEvents = 'none';

      // wait for the hero photo to be decoded, then two painted frames, so the fly starts on a calm main thread
      const waitHero = async () => {
        const t0 = performance.now();
        while (!dead && performance.now() - t0 < SITE_WAIT_MAX) {
          const img = document.querySelector(readySelector);
          if (img) { try { await (img.decode ? img.decode() : Promise.resolve()); } catch (e) { /* ignore */ } return; }
          await new Promise((r) => requestAnimationFrame(r));
        }
      };
      await waitHero();
      if (dead) return;
      await raf2();
      if (dead) return;

      const mark = q('.li-mark');
      tl2 = gsap.timeline({ onComplete: finish });
      tl2.to(q('.li-bg'), { autoAlpha: 0, duration: DISSOLVE, ease: 'sine.inOut' }, 0);

      const target = navLogo && navLogoRect(navLogo);
      if (target) {
        // FLIP: measure once, then glide + shrink onto the real logo
        mark.style.willChange = 'transform';        // own GPU layer only while it flies
        const cr = mark.getBoundingClientRect();
        const k = target.width / cr.width;
        const dx = (target.left + target.width / 2) - (cr.left + cr.width / 2);
        const dy = (target.top + target.height / 2) - (cr.top + cr.height / 2);
        const gx = gsap.getProperty(mark, 'x'), gy = gsap.getProperty(mark, 'y'), gs = gsap.getProperty(mark, 'scale');
        tl2.to(mark, { x: gx + dx, y: gy + dy, scale: gs * k, duration: FLY, ease: 'power3.inOut', transformOrigin: '50% 50%', force3D: true }, FLY_DELAY);
        if (navLogo.color) tl2.to(q('.li-mark g'), { fill: navLogo.color, duration: FLY * 0.8, ease: 'sine.inOut' }, FLY_DELAY);
        const land = FLY_DELAY + FLY;
        tl2.add(() => { document.body.dataset.intro = 'landed'; }, land)
          .to(mark, { autoAlpha: 0, duration: 0.2, ease: 'none' }, land);
      } else {
        tl2.to(mark, { autoAlpha: 0, scale: 1.04, duration: DISSOLVE * 0.85, ease: 'sine.inOut', transformOrigin: '50% 50%' }, 0.1);
        tl2.add(() => { document.body.dataset.intro = 'landed'; }, DISSOLVE);
      }
    };

    const rect = (id) => q(`#${uid}-m-${id} rect`);

    if (reduce) {
      PIECES.forEach((p) => gsap.set(rect(p.id), { attr: attrAt(p, p.to) }));
      timers.push(setTimeout(dissolve, 250));
    } else {
      PIECES.forEach((p) => gsap.set(rect(p.id), { attr: attrAt(p, p.from) }));
      gsap.set(q('.li-mark'), { scale: 0.965, transformOrigin: '50% 50%' });

      tl = gsap.timeline({ defaults: { ease: 'sine.inOut' } });
      PIECES.forEach((p) => tl.to(rect(p.id), { attr: attrAt(p, p.to), duration: p.dur, ease: p.dir === 'up' || p.dir === 'down' ? 'power1.inOut' : 'sine.inOut' }, p.at));
      tl.to(q('.li-mark'), { scale: 1, duration: CONSTRUCT, ease: 'sine.out' }, 0);
      tl.set({}, {}, CONSTRUCT);
      tl.add(dissolve, CONSTRUCT);
    }

    return () => {
      dead = true;
      timers.forEach(clearTimeout);
      tl?.kill();
      tl2?.kill();
      gsap.killTweensOf([el, q('.li-bg'), q('.li-mark')]);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={root} className="li-root" role="presentation">
      <div className="li-bg" />
      <svg className="li-mark" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Morais Constructions">
        <defs>
          <linearGradient id={`${uid}-gr`} x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#fff" /><stop offset={1 - FEATHER / R_H} stopColor="#fff" /><stop offset="1" stopColor="#000" />
          </linearGradient>
          <linearGradient id={`${uid}-gu`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#000" /><stop offset={FEATHER / R_V} stopColor="#fff" /><stop offset="1" stopColor="#fff" />
          </linearGradient>
          <linearGradient id={`${uid}-gd`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff" /><stop offset={1 - FEATHER / R_V} stopColor="#fff" /><stop offset="1" stopColor="#000" />
          </linearGradient>
          {PIECES.map((p) => (
            <mask key={p.id} id={`${uid}-m-${p.id}`} maskUnits="userSpaceOnUse" x="-30" y="-30" width={W + 60} height={H + 60}>
              {p.dir === 'right' && <rect x={p.from - R_H} y="-30" width={R_H} height={H + 60} fill={`url(#${uid}-gr)`} />}
              {p.dir === 'up' && <rect x="-30" y={p.from} width={W + 60} height={R_V} fill={`url(#${uid}-gu)`} />}
              {p.dir === 'down' && <rect x="-30" y={p.from - R_V} width={W + 60} height={R_V} fill={`url(#${uid}-gd)`} />}
            </mask>
          ))}
          {PIECES.filter((p) => p.region).map((p) => (
            <clipPath key={p.id} id={`${uid}-c-${p.id}`} clipPathUnits="userSpaceOnUse"><rect x={p.region[0]} y="-1" width={p.region[1] - p.region[0]} height={H + 2} /></clipPath>
          ))}
        </defs>
        <g fill="var(--li-mark)">
          {PIECES.map((p) => (
            <polygon key={p.id} points={MARK[p.poly]} mask={`url(#${uid}-m-${p.id})`} clipPath={p.region ? `url(#${uid}-c-${p.id})` : undefined} />
          ))}
        </g>
      </svg>
    </div>
  );
}