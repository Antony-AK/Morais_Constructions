import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import { Cta } from './parts';
import { media } from '../data/media';
import { api } from '../lib/api';

const SMOOTH_SCROLL = true;
const FLOORS = 6;

const services = [
  { title: 'Structure & shell', text: 'Foundations, frame and envelope built to the drawings, with engineered detail and checked tolerances.' },
  { title: 'Finishes & joinery', text: 'Stone, timber, plaster and glazing installed by craftspeople we have worked with for years.' },
  { title: 'Site management', text: 'Clear programmes, weekly reporting and one point of contact, so you always know where the build stands.' },
  { title: 'Quality & handover', text: 'Stage-by-stage inspections, a detailed snag process and aftercare once you move in.' },
];

const steps = [
  { title: 'Mobilise', text: 'Programme, budget and site logistics agreed before work starts.' },
  { title: 'Foundations & frame', text: 'The structure rises, inspected at every pour and every floor.' },
  { title: 'Envelope & systems', text: 'Roof, glazing, services and waterproofing close the building in.' },
  { title: 'Finish & handover', text: 'Finishes, snagging and a calm, complete handover.' },
];

/* a small drawing for each service card */
const art = [
  <g key="s"><path className="dr" d="M20 260H380" /><path className="dr" d="M60 260V110M160 260V110M260 260V110M360 260V110" /><path className="dr" d="M60 110H360M60 185H360" /><path className="dr" d="M60 185L160 110M160 185L260 110M260 185L360 110" /></g>,
  <g key="f"><path className="dr" d="M60 40H340V260H60Z" /><path className="dr" d="M60 100H340M60 160H340M60 220H340" /><path className="dr" d="M130 40V100M220 100V160M290 160V220M170 220V260" /><path className="dr" d="M100 70H120M240 130H260" /></g>,
  <g key="m"><path className="dr" d="M30 60H210V84H30Z" /><path className="dr" d="M110 110H290V134H110Z" /><path className="dr" d="M190 160H370V184H190Z" /><path className="dr" d="M260 210H370V234H260Z" /><path className="dr" d="M30 40V260M30 260H380" /><path className="dr" d="M300 50V84M300 50H326L316 62L326 74H300" /></g>,
  <g key="q"><path className="dr" d="M70 50H250V250H70Z" /><path className="dr" d="M100 100l14 14 26-30M100 160l14 14 26-30M100 220l14 14 26-30" /><path className="dr" d="M165 104H225M165 164H225M165 224H205" /><circle className="dr" cx="310" cy="150" r="34" /><path className="dr" d="M344 150H380M368 150V174M356 150V166" /></g>,
];

const cardTheme = [
  'bg-white text-[#101436] border border-[#101436]/20',
  'bg-[var(--ac)] text-white',
  'bg-[var(--ac2)] text-[#101436]',
  'bg-[#101436] text-[#ECEAE2]',
];

