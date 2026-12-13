import { useRef } from 'react';
import { gsap, reducedMotion } from '../lib/gsap';

export default function MagneticButton({ children, className = '', strength = 0.28, as: Tag = 'div', ...rest }) {
  const ref = useRef(null);

  const onMove = (e) => {
    if (reducedMotion() || e.pointerType !== 'mouse') return;
    const el = ref.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = (e.clientX - (rect.left + rect.width / 2)) * strength;
    const y = (e.clientY - (rect.top + rect.height / 2)) * strength;
    gsap.to(el, { x, y, duration: 0.45, ease: 'power3.out' });
  };

  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    gsap.to(el, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)' });
  };

  return (
    <Tag
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={`inline-block will-change-transform ${className}`}
      {...rest}
    >
      {children}
    </Tag>
  );
}
