import { useLayoutEffect, useRef } from 'react';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import img1 from "../assests/grandpamorais.jpeg";
import img2 from "../assests/unclemorais.png";
import img3 from "../assests/bromorais.jpeg";


/* ---------------------------------------------------------------
   Team section for the About page. Self-contained: it brings its own styles and animation,
   and inherits the colours (--fg, --ac) from the About page's `.ab` wrapper.

   Content comes from the About API when it has it:
     about.team = [{ name, role, image }, { name, role, image }, { name, role, image }]
     about.teamTitle, about.teamIntro            (both optional)
   Otherwise it falls back to the owner from the existing About data, plus two placeholders
   (marked "editable") for the CEO and the third person.

   Desktop: the three portraits start as one fanned stack and spread into a row as you scroll.
   Phones:  each portrait is simply wiped in once as it arrives (no scrubbing on touch).
   Reduced motion: a static row.
---------------------------------------------------------------- */
const STYLES = `
.tm-ln{display:block;overflow:hidden;padding:.05em 0 .14em}
.tm-ln>span{display:block;will-change:transform}
.tm-outline{color:transparent;-webkit-text-stroke:1.5px currentColor}
.tm-card{will-change:transform}
.tm-photo img{filter:grayscale(.85) contrast(1.04);transition:transform 1.4s cubic-bezier(.16,1,.3,1),filter .8s ease}
.tm-card:hover .tm-photo img,.tm-card:focus-visible .tm-photo img{transform:scale(1.06);filter:none}
@media(hover:none){.tm-photo img{filter:none}}
.tm-name{transform-origin:left center;transition:transform .8s cubic-bezier(.16,1,.3,1)}
.tm-card:hover .tm-name,.tm-card:focus-visible .tm-name{transform:translateX(.6rem)}
.tm-line{transform:scaleX(0);transform-origin:left;transition:transform .9s cubic-bezier(.76,0,.24,1)}
.tm-card:hover .tm-line,.tm-card:focus-visible .tm-line{transform:scaleX(1)}
.tm-arrow{display:inline-block;transform:translate(-.5rem,.5rem);opacity:0;transition:transform .6s cubic-bezier(.16,1,.3,1),opacity .4s}
.tm-card:hover .tm-arrow,.tm-card:focus-visible .tm-arrow{transform:none;opacity:1}
`;

const Ln = ({ children }) => <span className="tm-ln"><span>{children}</span></span>;

