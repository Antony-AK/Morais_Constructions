import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, reducedMotion } from '../lib/gsap';
import useSplitReveal from '../lib/useSplitReveal';
import Reveal from '../lib/Reveal';
import imgArch1 from '../assests/img14.jpeg';


export function PageHero({ eyebrow, title, intro, image, children }) {
  const h = useRef(null);
  const band = useRef(null);
  useSplitReveal(h, { immediate: true, delay: 0.2, stagger: 0.12 });
  useLayoutEffect(() => {
    if (reducedMotion() || !band.current) return undefined;
    const ctx = gsap.context(() => {
      gsap.fromTo(band.current, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.5, ease: 'power4.inOut', delay: 0.5 });
      gsap.fromTo('.band-img', { scale: 1.2 }, { scale: 1, duration: 2.2, delay: 0.5 });
      gsap.to('.band-img', { yPercent: 8, ease: 'none', scrollTrigger: { trigger: band.current, start: 'top bottom', end: 'bottom top', scrub: true } });
    }, band);
    return () => ctx.revert();
  }, []);
  return (
    <header className="ph" data-nav="dark">
      <div className="shell ph-top">
        <p className="eyebrow">{eyebrow}</p>
        <h1 ref={h} className="h-xl">{title}</h1>
        <div className="ph-intro"><p className="small">{intro}</p>{children}</div>
      </div>
      {image && <div ref={band} className=" h-[800px] "><img className="band-img" src={imgArch1} alt={image.alt} width="2200" height="1600" decoding="async" fetchpriority="high" /></div>}
    </header>
  );
}

export function Rows({ items, title, eyebrow }) {
  return (
    <section className="shell rows" data-nav="dark">
      <Reveal className="rows-head"><p className="eyebrow">{eyebrow}</p><h2 className="h-lg">{title}</h2></Reveal>
      <Reveal as="ul" stagger={0.12} y={30} className="rows-list">
        {items.map((r, i) => (
          <li key={r.title}><span className="eyebrow">{String(i + 1).padStart(2, '0')}</span><h3 className="h-sm">{r.title}</h3><p className="small">{r.text}</p></li>
        ))}
      </Reveal>
    </section>
  );
}

export function Steps({ items, title, eyebrow }) {
  return (
    <section className="steps" data-nav="dark">
      <div className="shell">
        <Reveal><p className="eyebrow">{eyebrow}</p><h2 className="h-lg">{title}</h2></Reveal>
        <Reveal as="ol" stagger={0.1} y={30} className="steps-list">
          {items.map((s, i) => (<li key={s.title}><span className="eyebrow">{String(i + 1).padStart(2, '0')}</span><h3 className="h-md">{s.title}</h3><p className="small">{s.text}</p></li>))}
        </Reveal>
      </div>
    </section>
  );
}

export function Cta({ title = 'Have a plot, a plan or just an idea?', text = 'Tell us about it. We will reply with honest next steps.' }) {
  return (
    <section className="cta" data-nav="light">
      <div className="shell cta-in"><Reveal><span className="cta-rule" /><h2 className="h-lg">{title}</h2><p className="small">{text}</p></Reveal><Reveal delay={0.1}><Link to="/contact" className="btn solid cta-btn">Start a conversation <span aria-hidden="true">→</span></Link></Reveal></div>
    </section>
  );
}
