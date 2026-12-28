import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap, ScrollTrigger } from '../lib/gsap';
import { api } from '../lib/api';

/* Home: services as tall "walls" of a building.
   Desktop: hover / tap / keyboard opens a panel. Mobile: simple photo cards. No pinning. */

const STYLES = `
.hs{--ink:#14161a;--ac:#233B78;--sky:#95C9F4;background:#fff;color:var(--ink)}
.hs-list{display:flex;flex-direction:column;gap:12px}
.hs-panel{position:relative;height:440px;overflow:hidden;border-radius:4px;color:#fff}
.hs-clip,.hs-img{position:absolute;inset:0;width:100%;height:100%}
.hs-clip{overflow:hidden;background:var(--ac)}
.hs-img{object-fit:cover}
.hs-shade{position:absolute;inset:0;background:linear-gradient(to top,rgba(11,18,48,.92),rgba(11,18,48,.15) 65%)}
.hs-body{position:absolute;left:24px;right:24px;bottom:24px}
.hs-tab,.hs-hit{display:none}
@media(min-width:1024px){
  .hs-list{flex-direction:row;height:68vh;min-height:480px}
  .hs-panel{height:auto;flex:1 1 0;min-width:0;transition:flex-grow .9s cubic-bezier(.76,0,.24,1)}
  .hs-panel.on{flex-grow:5}
  .hs-img{filter:grayscale(1);transition:filter .7s ease}
  .hs-panel.on .hs-img{filter:grayscale(0)}
  .hs-body{right:auto;left:32px;bottom:32px;width:min(400px,32vw);opacity:0;visibility:hidden;transform:translateY(24px);transition:opacity .25s,transform .25s,visibility 0s .25s}
  .hs-panel.on .hs-body{opacity:1;visibility:visible;transform:none;transition:opacity .6s .4s,transform .6s .4s,visibility 0s .4s}
  .hs-tab{display:block;position:absolute;left:50%;bottom:24px;writing-mode:vertical-rl;transform:translateX(-50%) rotate(180deg);white-space:nowrap;font-size:18px;transition:opacity .4s}
  .hs-panel.on .hs-tab{opacity:0}
  .hs-hit{display:block;position:absolute;inset:0;width:100%;cursor:pointer}
  .hs-panel.on .hs-hit{pointer-events:none}
}
`;

export default function HomeServices() {
  const root = useRef(null);
  const [services, setServices] = useState([]);
  const [active, setActive] = useState(0);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    api.get('/api/public/services')
      .then((res) => { if (alive) setServices(res.data.services || []); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);

  useLayoutEffect(() => {
    if (!services.length) return undefined;
    const mm = gsap.matchMedia(root.current);

    mm.add('(prefers-reduced-motion: no-preference)', () => {
      // heading lines rise
      gsap.from('.hs-line > span', { yPercent: 110, duration: 1.1, stagger: 0.1, ease: 'power4.out', scrollTrigger: { trigger: root.current, start: 'top 75%', once: true } });
      // blueprint rule draws across
      gsap.from('.hs-rule', { scaleX: 0, transformOrigin: '0% 50%', duration: 1.4, ease: 'power3.inOut', scrollTrigger: { trigger: root.current, start: 'top 70%', once: true } });
    });

    // desktop: walls rise one after another
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: root.current.querySelector('.hs-list'), start: 'top 80%', once: true } });
      tl.from('.hs-clip', { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, stagger: 0.12, ease: 'power4.inOut' })
        .from('.hs-img', { scale: 1.3, duration: 1.6, stagger: 0.12, ease: 'power3.out' }, 0.2);
    });

    // mobile: each card reveals as it arrives
    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      gsap.utils.toArray('.hs-clip').forEach((clip) => {
        const trigger = { trigger: clip.parentElement, start: 'top 88%', once: true };
        gsap.from(clip, { clipPath: 'inset(100% 0% 0% 0%)', duration: 1, ease: 'power4.inOut', scrollTrigger: trigger });
        gsap.from(clip.querySelector('img'), { scale: 1.25, duration: 1.4, ease: 'power3.out', scrollTrigger: trigger });
      });
    });

    ScrollTrigger.refresh(); // data arrived, so positions below may have moved
    return () => mm.revert();
  }, [services.length]);

  if (failed) return null;

  return (
    <section ref={root} className="hs px-[6vw] py-24 lg:py-32" aria-labelledby="hs-title">
      <style>{STYLES}</style>
      <div className="mx-auto max-w-[1500px]">
        <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.22em]">
          <span style={{ color: 'var(--ac)' }}>02</span>
          <span className="h-px w-8 bg-current opacity-40" aria-hidden="true" />
          <span>Services</span>
        </p>

        <div className="mt-8 flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <h2 id="hs-title" className="h-lg !text-[clamp(34px,5vw,80px)] !leading-[1.04]" style={{ color: 'var(--ink)' }}>
            <span className="hs-line block overflow-hidden pb-1"><span className="block">Everything it takes,</span></span>
            <span className="hs-line block overflow-hidden pb-1"><span className="block" style={{ color: 'var(--ac)' }}>under one roof.</span></span>
          </h2>
          <Link to="/services" className="group inline-flex w-fit items-center gap-4 border-b border-current pb-1.5 text-[13px] font-medium uppercase tracking-[0.18em]">
            All services
            <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-1.5">→</span>
          </Link>
        </div>

        <div className="hs-rule my-10 h-px bg-black/20" aria-hidden="true" />

        <div className="hs-list">
          {services.map((s, i) => (
            <article key={s.num} className={`hs-panel${i === active ? ' on' : ''}`} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)}>
              <div className="hs-clip">
                <img className="hs-img" src={s.image} alt={s.name} loading="lazy" decoding="async" />
                <div className="hs-shade" />
              </div>
              <span className="hs-tab" aria-hidden="true">{s.name}</span>
              <div className="hs-body">
                <span className="text-sm" style={{ color: 'var(--sky)' }}>{s.num}</span>
                <h3 className="mt-2 font-[var(--serif)] text-[clamp(1.9rem,2.8vw,3rem)] leading-[1.05]">{s.name}</h3>
                <p className="mt-3 text-[15px] leading-relaxed opacity-85">{s.summary}</p>
                <Link to="/services" className="mt-5 inline-block rounded-full bg-white px-5 py-2.5 text-xs font-medium" style={{ color: '#14161a' }}>
                  Explore service
                </Link>
              </div>
              <button type="button" className="hs-hit" onClick={() => setActive(i)} aria-label={`Show ${s.name}`} />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}