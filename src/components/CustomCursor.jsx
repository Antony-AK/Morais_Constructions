import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { gsap, reducedMotion } from '../lib/gsap';

/*
  Survey-marker cursor for an architecture + construction studio.
  - a small dot that follows instantly, and a ring with N/E/S/W survey ticks that follows with a soft lag
  - over links and buttons the ring grows and the ticks spin a half turn
  - over text fields it becomes a thin vertical text bar
  - over anything with data-cursor="View" (or Open, Drag, Play...) it becomes a solid brand-blue disc with that word
  - while a button is pressed it squeezes
  - a tiny X / Y coordinate readout sits beside it (like a drawing's grid reference); set COORDS to false to remove it
  Hidden on touch devices. Respects reduced motion (no lag, no spin).
*/

const COORDS = true;

const SEL_TEXT =
  'input:not([type=radio]):not([type=checkbox]):not([type=range]):not([type=submit]):not([type=button]), textarea, [contenteditable="true"]';
const SEL_HOVER = 'a, button, [role="button"], summary, label, select, [data-cursor-hover], .rollhost';

const readMode = (el) => {
  if (!el || !el.closest) return { mode: 'default', label: '' };
  const tagged = el.closest('[data-cursor]');
  if (tagged && tagged.dataset.cursor) return { mode: 'label', label: tagged.dataset.cursor };
  if (el.closest(SEL_TEXT)) return { mode: 'text', label: '' };
  if (el.closest(SEL_HOVER)) return { mode: 'hover', label: '' };
  return { mode: 'default', label: '' };
};

const STYLES = `
html.cursor-on, html.cursor-on * { cursor: none !important; }

.cur { display: contents; }
.cur-pos {
  position: fixed; left: 0; top: 0; width: 0; height: 0; z-index: 9999; pointer-events: none;
  mix-blend-mode: difference; opacity: 1; transition: opacity .3s ease;
}
.cur[data-visible="false"] .cur-pos { opacity: 0; }
.cur[data-mode="label"] .cur-pos-ring { mix-blend-mode: normal; }

.cur-dot {
  position: absolute; left: 0; top: 0; width: 6px; height: 6px; border-radius: 50%; background: #fff;
  translate: -50% -50%; transition: scale .35s cubic-bezier(.16,1,.3,1), opacity .3s ease;
}
.cur[data-mode="hover"] .cur-dot { scale: .5; }
.cur[data-mode="text"] .cur-dot, .cur[data-mode="label"] .cur-dot { opacity: 0; }
.cur[data-down="true"] .cur-dot { scale: .7; }

.cur-ring {
  position: absolute; left: 0; top: 0; width: 36px; height: 36px; border: 1.5px solid #fff; border-radius: 50%;
  translate: -50% -50%; scale: 1; color: #fff; display: flex; align-items: center; justify-content: center;
  transition: width .55s cubic-bezier(.16,1,.3,1), height .55s cubic-bezier(.16,1,.3,1), background-color .4s ease,
              border-color .4s ease, border-radius .4s ease, scale .3s cubic-bezier(.16,1,.3,1), color .3s ease;
}
.cur[data-mode="hover"] .cur-ring { width: 68px; height: 68px; background: rgba(255,255,255,.16); }
.cur[data-mode="text"] .cur-ring { width: 2px; height: 30px; border-width: 0; border-radius: 2px; background: #fff; }
.cur[data-mode="label"] .cur-ring { width: 104px; height: 104px; background: #95C9F4; border-color: transparent; color: #233B78; }
.cur[data-down="true"] .cur-ring { scale: .86; }

.cur-ticks { position: absolute; inset: 0; transition: transform .8s cubic-bezier(.16,1,.3,1), opacity .3s ease; }
.cur[data-mode="hover"] .cur-ticks { transform: rotate(180deg) scale(1.08); }
.cur[data-mode="text"] .cur-ticks, .cur[data-mode="label"] .cur-ticks { opacity: 0; }
.cur-tick { position: absolute; background: currentColor; }
.cur-tick.n { left: 50%; top: -7px; width: 1px; height: 7px; margin-left: -.5px; }
.cur-tick.s { left: 50%; bottom: -7px; width: 1px; height: 7px; margin-left: -.5px; }
.cur-tick.e { top: 50%; right: -7px; width: 7px; height: 1px; margin-top: -.5px; }
.cur-tick.w { top: 50%; left: -7px; width: 7px; height: 1px; margin-top: -.5px; }

.cur-label {
  font-family: var(--sans, system-ui, sans-serif); font-size: 12px; font-weight: 600; letter-spacing: .1em;
  text-transform: uppercase; opacity: 0; transform: scale(.7); transition: opacity .3s ease, transform .5s cubic-bezier(.16,1,.3,1);
}
.cur[data-mode="label"] .cur-label { opacity: 1; transform: scale(1); }

.cur-coords {
  position: absolute; left: 30px; top: 26px; color: #fff; white-space: nowrap; opacity: .7;
  font: 500 10px/1 ui-monospace, SFMono-Regular, Menlo, monospace; letter-spacing: .08em; transition: opacity .3s ease;
}
.cur:not([data-mode="default"]) .cur-coords { opacity: 0; }

@media (prefers-reduced-motion: reduce) {
  .cur-ring, .cur-dot, .cur-ticks, .cur-label { transition-duration: .01s; }
}
`;

