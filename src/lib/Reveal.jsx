import { useLayoutEffect, useRef } from 'react';
import { gsap, reducedMotion } from './gsap';

export default function Reveal({ as: Tag = 'div', y = 40, delay = 0, stagger = 0, className = '', children, ...rest }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reducedMotion()) return undefined;
    const ctx = gsap.context(() => {
      gsap.from(stagger ? el.children : el, { y, autoAlpha: 0, duration: 1.1, delay, stagger, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    }, el);
    return () => ctx.revert();
  }, [y, delay, stagger]);
  return <Tag ref={ref} className={className} {...rest}>{children}</Tag>;
}
