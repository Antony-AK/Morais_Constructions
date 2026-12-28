import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, SplitText } from '../lib/gsap';
import { gridImages } from '../data/media';
import img1 from "../assests/img12.jpeg"
import img2 from "../assests/img18.jpeg"


const slides = [
  {
    n: "01",
    title: "Architecture",
    to: "/architecture",
    img: {
      src: img1,
      alt: "Modern architectural residential building"
    },
    text: "Considered design from the first sketch. We study the site, the light and the way you live, then draw homes that feel inevitable.",
    tags: "Concept · Planning · Interiors · Visualisation"
  },
  {
    n: "02",
    title: "Construction",
    to: "/construction",
    img: {
      src: img2,
      alt: "Construction project and building structure"
    },
    text: "The same team builds what it drew. Clear programmes, trusted craftspeople and quality checked at every stage on site.",
    tags: "Structure · Finishes · Site management · Handover"
  },
  {
    n: "03",
    title: "Interiors",
    to: "/interiors",
    img: {
      // swap for your own photo if you like
      src: gridImages[5].src,
      alt: "Warm, open-plan living space interior"
    },
    text: "Rooms shaped around daily life. We plan layouts, joinery, materials and light together, so every corner works as well as it looks.",
    tags: "Space planning · Joinery · Lighting · Furnishing"
  },
];

const total = String(slides.length).padStart(2, '0');

function DivCard({ s, i, className, style }) {
  return (
    <article className={`dv-card ${className}`} style={style}>
      <div className="dv-head">
        <span className="eyebrow">{s.n} / {total} — What we do</span>
        <h2 className="dv-title h-lg">{s.title}</h2>
      </div>
      <div className="dv-foot">
        <div className="dv-pager" aria-hidden="true">
          {slides.map((item, k) => <span key={item.n} className={`dv-dot ${i === k ? 'on' : ''}`}>{item.n}</span>)}
        </div>
        <div className="dv-foot-text">
          <p className="small dv-text">{s.text}</p>
          <p className="eyebrow dv-tags">{s.tags}</p>
          <Link to={s.to} className="ulink">Explore {s.title.toLowerCase()} <span aria-hidden="true">→</span></Link>
        </div>
      </div>
    </article>
  );
}

export default function Divisions() {
  const root = useRef(null);

  useLayoutEffect(() => {
    const el = root.current;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add({ ok: '(prefers-reduced-motion: no-preference)', wide: '(min-width: 800px)' }, (c) => {
        const { ok, wide } = c.conditions;
        if (!ok) return undefined;

        const words = (sel) => new SplitText(sel, { type: 'words', mask: 'words' }).words;
        const w1 = words('.dv-arch .dv-title');
        const w2 = words('.dv-white .dv-title');
        const w3 = words('.dv-interior .dv-title');

        // How far the image frame travels: its own width + the grid gap (re-read on every refresh)
        const frame = el.querySelector('.dv-frame');
        const grid = el.querySelector('.dv-grid');
        const shift = () => -(frame.offsetWidth + (parseFloat(getComputedStyle(grid).columnGap) || 12));

        // Start state
        gsap.set(['.dv-white', '.dv-interior'], { yPercent: 105 }); // cards wait below the stage
        gsap.set(['.dv-img-2', '.dv-img-3'], { yPercent: -100 });   // next images wait above the frame
        gsap.set([w2, w3], { yPercent: 110 });
        gsap.from(w1, { yPercent: 110, stagger: 0.12, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 60%', once: true } });

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: el, start: 'top top', end: '+=270%', pin: true, scrub: 1, anticipatePin: 1, invalidateOnRefresh: true },
        });
        const inOut = 'sine.inOut';
        const T1 = 0.5;   // Architecture -> Construction
        const T2 = 3.6;   // Construction -> Interiors

        /* ---- slide 2: frame moves left, white card rises on the right ---- */
        if (wide) tl.to('.dv-frame', { x: shift, duration: 2, ease: inOut }, T1);
        tl.to('.dv-img-1', { yPercent: 100, duration: 1.5, ease: inOut }, T1 + 0.2)
          .to('.dv-img-2', { yPercent: 0, duration: 1.5, ease: inOut }, T1 + 0.2)
          .to('.dv-white', { yPercent: 0, duration: 1.8, ease: inOut }, T1 + 0.3)
          .to(w2, { yPercent: 0, stagger: 0.12, duration: 0.8 }, T1 + 1.7);

        /* ---- slide 3: frame moves back right, interiors card rises on the left ---- */
        if (wide) tl.to('.dv-frame', { x: 0, duration: 2, ease: inOut }, T2);
        tl.to('.dv-img-2', { yPercent: 100, duration: 1.5, ease: inOut }, T2 + 0.2)
          .to('.dv-img-3', { yPercent: 0, duration: 1.5, ease: inOut }, T2 + 0.2)
          .to('.dv-interior', { yPercent: 0, duration: 1.8, ease: inOut }, T2 + 0.3)
          .to(w3, { yPercent: 0, stagger: 0.12, duration: 0.8 }, T2 + 1.7)
          .to({}, { duration: 0.3 });  // short hold before unpinning

        return undefined;
      });

      // Reduced motion: no pin, no movement
      mm.add('(prefers-reduced-motion: reduce)', () => {
        el.classList.add('dv-reduced');
        return () => el.classList.remove('dv-reduced');
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="dv" data-nav="blend" aria-label="Our three disciplines">
      <div className="dv-stage">
        <div className="dv-grid">
          <DivCard s={slides[0]} i={0} className="dv-dark dv-arch" />
          <DivCard s={slides[1]} i={1} className="dv-white" />
          {/* shares the dark card's slot and style */}
          <DivCard s={slides[2]} i={2} className="dv-dark dv-interior" style={{ zIndex: 2 }} />
          <div className="dv-frame">
            {slides.map((s, i) => (
              <img key={s.n} className={`dv-img-${i + 1}`} src={s.img.src} alt={s.img.alt} width="1400" height="1700" decoding="async" />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}