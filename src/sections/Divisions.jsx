import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, SplitText } from '../lib/gsap';
import { media } from '../data/media';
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
];

function DivCard({ s, i, className }) {
  return (
    <article className={`dv-card ${className}`}>
      <div className="dv-head">
        <span className="eyebrow">{s.n} / 02 — What we do</span>
        <h2 className="dv-title h-lg">{s.title}</h2>
      </div>
      <div className="dv-foot">
        <div className="dv-pager" aria-hidden="true">
          <span className={`dv-dot ${i === 0 ? 'on' : ''}`}>01</span>
          <span className={`dv-dot ${i === 1 ? 'on' : ''}`}>02</span>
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
        const w1 = words('.dv-dark .dv-title');
        const w2 = words('.dv-white .dv-title');

        // How far the image frame travels: its own width + the grid gap (re-read on every refresh)
        const frame = el.querySelector('.dv-frame');
        const grid = el.querySelector('.dv-grid');
        const shift = () => -(frame.offsetWidth + (parseFloat(getComputedStyle(grid).columnGap) || 12));

        // Start state
        gsap.set('.dv-white', { yPercent: 105 });       // white card waits below the stage
        gsap.set('.dv-img-2', { yPercent: -100 });      // 2nd image waits above the frame
        gsap.set('.dv-mist', { yPercent: 100 });        // fog waits below
        gsap.set(w2, { yPercent: 110 });
        gsap.from(w1, { yPercent: 110, stagger: 0.12, duration: 1.2, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 60%', once: true } });

        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: el, start: 'top top', end: '+=320%', pin: true, scrub: 0.7, anticipatePin: 1, invalidateOnRefresh: true },
        });
        const inOut = 'power2.inOut';
        const T0 = 0.6;                                  // short hold on slide 1 (edit to retime)

        tl.to({}, { duration: T0 });
        // 1. The image frame slides from the right slot to the left slot, over the dark card
        if (wide) tl.to('.dv-frame', { x: shift, duration: 2, ease: inOut }, T0);
        // 2. Inside the frame: new image comes down from the top, old one leaves through the bottom
        tl.to('.dv-img-1', { yPercent: 100, duration: 1.5, ease: inOut }, T0 + 0.2)
          .to('.dv-img-2', { yPercent: 0, duration: 1.5, ease: inOut }, T0 + 0.2)
          // 3. White card rises into the right slot, title lifts in word by word
          .to('.dv-white', { yPercent: 0, duration: 1.8, ease: inOut }, T0 + 0.3)
          .to(w2, { yPercent: 0, stagger: 0.12, duration: 0.8 }, T0 + 1.7)
          .to({}, { duration: 0.8 }, T0 + 2.6)           // hold on slide 2
          // 4. Fog rises and covers the stage, handing over to the next section
          .to('.dv-mist', { yPercent: 0, duration: 1.8, ease: 'power1.in' }, T0 + 3.4);

        return undefined;
      });

      // Reduced motion: no pin, no movement, just the final state (image left, white card right)
      mm.add('(prefers-reduced-motion: reduce)', () => {
        el.classList.add('dv-reduced');
        return () => el.classList.remove('dv-reduced');
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="dv" data-nav="blend" aria-label="Our two disciplines">
      <div className="dv-stage">
        <div className="dv-grid">
          <DivCard s={slides[0]} i={0} className="dv-dark" />
          <DivCard s={slides[1]} i={1} className="dv-white" />
          <div className="dv-frame">
            <img className="dv-img-1" src={slides[0].img.src} alt={slides[0].img.alt} width="1400" height="1700" decoding="async" />
            <img className="dv-img-2" src={slides[1].img.src} alt={slides[1].img.alt} width="1400" height="1700" decoding="async" />
          </div>
        </div>
        {/* <div className="dv-mist" aria-hidden="true" /> */}
      </div>
    </section>
  );
}