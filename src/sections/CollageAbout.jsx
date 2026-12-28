import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, ScrollTrigger, SplitText } from '../lib/gsap';

/* ---------------------------------------------------------------
   About: "from the first sketch to the final handover"  (home page)

   One scene, driven by the scroll bar:
     Drawing -> Blueprint -> Basement -> Building -> Colours -> Day (sun moves left to right) -> Night (moon)

   Desktop (>= 1024px): the section pins and the story is scrubbed by scroll.
   Mobile / tablet:      no pinning; the villa is scrubbed while it crosses the screen.
   Reduced motion:       the finished daytime scene is shown, nothing animates.
---------------------------------------------------------------- */
const BG = '#FFFFFF';
const INK = '#14161a';
const ACCENT = '#233B78';    // MORAIS deep navy
const LIGHT = '#95C9F4';     // MORAIS light sky blue
const SCROLL = '+=120%';     // desktop pinned length. Smaller = quicker
const SCRUB = 0.8;           // higher = softer catch-up

/* [time on the story timeline, label shown under the villa] */
const STAGES = [[0, 'Drawing'], [0.8, 'Blueprint'], [1.3, 'Basement'], [1.7, 'Building'], [2.6, 'Colours'], [3.0, 'Day'], [3.75, 'Night']];
const STARS = [[8, 10], [17, 24], [27, 8], [38, 17], [49, 6], [58, 20], [67, 11], [91, 8], [95, 27], [5, 36]];
const fill = { position: 'absolute', inset: 0, pointerEvents: 'none' };

const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
const ell = (cx, cy, rx, ry) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;

/* backgrounds: day sky, blueprint paper, night sky, stars, sun -> moon */
function Sky() {
  return (
    <div style={fill} aria-hidden="true">
      <div className="ab-sky" style={{ ...fill, background: `linear-gradient(${LIGHT}aa, ${LIGHT}00 75%)` }} />
      <div className="ab-paper" style={{ ...fill, opacity: 0, backgroundColor: '#1d3278', backgroundImage: 'linear-gradient(#ffffff1f 1px, transparent 1px), linear-gradient(90deg, #ffffff1f 1px, transparent 1px)', backgroundSize: '22px 22px' }} />
      <div className="ab-night" style={{ ...fill, opacity: 0, background: 'linear-gradient(#0b1230, #27386b 70%, #4a5a8c)' }} />
      <div className="ab-stars" style={{ ...fill, opacity: 0 }}>
        {STARS.map(([x, y]) => <i key={x} style={{ position: 'absolute', left: `${x}%`, top: `${y}%`, width: 2, height: 2, borderRadius: 2, background: '#fff' }} />)}
      </div>
      <div className="ab-orb" style={{ position: 'absolute', left: '82%', top: '9%', width: 34, height: 34, marginLeft: -17, borderRadius: '50%', overflow: 'hidden', background: '#ffd98a', boxShadow: '0 0 28px 8px #ffd98a66' }}>
        <i className="ab-bite" style={{ position: 'absolute', width: 30, height: 30, borderRadius: '50%', left: 13, top: -5, background: '#131c42', transform: 'scale(0)' }} />
      </div>
    </div>
  );
}

