import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import { scrollToY } from '../lib/smooth';

/* ---------------------------------------------------------------
   Projects as a pinned street gallery.

   The section pins to the screen; scrolling down walks you along a wall of lit project posters
   (and a little person walks with you). It is still "easy first":
   - scroll, swipe, the arrow buttons, the dots or the left / right keys all work, nothing to discover
   - every poster shows its name and a visible "View project" line (it lights up on the poster in focus,
     so touch screens never depend on hover)
   - tapping or clicking a poster opens that project
   - scrolling settles on a poster (snap), a counter and a progress line show where you are

   Depth: the poster in the middle is full size and lit; the ones either side turn slightly toward it,
   shrink and dim, their photos drift inside the frames, and a huge ghost numeral behind the wall
   follows the poster in focus.

   Smoothness: scrolling only sets a target; one ticker eases toward it and writes transforms
   (no layout reads in the loop, React only re-renders when the focused poster changes).
---------------------------------------------------------------- */
const numberOf = (p, i) => p.number ?? String(i + 1).padStart(2, '0');
const pad = (n) => String(n).padStart(2, '0');

const STYLES = `
.pw{--wall:#12163a;--lamp:#ffe2a8;--brass:#b08d57;--nav:calc(98px + env(safe-area-inset-bottom,0px));--floor:84px;--head:92px;
  --top:clamp(80px,10svh,116px);background:#0a0c1e;color:#ECEAE2}
@media(min-width:768px){.pw{--floor:96px;--head:104px}}
.pw-stage{position:relative;height:100svh;overflow:hidden;display:flex;flex-direction:column;padding-top:var(--top);padding-bottom:var(--nav)}

/* the street: wall, granite plinth, pavement */
.pw-wall{position:absolute;left:0;right:0;top:0;bottom:calc(var(--nav) + var(--floor));
  background-color:var(--wall);
  background-image:
    radial-gradient(120% 60% at 50% 0%,rgba(255,226,168,.10),transparent 60%),
    linear-gradient(rgba(255,255,255,.04) 1px,transparent 1px),
    linear-gradient(90deg,rgba(255,255,255,.04) 1px,transparent 1px);
  background-size:100% 100%,72px 30px,72px 30px}
.pw-bloom{position:absolute;left:50%;top:44%;width:min(80vw,1000px);aspect-ratio:1;transform:translate(-50%,-50%);pointer-events:none;
  background:radial-gradient(closest-side,rgba(255,226,168,.13),transparent)}
.pw-plinth{position:absolute;left:0;right:0;bottom:calc(var(--nav) + var(--floor) - 8px);height:8px;background:linear-gradient(#05060f,#0b0d22);border-top:2px solid var(--brass);box-shadow:0 -1px 0 rgba(255,226,168,.25)}
.pw-floor{position:absolute;left:0;right:0;bottom:0;height:calc(var(--nav) + var(--floor) - 8px);background:linear-gradient(#171a38,#090b1c)}
.pw-vig{position:absolute;inset:0;pointer-events:none;z-index:6;background:linear-gradient(90deg,rgba(10,12,30,.75),transparent 14%,transparent 86%,rgba(10,12,30,.75))}

/* ghost numeral behind the wall */
.pw-ghost{position:absolute;left:0;right:0;top:var(--top);bottom:calc(var(--nav) + var(--floor));display:grid;place-items:center;pointer-events:none;overflow:hidden}
.pw-ghost span{display:block;font-family:var(--serif);font-weight:700;line-height:.8;font-size:min(58svh,44vw);letter-spacing:-.04em;color:transparent;-webkit-text-stroke:1.5px rgba(255,226,168,.16);will-change:transform}

/* header band */
.pw-head{position:relative;z-index:10;flex:none;height:var(--head);display:flex;align-items:flex-start;justify-content:space-between;gap:16px;padding:0 clamp(20px,8vw,120px)}
.pw-mask{display:block;overflow:hidden;padding-bottom:.08em}
.pw-cue{display:inline-block;width:1px;height:14px;margin-right:10px;vertical-align:-2px;background:var(--lamp);transform-origin:top;animation:pwCue 1.6s ease-in-out infinite}
@keyframes pwCue{0%{transform:scaleY(0)}50%{transform:scaleY(1)}100%{transform:scaleY(1);opacity:0}}
.pw.is-started .pw-cue{animation:none;opacity:0}

/* the row that holds the sliding posters */
.pw-row{position:relative;flex:1 1 auto;min-height:0}
.pw-view{position:absolute;left:0;right:0;top:0;bottom:var(--floor);touch-action:pan-y;z-index:2}
.pw-track{position:absolute;left:0;top:0;height:100%;display:flex;align-items:flex-start;gap:clamp(22px,3.2vw,48px);width:max-content;will-change:transform}

/* posters */
.pw-card{position:relative;display:block;flex:none;height:calc(100% - 34px);margin-top:26px;transform-origin:50% 100%;will-change:transform,opacity;-webkit-tap-highlight-color:transparent;outline:none}
.pw-lift{position:relative;display:block;height:100%;transition:transform .8s cubic-bezier(.16,1,.3,1),opacity .6s ease}
.pw-frame{position:relative;display:block;height:100%;aspect-ratio:9/16;overflow:hidden;border-radius:3px;background:#1a1d33;
  box-shadow:0 0 0 5px #2a2314,0 0 0 7px var(--brass),0 18px 40px rgba(0,0,0,.45);transition:box-shadow .6s ease}
.pw-ph{position:absolute;inset:0;will-change:transform}
.pw-ph img{display:block;width:100%;height:100%;object-fit:cover;transition:transform 1.6s cubic-bezier(.16,1,.3,1)}
.pw-lamp{position:absolute;left:14%;right:14%;top:-17px;height:6px;border-radius:6px;background:var(--lamp);
  box-shadow:0 0 calc(10px + var(--f,0)*20px) calc(var(--f,0)*5px) rgba(255,226,168,.6)}
.pw-cone{position:absolute;inset:0 0 auto 0;height:42%;pointer-events:none;background:linear-gradient(to bottom,rgba(255,226,168,.30),transparent);clip-path:polygon(14% 0,86% 0,100% 100%,0 100%);opacity:calc(.22 + var(--f,0)*.78)}
.pw-shade{position:absolute;inset:auto 0 0 0;height:58%;pointer-events:none;background:linear-gradient(to top,rgba(5,6,15,.94),rgba(5,6,15,.55) 55%,transparent)}
.pw-shine{position:absolute;inset:0;pointer-events:none;background:linear-gradient(112deg,transparent 38%,rgba(255,255,255,.26) 50%,transparent 62%);transform:translateX(-130%)}
.pw-pool{position:absolute;left:-8%;right:-8%;bottom:-30px;height:34px;pointer-events:none;border-radius:50%;
  background:radial-gradient(closest-side,rgba(255,226,168,.55),transparent);opacity:calc(var(--f,0)*.55)}
.pw-arrow{display:inline-flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:999px;border:1px solid rgba(236,234,226,.6);
  transform:translateX(calc(var(--f,0)*6px));transition:background-color .4s,color .4s,border-color .4s}
.pw-line{display:block;height:1px;background:var(--lamp);transform:scaleX(var(--f,0));transform-origin:left}

@media(hover:hover){
  .pw-view:has(.pw-card:hover) .pw-card:not(:hover) .pw-lift{opacity:.55}
  .pw-card:hover .pw-lift,.pw-card:focus-visible .pw-lift{transform:translateY(-12px)}
  .pw-card:hover .pw-frame,.pw-card:focus-visible .pw-frame{box-shadow:0 0 0 5px #2a2314,0 0 0 7px #e9c98b,0 30px 60px rgba(0,0,0,.55),0 0 50px rgba(255,226,168,.18)}
  .pw-card:hover .pw-ph img,.pw-card:focus-visible .pw-ph img{transform:scale(1.07)}
  .pw-card:hover .pw-shine,.pw-card:focus-visible .pw-shine{transform:translateX(130%);transition:transform 1.2s cubic-bezier(.16,1,.3,1)}
  .pw-card:hover .pw-arrow,.pw-card:focus-visible .pw-arrow{background:var(--lamp);color:#101436;border-color:var(--lamp)}
}
.pw-card:focus-visible .pw-frame{outline:3px solid #95C9F4;outline-offset:6px}

/* the walking figure (moves in screen space, in the direction you scroll) */
.pw-person{position:absolute;left:0;bottom:calc(var(--nav) + 8px);height:min(104px,14svh);aspect-ratio:64/160;pointer-events:none;z-index:5;will-change:transform}
.pw-fig{width:100%;height:100%;overflow:visible}
.pw-person[data-dir="-1"] .pw-fig{transform:scaleX(-1)}
.pw-leg,.pw-arm{transform-box:fill-box;transform-origin:50% 0;animation:pwSwing .62s ease-in-out infinite alternate;animation-play-state:paused}
.pw-leg.b,.pw-arm.a{animation-direction:alternate-reverse}
.pw-body{animation:pwBob .62s ease-in-out infinite;animation-play-state:paused}
.pw-person.walking .pw-leg,.pw-person.walking .pw-arm,.pw-person.walking .pw-body{animation-play-state:running}
@keyframes pwSwing{from{transform:rotate(-24deg)}to{transform:rotate(24deg)}}
@keyframes pwBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-2px)}}
@media(prefers-reduced-motion:reduce){.pw-leg,.pw-arm,.pw-body,.pw-cue{animation:none}}

.pw-nav{display:none}
@media(min-width:768px){.pw-nav{display:flex}}
.pw-dot{width:10px;height:10px;border-radius:999px;border:1px solid rgba(255,226,168,.6);background:transparent;padding:0;transition:background-color .3s,transform .3s}
.pw-dot[aria-current="true"]{background:var(--lamp);transform:scale(1.3)}
`;

