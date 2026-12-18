import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import { scrollToY } from '../lib/smooth';
import { useSiteData } from '../context/SiteDataContext';
import { gridImages } from '../data/media';

const STYLES = `
.ft{--ft-bg:#101436;--ft-fg:#ECEAE2;--ft-lime:#E4FF4F;background:var(--ft-bg);color:var(--ft-fg)}
.roll{position:relative;display:inline-flex;overflow:hidden;line-height:1.25;vertical-align:bottom}
.roll-row{display:inline-flex}.roll-row.alt{position:absolute;left:0;top:100%}
.roll-c{display:inline-block;transition:transform .6s cubic-bezier(.76,0,.24,1)}
.rollhost:hover .roll-c,.rollhost:focus-visible .roll-c{transform:translateY(-100%)}
.ft-mask{display:block;overflow:hidden;padding:.04em 0 .16em}
.ft-mask>span{display:block;will-change:transform}
.ft-imgtext{color:transparent;-webkit-background-clip:text;background-clip:text;background-size:cover;background-position:50% 30%}
.ft-outline{color:transparent;-webkit-text-stroke:1.5px currentColor}
.ft-mark span{display:inline-block;will-change:transform;transition:color .5s ease,-webkit-text-stroke-color .5s ease}
.ft-mark span:hover{color:var(--ft-lime);-webkit-text-stroke-color:var(--ft-lime)}
.ft-pulse{position:relative;display:inline-block;width:.55rem;height:.55rem;border-radius:999px;background:var(--ft-lime)}
.ft-pulse::after{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--ft-lime);animation:ftPulse 2s ease-out infinite}
@keyframes ftPulse{from{transform:scale(1);opacity:.7}to{transform:scale(3.2);opacity:0}}
@media(prefers-reduced-motion:reduce){.ft-pulse::after{animation:none}}
`;

const Roll = ({ children }) => {
  const chars = [...String(children)];
  const row = (alt) => (
    <span className={`roll-row${alt ? ' alt' : ''}`} aria-hidden="true">
      {chars.map((c, i) => <span key={i} className="roll-c" style={{ transitionDelay: `${i * 18}ms` }}>{c === ' ' ? '\u00A0' : c}</span>)}
    </span>
  );
  return <span className="roll"><span className="sr-only">{children}</span>{row(false)}{row(true)}</span>;
};

const timeInIndia = () =>
  new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date());