export default function About() {
  const root = useRef(null);

  useLayoutEffect(() => {
    const el = root.current;
    const q = (s) => el.querySelectorAll(s);
    const mm = gsap.matchMedia(el); // selector strings below stay inside this section

    /* remember finished sizes before anything is hidden */
    q('.ab-vol, .ab-step').forEach((n) => { n.dataset.y = n.getAttribute('y'); n.dataset.h = n.getAttribute('height'); });
    q('.ab-slab').forEach((n) => { n.dataset.w = n.getAttribute('width'); });

    const build = (trigger) => {
      const svg = el.querySelector('.ab-plate svg');
      const label = el.querySelector('.ab-stage');

      /* starting state */
      gsap.set('.ab-stroke', { strokeDasharray: 1, strokeDashoffset: 1 });
      gsap.set(['.ab-det', '.ab-win', '.ab-dimtxt', '.ab-lit', '.ab-sky', '.ab-orb'], { opacity: 0 });
      gsap.set('.ab-plant', { opacity: 0, y: 14 });
      gsap.set('.ab-base', { scaleY: 0, transformOrigin: '50% 100%' });
      gsap.set('.ab-orb', { left: '10%', top: '34%' });
      gsap.set('.ab-glint', { x: -46 });
      gsap.set('.ab-bar', { scaleX: 0, transformOrigin: '0% 50%' });
      gsap.set('.ab-dot', { left: '0%' });
      gsap.set('.ab-ul', { scaleX: 0, transformOrigin: '0% 50%' });
      gsap.set(svg, { filter: 'grayscale(0) brightness(1)' });
      q('.ab-vol, .ab-step').forEach((n) => gsap.set(n, { attr: { y: +n.dataset.y + +n.dataset.h, height: 0 } }));
      gsap.set('.ab-slab', { attr: { width: 0 } });

      const tl = gsap.timeline({
        defaults: { ease: 'sine.inOut' },
        scrollTrigger: { trigger: el, scrub: SCRUB, invalidateOnRefresh: true, ...trigger },
        onUpdate() {
          const t = this.time();
          const name = STAGES.reduce((a, [at, n]) => (t >= at ? n : a), STAGES[0][1]);
          if (label && label.textContent !== name) label.textContent = name;
        },
      });

      tl.to('.ab-bar', { scaleX: 1, duration: 4.5, ease: 'none' }, 0)
        .to('.ab-dot', { left: '100%', duration: 4.5, ease: 'none' }, 0)
        // 1. drawing
        .to('.ab-stroke', { strokeDashoffset: 0, duration: 0.55, stagger: 0.012 }, 0)
        // 2. blueprint layout
        .to('.ab-paper', { opacity: 1, duration: 0.45 }, 0.8)
        .to('.ab-sk', { attr: { stroke: '#ffffff' }, duration: 0.45 }, 0.8)
        .to('.ab-dimtxt', { opacity: 1, attr: { fill: '#ffffff' }, duration: 0.45 }, 0.8)
        .to(svg, { filter: 'grayscale(1) brightness(1)', duration: 0.2 }, 1.05)
        // 3. basement
        .to('.ab-base', { scaleY: 1, duration: 0.4 }, 1.3);

      // 4. building
      q('.ab-vol').forEach((n) => tl.to(n, { attr: { y: +n.dataset.y, height: +n.dataset.h }, duration: 0.5 }, 1.7 + 0.08 * (+n.dataset.i || 0)));
      q('.ab-step').forEach((n) => tl.to(n, { attr: { y: +n.dataset.y, height: +n.dataset.h }, duration: 0.3 }, 2.1));
      q('.ab-slab').forEach((n) => tl.to(n, { attr: { width: +n.dataset.w }, duration: 0.35 }, 2.05 + 0.06 * (+n.dataset.i || 0)));

      tl.to(['.ab-det', '.ab-win'], { opacity: 1, duration: 0.4 }, 2.2)
        // 5. colours
        .to(['.ab-paper', '.ab-dimtxt', '.ab-sk'], { opacity: 0, duration: 0.4 }, 2.6)
        .to(svg, { filter: 'grayscale(0) brightness(1)', duration: 0.45 }, 2.6)
        .to('.ab-plant', { opacity: 1, y: 0, duration: 0.4, stagger: 0.05 }, 2.65)
        .to('.ab-ul', { scaleX: 1, duration: 0.4 }, 2.6)
        // 6. day: sun appears on the left and travels right
        .to('.ab-sky', { opacity: 1, duration: 0.4 }, 2.95)
        .to('.ab-orb', { opacity: 1, duration: 0.25 }, 3.0)
        .to('.ab-orb', { left: '82%', duration: 1.4, ease: 'none' }, 3.0)
        .to('.ab-orb', { top: '7%', duration: 0.7, ease: 'sine.out' }, 3.0)
        .to('.ab-orb', { top: '12%', duration: 0.7, ease: 'sine.in' }, 3.7)
        .to('.ab-glint', { x: 0, duration: 1.2 }, 3.0)
        // 7. night: sun turns into the moon, stars and windows come on
        .to('.ab-night', { opacity: 1, duration: 0.8 }, 3.5)
        .to('.ab-orb', { backgroundColor: '#eef2ff', boxShadow: '0 0 24px 6px #c9d6ff55', duration: 0.6 }, 3.6)
        .to('.ab-bite', { scale: 1, duration: 0.6 }, 3.7)
        .to(svg, { filter: 'grayscale(0) brightness(0.9)', duration: 0.6 }, 3.6)
        .to('.ab-stars', { opacity: 1, duration: 0.5 }, 3.8)
        .to('.ab-lit', { opacity: 0.85, duration: 0.5 }, 3.8)
        .to({}, { duration: 0.2 }, 4.3); // short rest before unpinning
      return tl;
    };

    const words = () => {
      const split = new SplitText(el.querySelector('.ab-statement'), { type: 'words' });
      gsap.set(split.words, { opacity: 0, yPercent: 55 });
      gsap.set('.ab-rise', { opacity: 0, y: 28 });
      return split;
    };

    /* desktop: pinned and scrubbed */
    mm.add('(min-width: 1024px) and (prefers-reduced-motion: no-preference)', () => {
      const split = words();
      const tl = build({ start: 'top top', end: SCROLL, pin: true, anticipatePin: 1 });
      tl.to(split.words, { opacity: 1, yPercent: 0, duration: 0.5, stagger: 0.04 }, 0.05)
        .to('.ab-rise', { opacity: 1, y: 0, duration: 0.5, stagger: 0.1 }, 2.6);
      return () => split.revert();
    });

    /* mobile / tablet: no pin */
    mm.add('(max-width: 1023px) and (prefers-reduced-motion: no-preference)', () => {
      const split = words();
      gsap.to(split.words, { opacity: 1, yPercent: 0, duration: 0.7, ease: 'power3.out', stagger: 0.03, scrollTrigger: { trigger: el.querySelector('.ab-statement'), start: 'top 85%', once: true } });
      gsap.to('.ab-rise', { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', stagger: 0.12, scrollTrigger: { trigger: el.querySelector('.ab-rise'), start: 'top 92%', once: true } });
      build({ trigger: el.querySelector('.ab-plate'), start: 'top 80%', end: 'bottom 30%' });
      return () => split.revert();
    });

    /* reduced motion: finished scene */
    mm.add('(prefers-reduced-motion: reduce)', () => {
      gsap.set('.ab-sk', { opacity: 0.28 });
      gsap.set('.ab-dimtxt', { opacity: 0 });
      gsap.set('.ab-bar', { scaleX: 1, transformOrigin: '0% 50%' });
      gsap.set('.ab-dot', { left: '100%' });
      const label = el.querySelector('.ab-stage');
      if (label) label.textContent = 'Day';
    });

    // pinned layouts depend on final text / font metrics
    document.fonts?.ready?.then(() => ScrollTrigger.refresh());
    return () => mm.revert();
  }, []);

  return (
    <section
      ref={root}
      data-nav="blend"
      aria-labelledby="about-title"
      className="relative w-full overflow-hidden lg:h-screen"
      style={{ background: BG, color: INK }}
    >
      <div className="mx-auto grid h-full max-w-[1500px] grid-cols-12 gap-x-6 gap-y-10 px-[6vw] pb-16 pt-24 lg:grid-rows-[auto_1fr_auto] lg:gap-y-0 lg:pb-[6vh] lg:pt-[11vh]">
        {/* top bar */}
        <div className="col-span-12 flex items-center justify-between gap-6">
          <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.22em]">
            <span style={{ color: ACCENT }}>01</span>
            <span className="h-px w-8 bg-current opacity-40" aria-hidden="true" />
            <span>About</span>
          </p>
          <p className="hidden text-[10px] font-medium uppercase tracking-[0.2em] opacity-60 sm:block">Architecture + Construction</p>
        </div>

        {/* statement */}
        <div className="col-span-12 flex items-center lg:col-span-7">
          <h2 id="about-title" className="ab-statement h-lg !text-[clamp(30px,4.5vw,74px)] !leading-[1.06] !tracking-[-0.015em]" style={{ color: INK }}>
            We are architects and builders who shape homes where{' '}
            <span className="relative whitespace-nowrap" style={{ color: ACCENT }}>
              design and craft
              <i className="ab-ul absolute left-0 block h-[0.06em] w-full" style={{ background: ACCENT }} aria-hidden="true" />
            </span>{' '}
            meet, from the first sketch to the final handover.
          </h2>
        </div>

        {/* the scene: a plate holding the villa, with the story rule underneath */}
        <div className="col-span-12 flex flex-col justify-end lg:col-span-5">
          <div className="ab-plate relative overflow-hidden rounded-[4px] border border-black/10 p-4 sm:p-6">
            <Sky />
            <svg viewBox="0 0 570 340" className="relative h-auto w-full max-w-[560px] overflow-visible lg:max-h-[44vh]" role="img" aria-label="Elevation of a modern two-storey house with glazing, timber cladding and a stone wall">
              <defs>
                <linearGradient id="ab-g-glass" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#e6f3ff" /><stop offset="0.55" stopColor="#a9cdee" /><stop offset="1" stopColor="#6f9fd0" /></linearGradient>
                <linearGradient id="ab-g-navy" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2d4999" /><stop offset="1" stopColor="#1d3278" /></linearGradient>
                <linearGradient id="ab-g-cream" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f7f3eb" /><stop offset="1" stopColor="#e1dccf" /></linearGradient>
                <linearGradient id="ab-g-wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#cb9b6b" /><stop offset="1" stopColor="#a67749" /></linearGradient>
                <linearGradient id="ab-g-stone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#a2a4a9" /><stop offset="1" stopColor="#797c82" /></linearGradient>
                <linearGradient id="ab-g-soffit" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="rgba(10,14,28,.5)" /><stop offset="1" stopColor="rgba(10,14,28,0)" /></linearGradient>
                <pattern id="ab-p-slats" width="8" height="8" patternUnits="userSpaceOnUse"><rect width="2" height="8" fill="rgba(60,35,15,.38)" /></pattern>
                <pattern id="ab-p-stone" width="46" height="28" patternUnits="userSpaceOnUse"><path d="M0 .5H46M0 14.5H46M23 .5V14.5M0 14.5V28M46 14.5V28" stroke="rgba(30,32,38,.3)" strokeWidth="1" fill="none" /></pattern>
                <clipPath id="ab-c-living"><rect x="82" y="222" width="156" height="88" /></clipPath>
                <clipPath id="ab-c-ribbon"><rect x="140" y="134" width="260" height="52" /></clipPath>
                <clipPath id="ab-c-slot"><rect x="372" y="244" width="110" height="16" /></clipPath>
                <clipPath id="ab-c-side"><rect x="312" y="224" width="14" height="82" /></clipPath>
              </defs>

              {/* ---------- THE BUILD ---------- */}
              <ellipse className="ab-det" cx="290" cy="323" rx="262" ry="6" fill="rgba(20,22,26,.18)" />
              <rect className="ab-det" x="0" y="318" width="570" height="14" fill="#dcd8cd" />

              {/* basement: footings and raft slab */}
              <g className="ab-base">
                {[86, 176, 262, 348, 434, 476].map((x) => <rect key={x} x={x} y="324" width="20" height="14" fill="#80848c" />)}
                <rect x="66" y="316" width="438" height="9" fill="#9a968e" />
              </g>

              <rect className="ab-vol" data-i="0" x="70" y="206" width="180" height="112" fill="url(#ab-g-cream)" />
              <rect className="ab-vol" data-i="1" x="250" y="206" width="80" height="112" fill="url(#ab-g-wood)" />
              <rect className="ab-vol" data-i="2" x="330" y="206" width="170" height="112" fill="url(#ab-g-stone)" />
              <rect className="ab-det" x="250" y="206" width="80" height="112" fill="url(#ab-p-slats)" />
              <rect className="ab-det" x="330" y="206" width="170" height="112" fill="url(#ab-p-stone)" />
              <rect className="ab-det" x="262" y="218" width="68" height="100" fill="rgba(20,22,26,.2)" />

              <rect className="ab-vol" data-i="3" x="110" y="112" width="410" height="94" fill="url(#ab-g-navy)" />
              <g className="ab-det">
                <rect x="420" y="124" width="84" height="72" fill="url(#ab-g-wood)" />
                <rect x="420" y="124" width="84" height="72" fill="url(#ab-p-slats)" />
              </g>
              <rect className="ab-det" x="70" y="206" width="430" height="14" fill="url(#ab-g-soffit)" />

              <rect className="ab-slab" data-i="0" x="98" y="100" width="434" height="12" fill={INK} />
              <rect className="ab-slab" data-i="1" x="256" y="214" width="80" height="4" fill={INK} />
              <rect className="ab-vol" data-i="4" x="150" y="80" width="22" height="20" fill="#6d7078" />
              <rect className="ab-slab" data-i="2" x="147" y="76" width="28" height="4" fill={INK} />

              <rect className="ab-step" data-i="0" x="256" y="312" width="64" height="6" fill="#cfcbc0" />
              <rect className="ab-step" data-i="1" x="262" y="306" width="52" height="6" fill="#dcd8cd" />

              {/* glazing */}
              <g className="ab-win">
                <rect x="82" y="222" width="156" height="88" fill="url(#ab-g-glass)" />
                <g clipPath="url(#ab-c-living)"><g className="ab-glint"><polygon points="96,222 124,222 82,310 54,310" fill="#fff" fillOpacity=".34" /><polygon points="176,222 190,222 148,310 134,310" fill="#fff" fillOpacity=".24" /></g></g>
                <path d="M82 222H238V310H82ZM121 222V310M160 222V310M199 222V310" fill="none" stroke={INK} strokeOpacity=".75" strokeWidth="1.4" />
              </g>
              <g className="ab-win">
                <rect x="140" y="134" width="260" height="52" fill="url(#ab-g-glass)" />
                <g clipPath="url(#ab-c-ribbon)"><g className="ab-glint"><polygon points="190,134 214,134 184,186 160,186" fill="#fff" fillOpacity=".34" /><polygon points="300,134 312,134 282,186 270,186" fill="#fff" fillOpacity=".24" /></g></g>
                <path d="M140 134H400V186H140ZM192 134V186M244 134V186M296 134V186M348 134V186" fill="none" stroke={INK} strokeOpacity=".75" strokeWidth="1.4" />
              </g>
              <g className="ab-win">
                <rect x="372" y="244" width="110" height="16" fill="url(#ab-g-glass)" />
                <g clipPath="url(#ab-c-slot)"><g className="ab-glint"><polygon points="392,244 408,244 396,260 380,260" fill="#fff" fillOpacity=".34" /></g></g>
                <rect x="372" y="244" width="110" height="16" fill="none" stroke={INK} strokeOpacity=".75" strokeWidth="1.4" />
              </g>
              <g className="ab-win">
                <rect x="268" y="224" width="40" height="82" fill="#1b2957" />
                <rect x="300" y="262" width="2.5" height="16" fill={LIGHT} />
                <rect x="312" y="224" width="14" height="82" fill="url(#ab-g-glass)" />
                <g clipPath="url(#ab-c-side)"><g className="ab-glint"><polygon points="314,224 322,224 312,306 304,306" fill="#fff" fillOpacity=".3" /></g></g>
                <path d="M268 224H308V306H268ZM312 224H326V306H312Z" fill="none" stroke={INK} strokeOpacity=".7" strokeWidth="1.2" />
              </g>

              {/* warm light inside at night */}
              <g className="ab-lit" fill="#ffcf70" opacity="0" style={{ mixBlendMode: 'multiply' }}>
                <rect x="82" y="222" width="156" height="88" />
                <rect x="140" y="134" width="260" height="52" />
                <rect x="372" y="244" width="110" height="16" />
                <rect x="312" y="224" width="14" height="82" />
              </g>

              {/* landscaping */}
              <g className="ab-plant">
                <rect x="38" y="258" width="5" height="60" fill="#5b4636" />
                <circle cx="40" cy="238" r="26" fill="#56765b" /><circle cx="20" cy="254" r="16" fill="#4b6a50" /><circle cx="62" cy="252" r="17" fill="#5f8064" /><circle cx="42" cy="216" r="15" fill="#6a8c6e" /><circle cx="33" cy="230" r="9" fill="#86a68a" fillOpacity=".6" />
              </g>
              <g className="ab-plant">
                <rect x="537" y="262" width="5" height="56" fill="#5b4636" />
                <circle cx="540" cy="240" r="22" fill="#56765b" /><circle cx="524" cy="256" r="14" fill="#4b6a50" /><circle cx="556" cy="254" r="13" fill="#5f8064" /><circle cx="538" cy="226" r="11" fill="#6a8c6e" />
              </g>
              <g className="ab-plant"><ellipse cx="352" cy="311" rx="16" ry="11" fill="#56765b" /><ellipse cx="376" cy="313" rx="12" ry="9" fill="#6a8c6e" /></g>
              <g className="ab-plant"><ellipse cx="468" cy="314" rx="11" ry="8" fill="#6a8c6e" /><ellipse cx="492" cy="311" rx="16" ry="11" fill="#56765b" /></g>

              {/* ---------- THE SKETCH (line art, draws first) ---------- */}
              <g className="ab-sk" fill="none" stroke={ACCENT} strokeWidth="1.5" strokeLinecap="square" strokeLinejoin="miter">
                <path className="ab-stroke" pathLength="1" d="M0 318H570" />
                <path className="ab-stroke" pathLength="1" d="M70 318V206H500V318" />
                <path className="ab-stroke" pathLength="1" d="M110 206V112H520V206" />
                <path className="ab-stroke" pathLength="1" d="M98 100H532V112H98Z" />
                <path className="ab-stroke" pathLength="1" d="M150 100V80H172V100M147 80H175V76H147Z" />
                <path className="ab-stroke" pathLength="1" d="M82 222H238V310H82ZM121 222V310M160 222V310M199 222V310" />
                <path className="ab-stroke" pathLength="1" d="M250 206V318M330 206V318M256 214H336V218H256ZM268 224H308V306H268ZM312 224H326V306H312Z" />
                <path className="ab-stroke" pathLength="1" d="M420 124H504V196H420ZM428 124V196M436 124V196M444 124V196M452 124V196M460 124V196M468 124V196M476 124V196M484 124V196M492 124V196M500 124V196" />
                <path className="ab-stroke" pathLength="1" d="M140 134H400V186H140ZM192 134V186M244 134V186M296 134V186M348 134V186" />
                <path className="ab-stroke" pathLength="1" d="M372 244H482V260H372ZM330 224H500M330 238H500M330 266H500M330 280H500M330 294H500M330 308H500" />
                <path className="ab-stroke" pathLength="1" d="M256 318V312H320V318M262 312V306H314V312" />
                <path className="ab-stroke" pathLength="1" d="M38 318V258M43 318V258" />
                <path className="ab-stroke" pathLength="1" d={`${circ(40, 238, 26)}${circ(20, 254, 16)}${circ(62, 252, 17)}${circ(42, 216, 15)}`} />
                <path className="ab-stroke" pathLength="1" d={`M537 318V262M542 318V262${circ(540, 240, 22)}${circ(524, 256, 14)}${circ(556, 254, 13)}`} />
                <path className="ab-stroke" pathLength="1" d={`${ell(352, 311, 16, 11)}${ell(376, 313, 12, 9)}${ell(468, 314, 11, 8)}${ell(492, 311, 16, 11)}`} />
                <path className="ab-stroke" pathLength="1" opacity="0.5" d="M30 318l-10 10M82 318l-10 10M134 318l-10 10M186 318l-10 10M238 318l-10 10M290 318l-10 10M342 318l-10 10M394 318l-10 10M446 318l-10 10M498 318l-10 10M550 318l-10 10" />
                {/* dimension lines */}
                <path className="ab-stroke" pathLength="1" d="M98 56H532M98 48V64M532 48V64" />
                <path className="ab-stroke" pathLength="1" d="M556 100V318M548 100H564M548 318H564" />
              </g>
              <g stroke="none" fill={ACCENT} fontSize="11" letterSpacing="1.5" textAnchor="middle" aria-hidden="true">
                <text className="ab-dimtxt" x="315" y="46">14.2 m</text>
                <text className="ab-dimtxt" x="544" y="214" transform="rotate(-90 544 214)">7.6 m</text>
              </g>
            </svg>
          </div>

          {/* story rule, with the current stage named */}
          <div className="mt-4 flex items-center gap-4 text-[10px] font-medium uppercase tracking-[0.2em]" aria-hidden="true">
            <span className="ab-stage w-[88px] shrink-0" style={{ color: ACCENT }}>Drawing</span>
            <span className="relative block h-px flex-1 bg-black/15">
              <i className="ab-bar absolute inset-0 block" style={{ background: ACCENT }} />
              <i className="ab-dot absolute top-1/2 block h-[7px] w-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full" style={{ background: ACCENT, left: '0%' }} />
            </span>
            <span>Night</span>
          </div>
        </div>

        {/* paragraph + link */}
        <div className="col-span-12 lg:col-span-5 lg:self-end">
          <div className="ab-rise mb-5 h-px w-16" style={{ background: INK }} aria-hidden="true" />
          <p className="ab-rise max-w-[44ch] text-[15px] leading-[1.65]" style={{ color: 'rgba(20,22,26,.8)' }}>
            One team holds the drawing and the build. That means fewer handovers, honest budgets and details that survive the journey from paper to site.
          </p>
        </div>

        <div className="col-span-12 flex items-end lg:col-span-5 lg:col-start-8 lg:justify-end">
          <Link to="/architecture" className="ab-rise group inline-flex items-center gap-4 border-b border-current pb-1.5 text-[13px] font-medium uppercase tracking-[0.18em]">
            Our approach
            <span aria-hidden="true" className="inline-block transition-transform duration-300 group-hover:translate-x-1.5">→</span>
          </Link>
        </div>
      </div>
    </section>
  );
}