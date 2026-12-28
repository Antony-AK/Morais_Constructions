import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, reducedMotion } from '../lib/gsap';
import { scrollToY } from '../lib/smooth';
import useSplitReveal from '../lib/useSplitReveal';
import { media } from '../data/media';
import { useSiteData } from '../context/SiteDataContext';
import herovid from '../assests/morais_vidoe.mp4';

/* Start downloading the video as soon as the app loads (while the logo intro is
   still playing), so it is ready when the hero appears. */
let warmVideo = null;
if (typeof window !== 'undefined' && window.location.pathname === '/') {
  warmVideo = document.createElement('video');
  warmVideo.muted = true;
  warmVideo.preload = 'auto';
  warmVideo.src = herovid;
  warmVideo.load();
}

export default function Hero() {
  const { settings } = useSiteData();
  const hero = settings.hero || {};

  const root = useRef(null);
  const title = useRef(null);

  useSplitReveal(title, { immediate: true, delay: 0.15, stagger: 0.08 });

  useLayoutEffect(() => {
    const ctx = gsap.context(() => {
      if (reducedMotion()) return;

      const st = (extra = {}) => ({
        trigger: root.current,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        invalidateOnRefresh: true,
        ...extra,
      });

      // Fog drift
      gsap.to('.fog-blob', {
        xPercent: (i) => (i % 2 ? 12 : -12),
        duration: 9,
        yoyo: true,
        repeat: -1,
        ease: 'sine.inOut',
        stagger: 1.2,
        force3D: true,
        scrollTrigger: {
          trigger: root.current,
          start: 'top bottom',
          end: 'bottom top',
          toggleActions: 'play pause resume pause',
        },
      });

      // Intro: starts at once, never waits for the video (the poster is already there).
      // Only transform and opacity are animated, which stays smooth.
      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .fromTo('.hero-img video', { scale: 1.15 }, { scale: 1.05, duration: 2, force3D: true }, 0)
        .fromTo('.hero-fog', { opacity: 1, yPercent: 0 }, { opacity: 0.55, yPercent: 8, duration: 1.6, ease: 'power2.inOut' }, 0)
        .from('.hero-fade', { y: 22, autoAlpha: 0, duration: 0.7, stagger: 0.08, clearProps: 'transform,opacity,visibility' }, 0.4);

      // Scroll effects
      gsap.to('.hero-parallax', { scale: 1.12, yPercent: 5, ease: 'none', force3D: true, scrollTrigger: st() });
      gsap.to('.hero-mist', { opacity: 1, ease: 'none', scrollTrigger: st({ start: '40% top', end: 'bottom 30%' }) });
      gsap.to('.hero-copy', { yPercent: -18, opacity: 0.2, ease: 'none', force3D: true, scrollTrigger: st() });
    }, root);

    return () => ctx.revert();
  }, []);

  // Scroll to structure section
  const toStructure = (e) => {
    e.preventDefault();
    const el = document.getElementById('structure');
    if (el) scrollToY(el.getBoundingClientRect().top + window.scrollY + window.innerHeight * 0.9);
  };

  return (
    <section ref={root} className="hero" data-nav="light" aria-label="Introduction">
      {/* Video background */}
      <div className="hero-img">
        <div className="hero-parallax">
          <video
            src={herovid}
            autoPlay
            muted
            loop
            playsInline
            preload="auto"
            poster={hero.image || media.hero.src}
            aria-hidden="true"
          />
        </div>
        <div className="hero-shade" aria-hidden="true" />
      </div>

      {/* Fog effects */}
      <div className="hero-fog" aria-hidden="true">
        <i className="fog-blob" style={{ left: '-10%' }} />
        <i className="fog-blob" style={{ left: '25%' }} />
        <i className="fog-blob" style={{ left: '55%' }} />
        <i className="fog-blob" style={{ left: '80%' }} />
      </div>

      <div className="hero-mist" aria-hidden="true" />

      {/* Hero content */}
      <div className="hero-copy shell">
        <h1 ref={title} className="h-xl">
          {hero.headlineLine1 || 'Drawn with care.'}
          <br />
          {hero.headlineLine2 || 'Built to last.'}
        </h1>

        <div className="hero-links hero-fade">
          <Link to="/projects" className="ulink">
            Explore projects <span aria-hidden="true">→</span>
          </Link>
          <a href="#structure" onClick={toStructure} className="ulink">
            See how it&rsquo;s built <span aria-hidden="true">→</span>
          </a>
        </div>
      </div>

      {/* Hero metadata */}
      <div className="hero-meta shell hero-fade">
        <span>{hero.metaLeft || 'Featured residence'}</span>
        <span>{hero.metaCenter || 'Private villa'}</span>
        <span>{hero.metaYear || '2026'}</span>
        <span>Scroll</span>
      </div>

      <p className="hero-tag hero-fade">
        {hero.subtag || 'Architecture and construction, under one roof.'}
      </p>
    </section>
  );
}