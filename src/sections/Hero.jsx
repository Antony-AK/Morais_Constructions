import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, reducedMotion } from '../lib/gsap';
import { scrollToY } from '../lib/smooth';
import useSplitReveal from '../lib/useSplitReveal';
import { media } from '../data/media';

export default function Hero() {
  const root = useRef(null);
  const title = useRef(null);
  useSplitReveal(title, { immediate: true, delay: 0.7, stagger: 0.14 });

  useLayoutEffect(() => {
    let dead = false;
    const ctx = gsap.context(() => {
      if (reducedMotion()) return;            // no drift, no parallax, everything simply visible

      // Shared scroll config: scrubbed against the hero, re-measured on resize
      const st = (extra = {}) => ({
        trigger: root.current, start: 'top top', end: 'bottom top',
        scrub: true, invalidateOnRefresh: true, ...extra,
      });

      // Fog drift: only runs while the hero is on screen
      gsap.to('.fog-blob', {
        xPercent: (i) => (i % 2 ? 12 : -12), duration: 9, yoyo: true, repeat: -1,
        ease: 'sine.inOut', stagger: 1.2, force3D: true,
        scrollTrigger: { trigger: root.current, start: 'top bottom', end: 'bottom top', toggleActions: 'play pause resume pause' },
      });

      // Intro: paused until the image is decoded, so the reveal never plays on an empty box
      const tl = gsap.timeline({ paused: true, defaults: { ease: 'power4.out' } });
      tl.fromTo('.hero-img', { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: 1.5, ease: 'power4.inOut' })
        .fromTo('.hero-img img', { scale: 1.25 }, { scale: 1.05, duration: 3, ease: 'power2.out' }, 0)
        .fromTo('.hero-fog', { opacity: 1, yPercent: 0 }, { opacity: 0.55, yPercent: 8, duration: 3.2, ease: 'power2.inOut' }, 0.6)
        .from('.hero-fade', { y: 22, autoAlpha: 0, duration: 1, stagger: 0.12, clearProps: 'transform,opacity,visibility' }, 1.5);

      const img = root.current.querySelector('.hero-img img');
      const play = () => { if (!dead) tl.play(); };
      if (img && img.decode) img.decode().then(play, play); else play();

      // Parallax on the WRAPPER (the intro owns the <img>, so they never fight)
      gsap.to('.hero-parallax', { scale: 1.12, yPercent: 5, ease: 'none', force3D: true, scrollTrigger: st() });
      gsap.to('.hero-mist', { opacity: 1, ease: 'none', scrollTrigger: st({ start: '40% top', end: 'bottom 30%' }) });
      gsap.to('.hero-copy', { yPercent: -18, opacity: 0.2, ease: 'none', force3D: true, scrollTrigger: st() });
    }, root);

    return () => { dead = true; ctx.revert(); };
  }, []);

  const toStructure = (e) => {
    e.preventDefault();
    const el = document.getElementById('structure');
    if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY + window.innerHeight * 0.9);
  };

  return (
    <section ref={root} className="hero" data-nav="light" aria-label="Introduction">
      <div className="hero-img">
        <div className="hero-parallax">
          <img src={media.hero.src} alt={media.hero.alt} width="2400" height="1500" fetchPriority="high" decoding="async" />
        </div>
        <div className="hero-shade" aria-hidden="true" />
      </div>
      <div className="hero-fog" aria-hidden="true"><i className="fog-blob" style={{ left: '-10%' }} /><i className="fog-blob" style={{ left: '25%' }} /><i className="fog-blob" style={{ left: '55%' }} /><i className="fog-blob" style={{ left: '80%' }} /></div>
      <div className="hero-mist" aria-hidden="true" />
      <div className="hero-copy shell">
        <h1 ref={title} className="h-xl">Drawn with care.<br />Built to last.</h1>
        <div className="hero-links hero-fade">
          <Link to="/projects" className="ulink">Explore projects <span aria-hidden="true">→</span></Link>
          <a href="#structure" onClick={toStructure} className="ulink">See how it&rsquo;s built <span aria-hidden="true">→</span></a>
        </div>
      </div>
      <div className="hero-meta shell hero-fade"><span>Featured residence</span><span>Private villa</span><span>2026</span><span>Scroll</span></div>
      <p className="hero-tag hero-fade">Architecture and construction, under one roof.</p>
    </section>
  );
}