import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Flip, gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import { Cta } from './parts';
import { api } from '../lib/api';

/* ---------- placeholder PDF (swap for real files in public/catalogs/) ---------- */
function generateCatalogPdfBlob(cat) {
  const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
  const lines = [
    'MORAIS ARCHITECTURE & CONSTRUCTION - CATALOG DOSSIER',
    `Edition ${cat.number} | ${cat.year} | ${cat.category}`, '', cat.title, '', cat.summary, '',
    'Included Specifications:', ...cat.specs.map((sp) => `- ${sp}`), '',
    'Note: Replace this generated preview PDF with your final studio monograph PDF in public/catalogs/.',
  ];
  const ops = lines.map((l, i) => `BT /F1 ${i === 3 ? 16 : 10} Tf 54 ${740 - i * 24} Td (${esc(l)}) Tj ET`).join('\n');
  const objs = [
    '1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj',
    '2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj',
    '3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj',
    `4 0 obj << /Length ${ops.length} >> stream\n${ops}\nendstream endobj`,
    '5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj',
  ];
  let body = '%PDF-1.4\n';
  const offs = [];
  objs.forEach((o) => { offs.push(body.length); body += `${o}\n`; });
  const x = body.length;
  body += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n`;
  offs.forEach((o) => { body += `${String(o).padStart(10, '0')} 00000 n \n`; });
  body += `trailer << /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF`;
  return new Blob([body], { type: 'application/pdf' });
}

const SMOOTH_SCROLL = true;
const LENS = 190;
const ZOOM = 2.4;

/* Every edition tints the whole page. bg / fg / accent */
const TONES = [
  { bg: '#FFFFFF', fg: '#101436', ac: '#2B3AFF' }, // white + blueprint (resting state)
  { bg: '#101436', fg: '#ECEAE2', ac: '#9FB0FF' }, // night drawing
  { bg: '#2B3AFF', fg: '#F2F0E8', ac: '#E4FF4F' }, // blueprint
  { bg: '#C7D6C2', fg: '#10261B', ac: '#10261B' }, // site green
  { bg: '#CDBFEA', fg: '#1B1236', ac: '#1B1236' }, // lilac tracing paper
];

const STYLES = `
.cx{background:var(--bg);color:var(--fg)}
.roll{position:relative;display:inline-flex;overflow:hidden;line-height:1.25;vertical-align:bottom}
.roll-row{display:inline-flex}.roll-row.alt{position:absolute;left:0;top:100%}
.roll-c{display:inline-block;transition:transform .6s cubic-bezier(.76,0,.24,1)}
.rollhost:hover .roll-c,.rollhost:focus-visible .roll-c{transform:translateY(-100%)}
.cx-line{display:block;overflow:hidden;padding:.04em 0 .1em}
.cx-ch{display:inline-block;will-change:transform}
.cx-list:hover .cx-item:not(.on){opacity:.3}
.cx-item{transition:opacity .6s ease}
.cx-extra{display:grid;grid-template-rows:0fr;transition:grid-template-rows .8s cubic-bezier(.16,1,.3,1)}
.cx-extra>div{overflow:hidden}
.cx-item.on .cx-extra,[data-view=plates] .cx-extra{grid-template-rows:1fr}
.cx-title{transform-origin:left center;transition:transform .8s cubic-bezier(.16,1,.3,1),letter-spacing .8s ease}
[data-view=index] .cx-item.on .cx-title{transform:scale(1.045) translateX(.9rem);letter-spacing:-.01em}
[data-view=plates] .cx-list:hover .cx-item:not(.on){opacity:1}
.cx-thumb{overflow:hidden}.cx-thumb img{transition:transform 1.2s cubic-bezier(.16,1,.3,1),filter .7s}
.cx-item:hover .cx-thumb img{transform:scale(1.07);filter:saturate(1.3)}
@media(min-width:1024px){[data-view=index] .cx-thumb{display:none}.cx-frame{cursor:none}}
.cx-fill{position:absolute;inset:0;background:var(--ac);transform:scaleX(0);transform-origin:left;transition:transform .6s cubic-bezier(.76,0,.24,1)}
.cx-btn:hover .cx-fill{transform:scaleX(1)}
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

const Line = ({ text }) => (
  <span className="cx-line">{[...text].map((c, i) => <span key={i} className="cx-ch">{c === ' ' ? '\u00A0' : c}</span>)}</span>
);

export default function Catalog() {
  useEffect(() => { document.title = 'Catalogs — MORAIS Architecture & Construction'; }, []);

  const root = useRef(null), heroRef = useRef(null), listRef = useRef(null), frameRef = useRef(null);
  const barRef = useRef(null), pillRef = useRef(null), modalRef = useRef(null), panelRef = useRef(null), spreadRef = useRef(null);
  const flipRef = useRef(null), ctxRef = useRef(null), seen = useRef(new WeakSet()), zRef = useRef(2);

  const [catalogs, setCatalogs] = useState([]);
  const [catalogCategories, setCatalogCategories] = useState(['All']);
  const [loading, setLoading] = useState(true);

  const [category, setCategory] = useState('All');
  const [view, setView] = useState('index');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [activeId, setActiveId] = useState(null);
  const [activeCatalog, setActiveCatalog] = useState(null);
  const [spreadIdx, setSpreadIdx] = useState(0);

  useEffect(() => {
    let active = true;
    api
      .get('/api/public/catalogues')
      .then((res) => {
        if (!active) return;
        setCatalogs(res.data.catalogs || []);
        setCatalogCategories(res.data.categories || ['All']);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  const items = useMemo(() => catalogs.filter((c) => (category === 'All' || c.category === category) && (!onlyAvailable || c.hasPdf)), [catalogs, category, onlyAvailable]);
  const current = items.find((c) => c.id === activeId) || items[0];
  const toneOf = (cat) => TONES[(Math.max(0, catalogs.findIndex((c) => c.id === cat.id)) % (TONES.length - 1)) + 1];
  const pdfCount = catalogs.filter((c) => c.hasPdf).length;

  const capture = () => {
    if (listRef.current && !reducedMotion()) flipRef.current = Flip.getState(listRef.current.querySelectorAll('.cx-item'));
  };
  const pickCategory = (n) => { if (n !== category) { capture(); setCategory(n); } };
  const pickView = (v) => { if (v !== view) { capture(); setView(v); } };
  const toggleAvail = () => { capture(); setOnlyAvailable((v) => !v); };

  /* ---------- tint the whole page + swap the frame image ---------- */
  const focusCat = (cat) => {
    if (!cat || cat.id === activeId) return;
    setActiveId(cat.id);
    if (view !== 'index') return;
    const t = toneOf(cat);
    if (!reducedMotion()) gsap.to(root.current, { '--bg': t.bg, '--fg': t.fg, '--ac': t.ac, duration: 0.9, ease: 'power3.out', overwrite: 'auto' });
    else gsap.set(root.current, { '--bg': t.bg, '--fg': t.fg, '--ac': t.ac });
    const imgs = frameRef.current?.querySelectorAll('.cx-fimg');
    imgs?.forEach((el) => {
      if (el.dataset.fid !== cat.id) return;
      el.style.zIndex = ++zRef.current;
      if (!reducedMotion()) gsap.fromTo(el, { clipPath: 'inset(100% 0% 0% 0%)', scale: 1.25 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 1, ease: 'power4.inOut', overwrite: true });
    });
  };
  const restTone = () => {
    const t = TONES[0];
    gsap.to(root.current, { '--bg': t.bg, '--fg': t.fg, '--ac': t.ac, duration: 1, ease: 'power3.out', overwrite: 'auto' });
  };

  /* ---------- hero: letters rise on load ---------- */
  useLayoutEffect(() => {
    const ctx = gsap.context(() => {}, root);
    ctxRef.current = ctx;
    gsap.set(root.current, { '--bg': TONES[0].bg, '--fg': TONES[0].fg, '--ac': TONES[0].ac });
    if (reducedMotion()) return () => ctx.revert();
    ctx.add(() => {
      gsap.from('.cx-hero .cx-ch', { yPercent: 120, rotate: 6, duration: 1.3, ease: 'power4.out', stagger: 0.035, delay: 0.15 });
      gsap.from('.cx-hero-meta > *', { autoAlpha: 0, y: 24, duration: 1, stagger: 0.1, delay: 0.7, ease: 'power3.out' });
      gsap.from('.cx-hero-cover', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, ease: 'power4.inOut', stagger: 0.1, delay: 0.9 });

    });
    return () => ctx.revert();
  }, []);

  /* ---------- Flip when filter / view changes ---------- */
  useLayoutEffect(() => {
    if (!flipRef.current || reducedMotion()) return;
    Flip.from(flipRef.current, {
      duration: 0.9, ease: 'power3.inOut', stagger: 0.04, absolute: true, nested: true,
      onEnter: (els) => gsap.fromTo(els, { autoAlpha: 0, scale: 0.92 }, { autoAlpha: 1, scale: 1, duration: 0.7, delay: 0.3 }),
      onLeave: (els) => gsap.to(els, { autoAlpha: 0, scale: 0.92, duration: 0.4 }),
      onComplete: () => ScrollTrigger.refresh(),
    });
    flipRef.current = null;
  }, [items, view]);

  /* ---------- rows enter once, as they come into view ---------- */
  useLayoutEffect(() => {
    const ctx = ctxRef.current;
    if (!ctx || reducedMotion() || !listRef.current) return;
    ctx.add(() => {
      listRef.current.querySelectorAll('.cx-item').forEach((el) => {
        if (seen.current.has(el)) return;
        seen.current.add(el);
        gsap.from(el.querySelector('.cx-in'), { yPercent: 40, autoAlpha: 0, duration: 1.1, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 92%', once: true } });
      });
      ScrollTrigger.refresh();
    });
  }, [items, view]);

  /* ---------- sliding pill behind active filter ---------- */
  useLayoutEffect(() => {
    const place = (anim) => {
      const b = barRef.current?.querySelector('[aria-pressed="true"]'), p = pillRef.current;
      if (!b || !p) return;
      const to = { x: b.offsetLeft, y: b.offsetTop, width: b.offsetWidth, height: b.offsetHeight };
      anim && !reducedMotion() ? gsap.to(p, { ...to, duration: 0.7, ease: 'power4.inOut' }) : gsap.set(p, to);
    };
    place(true);
    const r = () => place(false);
    window.addEventListener('resize', r);
    return () => window.removeEventListener('resize', r);
  }, [category]);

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

  /* ---------- lens over the frame ---------- */
  const canLens = () => !reducedMotion() && window.matchMedia('(hover: hover) and (min-width: 1024px)').matches;
  const lensEnter = (e) => {
    if (!canLens()) return;
    const r = e.currentTarget.getBoundingClientRect(), img = e.currentTarget.querySelector('.cx-lens-img');
    img.style.width = `${r.width * ZOOM}px`; img.style.height = `${r.height * ZOOM}px`;
    gsap.to(e.currentTarget.querySelector('.cx-lens-in'), { scale: 1, duration: 0.5, ease: 'back.out(1.7)', overwrite: true });
  };
  const lensMove = (e) => {
    if (!canLens()) return;
    const b = e.currentTarget, r = b.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    b.querySelector('.cx-lens').style.transform = `translate3d(${x}px,${y}px,0)`;
    b.querySelector('.cx-lens-img').style.transform = `translate(${LENS / 2 - x * ZOOM}px,${LENS / 2 - y * ZOOM}px)`;
  };
  const lensLeave = (e) => {
    if (canLens()) gsap.to(e.currentTarget.querySelector('.cx-lens-in'), { scale: 0, duration: 0.35, ease: 'power3.in', overwrite: true });
  };

  /* ---------- preview modal ---------- */
  const openPreview = (cat) => { setActiveCatalog(cat); setSpreadIdx(0); };
  const closePreview = () => {
    if (reducedMotion() || !panelRef.current) { setActiveCatalog(null); return; }
    gsap.to(panelRef.current, { yPercent: 8, autoAlpha: 0, duration: 0.45, ease: 'power3.in' });
    gsap.to(modalRef.current, { autoAlpha: 0, duration: 0.5, onComplete: () => setActiveCatalog(null) });
  };
  useLayoutEffect(() => {
    if (!activeCatalog) return undefined;
    document.body.style.overflow = 'hidden';
    if (!reducedMotion()) {
      gsap.fromTo(modalRef.current, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.4 });
      gsap.fromTo(panelRef.current, { yPercent: 12, autoAlpha: 0 }, { yPercent: 0, autoAlpha: 1, duration: 0.9, ease: 'power4.out' });
    }
    return () => { document.body.style.overflow = ''; };
  }, [activeCatalog]);
  useLayoutEffect(() => {
    if (!activeCatalog || !spreadRef.current || reducedMotion()) return;
    gsap.fromTo(spreadRef.current, { clipPath: 'inset(0% 0% 0% 100%)', scale: 1.2 }, { clipPath: 'inset(0% 0% 0% 0%)', scale: 1, duration: 0.9, ease: 'power4.out' });
  }, [spreadIdx, activeCatalog]);
  useEffect(() => {
    if (!activeCatalog) return undefined;
    const last = (activeCatalog.previewPages?.length || 1) - 1;
    const key = (e) => {
      if (e.key === 'Escape') closePreview();
      if (e.key === 'ArrowRight') setSpreadIdx((i) => Math.min(last, i + 1));
      if (e.key === 'ArrowLeft') setSpreadIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', key);
    return () => window.removeEventListener('keydown', key);
  }, [activeCatalog]);

  const handlePdf = (cat, download = false) => {
    if (!cat.hasPdf) return;
    if (cat.pdfUrl) {
      if (download) {
        const a = document.createElement('a');
        a.href = cat.pdfUrl;
        a.download = `${cat.id}.pdf`;
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.click();
      } else {
        window.open(cat.pdfUrl, '_blank', 'noopener,noreferrer');
      }
      return;
    }
    const url = URL.createObjectURL(generateCatalogPdfBlob(cat));
    if (download) {
      const a = document.createElement('a');
      a.href = url; a.download = `${cat.id}.pdf`; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1500);
    } else window.open(url, '_blank', 'noopener,noreferrer');
  };

  const pages = activeCatalog?.previewPages ?? [];
  const btn = 'cx-btn rollhost relative overflow-hidden rounded-full border border-current px-5 py-2.5 text-[11px] font-medium tracking-[0.14em] uppercase';

  return (
    <div ref={root} className="cx overflow-x-clip">
      <style>{STYLES}</style>

      {/* ───────── Hero ───────── */}
      <header ref={heroRef} className="cx-hero shell pt-[clamp(120px,18vh,190px)] pb-16">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-end">
          <h1 className="font-[var(--serif)] text-[clamp(3.4rem,10vw,9.5rem)] leading-[0.9] tracking-[-0.035em] lg:col-span-8">
            <Line text="Plans," />
            <Line text="specs &" />
            <Line text="records." />
          </h1>

          <div className="cx-hero-meta lg:col-span-4">
            <p className="max-w-sm text-base leading-relaxed">
              The studio's published monographs, site-execution standards and material dossiers. Hover an edition to preview it, or open it to leaf through the spreads.
            </p>
            <dl className="mt-8 grid grid-cols-3 border-t border-current/25">
              {[['Editions', catalogs.length], ['PDFs', pdfCount], ['Series', Math.max(catalogCategories.length - 1, 1)]].map(([k, v]) => (
                <div key={k} className="border-r border-current/25 py-4 pl-4 first:pl-0 last:border-r-0">
                  <dd className="font-[var(--serif)] text-4xl leading-none">{String(v).padStart(2, '0')}</dd>
                  <dt className="mt-2 text-xs opacity-70">{k}</dt>
                </div>
              ))}
            </dl>
          </div>
        </div>

        {/* Cover strip fills the lower hero */}
        <div className="mt-16 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {catalogs.slice(0, 5).map((c, i) => (
            <button
              key={c.id}
              type="button"
              onClick={() => c.hasPdf && openPreview(c)}
              className={`cx-hero-cover group text-left ${i > 2 ? 'hidden lg:block' : ''}`}
              aria-label={`Open ${c.title}`}
            >
              <div className="cx-thumb aspect-[4/5] rounded-[4px] bg-black/10">
                <img src={c.cover} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-[1200ms] ease-out group-hover:scale-[1.07]" />
              </div>
              <div className="mt-3 flex items-baseline justify-between gap-3 text-xs">
                <span className="truncate font-medium">{c.title}</span>
                <span className="shrink-0 opacity-60">{c.year}</span>
              </div>
            </button>
          ))}
        </div>
      </header>

      {/* ───────── Controls ───────── */}
      <section className="shell pb-28 pt-4">
        <div className="mb-12 border-t border-current/25 pt-6">
          <div className="mb-5 flex items-baseline justify-between gap-4">
            <h2 className="font-[var(--serif)] text-3xl sm:text-4xl">Browse editions</h2>
            <span className="text-sm opacity-70">{String(items.length).padStart(2, '0')} of {String(catalogs.length).padStart(2, '0')} shown</span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
            <div ref={barRef} className="relative flex flex-wrap gap-1.5" role="group" aria-label="Filter catalog categories">
              <span ref={pillRef} className="pointer-events-none absolute left-0 top-0 rounded-full" style={{ background: 'var(--fg)' }} aria-hidden="true" />
              {catalogCategories.map((c) => {
                const n = c === 'All' ? catalogs.length : catalogs.filter((x) => x.category === c).length;
                return (
                  <button key={c} type="button" aria-pressed={category === c} onClick={() => pickCategory(c)}
                    className="rollhost relative z-10 flex items-center gap-2 rounded-full border border-current/25 px-4 py-2 text-xs font-medium transition-colors duration-500"
                    style={{ color: category === c ? 'var(--bg)' : 'var(--fg)', borderColor: category === c ? 'transparent' : undefined }}>
                    <Roll>{c}</Roll>
                    <span className="text-[10px] opacity-60">{String(n).padStart(2, '0')}</span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-3 text-xs">
              <button type="button" aria-pressed={onlyAvailable} onClick={toggleAvail} className="flex items-center gap-2.5">
                <span className="relative h-5 w-9 rounded-full border border-current/40 transition-colors duration-500" style={onlyAvailable ? { background: 'var(--ac)', borderColor: 'var(--ac)' } : undefined}>
                  <span className="absolute top-0.5 h-3.5 w-3.5 rounded-full transition-all duration-500" style={{ left: onlyAvailable ? '1.15rem' : '0.15rem', background: onlyAvailable ? 'var(--bg)' : 'var(--fg)' }} />
                </span>
                PDFs only
              </button>
              <span className="hidden h-5 w-px bg-current/25 sm:block" aria-hidden="true" />
              <div className="flex items-center gap-1" role="group" aria-label="Layout">
                {['index', 'plates'].map((v) => (
                  <button key={v} type="button" aria-pressed={view === v} onClick={() => pickView(v)}
                    className="rollhost rounded-full border border-current/25 px-4 py-2 font-medium capitalize"
                    style={view === v ? { background: 'var(--fg)', color: 'var(--bg)', borderColor: 'transparent' } : undefined}>
                    <Roll>{v === 'index' ? 'Index' : 'Plates'}</Roll>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="border-t border-current/25 py-24">
            <h2 className="font-[var(--serif)] text-[clamp(2rem,5vw,4.5rem)] leading-none">Nothing matches this filter.</h2>
            <p className="mt-4 max-w-md">Editions still in production don't have a PDF yet. Show everything, or ask the studio for a custom dossier.</p>
            <button type="button" className={`${btn} mt-8`} onClick={() => { setCategory('All'); setOnlyAvailable(false); }}>
              <span className="cx-fill" /><span className="relative">Show all editions</span>
            </button>
          </div>
        ) : (
          <div className="grid gap-x-12 lg:grid-cols-12">
            {/* ───────── List / plates ───────── */}
            <div
              ref={listRef}
              data-view={view}
              onMouseLeave={() => view === 'index' && restTone()}
              className={`cx-list ${view === 'index' ? 'lg:col-span-7' : 'grid gap-x-8 gap-y-14 sm:grid-cols-2 lg:col-span-12 lg:grid-cols-3'}`}
            >
              {items.map((cat) => {
                const on = current?.id === cat.id;
                return (
                  <article
                    key={cat.id}
                    data-flip-id={cat.id}
                    tabIndex={0}
                    onMouseEnter={() => focusCat(cat)}
                    onFocus={() => focusCat(cat)}
                    onClick={() => focusCat(cat)}
                    className={`cx-item border-t border-current/25 ${on ? 'on' : ''} ${view === 'index' ? 'py-7' : 'pt-5'}`}
                  >
                    <div className="cx-in">
                      <div className="flex items-baseline justify-between gap-4 text-xs tracking-[0.14em] uppercase">
                        <span>{cat.number} / {cat.category}</span>
                        <span>{cat.year}</span>
                      </div>

                      <div className="cx-thumb relative mt-4 aspect-[4/5] rounded-[4px] bg-black/10 lg:aspect-[4/5]">
                        <img src={cat.cover} alt={cat.title} loading="lazy" className="h-full w-full object-cover" />
                        {!cat.hasPdf && <span className="absolute right-3 top-3 rounded-full px-3 py-1 text-[10px] tracking-[0.14em] uppercase" style={{ background: 'var(--fg)', color: 'var(--bg)' }}>In production</span>}
                      </div>

                      <h2 className={`cx-title mt-4 font-[var(--serif)] leading-[1.02] tracking-[-0.02em] ${view === 'index' ? 'text-[clamp(2rem,4vw,3.8rem)]' : 'text-[clamp(1.6rem,2.4vw,2.2rem)]'}`}>
                        {cat.title}
                      </h2>

                      <div className="cx-extra">
                        <div>
                          <p className="mt-5 max-w-lg text-sm leading-relaxed opacity-80">{cat.summary}</p>
                          <ul className="mt-5 flex flex-wrap gap-2">
                            {cat.specs.map((sp) => <li key={sp} className="rounded-full border border-current/30 px-3 py-1 text-xs">{sp}</li>)}
                          </ul>
                          <div className="mt-6 flex flex-wrap items-center gap-3 pb-1">
                            {cat.hasPdf ? (
                              <>
                                <button type="button" onClick={() => openPreview(cat)} className={btn}>
                                  <span className="cx-fill" /><span className="relative"><Roll>Leaf through</Roll></span>
                                </button>
                                <button type="button" onClick={() => handlePdf(cat, true)} className={btn}>
                                  <span className="cx-fill" /><span className="relative"><Roll>Download PDF</Roll></span>
                                </button>
                                <span className="text-xs opacity-70">{cat.pages} pages, {cat.size}</span>
                              </>
                            ) : (
                              <span className="text-sm opacity-70">PDF in production. Ask the studio for an early copy.</span>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {/* ───────── Sticky frame with lens (index view, desktop) ───────── */}
            {view === 'index' && current && (
              <aside className="hidden lg:col-span-5 lg:block">
                <div className="sticky top-[14vh]">
                  <div
                    className="cx-frame relative h-[68vh] overflow-hidden rounded-[4px] bg-black/10"
                    ref={frameRef}
                    onMouseEnter={lensEnter} onMouseMove={lensMove} onMouseLeave={lensLeave}
                    onClick={() => current.hasPdf && openPreview(current)}
                  >
                    {items.map((c, i) => (
                      <img key={c.id} data-fid={c.id} src={c.cover} alt="" className="cx-fimg absolute inset-0 h-full w-full object-cover" style={{ zIndex: c.id === items[0].id ? 1 : 0 }} />
                    ))}
                    <div className="cx-lens pointer-events-none absolute left-0 top-0 z-[999]" aria-hidden="true" style={{ width: LENS, height: LENS, marginLeft: -LENS / 2, marginTop: -LENS / 2 }}>
                      <div className="cx-lens-in relative h-full w-full overflow-hidden rounded-full shadow-2xl" style={{ transform: 'scale(0)', boxShadow: '0 0 0 2px var(--ac), 0 20px 50px rgba(0,0,0,.35)' }}>
                        <img src={current.cover} alt="" className="cx-lens-img absolute left-0 top-0 max-w-none object-cover" style={{ filter: 'saturate(1.4) contrast(1.08)' }} />
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-baseline justify-between text-xs tracking-[0.14em] uppercase">
                    <span>Edition {current.number}</span>
                    <span>{current.hasPdf ? 'Click to open spreads' : 'PDF in production'}</span>
                  </div>
                </div>
              </aside>
            )}
          </div>
        )}
      </section>

      {/* ───────── Spread viewer ───────── */}
      {activeCatalog && (
        <div ref={modalRef} role="dialog" aria-modal="true" aria-label={`Preview ${activeCatalog.title}`}
          onClick={(e) => e.target === e.currentTarget && closePreview()}
          className="fixed inset-0 z-[100] flex items-stretch bg-black/70 p-3 backdrop-blur-md sm:p-6">
          <div ref={panelRef} className="relative flex w-full flex-col overflow-hidden rounded-[6px]" style={{ background: toneOf(activeCatalog).bg, color: toneOf(activeCatalog).fg }}>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-current/25 px-5 py-4">
              <h3 className="font-[var(--serif)] text-2xl">{activeCatalog.title}</h3>
              <div className="flex gap-2">
                <button type="button" onClick={() => handlePdf(activeCatalog)} className="rollhost rounded-full border border-current/50 px-4 py-2 text-[11px] tracking-[0.14em] uppercase"><Roll>Open PDF</Roll></button>
                <button type="button" onClick={() => handlePdf(activeCatalog, true)} className="rollhost rounded-full border border-current/50 px-4 py-2 text-[11px] tracking-[0.14em] uppercase"><Roll>Download</Roll></button>
                <button type="button" onClick={closePreview} className="rounded-full border border-current/50 px-4 py-2 text-[11px] tracking-[0.14em] uppercase">Close</button>
              </div>
            </div>
            <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-12">
              <div className="overflow-hidden bg-black/10 lg:col-span-8">
                {pages[spreadIdx]
                  ? <img ref={spreadRef} src={pages[spreadIdx].image} alt={pages[spreadIdx].title} className="h-full max-h-[50vh] w-full object-cover lg:max-h-none" />
                  : <div className="flex h-80 items-center justify-center p-8 text-sm">No spreads available for this edition.</div>}
              </div>
              <div className="flex flex-col justify-between p-6 sm:p-8 lg:col-span-4">
                <div>
                  <span className="text-xs tracking-[0.14em] uppercase">Spread {Math.min(spreadIdx + 1, pages.length)} of {pages.length}</span>
                  <h4 className="mt-3 font-[var(--serif)] text-3xl leading-tight">{pages[spreadIdx]?.title}</h4>
                  <p className="mt-3 text-sm leading-relaxed opacity-80">{pages[spreadIdx]?.note}</p>
                </div>
                <div className="mt-8 flex items-center justify-between border-t border-current/25 pt-5 text-xs tracking-[0.14em] uppercase">
                  <button type="button" disabled={spreadIdx === 0} onClick={() => setSpreadIdx((i) => Math.max(0, i - 1))} className="disabled:opacity-30">Previous</button>
                  <button type="button" disabled={spreadIdx >= pages.length - 1} onClick={() => setSpreadIdx((i) => Math.min(pages.length - 1, i + 1))} className="disabled:opacity-30">Next</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <Cta
        title="Need a custom technical dossier?"
        text="Request printed material boards, CAD/BIM sample packages, or project-specific specification sheets."
      />
    </div>
  );
}