export default function TeamSection({ about = {} }) {
  const root = useRef(null);

  const members = (about.team?.length ? about.team : [
    { name: about.ownerName || 'Rajesh Morais', role: about.ownerRole || 'Owner', image: img1 },
    { name: 'Rajesh Morais', role: 'Chief Executive Officer', image: img2 },
    { name: 'Racil Morais', role: 'Architect', image: img3 },
  ]).slice(0, 3);

  const title = about.teamTitle || 'The people behind the work.';
  const intro = about.teamIntro || 'One team holds the drawing and the build. Meet the people who make sure the idea survives every stage of the journey.';

  useLayoutEffect(() => {
    const el = root.current;
    if (!el || reducedMotion()) return undefined;

    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      // heading lines rise, paragraph follows
      gsap.from('.tm-head .tm-ln > span', { yPercent: 115, skewY: 7, duration: 1.2, stagger: 0.12, ease: 'power4.out', scrollTrigger: { trigger: '.tm-head', start: 'top 82%', once: true } });
      gsap.from('.tm-fade', { autoAlpha: 0, y: 24, duration: 0.9, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.tm-head', start: 'top 78%', once: true } });

      /* desktop / tablet: a fanned stack that spreads into a row while you scroll */
      mm.add('(min-width: 768px)', () => {
        const cards = gsap.utils.toArray('.tm-card');
        const mid = (cards.length - 1) / 2;
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: '.tm-grid', start: 'top 88%', end: 'top 30%', scrub: 0.7, invalidateOnRefresh: true },
        });
        cards.forEach((card, i) => {
          const d = i - mid;                                           // -1, 0, 1
          gsap.set(card, { zIndex: d === 0 ? 3 : 2 });
          tl.fromTo(card, { xPercent: -d * 88, rotate: d * 6, y: d === 0 ? 0 : 28, scale: 0.94 }, { xPercent: 0, rotate: 0, y: 0, scale: 1, ease: 'power2.inOut' }, 0)
            .fromTo(card.querySelector('.tm-photo img'), { scale: 1.25 }, { scale: 1, ease: 'power2.out' }, 0)
            .fromTo(card.querySelectorAll('.tm-meta > *'), { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, stagger: 0.06, ease: 'power2.out', duration: 0.4 }, 0.7);
        });
        return () => tl.scrollTrigger?.kill();
      });

      /* phones: each portrait wipes in once, then its name */
      mm.add('(max-width: 767px)', () => {
        gsap.utils.toArray('.tm-card').forEach((card) => {
          gsap.from(card.querySelector('.tm-photo'), { clipPath: 'inset(100% 0% 0% 0%)', duration: 1.2, ease: 'power4.inOut', scrollTrigger: { trigger: card, start: 'top 88%', once: true } });
          gsap.from(card.querySelectorAll('.tm-meta > *'), { autoAlpha: 0, y: 18, duration: 0.8, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: card, start: 'top 78%', once: true } });
        });
      });
    }, el);

    document.fonts?.ready?.then(() => ScrollTrigger.refresh());
    return () => { mm.revert(); ctx.revert(); };
  }, []);

  return (
    <section ref={root} className="shell overflow-x-clip py-28 lg:py-40" aria-labelledby="tm-title">
      <style>{STYLES}</style>

      <div className="tm-head grid gap-10 border-t border-current/25 pt-8 lg:grid-cols-12 lg:items-end">
        <h2 id="tm-title" className="font-[var(--serif)] text-[clamp(3rem,8vw,8rem)] leading-[0.92] tracking-[-0.04em] lg:col-span-8">
          <Ln>The people</Ln>
          <Ln><span className="tm-outline">behind the work.</span></Ln>
        </h2>
        <div className="lg:col-span-4">
          <p className="tm-fade max-w-sm text-base leading-relaxed opacity-80">{intro}</p>
          <p className="tm-fade mt-6 text-xs tabular-nums opacity-60">{String(members.length).padStart(2, '0')} / Leadership</p>
        </div>
      </div>

      <div className="tm-grid mt-16 grid gap-12 md:grid-cols-3 md:gap-6 lg:gap-10">
        {members.map((m, i) => (
          <article key={`${m.name}-${i}`} tabIndex={0} className={`tm-card outline-none ${i === 1 ? 'md:mt-16' : ''} ${i === 2 ? 'md:mt-8' : ''}`}>
            <div className="tm-photo relative aspect-[4/5] overflow-hidden rounded-[4px] bg-black/10">
              <img src={m.image} alt={`${m.name}, ${m.role}`} loading="lazy" decoding="async" className="h-full w-full object-cover" draggable="false" />
              <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-[10px] font-medium tracking-[0.2em] text-[#101436]">{String(i + 1).padStart(2, '0')}</span>
            </div>
            <div className="tm-meta relative mt-5 border-b border-current/25 pb-5">
              <h3 className="tm-name font-[var(--serif)] text-[clamp(1.7rem,2.6vw,2.6rem)] leading-[1.05]">{m.name}</h3>
              <p className="mt-2 flex items-center justify-between gap-4 text-sm opacity-75">
                <span>{m.role}</span>
                <span className="tm-arrow" aria-hidden="true">↗</span>
              </p>
              <span className="tm-line absolute -bottom-px left-0 h-[2px] w-full bg-[var(--ac)]" aria-hidden="true" />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}