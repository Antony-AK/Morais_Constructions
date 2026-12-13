import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, reducedMotion } from '../lib/gsap';

function Card({ p, i }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    if (reducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        '.pc-img',
        { clipPath: 'inset(0 0 100% 0)' },
        { clipPath: 'inset(0 0 0% 0)', duration: 1.4, ease: 'power4.inOut', scrollTrigger: { trigger: ref.current, start: 'top 88%', once: true } }
      );
      gsap.fromTo(
        '.pc-img img',
        { scale: 1.25 },
        { scale: 1, duration: 1.8, scrollTrigger: { trigger: ref.current, start: 'top 88%', once: true } }
      );
    }, ref);
    return () => ctx.revert();
  }, []);

  return (
    <article ref={ref} className={`pc pc-${i % 3} group`}>
      <Link to={`/projects/${p.slug}`} className="block">
        <div className="pc-img relative">
          <img src={p.img.src} alt={p.img.alt} width="1600" height="1200" loading="lazy" decoding="async" />
          {p.has3DModel && (
            <span className="eyebrow absolute right-4 top-4 rounded-full bg-[var(--ink)]/80 px-3 py-1.5 text-[0.62rem] text-[var(--paper)] backdrop-blur-md">
              3D Model
            </span>
          )}
        </div>
        <div className="pc-meta">
          <div className="flex items-baseline justify-between gap-4">
            <h3 className="h-sm transition-colors duration-300 group-hover:text-[var(--accent)]">{p.name}</h3>
            <span className="eyebrow text-[var(--muted)]">{p.number || String(i + 1).padStart(2, '0')}</span>
          </div>
          <p className="small">{p.blurb}</p>
          <div className="pc-tags eyebrow">
            <span>{p.location}</span>
            <span>{p.year}</span>
            <span>{p.scope.join(' + ')}</span>
          </div>
        </div>
      </Link>
    </article>
  );
}

export default function ProjectGrid({ items }) {
  return (
    <div className="pgrid">
      {items.map((p, i) => (
        <Card key={p.slug} p={p} i={i} />
      ))}
    </div>
  );
}