export default function CustomCursor() {
  const rootRef = useRef(null), dotRef = useRef(null), ringRef = useRef(null), labelRef = useRef(null), coordsRef = useRef(null);

  useEffect(() => {
    const mq = window.matchMedia('(hover: hover) and (pointer: fine)');
    if (!mq.matches) return undefined;

    const html = document.documentElement;
    const root = rootRef.current;
    const rm = reducedMotion();

    const dx = gsap.quickTo(dotRef.current, 'x', { duration: rm ? 0 : 0.08, ease: 'power3' });
    const dy = gsap.quickTo(dotRef.current, 'y', { duration: rm ? 0 : 0.08, ease: 'power3' });
    const rx = gsap.quickTo(ringRef.current, 'x', { duration: rm ? 0 : 0.55, ease: 'power3' });
    const ry = gsap.quickTo(ringRef.current, 'y', { duration: rm ? 0 : 0.55, ease: 'power3' });

    let mode = 'default', label = '', shown = false, lastTarget = null, raf = 0, timers = [];
    const last = { x: -100, y: -100 };

    const apply = ({ mode: m, label: l }) => {
      if (m === mode && l === label) return;
      mode = m; label = l;
      root.dataset.mode = m;
      if (labelRef.current) labelRef.current.textContent = l;
    };
    const show = () => { shown = true; root.dataset.visible = 'true'; html.classList.add('cursor-on'); };
    const hide = () => { root.dataset.visible = 'false'; };
    const hardHide = () => { shown = false; hide(); html.classList.remove('cursor-on'); };

    const onMove = (e) => {
      if (e.pointerType === 'touch') { hardHide(); return; }
      last.x = e.clientX; last.y = e.clientY;
      if (!shown) {
        gsap.set([dotRef.current, ringRef.current], { x: e.clientX, y: e.clientY });
        show();
      }
      dx(e.clientX); dy(e.clientY); rx(e.clientX); ry(e.clientY);
      if (COORDS && coordsRef.current) {
        coordsRef.current.textContent = `X ${String(Math.round(e.clientX)).padStart(4, '0')}  Y ${String(Math.round(e.clientY)).padStart(4, '0')}`;
      }
      if (e.target !== lastTarget) { lastTarget = e.target; apply(readMode(e.target)); }
    };

    // re-read what is under the pointer when the page moves but the mouse does not (scroll, route change, modals)
    const recheck = () => {
      raf = 0;
      if (!shown) return;
      const el = document.elementFromPoint(last.x, last.y);
      lastTarget = el;
      apply(readMode(el));
    };
    const queueRecheck = () => { if (!raf) raf = requestAnimationFrame(recheck); };
    const onClick = () => { timers.push(setTimeout(queueRecheck, 450), setTimeout(queueRecheck, 1100)); };

    const onDown = (e) => { if (e.pointerType !== 'touch') root.dataset.down = 'true'; };
    const onUp = () => { root.dataset.down = 'false'; };
    const onLeaveDoc = () => hide();
    const onEnterDoc = () => { if (shown) root.dataset.visible = 'true'; };

    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', onUp, { passive: true });
    window.addEventListener('scroll', queueRecheck, { passive: true });
    window.addEventListener('click', onClick, true);
    window.addEventListener('blur', onLeaveDoc);
    html.addEventListener('mouseleave', onLeaveDoc);
    html.addEventListener('mouseenter', onEnterDoc);

    return () => {
      cancelAnimationFrame(raf);
      timers.forEach(clearTimeout);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
      window.removeEventListener('scroll', queueRecheck);
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('blur', onLeaveDoc);
      html.removeEventListener('mouseleave', onLeaveDoc);
      html.removeEventListener('mouseenter', onEnterDoc);
      html.classList.remove('cursor-on');
    };
  }, []);

  /* portalled to <body> so no parent transform / filter can break fixed positioning or the blend mode */
  return createPortal(
    <div ref={rootRef} className="cur" data-mode="default" data-visible="false" data-down="false" aria-hidden="true">
      <style>{STYLES}</style>
      <div className="cur-pos cur-pos-dot">
        <div ref={dotRef} className="cur-dot" />
      </div>
      <div className="cur-pos cur-pos-ring">
        <div ref={ringRef} style={{ position: 'absolute', left: 0, top: 0, width: 0, height: 0 }}>
          <div className="cur-ring">
            <div className="cur-ticks"><i className="cur-tick n" /><i className="cur-tick e" /><i className="cur-tick s" /><i className="cur-tick w" /></div>
            <span ref={labelRef} className="cur-label" />
          </div>
          {COORDS && <span ref={coordsRef} className="cur-coords">X 0000  Y 0000</span>}
        </div>
      </div>
    </div>,
    document.body
  );
}