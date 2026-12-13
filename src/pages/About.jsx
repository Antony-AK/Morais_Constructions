import { useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import JourneyTimeline from '../components/JourneyTimeline';
import MagneticButton from '../components/MagneticButton';
import { Cta } from './parts';
import { gridImages, media } from '../data/media';

const photo = (idx, fallback) => gridImages[idx]?.src || fallback;
const SMOOTH_SCROLL = true;

/* ---------- content ---------- */
const reasons = [
  { title: 'Quality', text: 'We bring deep industry knowledge and craftsmanship to every project.', image: photo(2, media.hero.src) },
  { title: 'Reliability', text: 'Over two decades of experience since our establishment in 1998.', image: photo(4, media.hero.src) },
  { title: 'Timely delivery', text: 'Our team ensures timely project delivery on every site we take on.', image: photo(6, media.hero.src) },
  { title: 'Safety', text: 'Strict safety standards are maintained from the first day to handover.', image: photo(8, media.hero.src) },
  { title: 'Clear communication', text: 'Transparent communication with you throughout the project.', image: photo(9, media.hero.src) },
];

const disciplines = [
  {
    title: 'Architecture',
    text: 'Our architects study the site, the climate and the way people live before a single line is drawn, bringing spatial thinking, material intelligence and construction knowledge together from the start.',
    points: ['Site & climate analysis', 'Spatial planning & 3D studies', 'Statutory approvals', 'Bespoke interior architecture'],
    image: photo(1, media.pageArch.src),
    to: '/architecture',
    cta: 'Discover architecture',
  },
  {
    title: 'Construction',
    text: 'A design is only as strong as its execution. Our engineers, supervisors and craftspeople protect quality, budgets and the intent behind every project.',
    points: ['RCC & structural execution', 'Waterproofing & building envelopes', 'Stone & timber craftsmanship', 'Quality and site reporting'],
    image: photo(7, media.pageBuild.src),
    to: '/construction',
    cta: 'Discover construction',
  },
];

const STYLES = `
.ab{--bg:#fff;--fg:#101436;--ac:#2B3AFF;background:var(--bg);color:var(--fg)}
.roll{position:relative;display:inline-flex;overflow:hidden;line-height:1.25;vertical-align:bottom}
.roll-row{display:inline-flex}.roll-row.alt{position:absolute;left:0;top:100%}
.roll-c{display:inline-block;transition:transform .6s cubic-bezier(.76,0,.24,1)}
.rollhost:hover .roll-c,.rollhost:focus-visible .roll-c{transform:translateY(-100%)}
.ab-ln{display:block;overflow:hidden;padding:.05em 0 .14em}
.ab-ln>span{display:block;will-change:transform}
.ab-outline{color:transparent;-webkit-text-stroke:1.5px currentColor}
.ab-drow .ab-dword{color:transparent;-webkit-text-stroke:1.5px currentColor;transition:color .6s ease,letter-spacing .8s cubic-bezier(.16,1,.3,1)}
.ab-drow:hover .ab-dword{color:var(--fg);letter-spacing:.01em}
.ab-panel{position:relative;overflow:hidden;cursor:pointer}
.ab-panel .ab-pvert{writing-mode:vertical-rl;transform:rotate(180deg)}
@media(max-width:1023px){.ab-panel .ab-pvert{writing-mode:horizontal-tb;transform:none}}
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

const Ln = ({ children }) => <span className="ab-ln"><span>{children}</span></span>;

export default function About() {
  const root = useRef(null), peekRef = useRef(null), marqueeRef = useRef(null), panelsRef = useRef(null);

  useEffect(() => { document.title = 'About — Morais Constructions'; }, []);

  /* ---------- page motion ---------- */
  useLayoutEffect(() => {
    if (reducedMotion()) return undefined;
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      // hero: curtains lift off the image, headline lines slide up with a slight skew
      gsap.timeline({ defaults: { ease: 'power4.inOut' } })
        .to('.ab-curtain', { scaleY: 0, duration: 1.4, stagger: 0.12 }, 0)
        .from('.ab-hero-img', { scale: 1.3, duration: 2, ease: 'power3.out' }, 0)
        .from('.ab-hero .ab-ln > span', { yPercent: 115, skewY: 7, duration: 1.2, stagger: 0.12, ease: 'power4.out' }, 0.5)
        .from('.ab-hero-fade', { autoAlpha: 0, y: 20, duration: 0.9, stagger: 0.1, ease: 'power3.out' }, 1.1);

      // hero images move at different speeds; the badge turns with the scroll
      const heroScrub = { trigger: '.ab-hero', start: 'top top', end: 'bottom top', scrub: true };
      gsap.to('.ab-par-a', { yPercent: -10, ease: 'none', scrollTrigger: heroScrub });
      gsap.to('.ab-par-b', { yPercent: 18, ease: 'none', scrollTrigger: heroScrub });
      gsap.to('.ab-badge', { rotation: 220, ease: 'none', scrollTrigger: heroScrub });

      // paragraphs come into focus
      gsap.utils.toArray('[data-ab]').forEach((el) => {
        gsap.from(el, { autoAlpha: 0, y: 22, filter: 'blur(10px)', duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
      });

      // marquee runs on its own; scroll speed pushes it and can reverse it
      const track = marqueeRef.current;
      if (track) {
        const loop = gsap.to(track, { xPercent: -50, duration: 38, ease: 'none', repeat: -1 });
        ScrollTrigger.create({
          start: 0, end: 'max',
          onUpdate: (s) => {
            loop.timeScale(s.direction * (1 + Math.min(Math.abs(s.getVelocity()) / 250, 7)));
            gsap.to(loop, { timeScale: s.direction, duration: 0.9, overwrite: true, delay: 0.1 });
          },
        });
      }

      // about us: giant year slides sideways with the scroll, portrait opens sideways
      gsap.fromTo('.ab-year', { xPercent: 12 }, { xPercent: -22, ease: 'none', scrollTrigger: { trigger: '.ab-about', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });
      gsap.from('.ab-portrait', { clipPath: 'inset(0% 100% 0% 0%)', duration: 1.5, ease: 'power4.inOut', scrollTrigger: { trigger: '.ab-portrait', start: 'top 82%', once: true } });
      gsap.fromTo('.ab-portrait img', { xPercent: -8, scale: 1.2 }, { xPercent: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '.ab-portrait', start: 'top bottom', end: 'bottom top', scrub: 0.6 } });

      // why: the dark band rises in with rounded corners that straighten out
      gsap.fromTo('.ab-why', { borderTopLeftRadius: '12vw', borderTopRightRadius: '12vw' }, { borderTopLeftRadius: '0vw', borderTopRightRadius: '0vw', ease: 'none', scrollTrigger: { trigger: '.ab-why', start: 'top 95%', end: 'top 35%', scrub: true } });

      // accordion: hover / focus / click opens a panel (desktop); stacked and open on small screens
      mm.add('(min-width: 1024px)', () => {
        const panels = gsap.utils.toArray('.ab-panel', panelsRef.current);
        const open = (idx) => panels.forEach((p, i) => {
          const on = i === idx;
          gsap.to(p, { flexGrow: on ? 6 : 1, duration: 1, ease: 'power4.inOut', overwrite: 'auto' });
          gsap.to(p.querySelector('.ab-pbody'), { autoAlpha: on ? 1 : 0, y: on ? 0 : 30, duration: on ? 0.8 : 0.3, delay: on ? 0.35 : 0, overwrite: 'auto' });
          gsap.to(p.querySelector('.ab-pvert'), { autoAlpha: on ? 0 : 1, duration: 0.4, overwrite: 'auto' });
          gsap.to(p.querySelector('.ab-pimg'), { scale: on ? 1 : 1.2, opacity: on ? 0.55 : 0.25, duration: 1.2, ease: 'power3.out', overwrite: 'auto' });
        });
        gsap.set(panels.map((p) => p.querySelector('.ab-pbody')), { autoAlpha: 0 });
        open(0);
        const offs = panels.map((p, i) => {
          const h = () => open(i);
          p.addEventListener('mouseenter', h); p.addEventListener('focus', h); p.addEventListener('click', h);
          return () => { p.removeEventListener('mouseenter', h); p.removeEventListener('focus', h); p.removeEventListener('click', h); };
        });
        return () => offs.forEach((f) => f());
      });

      // disciplines: preview image follows the cursor over each giant word
      mm.add('(hover: hover) and (min-width: 1024px)', () => {
        const peek = peekRef.current;
        if (!peek) return undefined;
        const mx = gsap.quickTo(peek, 'x', { duration: 0.6, ease: 'power3' });
        const my = gsap.quickTo(peek, 'y', { duration: 0.6, ease: 'power3' });
        const move = (e) => { mx(e.clientX + 30); my(e.clientY - 130); };
        const imgs = peek.querySelectorAll('img');
        const enter = (i) => { gsap.to(peek, { autoAlpha: 1, scale: 1, duration: 0.5, ease: 'back.out(1.6)' }); imgs.forEach((im, k) => gsap.to(im, { autoAlpha: k === i ? 1 : 0, duration: 0.3 })); };
        const leave = () => gsap.to(peek, { autoAlpha: 0, scale: 0.8, duration: 0.3 });
        gsap.set(peek, { autoAlpha: 0, scale: 0.8 });
        const offs = gsap.utils.toArray('.ab-drow').map((r, i) => {
          const e = () => enter(i);
          r.addEventListener('mouseenter', e); r.addEventListener('mouseleave', leave); r.addEventListener('mousemove', move);
          return () => { r.removeEventListener('mouseenter', e); r.removeEventListener('mouseleave', leave); r.removeEventListener('mousemove', move); };
        });
        return () => offs.forEach((f) => f());
      });

      // discipline rules draw in
      gsap.utils.toArray('.ab-rule').forEach((r) => {
        gsap.from(r, { scaleX: 0, transformOrigin: 'left', duration: 1.4, ease: 'power4.inOut', scrollTrigger: { trigger: r, start: 'top 92%', once: true } });
      });
    }, root);

    document.fonts?.ready?.then(() => ScrollTrigger.refresh());
    return () => { mm.revert(); ctx.revert(); };
  }, []);

  /* ---------- smooth wheel scrolling ---------- */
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
    const wheel = (e) => {
      if (e.ctrlKey || e.defaultPrevented || e.target.closest?.('[role="dialog"]')) return;
      e.preventDefault();
      const u = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
      target = Math.max(0, Math.min(max(), target + e.deltaY * u));
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const sync = () => { if (Math.abs(window.scrollY - cur) > 3) target = cur = window.scrollY; };
    window.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('scroll', sync, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('wheel', wheel); window.removeEventListener('scroll', sync); };
  }, []);

  const tags = ['Residential', 'Commercial', 'Since 1998', 'Thoothukudi'];

  return (
    <div ref={root} className="ab overflow-x-clip">
      <style>{STYLES}</style>

      {/* ───────── 1. Hero: asymmetric, overlapping images, turning badge ───────── */}
      <header className="ab-hero shell pb-24 pt-[clamp(120px,18vh,190px)]">
        <div className="grid gap-12 lg:grid-cols-12">
          <div className="flex flex-col justify-between lg:col-span-7">
            <h1 className="font-[var(--serif)] text-[clamp(3.4rem,9.5vw,10rem)] leading-[0.92] tracking-[-0.04em]">
              <Ln>Built with</Ln>
              <Ln>care, since</Ln>
              <Ln><span className="ab-outline">1998.</span></Ln>
            </h1>
            <div className="mt-14 max-w-lg">
              <p className="ab-hero-fade text-lg leading-relaxed">
                Morais Constructions is established in 1998 in Thoothukudi and has grown into a trusted name in providing construction services including residential and commercial projects.
              </p>
              <div className="ab-hero-fade mt-8 flex flex-wrap gap-2">
                {tags.map((t) => <span key={t} className="rounded-full border border-current/30 px-4 py-1.5 text-xs">{t}</span>)}
              </div>
            </div>
          </div>

          <div className="relative lg:col-span-5">
            <div className="ab-par-a relative">
              <div className="relative aspect-[4/5] overflow-hidden rounded-[4px] bg-black/10">
                <img src={photo(13, media.hero.src)} alt="Morais Constructions project" fetchPriority="high" decoding="async" className="ab-hero-img h-full w-full object-cover" />
                <span className="ab-curtain absolute inset-0 origin-top bg-white" />
                <span className="ab-curtain absolute inset-0 origin-top bg-[var(--ac)]" />
              </div>
            </div>
            <div className="ab-par-b absolute -bottom-10 -left-6 hidden w-[46%] sm:block lg:-left-16">
              <div className="aspect-square overflow-hidden rounded-[4px] border-[6px] border-white bg-black/10">
                <img src={photo(3, media.hero.src)} alt="" loading="lazy" className="h-full w-full object-cover" />
              </div>
            </div>
            <svg className="ab-badge absolute -right-4 -top-10 h-32 w-32 sm:-right-8 sm:h-36 sm:w-36" viewBox="0 0 120 120" aria-hidden="true">
              <defs><path id="ab-circ" d="M60 60m-46 0a46 46 0 1 1 92 0a46 46 0 1 1-92 0" /></defs>
              <circle cx="60" cy="60" r="58" fill="var(--ac)" />
              <text fill="#fff" fontSize="9.5" letterSpacing="3.2"><textPath href="#ab-circ">MORAIS CONSTRUCTIONS · THOOTHUKUDI · 1998 · </textPath></text>
            </svg>
          </div>
        </div>
      </header>

      {/* ───────── 2. Marquee reacts to scroll speed ───────── */}
      <div className="overflow-hidden border-y border-current/20 py-6" aria-hidden="true">
        <div ref={marqueeRef} className="flex w-max whitespace-nowrap">
          {[0, 1].map((g) => (
            <div key={g} className="flex shrink-0 items-center gap-10 pr-10">
              {[...tags, ...tags].map((t, i) => (
                <span key={`${g}-${i}`} className="flex items-center gap-10">
                  <span className={`font-[var(--serif)] text-[clamp(2.4rem,6vw,5.5rem)] leading-none ${i % 2 ? 'ab-outline' : ''}`}>{t}</span>
                  <span className="h-3 w-3 rounded-full bg-[var(--ac)]" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ───────── 3. About us ───────── */}
      <section className="ab-about relative overflow-hidden py-28 lg:py-40">
        <div className="ab-year ab-outline pointer-events-none absolute left-0 top-10 select-none whitespace-nowrap font-[var(--serif)] text-[clamp(14rem,34vw,34rem)] leading-none tracking-[-0.05em] opacity-20" aria-hidden="true">
          1998 · 1998 · 1998
        </div>

        <div className="shell relative grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <div className="ab-portrait aspect-[4/5] overflow-hidden rounded-[4px] bg-black/10">
              <img src={photo(10, '/images/about.jpg')} alt="Rajesh Morais, owner and contractor" loading="lazy" className="h-full w-full object-cover" />
            </div>
            <div className="mt-4 flex items-baseline justify-between border-b border-current/25 pb-3 text-sm">
              <span className="font-medium">Rajesh Morais</span>
              <span className="opacity-70">Owner &amp; contractor</span>
            </div>
          </div>

          <div className="flex flex-col justify-center lg:col-span-6 lg:col-start-7">
            <h2 data-ab className="font-[var(--serif)] text-[clamp(2.6rem,5.5vw,5.5rem)] leading-[0.98] tracking-[-0.03em]">About us</h2>
            <p data-ab className="mt-8 font-[var(--serif)] text-[clamp(1.5rem,2.4vw,2.2rem)] leading-[1.25]">
              I am Rajesh Morais, the proud owner and contractor of Morais Constructions, established in 1998 and located in Thoothukudi.
            </p>
            <p data-ab className="mt-6 max-w-xl text-base leading-relaxed opacity-80">
              Over the years, we have built a solid reputation for delivering high-quality residential and commercial construction projects with a commitment to excellence, safety, and client satisfaction.
            </p>
          </div>
        </div>
      </section>

      {/* ───────── 4. Why choose us: accordion panels on a dark band ───────── */}
      <section className="ab-why bg-[#101436] py-24 text-[#ECEAE2] lg:py-36">
        <div className="shell">
          <div className="mb-14 grid gap-8 lg:grid-cols-12 lg:items-end">
            <h2 data-ab className="font-[var(--serif)] text-[clamp(3rem,8vw,8rem)] leading-[0.9] tracking-[-0.04em] lg:col-span-6">Why choose us?</h2>
            <p data-ab className="max-w-md text-base leading-relaxed opacity-80 lg:col-span-5 lg:col-start-8">
              Choosing Morais Constructions means partnering with a company committed to quality, reliability, and customer satisfaction, with over two decades of experience since our establishment in 1998.
            </p>
          </div>

          <div ref={panelsRef} className="flex flex-col gap-3 lg:h-[min(72vh,640px)] lg:flex-row">
            {reasons.map((r, i) => (
              <article key={r.title} tabIndex={0} className="ab-panel flex min-h-[260px] flex-1 flex-col justify-between rounded-[4px] border border-white/20 p-6 lg:min-h-0 lg:basis-0">
                <img src={r.image} alt="" loading="lazy" className="ab-pimg absolute inset-0 h-full w-full object-cover opacity-40" />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#101436] via-[#101436]/40 to-transparent" />
                <span className="relative text-sm opacity-70">{String(i + 1).padStart(2, '0')}</span>
                <span className="ab-pvert relative font-[var(--serif)] text-3xl max-lg:hidden">{r.title}</span>
                <div className="ab-pbody relative">
                  <h3 className="font-[var(--serif)] text-[clamp(2rem,3.4vw,3.4rem)] leading-none">{r.title}</h3>
                  <p className="mt-4 max-w-sm text-sm leading-relaxed opacity-85">{r.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── 5. Disciplines: giant words, preview follows the cursor ───────── */}
      <section className="shell py-28 lg:py-40">
        <h2 data-ab className="mb-14 max-w-xl font-[var(--serif)] text-[clamp(1.6rem,2.6vw,2.4rem)] leading-tight">
          Two disciplines, one team, from the first idea to the finished building.
        </h2>

        {disciplines.map((d, i) => (
          <article key={d.title} className="ab-drow relative">
            <span className="ab-rule absolute inset-x-0 top-0 h-px bg-current opacity-30" />
            <div className="grid gap-8 py-10 lg:grid-cols-12 lg:items-center lg:py-14">
              <h3 className="ab-dword font-[var(--serif)] text-[clamp(3.4rem,11vw,11.5rem)] leading-[0.9] tracking-[-0.04em] lg:col-span-8">{d.title}</h3>
              <div className="lg:col-span-4">
                <p className="text-sm leading-relaxed opacity-80">{d.text}</p>
                <ul className="mt-5 grid gap-1.5 text-xs">
                  {d.points.map((p) => <li key={p} className="flex gap-3"><span className="opacity-50">+</span>{p}</li>)}
                </ul>
                <div className="mt-6">
                  <MagneticButton>
                    <Link to={d.to} className="rollhost inline-flex items-center gap-4 rounded-full border border-current px-6 py-3 text-xs font-medium">
                      <Roll>{d.cta}</Roll><span aria-hidden="true">↗</span>
                    </Link>
                  </MagneticButton>
                </div>
              </div>
              <div className="aspect-[16/9] overflow-hidden rounded-[4px] bg-black/10 lg:hidden">
                <img src={d.image} alt={d.title} loading="lazy" className="h-full w-full object-cover" />
              </div>
            </div>
            {i === disciplines.length - 1 && <span className="ab-rule absolute inset-x-0 bottom-0 h-px bg-current opacity-30" />}
          </article>
        ))}
      </section>

      {/* cursor preview for the discipline words (hover devices, desktop) */}
      <div ref={peekRef} className="pointer-events-none fixed left-0 top-0 z-50 hidden h-[260px] w-[200px] overflow-hidden rounded-[4px] bg-black/10 shadow-2xl lg:block" aria-hidden="true">
        {disciplines.map((d) => <img key={d.title} src={d.image} alt="" className="absolute inset-0 h-full w-full object-cover" />)}
      </div>

      {/* ───────── 6. Journey timeline (unchanged) + CTA ───────── */}
      <JourneyTimeline />

      <Cta
        title="Let’s shape something enduring."
        text="Whether you have a plot, a concept sketch, or a turnkey build in mind, our architects and builders are ready to talk."
      />
    </div>
  );
}