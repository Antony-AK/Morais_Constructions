import { useLayoutEffect } from 'react';
import { gsap, SplitText, ScrollTrigger, reducedMotion } from './gsap';

/**
 * Line-mask reveal using GSAP SplitText (re-splits on resize/font load via autoSplit).
 * opts: { trigger: true | 'top 85%' | false (play immediately), delay, by: 'lines'|'words', stagger }
 */
export default function useSplitReveal(ref, { start = 'top 85%', immediate = false, delay = 0, by = 'lines', stagger = 0.1, scrub = false } = {}) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return undefined;
    let split;
    const ctx = gsap.context(() => {
      split = SplitText.create(el, {
        type: 'lines,words', mask: by === 'lines' ? 'lines' : undefined, autoSplit: true,
        onSplit(self) {
          const targets = by === 'lines' ? self.lines : self.words;
          const vars = by === 'lines'
            ? { yPercent: 110, duration: 1.2, stagger, delay, ease: 'power4.out' }
            : { opacity: 0.12, duration: 0.6, stagger: 0.04, ease: 'none' };
          const st = immediate ? undefined : { trigger: el, start, once: !scrub, scrub: scrub ? 0.6 : false, end: scrub ? 'bottom 55%' : undefined };
          return gsap.from(targets, { ...vars, scrollTrigger: st });
        },
      });
    }, el);
    return () => { ctx.revert(); split?.revert(); };
  }, [ref, start, immediate, delay, by, stagger, scrub]);
}
