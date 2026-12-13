import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import MagneticButton from '../components/MagneticButton';
import { Cta } from './parts';
import { gridImages } from '../data/media';

const photo = (idx, fallback) => gridImages[idx]?.src || fallback;
const SMOOTH_SCROLL = true;

const serviceBlocks = [
  {
    num: '01',
    name: 'Painting',
    summary: 'Choosing Morais Constructions means partnering with a company committed to quality, reliability, and customer satisfaction. With over two decades of experience since our establishment in 1998.',
    image: photo(2, '/images/p2.jpg'),
  },
  {
    num: '02',
    name: 'Plumbing',
    summary: 'Choosing Morais Constructions means partnering with a company committed to quality, reliability, and customer satisfaction. With over two decades of experience since our establishment in 1998.',
    image: photo(5, '/images/p4.jpg'),
  },
  {
    num: '03',
    name: 'Remodeling',
    summary: 'Choosing Morais Constructions means partnering with a company committed to quality, reliability, and customer satisfaction. With over two decades of experience since our establishment in 1998.',
    image: photo(8, '/images/c5.jpg'),
  },
  {
    num: '04',
    name: 'Demolishing',
    summary: 'Choosing Morais Constructions means partnering with a company committed to quality, reliability, and customer satisfaction. With over two decades of experience since our establishment in 1998.',
    image: photo(11, '/images/center.jpg'),
  },
];

const phases = [
  { step: '01', title: 'Listen & Study', text: 'Site survey, soil testing, solar mapping, and lifestyle brief.' },
  { step: '02', title: 'Draw & Engineer', text: 'Architectural concept, 3D massing, structural framing, and costed BOQ.' },
  { step: '03', title: 'Build & Supervise', text: 'In-house site engineers, weekly photo logs, and strict tolerance checks.' },
  { step: '04', title: 'Finish & Handover', text: 'Custom joinery, lighting calibration, snag clearance, and aftercare.' },
];

/* each photo is uncovered along a different edge (all have 4 points, so GSAP can tween them) */
const WIPES = [
  'polygon(0% 0%, 100% 0%, 100% 0%, 0% 0%)',
  'polygon(0% 100%, 100% 100%, 100% 100%, 0% 100%)',
  'polygon(0% 0%, 0% 0%, 0% 100%, 0% 100%)',
  'polygon(100% 0%, 100% 0%, 100% 100%, 100% 100%)',
];
const FULL = 'polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)';

