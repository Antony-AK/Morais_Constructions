import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import { Cta } from './parts';
import { media } from '../data/media';
import { api } from '../lib/api';

const SMOOTH_SCROLL = true;
const AUTOPLAY = 6; // seconds each service stays open

const services = [
  { title: 'Concept design', text: 'We start with the site, the climate and your daily routine, then explore massing, light and views until one idea is clearly right.' },
  { title: 'Planning & approvals', text: 'Drawings, statutory packages and coordination with consultants, prepared so approvals move without surprises.' },
  { title: 'Interior architecture', text: 'Rooms, joinery, materials and lighting designed with the building, so inside and outside feel like one thing.' },
  { title: '3D visualisation', text: 'Walk-throughs and renders let you see and adjust the home long before the first brick is laid.' },
];

const steps = [
  { title: 'Brief', text: 'We listen, visit the site and agree what the home must do.' },
  { title: 'Concept', text: 'Sketches, models and options narrow to a single direction.' },
  { title: 'Develop', text: 'Plans, sections and materials are refined and priced with the builders.' },
  { title: 'Resolve', text: 'Every junction is drawn so the build matches the design.' },
];

/* one small line drawing per service (all strokes are drawn on when a tab opens) */
const drawings = [
  <g key="c"><path className="dr" d="M20 250H380" /><path className="dr" d="M110 250V135H230V250" /><path className="dr" d="M90 135H250" /><circle className="dr" cx="320" cy="72" r="26" /><path className="dr" d="M320 32V16M356 72H372M284 72H268M346 46l11-11M294 46l-11-11" /><path className="dr" d="M300 94L230 170" /></g>,
  <g key="p"><path className="dr" d="M60 40H340V260H60Z" /><path className="dr" d="M60 150H200V40M200 150V260M270 150H340" /><path className="dr" d="M120 150a24 24 0 0 0 24-24M200 215a26 26 0 0 1 26 26" /><path className="dr" d="M60 20H340M60 14V26M340 14V26" /></g>,
  <g key="i"><path className="dr" d="M30 255H370M30 70H370" /><path className="dr" d="M250 70V140H330V70" /><path className="dr" d="M70 255V200H210V255M70 200V175H210V200" /><path className="dr" d="M150 70V105" /><circle className="dr" cx="150" cy="120" r="15" /><path className="dr" d="M262 255V215H318V255" /></g>,
  <g key="d"><path className="dr" d="M200 36L322 104V216L200 284L78 216V104Z" /><path className="dr" d="M200 36V150M78 104L200 150L322 104M200 150V284" /><ellipse className="dr" cx="200" cy="160" rx="176" ry="46" /></g>,
];