const STYLES = `
.cn{--bg:#fff;--fg:#101436;--ac:var(--blue-1,#233B78);--ac2:var(--blue-2,#95C9F4);background:var(--bg);color:var(--fg)}
.roll{position:relative;display:inline-flex;overflow:hidden;line-height:1.25;vertical-align:bottom}
.roll-row{display:inline-flex}.roll-row.alt{position:absolute;left:0;top:100%}
.roll-c{display:inline-block;transition:transform .6s cubic-bezier(.76,0,.24,1)}
.rollhost:hover .roll-c,.rollhost:focus-visible .roll-c{transform:translateY(-100%)}
.cn-ln{display:block;overflow:hidden;padding:.05em 0 .14em}
.cn-ln>span{display:block;will-change:transform}
.cn-outline{color:transparent;-webkit-text-stroke:1.5px currentColor}
.dr{fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round;vector-effect:non-scaling-stroke}
.cn-mark{background:linear-gradient(var(--ac2),var(--ac2)) no-repeat 0 88%/0% .42em;padding:0 .08em}
.cn-step{transition:opacity .6s ease}
@media(min-width:1024px){.cn-step{opacity:.25}.cn-step.on{opacity:1}}
.cn-wk img{transition:transform 1.4s cubic-bezier(.16,1,.3,1)}
.cn-wk:hover img{transform:scale(1.06)}
.cn-sheet{transform:translateY(101%);transition:transform .8s cubic-bezier(.16,1,.3,1)}
.cn-wk:hover .cn-sheet,.cn-wk:focus-visible .cn-sheet{transform:none}
@media(hover:none){.cn-sheet{transform:none}}
.cn-hatch{background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.25) 0 2px,transparent 2px 9px)}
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
const Ln = ({ children }) => <span className="cn-ln"><span>{children}</span></span>;

const setDash = (el) => {
  const l = el.getTotalLength ? el.getTotalLength() : 300;
  gsap.set(el, { strokeDasharray: l, strokeDashoffset: l });
};

export default function Construction() {
  useEffect(() => { document.title = 'Construction — Morais Constructions'; }, []);

  const [projects, setProjects] = useState([]);
  useEffect(() => {
    api.get('/api/public/projects').then((res) => setProjects(res.data.projects || [])).catch(() => {});
  }, []);

  const root = useRef(null), heroRef = useRef(null);
  const built = projects.filter((p) => p.scope?.includes('Construction')).slice(0, 2);
  const work = built.length ? built : projects.slice(0, 2);
  const heroSrc = media.pageBuild?.src;

  useLayoutEffect(() => {
    const rm = reducedMotion();
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      if (rm) {
        root.current.querySelectorAll('.cn-mark').forEach((m) => { m.style.backgroundSize = '100% .42em'; });
        root.current.querySelectorAll('.cn-step').forEach((s) => s.classList.add('on'));
        return;
      }

      /* hero: title rises, then the photograph is "built" floor by floor, bottom first */
      gsap.timeline()
        .from('.cn-hero .cn-ln > span', { yPercent: 115, skewY: 7, duration: 1.2, stagger: 0.12, ease: 'power4.out' }, 0.1)
        .from('.cn-floor', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1, ease: 'power3.inOut', stagger: { each: 0.14, from: 'end' } }, 0.5)
        .from('.cn-hero-fade', { autoAlpha: 0, y: 20, duration: 0.9, stagger: 0.1, ease: 'power3.out' }, 1);

      /* hero: every floor slides a different amount with the mouse, like slabs on rails */
      mm.add('(hover: hover) and (min-width: 1024px)', () => {
        const box = heroRef.current;
        const imgs = gsap.utils.toArray('.cn-floor img');
        const setters = imgs.map((im) => gsap.quickTo(im, 'x', { duration: 0.7, ease: 'power3' }));
        const move = (e) => {
          const r = box.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          setters.forEach((s, i) => s(nx * (i - (imgs.length - 1) / 2) * 26));
        };
        const leave = () => setters.forEach((s) => s(0));
        box.addEventListener('mousemove', move);
        box.addEventListener('mouseleave', leave);
        return () => { box.removeEventListener('mousemove', move); box.removeEventListener('mouseleave', leave); };
      });

      /* statement: a marker highlight is drawn behind the key phrases */
      gsap.to('.cn-mark', { backgroundSize: '100% .42em', ease: 'none', stagger: 0.5, scrollTrigger: { trigger: '.cn-statement', start: 'top 75%', end: 'top 25%', scrub: 0.6 } });
      gsap.from('.cn-st-fade', { autoAlpha: 0, y: 30, duration: 1, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.cn-st-fade', start: 'top 90%', once: true } });

      /* service cards pile up: each card draws its picture, and tucks back when the next arrives */
      const cards = gsap.utils.toArray('.cn-card');
      cards.forEach((card, i) => {
        card.querySelectorAll('.dr').forEach(setDash);
        gsap.to(card.querySelectorAll('.dr'), { strokeDashoffset: 0, duration: 1.4, ease: 'power2.inOut', stagger: 0.08, scrollTrigger: { trigger: card, start: 'top 70%', once: true } });
        if (i > 0) {
          gsap.to(cards[i - 1], { scale: 0.93, filter: 'brightness(.82)', ease: 'none', scrollTrigger: { trigger: card, start: 'top 85%', end: 'top 20%', scrub: true } });
        }
      });

      /* rising building: a floor is built as each step comes into view (desktop) */
      mm.add('(min-width: 1024px)', () => {
        const floors = gsap.utils.toArray('.cn-fl');
        const items = gsap.utils.toArray('.cn-step');
        const count = document.querySelector('.cn-count');
        gsap.set(floors, { clipPath: 'inset(100% 0% 0% 0%)' });
        items.forEach((el, i) => {
          ScrollTrigger.create({
            trigger: el, start: 'top 62%', end: 'bottom 62%',
            onToggle: (self) => { if (self.isActive) { items.forEach((s, k) => s.classList.toggle('on', k === i)); if (count) count.textContent = String(i + 1).padStart(2, '0'); } },
          });
          ScrollTrigger.create({
            trigger: el, start: 'top 62%',
            onEnter: () => gsap.to(floors[i], { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'power4.inOut', overwrite: true }),
            onLeaveBack: () => gsap.to(floors[i], { clipPath: 'inset(100% 0% 0% 0%)', duration: 0.7, ease: 'power3.in', overwrite: true }),
          });
        });
        return undefined;
      });
      mm.add('(max-width: 1023px)', () => {
        gsap.utils.toArray('.cn-step').forEach((el) => {
          el.classList.add('on');
          gsap.from(el, { autoAlpha: 0, y: 30, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
        });
        return undefined;
      });

      /* recent builds */
      gsap.utils.toArray('.cn-wk-img').forEach((el) => {
        gsap.from(el, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.4, ease: 'power4.inOut', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      });
      gsap.utils.toArray('.cn-wk').forEach((el) => {
        gsap.fromTo(el.querySelector('img'), { yPercent: -6 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true } });
      });
    }, root);

    ScrollTrigger.sort();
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
    <div ref={root} className="cn overflow-x-clip">
      <style>{STYLES}</style>

      {/* ───────── 1. Hero: the photograph is built floor by floor ───────── */}
      <header className="cn-hero shell pb-24 pt-[clamp(120px,18vh,190px)]">
        <p className="cn-hero-fade text-sm opacity-70">Construction</p>
        <h1 className="mt-5 font-[var(--serif)] text-[clamp(3.4rem,11vw,11.5rem)] leading-[0.92] tracking-[-0.04em]">
          <Ln>Built the way</Ln>
          <Ln><span className="cn-outline">it was drawn.</span></Ln>
        </h1>

        <div className="mt-12 grid gap-8 lg:grid-cols-12 lg:items-end">
          <p className="cn-hero-fade max-w-lg text-lg leading-relaxed opacity-85 lg:col-span-6">
            Our construction team builds what our architects design, with transparent budgets, honest programmes and quality checked at every stage.
          </p>
          <div className="cn-hero-fade lg:col-span-4 lg:col-start-9">
            <Link to="/" className="rollhost inline-flex items-center gap-4 rounded-full border border-current px-6 py-3 text-xs font-medium">
              <Roll>See the structure explorer</Roll><span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>

        <div ref={heroRef} className="relative mt-14 h-[clamp(360px,68vh,720px)] overflow-hidden rounded-[4px] bg-black/10">
          {Array.from({ length: FLOORS }, (_, i) => (
            <div key={i} className="cn-floor absolute inset-x-0 overflow-hidden" style={{ height: `${100 / FLOORS}%`, top: `${(100 / FLOORS) * i}%` }}>
              <img
                src={heroSrc} alt={i === 0 ? (media.pageBuild?.alt || 'Construction by Morais') : ''}
                className="absolute max-w-none object-cover" loading="eager"
                style={{ height: `${FLOORS * 100}%`, width: '112%', left: '-6%', top: `${-i * 100}%` }}
              />
              {i > 0 && <span className="pointer-events-none absolute inset-x-0 top-0 h-px bg-white/50" />}
            </div>
          ))}
        </div>
      </header>

      {/* ───────── 2. Statement with marker highlights ───────── */}
      <section className="shell pb-24 lg:pb-36">
        <p className="cn-statement max-w-6xl font-[var(--serif)] text-[clamp(2.2rem,5.4vw,5.6rem)] leading-[1.18] tracking-[-0.03em]">
          One team means one standard, from the <span className="cn-mark">first pour</span> to the <span className="cn-mark">final coat of paint</span>.
        </p>
        <div className="mt-16 grid gap-8 border-t border-current/25 pt-8 lg:grid-cols-12">
          <p className="cn-st-fade max-w-md text-base leading-relaxed opacity-80 lg:col-span-5 lg:col-start-7">
            We build with our own supervisors and a trusted network of craftspeople. You get fixed communication, clear costs and a build that matches the design you approved.
          </p>
          <div className="cn-st-fade lg:col-span-3">
            <Link to="/architecture" className="rollhost inline-flex items-center gap-4 rounded-full border border-current px-6 py-3 text-xs font-medium">
              <Roll>Meet our architects</Roll><span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </section>

      {/* ───────── 3. What we build: cards pile up ───────── */}
      <section className="shell pb-28 lg:pb-40" aria-labelledby="cn-build-h">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-6 border-t border-current/25 pt-6">
          <h2 id="cn-build-h" className="font-[var(--serif)] text-[clamp(2.4rem,5.5vw,5.5rem)] leading-[0.95] tracking-[-0.03em]">Craft you can walk through.</h2>
          <span className="text-sm opacity-60">What we build</span>
        </div>

        <div className="grid gap-6">
          {services.map((s, i) => (
            <article
              key={s.title}
              className={`cn-card rounded-[6px] p-7 sm:p-12 lg:sticky lg:min-h-[58vh] ${cardTheme[i]}`}
              style={{ top: `calc(11vh + ${i * 26}px)`, transformOrigin: '50% 0%' }}
            >
              <div className="grid h-full gap-10 lg:grid-cols-12 lg:items-center">
                <div className="lg:col-span-6">
                  <span className="font-[var(--serif)] text-[clamp(4rem,8vw,8rem)] leading-none cn-outline">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="mt-4 font-[var(--serif)] text-[clamp(2rem,4vw,3.8rem)] leading-[1]">{s.title}</h3>
                  <p className="mt-5 max-w-md text-base leading-relaxed opacity-85">{s.text}</p>
                </div>
                <div className="lg:col-span-6">
                  <svg viewBox="0 0 400 300" className="h-auto w-full" role="img" aria-label={`${s.title} drawing`}>{art[i]}</svg>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ───────── 4. A build you can follow: a building rises with the steps ───────── */}
      <section className="shell pb-28 lg:pb-40" aria-labelledby="cn-follow-h">
        <div className="mb-14 flex flex-wrap items-end justify-between gap-6 border-t border-current/25 pt-6">
          <h2 id="cn-follow-h" className="font-[var(--serif)] text-[clamp(2.4rem,5.5vw,5.5rem)] leading-[0.95] tracking-[-0.03em]">A build you can follow.</h2>
          <span className="text-sm opacity-60">How it works</span>
        </div>

        <div className="grid gap-12 lg:grid-cols-12">
          {/* the building (desktop): stays in view while the steps scroll */}
          <div className="hidden lg:col-span-5 lg:block">
            <div className="sticky top-0 flex h-screen flex-col items-center justify-center">
              <div className="flex h-[min(60vh,470px)] w-[min(86%,380px)] flex-col-reverse gap-[3px]">
                <div className="cn-fl cn-hatch relative flex-1 rounded-[3px] bg-[#101436]"><span className="absolute left-3 top-2 text-[11px] text-white/70">01</span></div>
                <div className="cn-fl relative flex-1 rounded-[3px] border-2 border-[#101436] bg-white" style={{ backgroundImage: 'repeating-linear-gradient(90deg,#101436 0 2px,transparent 2px 25%)' }}><span className="absolute left-3 top-2 text-[11px] opacity-60">02</span></div>
                <div className="cn-fl relative flex-1 rounded-[3px] bg-[var(--ac2)]" style={{ backgroundImage: 'linear-gradient(90deg,transparent 0 12%,rgba(255,255,255,.85) 12% 24%,transparent 24% 38%,rgba(255,255,255,.85) 38% 50%,transparent 50% 64%,rgba(255,255,255,.85) 64% 76%,transparent 76% 100%)', backgroundSize: '100% 46%', backgroundPosition: '0 70%', backgroundRepeat: 'no-repeat' }}><span className="absolute left-3 top-2 text-[11px] opacity-60">03</span></div>
                <div className="cn-fl relative flex-1 rounded-[3px] bg-[var(--ac)]"><span className="absolute left-3 top-2 text-[11px] text-white/70">04</span></div>
              </div>
              <div className="mt-3 h-px w-[min(94%,420px)] bg-[var(--fg)]" />
              <p className="mt-4 text-xs opacity-60">Stage <span className="cn-count tabular-nums">01</span> / 04</p>
            </div>
          </div>

          <ol className="lg:col-span-6 lg:col-start-7">
            {steps.map((s, i) => (
              <li key={s.title} className="cn-step flex flex-col justify-center border-t border-current/25 py-12 lg:min-h-[78vh] lg:py-0">
                <span className="font-[var(--serif)] text-[clamp(4rem,8vw,8rem)] leading-none cn-outline">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-4 font-[var(--serif)] text-[clamp(2rem,4vw,3.8rem)] leading-[1]">{s.title}</h3>
                <p className="mt-5 max-w-md text-lg leading-relaxed opacity-85">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ───────── 5. Recent builds ───────── */}
      <section className="shell pb-28 lg:pb-40">
        <div className="mb-16 flex flex-wrap items-end justify-between gap-6 border-t border-current/25 pt-6">
          <h2 className="font-[var(--serif)] text-[clamp(2.4rem,5.5vw,5.5rem)] leading-[0.95] tracking-[-0.03em]">Recent builds.</h2>
          <Link to="/projects" className="rollhost text-sm underline underline-offset-4"><Roll>All projects</Roll></Link>
        </div>

        <div className="grid gap-x-12 gap-y-20 md:grid-cols-2">
          {work.map((p, i) => (
            <Link key={p.slug} to={`/projects/${p.slug}`} data-cursor="View" className={`cn-wk group block ${i === 1 ? 'md:mt-32' : ''}`}>
              <div className="cn-wk-img relative aspect-[4/5] overflow-hidden rounded-[4px] bg-black/10">
                <img src={p.img.src} alt={p.img.alt} loading="lazy" className="h-[112%] w-full object-cover" />
                <span className="absolute left-5 top-4 font-[var(--serif)] text-[clamp(3.5rem,7vw,6.5rem)] leading-none text-white cn-outline" aria-hidden="true">{p.number ?? String(i + 1).padStart(2, '0')}</span>
                <div className="cn-sheet absolute inset-x-0 bottom-0 grid grid-cols-3 gap-4 bg-white p-5 text-xs text-[#101436]">
                  <div><span className="block opacity-60">Category</span><span className="mt-1 block font-medium">{p.category}</span></div>
                  <div><span className="block opacity-60">Location</span><span className="mt-1 block font-medium">{p.location}</span></div>
                  <div><span className="block opacity-60">Year</span><span className="mt-1 block font-medium">{p.year}</span></div>
                </div>
              </div>
              <div className="mt-5 flex items-baseline justify-between gap-6 border-b border-current/25 pb-4">
                <h3 className="font-[var(--serif)] text-[clamp(1.8rem,3vw,3rem)] leading-none transition-transform duration-700 group-hover:translate-x-3">{p.name}</h3>
                <span className="shrink-0 text-xs opacity-60">View project →</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <Cta title="Ready to see it built?" text="Share your plans or start from scratch. We will walk you through cost and programme." />
    </div>
  );
}