const STYLES = `
.sv{--bg:#fff;--fg:#101436;--ac:#2B3AFF;background:var(--bg);color:var(--fg)}
.roll{position:relative;display:inline-flex;overflow:hidden;line-height:1.25;vertical-align:bottom}
.roll-row{display:inline-flex}.roll-row.alt{position:absolute;left:0;top:100%}
.roll-c{display:inline-block;transition:transform .6s cubic-bezier(.76,0,.24,1)}
.rollhost:hover .roll-c,.rollhost:focus-visible .roll-c{transform:translateY(-100%)}
.sv-ln{display:block;overflow:hidden;padding:.05em 0 .14em}
.sv-ln>span{display:block;will-change:transform}
.sv-outline{color:transparent;-webkit-text-stroke:1.5px currentColor}
.sv-name{display:block;color:transparent;-webkit-text-stroke:1.5px currentColor;transition:color .7s ease}
.sv-item.on .sv-name{color:var(--fg)}
@media(min-width:1024px){
  .sv-item{opacity:.22;transition:opacity .7s ease}
  .sv-item.on{opacity:1}
}
.sv-step{opacity:.3;transition:opacity .6s ease}
.sv-step.lit{opacity:1}
.sv-node{transition:background-color .5s ease}
.sv-step.lit .sv-node{background:#fff}
@media(max-width:1023px){.sv-step{opacity:1}}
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
const Ln = ({ children }) => <span className="sv-ln"><span>{children}</span></span>;

export default function Services() {
  useEffect(() => { document.title = 'Services — Morais Constructions'; }, []);

  const root = useRef(null), tickRef = useRef(null), counterRef = useRef(null);

  useLayoutEffect(() => {
    const rm = reducedMotion();
    const mm = gsap.matchMedia();
    const n = serviceBlocks.length;

    const ctx = gsap.context(() => {
      /* ---- hero + word roller ---- */
      if (!rm) {
        gsap.timeline()
          .from('.sv-hero .sv-ln > span', { yPercent: 115, skewY: 7, duration: 1.2, stagger: 0.12, ease: 'power4.out' }, 0.1)
          .from('.sv-hero-fade', { autoAlpha: 0, y: 20, duration: 0.9, stagger: 0.1, ease: 'power3.out' }, 0.9);

        const tick = tickRef.current;
        if (tick) {
          const step = 100 / (n + 1);
          const tl = gsap.timeline({ repeat: -1, delay: 1.2 });
          for (let i = 1; i <= n; i++) tl.to(tick, { yPercent: -step * i, duration: 0.9, ease: 'power4.inOut' }, '+=1.4');
          tl.set(tick, { yPercent: 0 });
        }

        // service text lines reveal once as each block is reached
        gsap.utils.toArray('.sv-item').forEach((el) => {
          gsap.from(el.querySelectorAll('.sv-reveal'), { yPercent: 110, duration: 1.1, stagger: 0.08, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 80%', once: true } });
        });

        // process steps rise in, each one when it is reached
        gsap.utils.toArray('.sv-step-in').forEach((el) => {
          gsap.from(el, { y: 50, autoAlpha: 0, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
        });
      }

      /* ---- desktop: the photo panel stays while the text column scrolls ---- */
      mm.add('(min-width: 1024px)', () => {
        const items = gsap.utils.toArray('.sv-item');
        const pics = gsap.utils.toArray('.sv-pic');
        const track = counterRef.current;
        if (!items.length || !pics.length || !track) return undefined;

        const setStep = rm ? (y) => gsap.set(track, { yPercent: y }) : gsap.quickTo(track, 'yPercent', { duration: 0.8, ease: 'power4.out' });
        if (rm) gsap.set(pics, { autoAlpha: 0 });
        let last = -1;
        const activate = (i) => {
          if (i === last) return;
          last = i;
          items.forEach((el, k) => el.classList.toggle('on', k === i));
          setStep(-(100 / n) * i);
          if (rm) pics.forEach((p, k) => gsap.set(p, { autoAlpha: k === i ? 1 : 0 }));
        };
        activate(0);

        items.forEach((el, i) => {
          if (!rm && i > 0) {
            const range = { trigger: el, start: 'top 85%', end: 'top 20%', scrub: 0.5 };
            gsap.fromTo(pics[i], { clipPath: WIPES[i % WIPES.length] }, { clipPath: FULL, ease: 'none', scrollTrigger: range });
            gsap.fromTo(pics[i].querySelector('img'), { scale: 1.35 }, { scale: 1, ease: 'none', scrollTrigger: range });
          }
          ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onEnter: () => activate(i), onEnterBack: () => activate(i) });
        });

        if (!rm) {
          gsap.fromTo('.sv-bar', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { trigger: '.sv-story', start: 'top top', end: 'bottom bottom', scrub: 0.4 } });
        }
        return undefined;
      });

      /* ---- small screens: every item is simply "on"; photos wipe in once ---- */
      mm.add('(max-width: 1023px)', () => {
        gsap.utils.toArray('.sv-item').forEach((el) => el.classList.add('on'));
        if (rm) return undefined;
        gsap.utils.toArray('.sv-mpic').forEach((el, i) => {
          gsap.fromTo(el, { clipPath: WIPES[i % WIPES.length] }, { clipPath: FULL, duration: 1.3, ease: 'power4.inOut', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
        });
        return undefined;
      });

      /* ---- process: a line draws across, a marker travels to each node, steps light up ---- */
      mm.add('(min-width: 1024px)', () => {
        const ol = root.current?.querySelector('.sv-steps');
        const steps = gsap.utils.toArray('.sv-step');
        if (!ol || steps.length < 2) return undefined;
        if (rm) { steps.forEach((s) => s.classList.add('lit')); return undefined; }

        const range = { trigger: ol, start: 'top 72%', end: 'top 22%' };
        gsap.fromTo('.sv-line', { scaleX: 0 }, { scaleX: 1, ease: 'none', scrollTrigger: { ...range, scrub: 0.4 } });
        gsap.fromTo('.sv-dot', { x: 0 }, { x: () => steps[steps.length - 1].offsetLeft, ease: 'none', scrollTrigger: { ...range, scrub: 0.4, invalidateOnRefresh: true } });
        ScrollTrigger.create({
          ...range,
          onUpdate: (s) => steps.forEach((el, i) => el.classList.toggle('lit', s.progress >= i / (steps.length - 1) - 0.02)),
        });
        return undefined;
      });
    }, root);

    // re-measure once fonts and images have settled so every trigger position is exact
    let alive = true;
    const refresh = () => { if (alive) ScrollTrigger.refresh(); };
    window.addEventListener('load', refresh);
    document.fonts?.ready?.then(refresh);

    return () => {
      alive = false;
      window.removeEventListener('load', refresh);
      mm.revert();
      ctx.revert();
    };
  }, []);

  /* ---------- smooth wheel scrolling + glide to quick-jump links ---------- */
  useEffect(() => {
    if (!SMOOTH_SCROLL || reducedMotion() || !window.matchMedia('(pointer: fine)').matches) return undefined;
    let target = window.scrollY, cur = window.scrollY, raf = 0;
    const max = () => document.documentElement.scrollHeight - window.innerHeight;
    const loop = () => {
      cur += (target - cur) * 0.1;
      if (Math.abs(target - cur) < 0.4) cur = target;
      window.scrollTo(0, cur);
      raf = cur === target ? 0 : requestAnimationFrame(loop);
    };
    const go = (y) => { target = Math.max(0, Math.min(max(), y)); if (!raf) raf = requestAnimationFrame(loop); };
    const wheel = (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      e.preventDefault();
      const u = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
      go(target + e.deltaY * u);
    };
    const sync = () => { if (Math.abs(window.scrollY - cur) > 3) target = cur = window.scrollY; };
    const click = (e) => {
      const link = e.target.closest?.('a[href^="#service-"]');
      const el = link && document.querySelector(link.getAttribute('href'));
      if (!el) return;
      e.preventDefault();
      go(el.getBoundingClientRect().top + window.scrollY);
    };
    window.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('scroll', sync, { passive: true });
    document.addEventListener('click', click);
    return () => { cancelAnimationFrame(raf); window.removeEventListener('wheel', wheel); window.removeEventListener('scroll', sync); document.removeEventListener('click', click); };
  }, []);

  const words = serviceBlocks.map((s) => s.name);

  return (
    <div ref={root} className="sv overflow-x-clip">
      <style>{STYLES}</style>

      {/* ───────── 1. Hero with a rolling word ───────── */}
      <header className="sv-hero shell pb-20 pt-[clamp(120px,18vh,190px)]">
        <h1 className="font-[var(--serif)] text-[clamp(3.2rem,10vw,10.5rem)] leading-[0.92] tracking-[-0.04em]">
          <Ln>Every discipline.</Ln>
          <Ln><span className="sv-outline">One standard.</span></Ln>
        </h1>

        <div className="mt-14 grid gap-10 border-t border-current/25 pt-8 lg:grid-cols-12">
          <div className="sv-hero-fade lg:col-span-5">
            <span className="text-xs opacity-60">Now handling</span>
            <div className="mt-2 h-[1.05em] overflow-hidden font-[var(--serif)] text-[clamp(2.6rem,6vw,5.5rem)] leading-[1.05] text-[var(--ac)]" aria-hidden="true">
              <div ref={tickRef}>
                {[...words, words[0]].map((w, i) => <div key={`${w}-${i}`} className="h-[1.05em] whitespace-nowrap">{w}</div>)}
              </div>
            </div>
            <span className="sr-only">{words.join(', ')}</span>
          </div>

          <div className="lg:col-span-4 lg:col-start-7">
            <p className="sv-hero-fade text-base leading-relaxed opacity-80">
              From initial feasibility and residential architecture to structural engineering and turnkey site delivery, MORAIS handles every phase under one roof.
            </p>
            <nav className="sv-hero-fade mt-8 flex flex-wrap gap-2" aria-label="Jump to a service">
              {serviceBlocks.map((s) => (
                <a key={s.num} href={`#service-${s.num}`} className="rollhost rounded-full border border-current/30 px-4 py-2 text-xs font-medium">
                  <Roll>{`${s.num} ${s.name}`}</Roll>
                </a>
              ))}
            </nav>
          </div>
        </div>
      </header>

      {/* ───────── 2. Scrollytelling: photo panel stays, text column scrolls ───────── */}
      <section className="sv-story shell pb-10">
        {/* no items-start here: the photo column must be as tall as the text column for sticky to work */}
        <div className="grid gap-x-16 lg:grid-cols-12">
          <div className="hidden lg:col-span-6 lg:block">
            <div className="sticky top-0 flex h-screen items-center">
              <div className="relative h-[76vh] w-full overflow-hidden rounded-[4px] bg-black/10">
                {serviceBlocks.map((s, i) => (
                  <div key={s.num} className="sv-pic absolute inset-0" style={{ zIndex: i + 1 }}>
                    <img src={s.image} alt={s.name} loading={i === 0 ? 'eager' : 'lazy'} className="h-full w-full object-cover" />
                  </div>
                ))}
                <div className="pointer-events-none absolute inset-0 z-[9] bg-gradient-to-t from-black/45 via-transparent to-transparent" />
                <div className="pointer-events-none absolute bottom-7 left-6 z-10 flex items-end gap-4 text-white">
                  <span className="relative inline-block h-[1em] overflow-hidden font-[var(--serif)] text-[clamp(5rem,9vw,9rem)] leading-none">
                    <span ref={counterRef} className="flex flex-col">
                      {serviceBlocks.map((s) => <span key={s.num} className="block h-[1em] leading-none">{s.num}</span>)}
                    </span>
                  </span>
                  <span className="mb-3 text-sm opacity-80">/ {String(serviceBlocks.length).padStart(2, '0')}</span>
                </div>
                <div className="absolute inset-x-0 bottom-0 z-10 h-1 bg-white/25">
                  <div className="sv-bar h-full origin-left scale-x-0 bg-white" />
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            {serviceBlocks.map((s) => (
              <article key={s.num} id={`service-${s.num}`} className="sv-item flex flex-col justify-center py-14 lg:min-h-screen lg:py-0">
                <div className="sv-mpic mb-8 aspect-[4/3] overflow-hidden rounded-[4px] bg-black/10 lg:hidden">
                  <img src={s.image} alt={s.name} loading="lazy" className="h-full w-full object-cover" />
                </div>

                <span className="sv-ln"><span className="sv-reveal block text-sm opacity-60">{s.num} / Capability</span></span>
                {/* outer h2 holds the CSS colour fade; the inner span is the one GSAP moves */}
                <h2 className="sv-name mt-3 font-[var(--serif)] text-[clamp(2.8rem,5.6vw,6.5rem)] leading-[0.95] tracking-[-0.04em]">
                  <span className="sv-ln"><span className="sv-reveal">{s.name}</span></span>
                </h2>
                <span className="sv-ln mt-6 max-w-xl"><span className="sv-reveal block text-base leading-relaxed opacity-80">{s.summary}</span></span>
                <div className="mt-8">
                  <Link to="/contact" className="rollhost inline-flex items-center gap-4 rounded-full border border-current px-6 py-3 text-xs font-medium">
                    <Roll>{`Enquire about ${s.name.toLowerCase()}`}</Roll><span aria-hidden="true">↗</span>
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── 3. Process on a blueprint band ───────── */}
      <section
        className="relative bg-[#2B3AFF] py-24 text-white lg:py-36"
        style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px)', backgroundSize: '64px 64px' }}
      >
        <div className="shell">
          <div className="grid gap-10 lg:grid-cols-12 lg:items-end">
            <h2 className="font-[var(--serif)] text-[clamp(3rem,8vw,8rem)] leading-[0.9] tracking-[-0.04em] lg:col-span-7">Why one team matters.</h2>
            <div className="lg:col-span-4 lg:col-start-9">
              <p className="text-base leading-relaxed opacity-85">
                Traditional projects fracture across separate architects, structural consultants, interior designers, and contractors. Our unified studio removes friction, protects design intent, and keeps costs transparent.
              </p>
              <div className="mt-8">
                <MagneticButton>
                  <Link to="/projects" className="rollhost inline-flex items-center gap-4 rounded-full bg-white px-6 py-3 text-xs font-medium text-[#101436]">
                    <Roll>See built work</Roll><span aria-hidden="true">→</span>
                  </Link>
                </MagneticButton>
              </div>
            </div>
          </div>

          <ol className="sv-steps relative mt-24 grid gap-12 lg:grid-cols-4 lg:gap-8">
            <li className="pointer-events-none absolute left-0 right-0 top-[7px] hidden h-px list-none bg-white/30 lg:block" aria-hidden="true">
              <span className="sv-line block h-full origin-left bg-white" />
            </li>
            <li className="sv-dot pointer-events-none absolute left-0 top-0 z-10 hidden h-4 w-4 list-none rounded-full bg-[#E4FF4F] lg:block" aria-hidden="true" />
            {phases.map((p, i) => (
              <li key={p.step} className={`sv-step relative lg:pt-14 ${i === 0 ? 'lit' : ''}`}>
                <span className="sv-node absolute left-0 top-0 hidden h-4 w-4 rounded-full border-2 border-white bg-[#2B3AFF] lg:block" aria-hidden="true" />
                <div className="sv-step-in">
                  <span className="sv-outline font-[var(--serif)] text-[clamp(4rem,7vw,7rem)] leading-none">{p.step}</span>
                  <h3 className="mt-4 font-[var(--serif)] text-3xl leading-tight">{p.title}</h3>
                  <p className="mt-3 max-w-xs text-sm leading-relaxed opacity-85">{p.text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Cta
        title="Ready to discuss your project?"
        text="Share your site location, timeline, and ambitions. Our team will propose the clearest path forward."
      />
    </div>
  );
}