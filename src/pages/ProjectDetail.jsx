import { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import MagneticButton from '../components/MagneticButton';
import { api, getApiError } from '../lib/api';

const ModelViewer3D = lazy(() => import('../components/ModelViewer3D'));

const SMOOTH_SCROLL = true;

/* The page tint follows the section you are reading (same system as the catalog) */
const TONES = {
  white: { bg: '#FFFFFF', fg: '#101436', ac: '#2B3AFF' },
  night: { bg: '#101436', fg: '#ECEAE2', ac: '#9FB0FF' },
  sage: { bg: '#C7D6C2', fg: '#10261B', ac: '#10261B' },
  blue: { bg: '#2B3AFF', fg: '#F2F0E8', ac: '#E4FF4F' },
};

const STYLES = `
.pd{background:var(--bg);color:var(--fg)}
.roll{position:relative;display:inline-flex;overflow:hidden;line-height:1.25;vertical-align:bottom}
.roll-row{display:inline-flex}.roll-row.alt{position:absolute;left:0;top:100%}
.roll-c{display:inline-block;transition:transform .6s cubic-bezier(.76,0,.24,1)}
.rollhost:hover .roll-c,.rollhost:focus-visible .roll-c{transform:translateY(-100%)}
.pd-line{display:block;overflow:hidden;padding:.04em 0 .12em}
.pd-ch{display:inline-block;will-change:transform}
.pd-word{opacity:.14}
.pd-mat{transition:opacity .6s ease}
.pd-mats:hover .pd-mat:not(:hover){opacity:.3}
.pd-mat-name{transform-origin:left center;transition:transform .8s cubic-bezier(.16,1,.3,1)}
.pd-mat:hover .pd-mat-name{transform:scale(1.05) translateX(.9rem)}
.pd-mat-more{display:grid;grid-template-rows:0fr;transition:grid-template-rows .8s cubic-bezier(.16,1,.3,1)}
.pd-mat-more>p{overflow:hidden}
.pd-mat:hover .pd-mat-more,.pd-mat:focus-visible .pd-mat-more{grid-template-rows:1fr}
.pd-zoom img{transition:transform 1.4s cubic-bezier(.16,1,.3,1),filter .7s}
.pd-zoom:hover img{transform:scale(1.06);filter:saturate(1.25)}
.pd-fill{position:absolute;inset:0;background:var(--ac);transform:scaleY(0);transform-origin:bottom;transition:transform .7s cubic-bezier(.76,0,.24,1)}
.pd-next:hover .pd-fill{transform:scaleY(1)}
@media(max-width:1023px){.pd-hs-track{flex-direction:column}.pd-hs-frame{width:100%!important}}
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

const Chars = ({ text }) => (
  <span className="pd-line">{[...text].map((c, i) => <span key={i} className="pd-ch">{c === ' ' ? '\u00A0' : c}</span>)}</span>
);

export default function ProjectDetail() {
  const { slug } = useParams();
  const [data, setData] = useState({ project: null, nextProject: null, related: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const root = useRef(null), viewerZoneRef = useRef(null), counterRef = useRef(null);
  const [viewerReady, setViewerReady] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');
    setViewerReady(false);
    window.scrollTo(0, 0);
    api
      .get(`/api/public/projects/${slug}`)
      .then((res) => {
        if (!active) return;
        setData({
          project: res.data.project,
          nextProject: res.data.nextProject,
          related: res.data.related || [],
        });
        document.title = `${res.data.project.name} — MORAIS`;
      })
      .catch((err) => {
        if (active) setError(getApiError(err, 'Project not found.'));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const { project, nextProject, related } = data;

  /* lazy-mount the 3D viewer near the viewport */
  useEffect(() => {
    if (viewerReady || !project) return undefined;
    const el = viewerZoneRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setViewerReady(true); return undefined; }
    const io = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setViewerReady(true); io.disconnect(); } }, { rootMargin: '250px' });
    io.observe(el);
    return () => io.disconnect();
  }, [viewerReady, project?.slug]);

  /* ---------- all scroll motion ---------- */
  useLayoutEffect(() => {
    if (!project || !root.current) return undefined;
    gsap.set(root.current, { '--bg': TONES.white.bg, '--fg': TONES.white.fg, '--ac': TONES.white.ac });
    if (reducedMotion()) { gsap.set('.pd-word', { opacity: 1 }); return undefined; }
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      // hero: letters rise, meta follows, image opens from a narrow slit to full width
      gsap.from('.pd-hero .pd-ch', { yPercent: 120, rotate: 5, duration: 1.3, ease: 'power4.out', stagger: 0.03, delay: 0.1 });
      gsap.from('.pd-hero-meta > *', { autoAlpha: 0, y: 24, duration: 1, stagger: 0.08, delay: 0.7, ease: 'power3.out' });
      gsap.fromTo('.pd-open', { clipPath: 'inset(0% 24% 0% 24% round 4px)' }, {
        clipPath: 'inset(0% 0% 0% 0% round 0px)', ease: 'none',
        scrollTrigger: { trigger: '.pd-open', start: 'top 88%', end: 'top 12%', scrub: 0.6 },
      });
      gsap.fromTo('.pd-open img', { scale: 1.35, yPercent: -8 }, {
        scale: 1, yPercent: 8, ease: 'none',
        scrollTrigger: { trigger: '.pd-open', start: 'top bottom', end: 'bottom top', scrub: 0.6 },
      });

      // statement: words light up as you read
      gsap.to('.pd-word', {
        opacity: 1, stagger: 0.12, ease: 'none',
        scrollTrigger: { trigger: '.pd-statement', start: 'top 78%', end: 'bottom 52%', scrub: 0.5 },
      });

      // spec rows draw their rules and slide in
      gsap.utils.toArray('.pd-spec').forEach((row) => {
        gsap.from(row, { yPercent: 60, autoAlpha: 0, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: row, start: 'top 92%', once: true } });
        gsap.fromTo(row.querySelector('.pd-rule'), { scaleX: 0 }, { scaleX: 1, transformOrigin: 'left', duration: 1.2, ease: 'power4.inOut', scrollTrigger: { trigger: row, start: 'top 92%', once: true } });
      });

      // gallery: pinned horizontal track with parallax inside every frame (desktop)
      mm.add('(min-width: 1024px)', () => {
        const track = document.querySelector('.pd-hs-track');
        const section = document.querySelector('.pd-hs');
        if (!track || !section) return undefined;
        const dist = () => track.scrollWidth - window.innerWidth;
        const tween = gsap.to(track, {
          x: () => -dist(), ease: 'none',
          scrollTrigger: {
            trigger: section, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.7, invalidateOnRefresh: true,
            onUpdate: (s) => {
              const n = project.gallery.length;
              if (counterRef.current) counterRef.current.textContent = String(Math.min(n, Math.floor(s.progress * n) + 1)).padStart(2, '0');
            },
          },
        });
        gsap.utils.toArray('.pd-hs-frame').forEach((f) => {
          gsap.fromTo(f.querySelector('img'), { xPercent: -10 }, {
            xPercent: 10, ease: 'none',
            scrollTrigger: { trigger: f, containerAnimation: tween, start: 'left right', end: 'right left', scrub: true },
          });
        });
        return undefined;
      });
      mm.add('(max-width: 1023px)', () => {
        gsap.utils.toArray('.pd-hs-frame').forEach((f) => {
          gsap.from(f, { clipPath: 'inset(0 0 100% 0)', duration: 1.2, ease: 'power4.inOut', scrollTrigger: { trigger: f, start: 'top 88%', once: true } });
        });
      });

      // process line draws as you scroll, steps wake up in turn
      gsap.fromTo('.pd-line-fill', { scaleY: 0 }, { scaleY: 1, transformOrigin: 'top', ease: 'none', scrollTrigger: { trigger: '.pd-process', start: 'top 70%', end: 'bottom 60%', scrub: 0.4 } });
      gsap.utils.toArray('.pd-step').forEach((s) => {
        gsap.fromTo(s, { opacity: 0.25, x: -12 }, { opacity: 1, x: 0, ease: 'none', scrollTrigger: { trigger: s, start: 'top 75%', end: 'top 50%', scrub: true } });
      });

      // related cards open with a wipe
      gsap.utils.toArray('.pd-rel-img').forEach((el) => {
        gsap.from(el, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.3, ease: 'power4.inOut', scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
      });

      // the page tint changes with each tinted section
      gsap.utils.toArray('[data-tone]').forEach((el) => {
        const t = TONES[el.dataset.tone];
        const apply = () => gsap.to(root.current, { '--bg': t.bg, '--fg': t.fg, '--ac': t.ac, duration: 0.9, ease: 'power3.out', overwrite: 'auto' });
        ScrollTrigger.create({ trigger: el, start: 'top 55%', end: 'bottom 55%', onEnter: apply, onEnterBack: apply });
      });
    }, root);
    ScrollTrigger.refresh();
    return () => { mm.revert(); ctx.revert(); };
  }, [project?.slug]);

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

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-sm text-[#101436]">
        Loading project...
      </div>
    );
  }

  if (error || !project) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-white px-6 text-center text-[#101436]">
        <p className="text-lg font-medium">{error || 'Project not found.'}</p>
        <Link to="/projects" className="rounded-full border border-current px-6 py-2.5 text-xs font-medium">
          Back to all projects
        </Link>
      </div>
    );
  }

  const words = (project.blurb || '').split(' ');
  const nameWords = (project.name || '').split(' ');

  return (
    <div ref={root} className="pd overflow-x-clip">
      <style>{STYLES}</style>

      {/* ───────── 1. Hero: name, facts, then the image opens up ───────── */}
      <header className="pd-hero shell pt-[clamp(120px,18vh,190px)]">
        <nav className="mb-10 flex flex-wrap items-center gap-2 text-xs">
          <Link to="/projects" className="rollhost underline-offset-4 hover:underline"><Roll>Projects</Roll></Link>
          <span className="opacity-50">/</span>
          <span>{project.category}</span>
          <span className="opacity-50">/</span>
          <span>{project.number}</span>
        </nav>

        <h1 className="font-[var(--serif)] text-[clamp(3.4rem,12vw,12rem)] leading-[0.9] tracking-[-0.035em]">
          {nameWords.map((w, i) => <Chars key={i} text={w} />)}
        </h1>

        <dl className="pd-hero-meta mt-14 grid grid-cols-2 border-t border-current/25 lg:grid-cols-4">
          {[['Location', project.location], ['Year', project.year], ['Scope', project.scope.join(' + ')], ['Category', project.category]].map(([k, v]) => (
            <div key={k} className="border-b border-current/25 py-5 pr-4 lg:border-b-0 lg:border-r lg:pl-5 lg:first:pl-0 lg:last:border-r-0">
              <dt className="text-xs opacity-60">{k}</dt>
              <dd className="mt-1 text-base font-medium">{v}</dd>
            </div>
          ))}
        </dl>
      </header>

      <div className="pd-open mt-16 h-[78vh] overflow-hidden bg-black/10">
        <img src={project.img.src} alt={project.img.alt} fetchpriority="high" className="h-full w-full object-cover" />
      </div>

      {/* ───────── 2. Concept: statement reads itself, specs draw in ───────── */}
      <section className="shell py-28 lg:py-40">
        <p className="pd-statement font-[var(--serif)] text-[clamp(2rem,5.2vw,5rem)] leading-[1.08] tracking-[-0.02em]">
          {words.map((w, i) => <span key={i} className="pd-word">{w}{' '}</span>)}
        </p>

        <div className="mt-24 grid gap-14 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="font-[var(--serif)] text-3xl">The idea</h2>
            <p className="mt-5 max-w-md text-base leading-relaxed opacity-80">{project.concept}</p>
          </div>
          <dl className="lg:col-span-6 lg:col-start-7">
            {project.specs.map((s) => (
              <div key={s.label} className="pd-spec relative flex flex-wrap items-baseline justify-between gap-4 py-5">
                <span className="pd-rule absolute inset-x-0 top-0 h-px bg-current opacity-25" />
                <dt className="text-sm opacity-60">{s.label}</dt>
                <dd className="text-base font-medium">{s.value}</dd>
              </div>
            ))}
            <div className="relative h-px"><span className="absolute inset-0 bg-current opacity-25" /></div>
          </dl>
        </div>
      </section>

      {/* ───────── 3. Gallery: pinned horizontal sequence ───────── */}
      <section className="pd-hs overflow-hidden">
        <div className="shell flex items-end justify-between pb-6 pt-4 lg:pt-10">
          <h2 className="font-[var(--serif)] text-[clamp(2rem,4vw,3.6rem)] leading-none">Spatial sequence</h2>
          <span className="text-sm tabular-nums"><span ref={counterRef}>01</span> / {String(project.gallery.length).padStart(2, '0')}</span>
        </div>
        <div className="pd-hs-track flex w-max gap-6 px-[var(--shell-pad,2rem)] pb-12 max-lg:w-full max-lg:px-5 lg:h-[72vh]">
          {project.gallery.map((g, i) => (
            <figure key={g.src + i} className="flex shrink-0 flex-col max-lg:w-full lg:h-full">
              <div className="pd-hs-frame relative overflow-hidden rounded-[4px] bg-black/10 max-lg:aspect-[16/10] lg:h-full lg:w-[min(62vw,980px)]">
                <img src={g.src} alt={g.alt || project.name} loading="lazy" className="h-full w-full object-cover max-lg:w-full lg:w-[125%] lg:max-w-none" />
              </div>
              <figcaption className="mt-3 flex justify-between gap-6 text-xs">
                <span>{String(i + 1).padStart(2, '0')}</span>
                <span className="max-w-md text-right opacity-70">{g.caption}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* ───────── 4. 3D viewer on a night tint ───────── */}
      <section ref={viewerZoneRef} data-tone="night" className="py-24 lg:py-32">
        <div className="shell">
          <div className="mb-10 grid gap-6 lg:grid-cols-12 lg:items-end">
            <h2 className="font-[var(--serif)] text-[clamp(2.2rem,5vw,4.5rem)] leading-[1] lg:col-span-7">Explore the structure in 3D.</h2>
            <p className="max-w-sm text-sm leading-relaxed opacity-75 lg:col-span-4 lg:col-start-9">Orbit the model, switch to the blueprint wireframe, or load a local GLB/GLTF file in studio admin mode.</p>
          </div>
          {viewerReady ? (
            <Suspense fallback={<div className="flex h-[520px] items-center justify-center rounded-[4px] border border-current/25 text-sm opacity-70">Loading the 3D viewer…</div>}>
              <ModelViewer3D projectSlug={project.slug} projectName={project.name} modelConfig={project.modelConfig} fallbackGallery={project.gallery} />
            </Suspense>
          ) : (
            <div className="flex h-[420px] flex-col items-center justify-center rounded-[4px] border border-current/25">
              <p className="text-sm opacity-70">The 3D viewer loads when you get here.</p>
              <button type="button" onClick={() => setViewerReady(true)} className="rollhost mt-4 rounded-full border border-current px-6 py-2.5 text-xs font-medium"><Roll>Load 3D viewer now</Roll></button>
            </div>
          )}
        </div>
      </section>

      {/* ───────── 5. Materials (hover to open) + process (line draws) ───────── */}
      <section data-tone="sage" className="py-24 lg:py-36">
        <div className="shell grid gap-20 lg:grid-cols-12">
          <div className="lg:col-span-6">
            <h2 className="font-[var(--serif)] text-[clamp(2rem,4vw,3.6rem)] leading-[1.02]">Surfaces built to weather well.</h2>
            <div className="pd-mats mt-12">
              {project.materials.map((m, i) => (
                <div key={m.name} tabIndex={0} className="pd-mat border-t border-current/25 py-6 last:border-b">
                  <div className="flex items-baseline justify-between gap-4 text-xs opacity-60"><span>Material {String(i + 1).padStart(2, '0')}</span></div>
                  <h3 className="pd-mat-name mt-2 font-[var(--serif)] text-[clamp(1.8rem,3vw,2.8rem)] leading-none">{m.name}</h3>
                  <div className="pd-mat-more"><p className="mt-4 max-w-md text-sm leading-relaxed opacity-80">{m.detail}</p></div>
                </div>
              ))}
            </div>
          </div>

          <div className="pd-process lg:col-span-5 lg:col-start-8">
            <h2 className="font-[var(--serif)] text-[clamp(2rem,4vw,3.6rem)] leading-[1.02]">From site study to handover.</h2>
            <div className="relative mt-12 pl-8">
              <span className="absolute bottom-0 left-0 top-0 w-px bg-current opacity-20" />
              <span className="pd-line-fill absolute bottom-0 left-0 top-0 w-px bg-current" />
              <div className="space-y-10">
                {project.process.map((s) => (
                  <div key={s.phase} className="pd-step relative">
                    <span className="absolute -left-[2.2rem] top-2 h-2.5 w-2.5 rounded-full bg-current" />
                    <p className="text-xs opacity-60">{s.phase}</p>
                    <p className="mt-2 text-base leading-relaxed">{s.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ───────── 6. Related ───────── */}
      <section data-tone="white" className="shell py-24 lg:py-32">
        <div className="mb-12 flex items-end justify-between gap-4 border-t border-current/25 pt-6">
          <h2 className="font-[var(--serif)] text-[clamp(2rem,4vw,3.4rem)] leading-none">Related commissions</h2>
          <Link to="/projects" className="rollhost text-sm underline underline-offset-4"><Roll>All projects</Roll></Link>
        </div>
        <div className="grid gap-x-10 gap-y-14 md:grid-cols-2">
          {related.map((r, i) => (
            <Link key={r.slug} to={`/projects/${r.slug}`} className={`group block ${i === 1 ? 'md:mt-24' : ''}`}>
              <div className="pd-rel-img pd-zoom aspect-[4/5] overflow-hidden rounded-[4px] bg-black/10">
                <img src={r.img.src} alt={r.img.alt} loading="lazy" className="h-full w-full object-cover" />
              </div>
              <div className="mt-4 flex items-baseline justify-between gap-4 border-b border-current/25 pb-3">
                <h3 className="font-[var(--serif)] text-3xl leading-none transition-transform duration-700 group-hover:translate-x-3" style={{ transformOrigin: 'left' }}>{r.name}</h3>
                <span className="text-xs opacity-60">{r.location}, {r.year}</span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ───────── 7. Next project: colour floods up on hover ───────── */}
      {nextProject && (
        <Link to={`/projects/${nextProject.slug}`} data-tone="blue" className="pd-next group relative block overflow-hidden">
          <span className="pd-fill" style={{ background: 'var(--fg)' }} />
          <div className="shell relative py-24 transition-colors duration-700 group-hover:text-[var(--bg)] lg:py-36">
            <p className="text-sm opacity-70">Next commission</p>
            <div className="mt-4 flex flex-wrap items-end justify-between gap-8">
              <h2 className="font-[var(--serif)] text-[clamp(3rem,11vw,11rem)] leading-[0.9] tracking-[-0.035em]">{nextProject.name}</h2>
              <MagneticButton>
                <span className="btn solid">View project <span aria-hidden="true">→</span></span>
              </MagneticButton>
            </div>
          </div>
        </Link>
      )}
    </div>
  );
}