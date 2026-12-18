import { useLayoutEffect, useRef } from 'react';
import { gsap, SplitText, reducedMotion } from '../lib/gsap';
import { useSiteData } from '../context/SiteDataContext';

export default function Statement() {
  const { settings } = useSiteData();
  const st = settings.statement || {};
  const root = useRef(null);
  useLayoutEffect(() => {
    const el = root.current;
    if (reducedMotion()) { el.style.background = 'var(--paper)'; return undefined; }
    const ctx = gsap.context(() => {
      gsap.fromTo(el, { backgroundColor: '#EFE8D9' }, { backgroundColor: '#FBFAF7', ease: 'none', scrollTrigger: { trigger: el, start: 'top 85%', end: 'top 25%', scrub: true } });
      const words = new SplitText('.st-text', { type: 'words' }).words;
      gsap.from(words, { opacity: 0.1, stagger: 0.06, ease: 'none', scrollTrigger: { trigger: el, start: 'top 55%', end: 'bottom 70%', scrub: 0.6 } });
    }, el);
    return () => ctx.revert();
  }, []);
  return (
    <section ref={root} className="st" data-nav="dark" aria-label="Our belief">
      <p className="eyebrow">{st.eyebrow || 'Our belief'}</p>
      <h2 className="st-text h-lg">{st.line1 || 'Not every home needs to be grand.'}<br />{st.line2 || 'Every home needs to be right.'}</h2>
    </section>
  );
}