const STYLES = `
.ar{--bg:#fff;--fg:#101436;--ac:var(--blue-1,#233B78);--ac2:var(--blue-2,#95C9F4);background:var(--bg);color:var(--fg)}
.roll{position:relative;display:inline-flex;overflow:hidden;line-height:1.25;vertical-align:bottom}
.roll-row{display:inline-flex}.roll-row.alt{position:absolute;left:0;top:100%}
.roll-c{display:inline-block;transition:transform .6s cubic-bezier(.76,0,.24,1)}
.rollhost:hover .roll-c,.rollhost:focus-visible .roll-c{transform:translateY(-100%)}
.ar-ln{display:block;overflow:hidden;padding:.05em 0 .14em}
.ar-ln>span{display:block;will-change:transform}
.ar-outline{color:transparent;-webkit-text-stroke:1.5px currentColor}
.dr,.dr2{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.ar-inl{display:inline-block;width:0;height:.86em;border-radius:999px;overflow:hidden;vertical-align:-.1em;margin:0 .1em;background:rgba(16,20,54,.1)}
.ar-inl img{width:100%;height:100%;object-fit:cover}
.ar-stack{display:grid}
.ar-pan{grid-area:1/1;opacity:0;visibility:hidden;transform:translateY(16px);transition:opacity .6s ease,transform .8s cubic-bezier(.16,1,.3,1),visibility 0s .6s}
.ar-pan.on{opacity:1;visibility:visible;transform:none;transition-delay:0s}
.ar-tab{transition:opacity .5s ease}
.ar-tabs:hover .ar-tab:not(.on){opacity:.4}
.ar-stepitem{opacity:.35;transition:opacity .6s ease}
.ar-stepitem.lit{opacity:1}
@media(max-width:1023px){.ar-stepitem{opacity:1}}
.ar-wk img{transition:transform 1.4s cubic-bezier(.16,1,.3,1)}
.ar-wk:hover img{transform:scale(1.06)}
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
const Ln = ({ children }) => <span className="ar-ln"><span>{children}</span></span>;

const setDash = (el) => {
  const l = el.getTotalLength ? el.getTotalLength() : 300;
  gsap.set(el, { strokeDasharray: l, strokeDashoffset: l });
};

export default function Architecture() {
  useEffect(() => { document.title = 'Architecture — Morais Constructions'; }, []);

  const root = useRef(null), panRefs = useRef([]), barRefs = useRef([]), progTween = useRef(null), hoverPause = useRef(false);
  const [active, setActive] = useState(0);

  const [projects, setProjects] = useState([]);
  useEffect(() => {
    api.get('/api/public/projects').then((res) => setProjects(res.data.projects || [])).catch(() => {});
  }, []);

  const archProjects = projects.filter((p) => p.scope?.includes('Architecture'));
  const work = (archProjects.length ? archProjects : projects).slice(0, 2);
  const inlineA = media.pageArch?.src;
  const inlineB = media.pageBuild?.src || work[0]?.img?.src;

  /* ---------- page motion ---------- */
  useLayoutEffect(() => {
    const rm = reducedMotion();
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      if (rm) {
        gsap.set('.ar-inl', { width: '1.9em' });
        root.current.querySelectorAll('.ar-stepitem').forEach((el) => el.classList.add('lit'));
        return;
      }

      /* hero: lines rise, the arch opens upwards, construction lines draw around it */
      root.current.querySelectorAll('.dr3').forEach(setDash);
      gsap.timeline()
        .from('.ar-hero .ar-ln > span', { yPercent: 115, skewY: 7, duration: 1.2, stagger: 0.12, ease: 'power4.out' }, 0.1)
        .fromTo('.ar-arch', { clipPath: 'inset(100% 0% 0% 0%)' }, { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.6, ease: 'power4.inOut' }, 0.2)
        .from('.ar-arch img', { scale: 1.4, duration: 2, ease: 'power3.out' }, 0.2)
        .to('.dr3', { strokeDashoffset: 0, duration: 1.8, ease: 'power2.inOut', stagger: 0.12 }, 0.6)
        .from('.ar-hero-fade', { autoAlpha: 0, y: 20, duration: 0.9, stagger: 0.1, ease: 'power3.out' }, 1);
      gsap.to('.ar-arch img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: '.ar-hero', start: 'top top', end: 'bottom top', scrub: true } });

      /* statement: pill-shaped photographs open inside the sentence */
      gsap.to('.ar-inl', { width: '1.9em', ease: 'none', stagger: 0.4, scrollTrigger: { trigger: '.ar-statement', start: 'top 80%', end: 'top 30%', scrub: 0.6 } });
      gsap.from('.ar-st-fade', { autoAlpha: 0, y: 30, duration: 1, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.ar-st-fade', start: 'top 90%', once: true } });

      /* drafting table: the elevation is drawn as you scroll, one stage per step */
      mm.add('(min-width: 1024px)', () => {
        const groups = gsap.utils.toArray('.ar-grp');
        const items = gsap.utils.toArray('.ar-stepitem');
        if (!groups.length) return undefined;
        groups.forEach((g) => { g.querySelectorAll('.dr2').forEach(setDash); gsap.set(g.querySelectorAll('.ar-fadein'), { autoAlpha: 0 }); });
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: '.ar-draft', start: 'top top', end: `+=${groups.length * 85}%`, pin: true, scrub: 0.7, anticipatePin: 1, invalidateOnRefresh: true,
            onUpdate: (s) => items.forEach((it, i) => it.classList.toggle('lit', s.progress >= i / groups.length - 0.01)),
          },
        });
        groups.forEach((g, i) => {
          tl.to(g.querySelectorAll('.dr2'), { strokeDashoffset: 0, duration: 1, stagger: 0.08, ease: 'power1.inOut' }, i)
            .to(g.querySelectorAll('.ar-fadein'), { autoAlpha: 1, duration: 0.4 }, i + 0.6);
        });
        tl.to({}, { duration: 0.3 });
        return undefined;
      });
      mm.add('(max-width: 1023px)', () => {
        gsap.utils.toArray('.ar-grp').forEach((g, i) => {
          g.querySelectorAll('.dr2').forEach(setDash);
          gsap.to(g.querySelectorAll('.dr2'), { strokeDashoffset: 0, duration: 1.4, stagger: 0.08, ease: 'power2.inOut', scrollTrigger: { trigger: '.ar-draft-svg', start: `top ${85 - i * 6}%`, once: true } });
        });
        return undefined;
      });

      /* selected work */
      gsap.utils.toArray('.ar-wk-img').forEach((el) => {
        gsap.from(el, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, ease: 'power4.inOut', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      });
      gsap.utils.toArray('.ar-wk').forEach((el, i) => {
        gsap.fromTo(el.querySelector('img'), { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
        gsap.from(el.querySelectorAll('.ar-wk-text > *'), { autoAlpha: 0, y: 24, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 75%', once: true }, delay: i * 0.05 });
      });
    }, root);

    ScrollTrigger.sort();
    document.fonts?.ready?.then(() => ScrollTrigger.refresh());
    return () => { mm.revert(); ctx.revert(); };
  }, []);

  /* ---------- services: the open tab's drawing is drawn on ---------- */
  useEffect(() => {
    const pan = panRefs.current[active];
    if (!pan) return undefined;
    const paths = pan.querySelectorAll('.dr');
    if (reducedMotion()) { gsap.set(paths, { strokeDasharray: 'none', strokeDashoffset: 0 }); return undefined; }
    paths.forEach(setDash);
    const tw = gsap.to(paths, { strokeDashoffset: 0, duration: 1.1, ease: 'power2.inOut', stagger: 0.09 });
    return () => tw.kill();
  }, [active]);

  /* ---------- services: autoplay with a progress line (pauses while hovered / focused) ---------- */
  useEffect(() => {
    if (reducedMotion()) return undefined;
    const bar = barRefs.current[active];
    if (!bar) return undefined;
    gsap.set(barRefs.current, { scaleX: 0 });
    const tw = gsap.fromTo(bar, { scaleX: 0 }, { scaleX: 1, duration: AUTOPLAY, ease: 'none', onComplete: () => setActive((a) => (a + 1) % services.length) });
    if (hoverPause.current) tw.pause();
    progTween.current = tw;
    return () => tw.kill();
  }, [active]);

  const pause = () => { hoverPause.current = true; progTween.current?.pause(); };
  const resume = () => { hoverPause.current = false; progTween.current?.resume(); };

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
      if (e.ctrlKey || e.defaultPrevented) return;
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

  return (
    <div ref={root} className="ar overflow-x-clip">
      <style>{STYLES}</style>

      {/* ───────── 1. Hero: arch-shaped photograph with construction lines ───────── */}
      <header className="ar-hero shell pb-24 pt-[clamp(120px,18vh,190px)]">
        <div className="grid gap-14 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <p className="ar-hero-fade text-sm opacity-70">Architecture</p>
            <h1 className="mt-5 font-[var(--serif)] text-[clamp(3.4rem,9.4vw,10rem)] leading-[0.92] tracking-[-0.04em]">
              <Ln>Design that</Ln>
              <Ln><span className="ar-outline">listens first.</span></Ln>
            </h1>
            <p className="ar-hero-fade mt-10 max-w-lg text-lg leading-relaxed opacity-85">
              Our architecture studio designs homes around light, climate and the people who live in them, with the construction team in the room from day one.
            </p>
          </div>

          <div className="relative mx-auto w-full max-w-[460px] lg:col-span-5 lg:mx-0 lg:ml-auto">
            <svg className="pointer-events-none absolute -inset-5 z-10 h-[calc(100%+40px)] w-[calc(100%+40px)] text-[var(--ac)]" viewBox="0 0 400 540" preserveAspectRatio="none" aria-hidden="true">
              <path className="dr dr3" d="M12 200A188 188 0 0 1 388 200" />
              <path className="dr dr3" d="M0 524H400" />
              <path className="dr dr3" d="M396 20V524M390 20H402M390 524H402" />
              <path className="dr dr3" d="M0 20H388" strokeDasharray="4 6" />
            </svg>
            <div className="ar-arch relative aspect-[3/4] overflow-hidden rounded-t-[999px] bg-black/10">
              <img src={media.pageArch?.src} alt={media.pageArch?.alt || 'Architecture by Morais'} fetchPriority="high" className="h-full w-full object-cover" />
            </div>
          </div>
        </div>
      </header>

      {/* ───────── 2. Statement with photographs inside the sentence ───────── */}
      <section className="shell py-24 lg:py-36">
        <p className="ar-statement max-w-6xl font-[var(--serif)] text-[clamp(2.2rem,5.4vw,5.6rem)] leading-[1.12] tracking-[-0.03em]">
          Because our <span className="ar-inl"><img src={inlineA} alt="" /></span> builders sit beside our designers, every <span className="ar-inl"><img src={inlineB} alt="" /></span> drawing is made to be built.
        </p>
        <div className="mt-16 grid gap-8 border-t border-current/25 pt-8 lg:grid-cols-12">
          <p className="ar-st-fade max-w-md text-base leading-relaxed opacity-80 lg:col-span-5 lg:col-start-7">
            Most homes lose something between the drawing and the site. By keeping both disciplines under one roof, we test details early, price honestly and protect the idea through construction.
          </p>
          <div className="ar-st-fade lg:col-span-3">
            <Link to="/construction" className="rollhost inline-flex items-center gap-4 rounded-full border border-current px-6 py-3 text-xs font-medium">
              <Roll>Meet our builders</Roll><span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ───────── 3. What we design: tabs that draw themselves ───────── */}
      <section className="shell pb-28 lg:pb-40" aria-labelledby="ar-design-h" onMouseEnter={pause} onMouseLeave={resume} onFocus={pause} onBlur={resume}>
        <div className="mb-14 flex flex-wrap items-end justify-between gap-6 border-t border-current/25 pt-6">
          <h2 id="ar-design-h" className="font-[var(--serif)] text-[clamp(2.4rem,5.5vw,5.5rem)] leading-[0.95] tracking-[-0.03em]">Four parts of one process.</h2>
          <span className="text-sm opacity-60">What we design</span>
        </div>

        <div className="grid gap-12 lg:grid-cols-12">
          <div className="ar-tabs lg:col-span-5" role="tablist" aria-label="What we design">
            {services.map((s, i) => (
              <button
                key={s.title} type="button" role="tab" id={`ar-tab-${i}`} aria-selected={active === i} aria-controls={`ar-pan-${i}`}
                onClick={() => setActive(i)}
                className={`ar-tab relative block w-full border-t border-current/25 py-6 text-left ${active === i ? 'on' : ''}`}
              >
                <span className="flex items-baseline gap-5">
                  <span className="text-sm tabular-nums opacity-60">{String(i + 1).padStart(2, '0')}</span>
                  <span className="font-[var(--serif)] text-[clamp(1.8rem,3.2vw,3rem)] leading-none">{s.title}</span>
                </span>
                <span className="absolute inset-x-0 top-0 h-px bg-[var(--ac)] opacity-0" aria-hidden="true" />
                <span ref={(el) => { barRefs.current[i] = el; }} className="absolute inset-x-0 top-0 h-[2px] origin-left scale-x-0 bg-[var(--ac)]" aria-hidden="true" />
              </button>
            ))}
            <span className="block border-t border-current/25" />
          </div>

          <div className="ar-stack lg:col-span-7">
            {services.map((s, i) => (
              <div key={s.title} ref={(el) => { panRefs.current[i] = el; }} id={`ar-pan-${i}`} role="tabpanel" aria-labelledby={`ar-tab-${i}`} className={`ar-pan ${active === i ? 'on' : ''}`}>
                <div className="rounded-[4px] border border-current/20 p-6 sm:p-10">
                  <svg viewBox="0 0 400 300" className="h-auto w-full text-[var(--ac)]" role="img" aria-label={`${s.title} drawing`}>{drawings[i]}</svg>
                </div>
                <p className="mt-8 max-w-xl text-lg leading-relaxed opacity-85">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ───────── 4. Drafting table: the elevation is drawn while you scroll ───────── */}
      <section
        className="ar-draft relative flex flex-col justify-center bg-[var(--ac)] py-20 text-white lg:h-screen lg:py-0"
        style={{ backgroundImage: 'linear-gradient(rgba(255,255,255,.08) 1px,transparent 1px),linear-gradient(90deg,rgba(255,255,255,.08) 1px,transparent 1px)', backgroundSize: '64px 64px' }}
      >
        <div className="shell grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="text-sm opacity-70">How it works</p>
            <h2 className="mt-3 font-[var(--serif)] text-[clamp(2.4rem,5vw,5rem)] leading-[0.98] tracking-[-0.03em]">From brief to resolved drawings.</h2>
            <ol className="mt-10 grid gap-5">
              {steps.map((s, i) => (
                <li key={s.title} className={`ar-stepitem flex gap-5 border-t border-white/30 pt-4 ${i === 0 ? 'lit' : ''}`}>
                  <span className="text-sm tabular-nums opacity-70">{String(i + 1).padStart(2, '0')}</span>
                  <span>
                    <span className="block font-[var(--serif)] text-2xl leading-none">{s.title}</span>
                    <span className="mt-2 block max-w-sm text-sm leading-relaxed opacity-85">{s.text}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="lg:col-span-7">
            <svg className="ar-draft-svg h-auto w-full text-white" viewBox="0 0 640 400" role="img" aria-label="Elevation drawing built up in four stages">
              <g className="ar-grp">
                <path className="dr2" d="M20 340H620" />
                <path className="dr2" d="M40 340l-10 10M90 340l-10 10M140 340l-10 10M190 340l-10 10M240 340l-10 10M290 340l-10 10M340 340l-10 10M390 340l-10 10M440 340l-10 10M490 340l-10 10M540 340l-10 10M590 340l-10 10" />
                <circle className="dr2" cx="540" cy="80" r="30" />
                <path className="dr2" d="M540 34V18M586 80H602M494 80H478M573 47l11-11M507 47l-11-11" />
                <path className="dr2" d="M70 96L82 136L70 126L58 136Z" />
                <text className="ar-fadein" x="64" y="82" fill="currentColor" fontSize="12" textAnchor="middle">N</text>
              </g>
              <g className="ar-grp">
                <path className="dr2" d="M140 340V210H300V340" />
                <path className="dr2" d="M300 340V150H470V340" />
                <path className="dr2" d="M120 210H320M280 150H490" />
              </g>
              <g className="ar-grp">
                <path className="dr2" d="M170 240H210V290H170ZM230 240H270V290H230Z" />
                <path className="dr2" d="M330 190H370V250H330ZM400 190H440V250H400Z" />
                <path className="dr2" d="M335 340V285H385V340" />
                <path className="dr2" d="M310 165H470M140 222H300" />
              </g>
              <g className="ar-grp">
                <path className="dr2" d="M140 374H470M140 368V380M470 368V380" />
                <path className="dr2" d="M512 340V150M506 340H518M506 150H518" />
                <circle className="dr2" cx="405" cy="218" r="26" />
                <path className="dr2" d="M424 200L540 112H620" />
                <text className="ar-fadein" x="305" y="366" fill="currentColor" fontSize="12" textAnchor="middle">12 400</text>
                <text className="ar-fadein" x="580" y="104" fill="currentColor" fontSize="12" textAnchor="middle">1:5 detail</text>
              </g>
            </svg>
          </div>
        </div>
      </section>

      {/* ───────── 5. Recent architecture ───────── */}
      <section className="shell py-28 lg:py-40">
        <div className="mb-16 flex flex-wrap items-end justify-between gap-6 border-t border-current/25 pt-6">
          <h2 className="font-[var(--serif)] text-[clamp(2.4rem,5.5vw,5.5rem)] leading-[0.95] tracking-[-0.03em]">Recent architecture.</h2>
          <Link to="/projects" className="rollhost text-sm underline underline-offset-4"><Roll>All projects</Roll></Link>
        </div>

        <div className="grid gap-x-12 gap-y-20 md:grid-cols-2">
          {work.map((p, i) => (
            <Link key={p.slug} to={`/projects/${p.slug}`} data-cursor="View" className={`ar-wk group block ${i === 1 ? 'md:mt-32' : ''}`}>
              <div className="ar-wk-img aspect-[4/5] overflow-hidden rounded-[4px] bg-black/10">
                <img src={p.img.src} alt={p.img.alt} loading="lazy" className="h-[112%] w-full object-cover" />
              </div>
              <div className="ar-wk-text mt-5 flex items-baseline justify-between gap-6 border-b border-current/25 pb-4">
                <h3 className="font-[var(--serif)] text-[clamp(1.8rem,3vw,3rem)] leading-none transition-transform duration-700 group-hover:translate-x-3">{p.name}</h3>
                <span className="shrink-0 text-xs opacity-60">{p.location}, {p.year}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <Cta />
    </div>
  );
}