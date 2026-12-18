import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import { getLenis } from '../lib/smooth';
import { useSiteData } from '../context/SiteDataContext';

const COLS = 5;

/* letters flip in 3D on hover and land on a lime back face */
const FlipLabel = ({ text }) => (
  <span className="dock-label" aria-hidden="true">
    {[...text].map((char, i) => (
      <span key={`${char}-${i}`} className="dock-letter" style={{ transformStyle: 'preserve-3d', transformOrigin: '50% 50% -7px' }}>
        <span className="dock-face dock-front">{char === ' ' ? '\u00A0' : char}</span>
        <span className="dock-face dock-back" style={{ transform: 'rotateX(180deg)' }}>{char === ' ' ? '\u00A0' : char}</span>
      </span>
    ))}
  </span>
);

const STYLES = `
.dock{--d-bg:rgba(16,20,54,.84);--d-lime:#95C9F4;--d-fg:#ECEAE2;isolation:isolate;
  background:var(--d-bg);border:1px solid rgba(236,234,226,.16);
  box-shadow:0 24px 60px rgba(16,20,54,.35),0 4px 14px rgba(16,20,54,.25),inset 0 1px 0 rgba(255,255,255,.1);
  backdrop-filter:blur(22px) saturate(160%);-webkit-backdrop-filter:blur(22px) saturate(160%)}
.dock-item{position:relative;z-index:2;display:flex;align-items:center;justify-content:center;min-width:84px;padding:14px 18px;border:0;border-radius:999px;
  color:rgba(236,234,226,.7);background:transparent;transition:color .3s ease;-webkit-tap-highlight-color:transparent;outline:none;will-change:transform}
.dock-item:hover,.dock-item:focus-visible,.dock-item.dock-active{color:var(--d-fg)}
.dock-item:focus-visible{box-shadow:0 0 0 2px var(--d-lime)}
.dock-label{display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;font-size:12px;font-weight:600;letter-spacing:.04em;line-height:1;perspective:500px}
.dock-letter{display:inline-block;position:relative;transform-style:preserve-3d}
.dock-face{display:block;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.dock-back{position:absolute;inset:0;color:var(--d-lime)}
.dock-pill{position:absolute;left:0;top:8px;bottom:8px;z-index:1;width:0;border-radius:999px;pointer-events:none;opacity:0;
  background:radial-gradient(120% 140% at 50% 0%,rgba(149,201,244,.22),rgba(149,201,244,.06));border:1px solid rgba(149,201,244,.35)}
.dock-bar{position:absolute;left:0;bottom:5px;z-index:3;height:3px;width:0;border-radius:3px;pointer-events:none;background:var(--d-lime);box-shadow:0 0 12px rgba(149,201,244,.7)}
.dock-progress{position:absolute;left:22px;right:22px;top:0;height:2px;z-index:3;pointer-events:none;overflow:hidden;border-radius:2px;background:rgba(236,234,226,.08)}
.dock-progress>span{display:block;height:100%;transform-origin:left;transform:scaleX(0);background:linear-gradient(90deg,#233B78,var(--d-lime))}
@media(max-width:640px){
  .dock{width:max-content;max-width:calc(100vw - 16px)}
  .dock-item{min-width:0;flex:1 1 0;padding:12px 9px}
  .dock-label{font-size:clamp(8px,2.5vw,10.5px);letter-spacing:0}
  .dock-progress{left:16px;right:16px}
}

/* ---------- page transition ---------- */
.pt{position:fixed;inset:0;z-index:200;visibility:hidden;pointer-events:none;color:#ECEAE2}
.pt-cols{position:absolute;inset:0;display:flex}
.pt-col{flex:1 0 0;margin-right:-1px;background:#101436;transform:scaleY(0);transform-origin:50% 100%}
.pt-col:nth-child(even){background:#151a47}
.pt-center{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1.2rem;text-align:center;padding:0 1rem}
.pt-kicker{font-size:12px;letter-spacing:.2em;text-transform:uppercase;opacity:0}
.pt-word{display:flex;overflow:hidden;padding:.05em .1em .18em;font-family:var(--serif,Georgia,serif);font-size:clamp(3.2rem,13vw,13rem);line-height:.95;letter-spacing:-.04em}
.pt-letter{display:inline-block;will-change:transform}
.pt-line{width:min(320px,50vw);height:2px;background:#95C9F4;transform:scaleX(0);transform-origin:left}
.pt-count{position:absolute;right:clamp(16px,3vw,40px);bottom:clamp(14px,3vw,34px);font-size:clamp(2rem,5vw,4.5rem);font-variant-numeric:tabular-nums;color:#95C9F4;opacity:0;font-family:var(--serif,Georgia,serif)}
.pt-brand{position:absolute;left:clamp(16px,3vw,40px);bottom:clamp(18px,3vw,38px);font-size:12px;letter-spacing:.2em;text-transform:uppercase;opacity:.6}
@media(prefers-reduced-motion:reduce){.pt{display:none}}
`;

