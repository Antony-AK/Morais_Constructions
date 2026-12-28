import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import { scrollToY } from '../lib/smooth';
import ExplorerScene, { STEPS } from '../lib/ExplorerScene';
import { media, modelUrl, bridgeImage } from '../data/media';

// Scroll length, in screen heights. Change these two numbers to tune the feel.
const INTRO_SCREENS = 0.5; // opening photograph (was 1)
const STEP_SCREENS = 0.4; // each of the views (was 1)
const PIN_SCREENS = INTRO_SCREENS + STEP_SCREENS * STEPS.length; // 4.1 for 9 views (was 10)
const INTRO = INTRO_SCREENS / PIN_SCREENS; // share of the pin used by the opening photograph
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

export default function Explorer() {
  const root = useRef(null);
  const canvasHost = useRef(null);
  const scene = useRef(null);
  const trig = useRef(null);
  const bar = useRef(null);
  const [step, setStep] = useState(0);
  const [failed, setFailed] = useState(false);
  const [hint, setHint] = useState(true);
  const prev = useRef(0);
  const intro = useRef(null);

  // WebGL scene lifecycle
  useEffect(() => {
    let s;
    try {
      s = new ExplorerScene(canvasHost.current, { modelUrl, reduced: reducedMotion() });
      s.onDrag = () => setHint(false);
      scene.current = s;
    } catch (e) { setFailed(true); }
    return () => { s?.dispose(); scene.current = null; };
  }, []);

  // Scroll-driven steps
  useLayoutEffect(() => {
    const el = root.current;
    const ctx = gsap.context(() => {
      const st = ScrollTrigger.create({
        trigger: el, start: 'top top', end: `+=${PIN_SCREENS * 100}%`, pin: true, anticipatePin: 1,
        onUpdate: (self) => {
          const p = self.progress;
          const ip = clamp(p / INTRO, 0, 1);
          el.style.setProperty('--intro', ip.toFixed(4));
          if (intro.current) intro.current.style.visibility = ip >= 1 ? 'hidden' : 'visible';
          const sp = clamp((p - INTRO) / (1 - INTRO), 0, 0.9999);
          if (bar.current) bar.current.style.transform = `scaleX(${sp.toFixed(4)})`;
          setStep(Math.floor(sp * STEPS.length));
        },
      });
      trig.current = st;
      // Keep rendering one frame before/after the pin so the canvas never flashes empty
      ScrollTrigger.create({
        trigger: el, start: 'top bottom', end: () => `+=${window.innerHeight * (PIN_SCREENS + 2.1)}`, invalidateOnRefresh: true,
        onToggle: (self) => scene.current?.setVisible(self.isActive),
        onRefresh: (self) => scene.current?.setVisible(self.isActive),
      });
    }, el);
    return () => ctx.revert();
  }, []);

  // React to step changes: camera/material tween + text swap
  useEffect(() => {
    scene.current?.setStep(step);
    if (step !== prev.current && !reducedMotion()) {
      const dir = step > prev.current ? 1 : -1;
      gsap.fromTo(root.current.querySelectorAll('.ex-swap'), { yPercent: 105 * dir }, { yPercent: 0, duration: 0.9, stagger: 0.06, ease: 'power4.out' });
    }
    gsap.to('.ex-sky', { opacity: step === 0 ? 1 : 0, duration: 1.4 });
    if (step > 1) setHint(false);
    prev.current = step;
  }, [step]);

  const jump = (i) => {
    const st = trig.current; if (!st) return;
    scrollToY(st.start + (INTRO + ((i + 0.5) / STEPS.length) * (1 - INTRO)) * (st.end - st.start));
  };
  // jump past the whole section, to whatever comes after it
  const skip = () => {
    const st = trig.current; if (!st) return;
    scrollToY(st.end + root.current.offsetHeight);
  };
  const s = STEPS[step];

  return (
    <section ref={root} id="structure" className="ex" data-nav="light" aria-label="Interactive structure explorer" style={{ '--intro': 0 }}>
      <div className="ex-blue" aria-hidden="true" />
      <div className="ex-sky" aria-hidden="true"><i /><i /><i /></div>
      <div ref={canvasHost} className="ex-canvas" />
      {failed && <p className="ex-fail">3D preview isn&rsquo;t available on this device.</p>}

      <div ref={intro} className="ex-intro" aria-hidden="true"><img src={bridgeImage.src} alt="" /></div>

      <div className="ex-ui">
        <div className="ex-left">
          <span className="eyebrow ex-kicker"><i />Structure</span>
          <div className="mask"><h2 className="ex-title ex-swap">{s.title}</h2></div>
          <div className="mask"><p className="eyebrow ex-sub ex-swap">{s.sub}</p></div>
        </div>
        <div className="ex-right"><div className="mask"><span className="ex-num ex-swap">{String(step + 1).padStart(2, '0')}</span></div><span className="eyebrow">of {String(STEPS.length).padStart(2, '0')}</span></div>
        <div className={`ex-hint eyebrow ${hint ? '' : 'gone'}`} aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.4"><path d="M3 12a9 9 0 0 1 15-6.7M21 12a9 9 0 0 1-15 6.7M18 2v4h-4M6 22v-4h4" /></svg>Drag to rotate</div>
        <div className="ex-progress" aria-hidden="true"><i ref={bar} />{STEPS.map((_, i) => <b key={i} style={{ left: `${(i / (STEPS.length - 1)) * 100}%` }} />)}</div>
        <nav className="ex-dots" aria-label="Structure steps">{STEPS.map((t, i) => (<button key={t.key} type="button" className={i === step ? 'on' : ''} onClick={() => jump(i)} aria-label={`${t.title}, step ${i + 1}`} aria-current={i === step} />))}</nav>
        <button
          type="button"
          className="eyebrow ex-skip"
          onClick={skip}
          style={{ position: 'absolute', top: 88, left: '50%', transform: 'translateX(-50%)', pointerEvents: 'auto', whiteSpace: 'nowrap', padding: '10px 18px', borderRadius: 999, border: '1px solid rgba(255,255,255,0.3)', background: 'rgba(0,0,0,0.4)', color: '#fff', cursor: 'pointer' }}
        >
          Skip section
        </button>
      </div>
    </section>
  );
}