export default function ProjectWall({ items }) {
  const rootRef = useRef(null), trackRef = useRef(null), viewRef = useRef(null);
  const personRef = useRef(null), barRef = useRef(null), ghostRef = useRef(null);
  const api = useRef({ go: () => {} });
  const idxRef = useRef(0);
  const first = useRef(true);
  const [index, setIndex] = useState(0);
  const total = items.length;

  /* ---------- pinned scroll: the whole machine ---------- */
  useLayoutEffect(() => {
    const root = rootRef.current, track = trackRef.current, view = viewRef.current;
    const person = personRef.current, bar = barRef.current, ghost = ghostRef.current;
    if (!root || !track || !view || !person || !items.length) return undefined;
    const rm = reducedMotion();
    const cards = [...track.querySelectorAll('.pw-card')];
    const layers = cards.map((c) => c.querySelector('.pw-ph'));
    const seen = cards.map(() => -1);          // last focus distance per card, so off-screen ones cost nothing

    let vw = 1, distance = 1, centers = [], stops = [0];
    let target = 0, cur = 0, walking = false, dir = 1, active = 0, st = null;
    const setTrack = gsap.quickSetter(track, 'x', 'px');
    const setPerson = gsap.quickSetter(person, 'x', 'px');

    const measure = () => {
      vw = Math.max(1, root.clientWidth);
      const cw = cards[0].offsetWidth || 1;
      // padding lets the first and last poster reach the middle of the screen
      const pad = Math.max(16, (vw - cw) / 2);
      track.style.paddingLeft = `${pad}px`;
      track.style.paddingRight = `${pad}px`;
      distance = Math.max(1, track.offsetWidth - vw);
      centers = cards.map((c) => c.offsetLeft + c.offsetWidth / 2);
      stops = centers.map((c) => Math.min(1, Math.max(0, (c - vw / 2) / distance)));
      seen.fill(-1);
    };

    const apply = (p) => {
      const x = -p * distance;
      setTrack(x);
      setPerson(20 + p * (vw - (person.offsetWidth || 40) - 40));
      bar.style.transform = `scaleX(${p.toFixed(4)})`;
      root.classList.toggle('is-started', p > 0.005);

      let best = 0, bd = Infinity;
      for (let i = 0; i < cards.length; i++) {
        const off = centers[i] + x - vw / 2;              // px from the middle of the screen
        const ad = Math.abs(off);
        if (ad < bd) { bd = ad; best = i; }
        const dx = Math.max(-1, Math.min(1, off / (vw * 0.62)));
        const a = Math.abs(dx);
        if (a >= 1 && seen[i] >= 1) continue;
        seen[i] = a;
        const c = cards[i];
        c.style.transform = `perspective(1400px) translate3d(0,${(a * 26).toFixed(1)}px,0) rotateY(${(-dx * 16).toFixed(2)}deg) scale(${(1 - a * 0.17).toFixed(3)})`;
        c.style.opacity = (1 - a * 0.5).toFixed(3);
        c.style.setProperty('--f', Math.max(0, 1 - a * 1.7).toFixed(3));
        layers[i].style.transform = `translate3d(${(-dx * 7).toFixed(2)}%,0,0) scale(1.16)`;
      }
      ghost.style.transform = `translate3d(${((centers[best] + x - vw / 2) * 0.2).toFixed(1)}px,0,0)`;
      if (best !== active) { active = best; idxRef.current = best; setIndex(best); }
    };

    const tick = (_time, dtMs) => {
      const d = target - cur;
      if (Math.abs(d) * distance < 0.15) {
        if (cur !== target) { cur = target; apply(cur); }
        if (walking) { walking = false; person.classList.remove('walking'); }
        return;
      }
      cur += rm ? d : d * (1 - Math.exp(-Math.min(dtMs, 50) * 0.0085));
      const nd = d > 0 ? 1 : -1;
      if (nd !== dir) { dir = nd; person.dataset.dir = String(nd); }
      if (!walking) { walking = true; person.classList.add('walking'); }
      apply(cur);
    };

    measure();
    apply(0);
    gsap.ticker.add(tick);

    const ctx = gsap.context(() => {
      st = ScrollTrigger.create({
        trigger: root,
        start: 'top top',
        end: () => `+=${distance}`,
        pin: true,
        anticipatePin: 1,
        invalidateOnRefresh: true,
        onRefreshInit: measure,
        onRefresh: (self) => { target = cur = self.progress; apply(cur); },
        onUpdate: (self) => { target = self.progress; },
        snap: rm ? undefined : { snapTo: (v) => gsap.utils.snap(stops, v), duration: { min: 0.25, max: 0.65 }, delay: 0.1, ease: 'power2.out' },
      });

      if (!rm) {
        gsap.from('.pw-head [data-in]', { autoAlpha: 0, y: 24, duration: 1, stagger: 0.1, ease: 'power3.out', delay: 0.2 });
        gsap.from('.pw-frame', { autoAlpha: 0, y: 60, duration: 1.1, stagger: 0.07, ease: 'power3.out', delay: 0.25 });
        gsap.fromTo('.pw-lamp', { opacity: 0 }, { keyframes: [{ opacity: 0.95, duration: 0.07 }, { opacity: 0.15, duration: 0.1 }, { opacity: 0.8, duration: 0.07 }, { opacity: 1, duration: 0.25 }], stagger: 0.1, delay: 0.5 });
        gsap.from('.pw-person', { autoAlpha: 0, duration: 1, delay: 0.9 });
      }
    }, root);

    // jump to poster i by scrolling to its stop (the pin is driven by the page scroll)
    const go = (i) => {
      if (!st) return;
      const n = Math.min(items.length - 1, Math.max(0, i));
      scrollToY(st.start + stops[n] * (st.end - st.start));
    };
    api.current.go = go;

    // arrow keys, only while this section is the one on screen
    const onKey = (e) => {
      if (!st?.isActive || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.target.closest?.('input, textarea, select, [contenteditable="true"]')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); go(idxRef.current + 1); }
      else if (e.key === 'ArrowLeft') { e.preventDefault(); go(idxRef.current - 1); }
    };

    // sideways swipe or mouse drag moves one poster (vertical swipes still scroll the page)
    let sx = 0, sy = 0, down = false, swiped = false;
    const onDown = (e) => { sx = e.clientX; sy = e.clientY; down = true; };
    const onUp = (e) => {
      if (!down) return;
      down = false;
      const dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        swiped = true;
        setTimeout(() => { swiped = false; }, 80);
        go(idxRef.current + (dx < 0 ? 1 : -1));
      }
    };
    const onCancel = () => { down = false; };
    const onClickCapture = (e) => { if (swiped) { e.preventDefault(); e.stopPropagation(); } };

    window.addEventListener('keydown', onKey);
    view.addEventListener('pointerdown', onDown);
    view.addEventListener('pointerup', onUp);
    view.addEventListener('pointercancel', onCancel);
    view.addEventListener('click', onClickCapture, true);

    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener('keydown', onKey);
      view.removeEventListener('pointerdown', onDown);
      view.removeEventListener('pointerup', onUp);
      view.removeEventListener('pointercancel', onCancel);
      view.removeEventListener('click', onClickCapture, true);
      ctx.revert();
      api.current.go = () => {};
    };
  }, [items]);

  /* ---------- the ghost numeral rises into place when the focused poster changes ---------- */
  useEffect(() => {
    if (first.current) { first.current = false; return undefined; }
    if (reducedMotion()) return undefined;
    const t = gsap.fromTo('.pw-ghost span', { autoAlpha: 0, yPercent: 14 }, { autoAlpha: 1, yPercent: 0, duration: 0.7, ease: 'power3.out' });
    const c = gsap.fromTo('.pw-count', { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.45, ease: 'power2.out' });
    return () => { t.kill(); c.kill(); };
  }, [index]);

  if (!total) {
    return (
      <section data-nav="light" className="pw relative grid h-[100svh] w-full place-content-center text-center" aria-label="Our projects">
        <style>{STYLES}</style>
        <h1 className="font-[var(--serif)] text-4xl">Our projects</h1>
        <p className="mt-3 opacity-70">New projects are on their way.</p>
      </section>
    );
  }

  const prevOff = index <= 0, nextOff = index >= total - 1;

  return (
    <section ref={rootRef} data-nav="light" className="pw relative h-[100svh] w-full" aria-label="Our projects">
      <style>{STYLES}</style>

      <div className="pw-stage">
        <div className="pw-wall" aria-hidden="true" />
        <div className="pw-bloom" aria-hidden="true" />
        <div className="pw-ghost" aria-hidden="true"><span ref={ghostRef}>{numberOf(items[index], index)}</span></div>
        <div className="pw-plinth" aria-hidden="true" />
        <div className="pw-floor" aria-hidden="true" />

        {/* heading + where you are */}
        <div className="pw-head">
          <div>
            <p data-in className="text-[12px] font-medium uppercase tracking-[0.28em] text-[#ffe2a8]">Selected work</p>
            <h1 data-in className="mt-2 font-[var(--serif)] text-[clamp(2rem,4.2vw,4rem)] leading-none tracking-[-0.02em]">Our projects</h1>
            <p data-in className="mt-3 text-[14px] opacity-80">
              <i className="pw-cue" aria-hidden="true" />
              <span className="md:hidden">Scroll or swipe to walk the street. Tap a project to open it.</span>
              <span className="hidden md:inline">Scroll, swipe or use the arrows. Click a project to open it.</span>
            </p>
          </div>
          <div data-in className="text-right" aria-live="polite">
            <p className="pw-count font-[var(--serif)] text-[clamp(1.5rem,2.4vw,2.4rem)] leading-none tabular-nums">
              {pad(index + 1)} <span className="opacity-50">/ {pad(total)}</span>
            </p>
            <span className="mt-3 block h-px w-[clamp(110px,16vw,220px)] bg-white/20">
              <i ref={barRef} className="block h-full origin-left bg-[#ffe2a8]" style={{ transform: 'scaleX(0)' }} />
            </span>
            <div className="mt-3 hidden justify-end gap-2 md:flex" role="group" aria-label="Jump to project">
              {items.map((p, i) => (
                <button key={p.slug} type="button" className="pw-dot" aria-label={`Go to ${p.name}`} aria-current={i === index}
                  onClick={() => api.current.go(i)} />
              ))}
            </div>
          </div>
        </div>

        <div className="pw-row">
          <div ref={viewRef} className="pw-view">
            <div ref={trackRef} className="pw-track">
              {items.map((p, i) => (
                <Link
                  key={p.slug}
                  to={`/projects/${p.slug}`}
                  data-cursor="View"
                  draggable="false"
                  className="pw-card"
                  aria-label={`${p.name}${p.location ? `, ${p.location}` : ''}. View project`}
                >
                  <span className="pw-lift">
                    <span className="pw-lamp" aria-hidden="true" />
                    <span className="pw-frame">
                      <span className="pw-ph">
                        <img
                          src={p.img?.src} alt={p.img?.alt || p.name} width="540" height="960" draggable="false"
                          loading={i < 5 ? 'eager' : 'lazy'} decoding="async"
                        />
                      </span>
                      <span className="pw-cone" aria-hidden="true" />
                      <span className="pw-shade" aria-hidden="true" />
                      <span className="pw-shine" aria-hidden="true" />
                      <span className="pw-info absolute inset-x-0 bottom-0 block p-4 sm:p-5">
                        <span className="block text-[13px] font-medium tracking-[0.2em] text-[#ffe2a8]">{numberOf(p, i)}</span>
                        <span className="mt-1 block font-[var(--serif)] text-[clamp(1.25rem,1.9vw,2rem)] leading-[1.05]">{p.name}</span>
                        {(p.location || p.year) && <span className="mt-1 block text-[13px] opacity-80">{[p.location, p.year].filter(Boolean).join(' · ')}</span>}
                        <span className="pw-line mt-3" aria-hidden="true" />
                        <span className="mt-3 flex items-center justify-between text-[14px] font-medium">
                          View project
                          <span className="pw-arrow" aria-hidden="true">→</span>
                        </span>
                      </span>
                    </span>
                    <span className="pw-pool" aria-hidden="true" />
                  </span>
                </Link>
              ))}
            </div>
          </div>
        </div>

        {/* the person walking along the street */}
        <div ref={personRef} className="pw-person" data-dir="1" aria-hidden="true">
          <svg className="pw-fig" viewBox="0 0 64 160">
            <ellipse cx="32" cy="157" rx="18" ry="3" fill="rgba(0,0,0,.45)" />
            <g className="pw-body">
              <g className="pw-leg a"><rect x="24" y="86" width="8" height="66" rx="4" fill="#2a3060" /><rect x="22" y="148" width="14" height="6" rx="3" fill="#0b0d22" /></g>
              <g className="pw-leg b"><rect x="33" y="86" width="8" height="66" rx="4" fill="#3a4070" /><rect x="31" y="148" width="14" height="6" rx="3" fill="#0b0d22" /></g>
              <rect x="20" y="36" width="25" height="56" rx="10" fill="#6f9fd0" />
              <g className="pw-arm a"><rect x="14" y="40" width="8" height="46" rx="4" fill="#5b8bbd" /></g>
              <g className="pw-arm b"><rect x="43" y="40" width="8" height="46" rx="4" fill="#7fb0e0" /></g>
              <circle cx="32.5" cy="22" r="11" fill="#e9d9c8" />
              <path d="M21.5 20a11 11 0 0 1 22 0c-6-4-16-4-22 0Z" fill="#2a2420" />
            </g>
          </svg>
        </div>

        <div className="pw-vig" aria-hidden="true" />

        {/* big arrows (desktop and tablet; phones swipe) */}
        {[['prev', -1, '←', 'left-[1.5vw]', prevOff], ['next', 1, '→', 'right-[1.5vw]', nextOff]].map(([k, d, icon, pos, off]) => (
          <button
            key={k} type="button" aria-label={k === 'prev' ? 'Previous project' : 'Next project'}
            disabled={off}
            onClick={() => api.current.go(index + d)}
            className={`pw-nav ${pos} absolute top-[46%] z-20 h-16 w-16 items-center justify-center rounded-full border border-[#ffe2a8]/70 bg-[#0a0c1e]/80 text-2xl text-[#ffe2a8] backdrop-blur transition hover:bg-[#ffe2a8] hover:text-[#101436] disabled:pointer-events-none disabled:opacity-25`}
          >
            {icon}
          </button>
        ))}
      </div>
    </section>
  );
}