const SiteDock = () => {
  const { settings } = useSiteData();
  const navLinks = settings.navLinks || [];
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const dockRef = useRef(null), itemRefs = useRef([]), pillRef = useRef(null), barRef = useRef(null), progRef = useRef(null);
  const overlayRef = useRef(null), wordRef = useRef(null), liveRef = useRef(null);
  const hasRevealed = useRef(false), hovered = useRef(null);
  const busy = useRef(false), pending = useRef(false), firstRoute = useRef(true), failsafe = useRef(0);

  const activeIndex = navLinks.findIndex((link) =>
    link.to === '/'
      ? pathname === '/'
      : pathname === link.to || pathname.startsWith(`${link.to}/`) || (link.to === '/catalog' && pathname === '/catalogs')
  );

  /* ================= page transition ================= */
  const q = (sel) => overlayRef.current?.querySelectorAll(sel) ?? [];

  const setWord = (text) => {
    const w = wordRef.current;
    if (!w) return;
    w.replaceChildren(...[...String(text)].map((c) => {
      const s = document.createElement('span');
      s.className = 'pt-letter';
      s.textContent = c === ' ' ? '\u00A0' : c;
      return s;
    }));
  };

  const cover = (label) => new Promise((resolve) => {
    setWord(label);
    const cols = q('.pt-col'), letters = q('.pt-letter'), kick = q('.pt-kicker'), line = q('.pt-line'), countEl = overlayRef.current.querySelector('.pt-count');
    gsap.set(overlayRef.current, { visibility: 'visible', pointerEvents: 'auto' });
    gsap.set(cols, { scaleY: 0, transformOrigin: '50% 100%' });
    gsap.set(letters, { yPercent: 115 });
    gsap.set([kick, countEl], { autoAlpha: 0, y: 10 });
    gsap.set(line, { scaleX: 0, transformOrigin: 'left' });
    countEl.textContent = '000';
    const n = { v: 0 };
    gsap.timeline({ onComplete: resolve })
      .to(cols, { scaleY: 1, duration: 0.75, ease: 'power4.inOut', stagger: 0.07 }, 0)
      .to(letters, { yPercent: 0, duration: 0.85, ease: 'power4.out', stagger: 0.03 }, 0.5)
      .to([kick, countEl], { autoAlpha: (i) => (i === 0 ? 0.8 : 1), y: 0, duration: 0.5, ease: 'power3.out' }, 0.55)
      .to(line, { scaleX: 1, duration: 0.9, ease: 'power3.inOut' }, 0.5)
      .to(n, { v: 100, duration: 0.95, ease: 'power2.inOut', onUpdate: () => { countEl.textContent = String(Math.round(n.v)).padStart(3, '0'); } }, 0.45);
  });

  const reveal = () => new Promise((resolve) => {
    const cols = q('.pt-col'), letters = q('.pt-letter'), kick = q('.pt-kicker'), line = q('.pt-line'), countEl = overlayRef.current.querySelector('.pt-count');
    gsap.set(cols, { transformOrigin: '50% 0%' });
    gsap.set(line, { transformOrigin: 'right' });
    gsap.timeline({
      onComplete: () => {
        gsap.set(overlayRef.current, { visibility: 'hidden', pointerEvents: 'none' });
        busy.current = false;
        resolve();
      },
    })
      .to(letters, { yPercent: -115, duration: 0.5, ease: 'power3.in', stagger: 0.015 }, 0)
      .to([kick, countEl], { autoAlpha: 0, duration: 0.3 }, 0)
      .to(line, { scaleX: 0, duration: 0.5, ease: 'power3.in' }, 0)
      .to(cols, { scaleY: 0, duration: 0.85, ease: 'power4.inOut', stagger: { each: 0.07, from: 'end' } }, 0.3);
  });

  const scrollTop = () => {
    const lenis = getLenis?.();
    if (lenis) lenis.scrollTo(0, { immediate: true });
    else window.scrollTo(0, 0);
  };

  const navigateTo = useCallback(async (to, index) => {
    if (busy.current) return;
    if (pathname === to) {
      const lenis = getLenis?.();
      if (lenis) lenis.scrollTo(0, { duration: 0.9 });
      else window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (reducedMotion() || !overlayRef.current) { navigate(to); return; }

    busy.current = true;
    pending.current = true;
    if (liveRef.current) liveRef.current.textContent = `Loading ${navLinks[index]?.label ?? 'page'}`;
    await cover(navLinks[index]?.label ?? '');
    navigate(to);
    // safety net: if the route never changes, do not leave the screen covered
    failsafe.current = window.setTimeout(() => { if (pending.current) { pending.current = false; reveal(); } }, 3000);
  }, [pathname, navigate]); // eslint-disable-line react-hooks/exhaustive-deps

  /* runs on every route change (dock click, in-page Link, browser back / forward) */
  useLayoutEffect(() => {
    if (firstRoute.current) { firstRoute.current = false; return undefined; }
    window.clearTimeout(failsafe.current);
    const wasDock = pending.current;
    pending.current = false;
    scrollTop();

    if (reducedMotion() || !overlayRef.current) { busy.current = false; return undefined; }

    if (!wasDock) {
      // not started from the dock: cover instantly (before paint), then lift the curtain
      busy.current = true;
      const idx = navLinks.findIndex((l) => (l.to === '/' ? pathname === '/' : pathname.startsWith(l.to)));
      setWord(navLinks[idx]?.label ?? '');
      gsap.set(overlayRef.current, { visibility: 'visible', pointerEvents: 'auto' });
      gsap.set(q('.pt-col'), { scaleY: 1 });
      gsap.set(q('.pt-letter'), { yPercent: 115 });
      gsap.set([...q('.pt-kicker'), ...q('.pt-count')], { autoAlpha: 0 });
      gsap.set(q('.pt-line'), { scaleX: 0 });
    }

    const t = window.setTimeout(() => { reveal().then(() => ScrollTrigger.refresh()); }, wasDock ? 180 : 140);
    return () => window.clearTimeout(t);
  }, [pathname]); // eslint-disable-line react-hooks/exhaustive-deps

  /* ================= dock: flip, magnify, sliding indicators ================= */
  const flip = useCallback((item, on) => {
    if (!item) return;
    const letters = item.querySelectorAll('.dock-letter');
    gsap.to(letters, { rotateX: on ? 180 : 0, duration: on ? 0.48 : 0.42, stagger: on ? 0.025 : 0.018, ease: 'power3.out', overwrite: true });
  }, []);

  const movePill = useCallback((item) => {
    const pill = pillRef.current;
    if (!pill || !item) return;
    const visible = gsap.getProperty(pill, 'opacity') > 0.05;
    const to = { x: item.offsetLeft, width: item.offsetWidth };
    if (visible && !reducedMotion()) gsap.to(pill, { ...to, autoAlpha: 1, duration: 0.55, ease: 'power4.out', overwrite: 'auto' });
    else gsap.set(pill, { ...to, autoAlpha: 1 });
  }, []);

  const placeBar = useCallback((animate) => {
    const bar = barRef.current, item = itemRefs.current[activeIndex];
    if (!bar) return;
    if (!item) { gsap.set(bar, { autoAlpha: 0 }); return; }
    const to = { x: item.offsetLeft + item.offsetWidth / 2 - 11, width: 22, autoAlpha: 1 };
    if (animate && !reducedMotion()) gsap.to(bar, { ...to, duration: 0.8, ease: 'elastic.out(1,.6)', overwrite: 'auto' });
    else gsap.set(bar, to);
  }, [activeIndex]);

  const onEnter = (index) => (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    hovered.current = index;
    const item = itemRefs.current[index];
    flip(item, true);
    movePill(item);
  };
  const onLeave = (index) => (e) => {
    if (e.pointerType && e.pointerType !== 'mouse') return;
    if (hovered.current === index) hovered.current = null;
    flip(itemRefs.current[index], false);
  };

  const onDockMove = (e) => {
    if (!hasRevealed.current || e.pointerType !== 'mouse' || reducedMotion()) return;
    const x = e.clientX;
    itemRefs.current.forEach((item) => {
      if (!item) return;
      const r = item.getBoundingClientRect();
      const k = Math.max(0, 1 - Math.abs(x - (r.left + r.width / 2)) / 150);
      gsap.to(item, { scale: 1 + 0.16 * k, y: -7 * k, duration: 0.35, ease: 'power3.out', overwrite: 'auto' });
    });
  };
  const onDockLeave = () => {
    if (!hasRevealed.current) return;
    itemRefs.current.forEach((item) => item && gsap.to(item, { scale: 1, y: 0, duration: 0.6, ease: 'elastic.out(1,.55)', overwrite: 'auto' }));
    gsap.to(pillRef.current, { autoAlpha: 0, duration: 0.35, overwrite: 'auto' });
  };

  /* active page: classes, sliding bar */
  useLayoutEffect(() => {
    itemRefs.current.forEach((item, i) => item?.classList.toggle('dock-active', i === activeIndex));
    hovered.current = null;
    placeBar(hasRevealed.current);
  }, [pathname, activeIndex, placeBar]);

  useEffect(() => {
    const onResize = () => placeBar(false);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [placeBar]);

  /* page scroll progress along the top edge of the dock */
  useEffect(() => {
    const el = progRef.current;
    if (!el) return undefined;
    const set = gsap.quickSetter(el, 'scaleX');
    let raf = 0;
    const update = () => {
      raf = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      set(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); };
  }, [pathname]);

  /* ================= entrance ================= */
  useLayoutEffect(() => {
    const dock = dockRef.current;
    if (!dock) return;
    gsap.set(dock, { y: 60, opacity: 0, scale: 0.94, visibility: 'visible' });
    gsap.set(itemRefs.current.filter(Boolean), { y: 14, opacity: 0 });
  }, []);

  useEffect(() => {
    const dock = dockRef.current;
    if (!dock || hasRevealed.current) return undefined;
    let cancelled = false, fallback;

    const reveal0 = () => {
      if (cancelled || hasRevealed.current) return;
      hasRevealed.current = true;
      const items = itemRefs.current.filter(Boolean);
      gsap.timeline()
        .to(dock, { y: 0, opacity: 1, scale: 1, duration: 0.9, ease: 'back.out(1.4)' })
        .to(items, { y: 0, opacity: 1, duration: 0.55, stagger: 0.055, ease: 'power3.out' }, 0.18)
        .add(() => placeBar(true), 0.5);
    };

    if (window.location.pathname !== '/') {
      reveal0();
      return () => { cancelled = true; };
    }
    const onHero = () => reveal0();
    window.addEventListener('site-hero-complete', onHero);
    fallback = window.setTimeout(reveal0, 900);
    return () => { cancelled = true; window.clearTimeout(fallback); window.removeEventListener('site-hero-complete', onHero); };
  }, [placeBar]);

  return (
    <>
      <style>{STYLES}</style>

      {/* curtain used for every page change */}
      <div ref={overlayRef} className="pt" aria-hidden="true">
        <div className="pt-cols">{Array.from({ length: COLS }, (_, i) => <span key={i} className="pt-col" />)}</div>
        <div className="pt-center">
          <span className="pt-kicker">Morais Constructions</span>
          <div ref={wordRef} className="pt-word" />
          <span className="pt-line" />
        </div>
        <span className="pt-brand">Architecture &amp; Construction</span>
        <span className="pt-count">000</span>
      </div>

      <span ref={liveRef} className="sr-only" role="status" aria-live="polite" />

      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-[60] flex justify-center px-2 pb-[max(15px,env(safe-area-inset-bottom))]">
        <nav
          ref={dockRef}
          aria-label="Main navigation"
          style={{ visibility: 'hidden' }}
          onPointerMove={onDockMove}
          onPointerLeave={onDockLeave}
          className="dock pointer-events-auto relative flex max-w-full items-center gap-1 rounded-full p-2"
        >
          <span className="dock-progress" aria-hidden="true"><span ref={progRef} /></span>
          <span ref={pillRef} className="dock-pill" aria-hidden="true" />
          <span ref={barRef} className="dock-bar" aria-hidden="true" />

          {navLinks.map((link, index) => (
            <button
              key={link.to}
              ref={(el) => { itemRefs.current[index] = el; }}
              type="button"
              onClick={() => navigateTo(link.to, index)}
              onPointerEnter={onEnter(index)}
              onPointerLeave={onLeave(index)}
              onFocus={() => { flip(itemRefs.current[index], true); movePill(itemRefs.current[index]); }}
              onBlur={() => { flip(itemRefs.current[index], false); gsap.to(pillRef.current, { autoAlpha: 0, duration: 0.3 }); }}
              onPointerDown={(e) => { if (e.pointerType === 'touch') gsap.to(e.currentTarget, { scale: 0.94, duration: 0.12, ease: 'power2.out' }); }}
              onPointerUp={(e) => { if (e.pointerType === 'touch') gsap.to(e.currentTarget, { scale: 1, duration: 0.3, ease: 'back.out(2)' }); }}
              aria-label={link.label}
              aria-current={index === activeIndex ? 'page' : undefined}
              className="dock-item"
            >
              <FlipLabel text={link.label} />
            </button>
          ))}
        </nav>
      </div>
    </>
  );
};

export default SiteDock;