export default function Footer() {
  const { settings: site } = useSiteData();
  const navLinks = site.navLinks || [];
  const root = useRef(null), inner = useRef(null), ctaWrap = useRef(null), ctaBtn = useRef(null), ringRef = useRef(null);
  const [time, setTime] = useState(timeInIndia);
  const { pathname } = useLocation();

  const footerImage = gridImages[4] || gridImages[0];
  const letters = [...String(site.name || 'MORAIS').toUpperCase().replace(/\s+/g, '')];

  useEffect(() => {
    const id = setInterval(() => setTime(timeInIndia()), 20000);
    return () => clearInterval(id);
  }, []);

  /* The footer lives on every page, so its scroll positions go stale whenever the page above it
     changes height (route change, images loading, fonts, resize). That is what left menus hidden.
     Re-measure on all of those. */
  useEffect(() => {
    const t = setTimeout(() => ScrollTrigger.refresh(), 350);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => {
    if (typeof ResizeObserver === 'undefined') return undefined;
    let t;
    const ro = new ResizeObserver(() => { clearTimeout(t); t = setTimeout(() => ScrollTrigger.refresh(), 200); });
    ro.observe(document.body);
    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener('load', onLoad);
    return () => { clearTimeout(t); ro.disconnect(); window.removeEventListener('load', onLoad); };
  }, []);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el || reducedMotion()) return undefined;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      /* 1. UNCOVER: the page lifts away, corners straighten, the footer slides up from behind it */
      gsap.fromTo(el, { borderTopLeftRadius: '10vw', borderTopRightRadius: '10vw' }, {
        borderTopLeftRadius: '0vw', borderTopRightRadius: '0vw', ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'top 30%', scrub: true },
      });
      gsap.fromTo(inner.current, { yPercent: -16 }, {
        yPercent: 0, ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: true },
      });

      /* 2. ONE scrubbed timeline drives every element. Because it is tied to scroll progress
            (not "play once"), nothing can get stuck hidden: at the bottom of the page all of it is visible. */
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: el, start: 'top 85%', end: 'bottom bottom', scrub: 0.6, invalidateOnRefresh: true },
      });
      tl.from('.ft-head .ft-mask > span', { yPercent: 115, skewY: 6, duration: 0.4, stagger: 0.1, ease: 'power3.out' }, 0)
        .from('.ft-fade', { autoAlpha: 0, y: 24, duration: 0.3, stagger: 0.05, ease: 'power2.out' }, 0.12)
        .fromTo('.ft-rule', { scaleX: 0 }, { scaleX: 1, duration: 0.35, stagger: 0.1, ease: 'power3.inOut' }, 0.25)
        .fromTo('.ft-mark span', { yPercent: 105 }, { yPercent: 0, duration: 0.3, stagger: 0.04, ease: 'power3.out' }, 0.4)
        .to({}, { duration: 0.15 }); // brief rest so everything has landed before the page ends

      /* 3. the photograph lives inside the word and drifts as you scroll */
      gsap.fromTo('.ft-imgtext', { backgroundPositionY: '15%' }, {
        backgroundPositionY: '85%', ease: 'none',
        scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom bottom', scrub: true },
      });

      /* 4. round CTA: ring of text turns; on desktop the button is pulled towards the cursor */
      const ring = gsap.to(ringRef.current, { rotation: 360, duration: 16, ease: 'none', repeat: -1 });
      mm.add('(hover: hover) and (min-width: 1024px)', () => {
        const wrap = ctaWrap.current, btn = ctaBtn.current;
        if (!wrap || !btn) return undefined;
        const qx = gsap.quickTo(btn, 'x', { duration: 0.6, ease: 'power3' });
        const qy = gsap.quickTo(btn, 'y', { duration: 0.6, ease: 'power3' });
        const move = (e) => {
          const r = btn.getBoundingClientRect();
          qx((e.clientX - (r.left + r.width / 2)) * 0.35);
          qy((e.clientY - (r.top + r.height / 2)) * 0.35);
        };
        const enter = () => { gsap.to(ring, { timeScale: 5, duration: 0.6 }); gsap.to(btn, { scale: 1.1, duration: 0.6, ease: 'power3.out' }); };
        const leave = () => { qx(0); qy(0); gsap.to(ring, { timeScale: 1, duration: 0.8 }); gsap.to(btn, { scale: 1, duration: 0.8, ease: 'elastic.out(1,.5)' }); };
        wrap.addEventListener('mousemove', move);
        wrap.addEventListener('mouseenter', enter);
        wrap.addEventListener('mouseleave', leave);
        return () => { wrap.removeEventListener('mousemove', move); wrap.removeEventListener('mouseenter', enter); wrap.removeEventListener('mouseleave', leave); };
      });
    }, el);

    document.fonts?.ready?.then(() => ScrollTrigger.refresh());
    return () => { mm.revert(); ctx.revert(); };
  }, []);

  return (
    <footer ref={root} className="ft relative min-h-[100svh] overflow-hidden lg:h-[100svh] lg:min-h-[620px]" data-nav="light">
      <style>{STYLES}</style>

      <div ref={inner} className="shell relative flex min-h-[100svh] flex-col justify-between pb-5 pt-[clamp(84px,12vh,130px)] lg:h-full lg:min-h-0">
        {/* top meta */}
        <div className="ft-fade flex flex-wrap items-center justify-between gap-3 text-xs opacity-80">
          <span>{site.name} / Architects &amp; Builders</span>
          <span className="flex items-center gap-3">
            <span className="ft-pulse" aria-hidden="true" />
            Taking new projects
            <span className="opacity-60">·</span>
            <span className="tabular-nums" aria-label="Local time in Thoothukudi">Thoothukudi {time}</span>
          </span>
        </div>

        {/* headline (the middle word is filled with the photograph) + round magnetic CTA */}
        <div className="ft-head my-6 grid items-center gap-6 lg:my-0 lg:grid-cols-12">
          <h2 className="font-[var(--serif)] text-[clamp(2.8rem,min(7.6vw,14vh),9rem)] leading-[0.92] tracking-[-0.04em] lg:col-span-9">
            <span className="ft-mask"><span>Let’s build <span className="ft-imgtext" style={footerImage?.src ? { backgroundImage: `url(${footerImage.src})` } : { color: '#9FB0FF' }}>something</span></span></span>
            <span className="ft-mask"><span className="ft-outline">meaningful.</span></span>
          </h2>

          <div ref={ctaWrap} className="ft-fade flex justify-start lg:col-span-3 lg:justify-end">
            <a ref={ctaBtn} href={`mailto:${site.email}`} className="relative flex h-32 w-32 items-center justify-center rounded-full bg-[var(--ft-lime)] text-[#101436] lg:h-[clamp(8rem,20vh,11rem)] lg:w-[clamp(8rem,20vh,11rem)]" aria-label="Start a conversation by email">
              <svg ref={ringRef} viewBox="0 0 200 200" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <defs><path id="ft-ring" d="M100 100m-82 0a82 82 0 1 1 164 0a82 82 0 1 1-164 0" /></defs>
                <text fontSize="13" letterSpacing="4.4" fill="#101436"><textPath href="#ft-ring">START A CONVERSATION · START A CONVERSATION · </textPath></text>
              </svg>
              <span className="text-4xl leading-none" aria-hidden="true">↗</span>
            </a>
          </div>
        </div>

        {/* compact link row */}
        <div className="relative grid gap-8 pt-6 sm:grid-cols-2 lg:grid-cols-12 lg:gap-6">
          <span className="ft-rule absolute inset-x-0 top-0 h-px origin-left bg-[var(--ft-fg)] opacity-30" />

          <div className="ft-fade lg:col-span-3">
            <Link to="/" className="font-[var(--serif)] text-3xl leading-none">{site.name}</Link>
            <p className="mt-2 text-sm opacity-70">Architecture &amp; Construction</p>
          </div>

          <nav className="ft-fade lg:col-span-5" aria-label="Footer">
            <span className="text-xs opacity-60">Explore</span>
            <div className="mt-2 flex flex-wrap gap-x-6 gap-y-1 font-[var(--serif)] text-xl">
              {navLinks.slice(1).map((link) => (
                <Link key={link.to} to={link.to} className="rollhost"><Roll>{link.label}</Roll></Link>
              ))}
            </div>
          </nav>

          <div className="ft-fade lg:col-span-4">
            <span className="text-xs opacity-60">Get in touch</span>
            <div className="mt-2 grid gap-0.5 text-base">
              <a href={`mailto:${site.email}`} className="rollhost w-fit"><Roll>{site.email}</Roll></a>
              <a href={`tel:${site.phone}`} className="rollhost w-fit"><Roll>{site.phone}</Roll></a>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {(site.socials || []).map((social) => {
                const label = typeof social === 'string' ? social : social.label;
                const url = typeof social === 'object' ? social.url : '';
                return url ? (
                  <a key={label} href={url} target="_blank" rel="noreferrer" className="rounded-full border border-current/30 px-3 py-1 text-[11px] hover:bg-white/10">{label}</a>
                ) : (
                  <span key={label} className="rounded-full border border-current/30 px-3 py-1 text-[11px]">{label}</span>
                );
              })}
            </div>
          </div>
        </div>

        {/* wordmark raised letter by letter, then the small print */}
        <div>
          <div className="ft-mark flex justify-between overflow-hidden font-[var(--serif)] text-[clamp(3.2rem,min(19vw,23vh),19rem)] leading-[0.8] tracking-[-0.04em] ft-outline" aria-hidden="true">
            {letters.map((c, i) => <span key={i}>{c}</span>)}
          </div>

          <div className="relative mt-3 flex flex-wrap items-center justify-between gap-3 pt-4 text-xs opacity-70">
            <span className="ft-rule absolute inset-x-0 top-0 h-px origin-left bg-[var(--ft-fg)] opacity-40" />
            <span>© {site.year} {site.name}. All rights reserved.</span>
            <span className="hidden sm:inline">Designed with intention. Built with care.</span>
            <button type="button" onClick={() => scrollToY(0)} aria-label="Back to top" className="rollhost flex items-center gap-3">
              <Roll>Back to top</Roll>
              <span className="flex h-8 w-8 items-center justify-center rounded-full border border-current/50" aria-hidden="true">↑</span>
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}