import { useLayoutEffect, useRef } from 'react';
import { gsap } from '../lib/gsap';
import { bridgeImage } from '../data/media';

const WORD = 'ORIEL / Architects & Builders';

export default function MarqueeReveal() {
  const root = useRef(null);

  useLayoutEffect(() => {
    const el = root.current;
    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();
      mm.add({ reduce: '(prefers-reduced-motion: reduce)', ok: '(prefers-reduced-motion: no-preference)' }, (c) => {
        // Infinite marquee: the track holds the phrase twice, so moving -50% loops seamlessly
        const loop = gsap.to('.mq-track', { xPercent: -50, duration: 26, ease: 'none', repeat: -1 });

        if (c.conditions.reduce) {
          loop.pause();
          gsap.set('.mq-img', { xPercent: -50, yPercent: -50, width: '100vw', height: '100vh', borderRadius: 0 });
          return undefined;
        }

        // Marquee speeds up with scroll velocity, then eases back
        gsap.to({}, {
          scrollTrigger: {
            trigger: el, start: 'top bottom', end: 'bottom top',
            onUpdate: (self) => {
              gsap.to(loop, { timeScale: 1 + Math.min(Math.abs(self.getVelocity()) / 250, 6), duration: 0.2, overwrite: true });
              gsap.to(loop, { timeScale: 1, duration: 0.9, delay: 0.2 });
            },
          },
        });

        gsap.set('.mq-img', { xPercent: -50, yPercent: -50, width: '26vw', height: '17vw', borderRadius: 22 });
        gsap.set('.mq-img img', { scale: 1.25 });

        // 1. Pinned: the small image grows to full screen
        const tl = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: { trigger: el, start: 'top top', end: '+=260%', pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1 },
        });
        tl.to('.mq-img', { width: '100vw', height: '100vh', borderRadius: 0, duration: 3, ease: 'power2.inOut' }, 0)
          .to('.mq-img img', { scale: 1, duration: 3, ease: 'power2.inOut' }, 0)
          .to({}, { duration: 0.6 }, 3);                      // short hold on the full-screen image

        // 2. Exit: while this section scrolls away toward the Explorer (one screen of scroll),
        //    the image drifts slower than the page (parallax), zooms slightly and fades slightly.
        const pin = tl.scrollTrigger;
        const exit = gsap.timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            start: () => pin.end,
            end: () => pin.end + window.innerHeight,
            scrub: true,
            invalidateOnRefresh: true,
          },
        });
        exit
          .to('.mq-marquee', { opacity: 0, duration: 0.05 }, 0)                     // hide the text so it can't show through
          .fromTo('.mq-img img', { y: 0, scale: 1 }, { y: '9vh', scale: 1.22, duration: 1, immediateRender: false }, 0)
          .fromTo('.mq-img', { opacity: 1 }, { opacity: 0.35, duration: 1, immediateRender: false }, 0);

        return () => {
          exit.scrollTrigger?.kill(); exit.kill();
          tl.scrollTrigger?.kill(); tl.kill();
          loop.kill();
        };
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={root} className="mq" aria-label="ORIEL">
      <div className="mq-marquee" aria-hidden="true">
        <div className="mq-track">
          <div className="mq-group"><span>{WORD}</span><span>{WORD}</span></div>
          <div className="mq-group"><span>{WORD}</span><span>{WORD}</span></div>
        </div>
      </div>

      <div className="mq-img">
        <img src={bridgeImage.src} alt="" width="1600" height="1000" decoding="async" />
      </div>
    </section>
  );
}