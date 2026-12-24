
import { useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { gsap, reducedMotion } from '../lib/gsap';
import { scrollToY } from '../lib/smooth';
import useSplitReveal from '../lib/useSplitReveal';
import { media } from '../data/media';
import { useSiteData } from '../context/SiteDataContext';
import herovid from '../assests/morais_vidoe.mp4';

export default function Hero() {
  const { settings } = useSiteData();
  const hero = settings.hero || {};

  const root = useRef(null);
  const title = useRef(null);

  useSplitReveal(title, {
    immediate: true,
    delay: 0.7,
    stagger: 0.14,
  });

  useLayoutEffect(() => {
    let dead = false;
    let videoElement = null;

    const ctx = gsap.context(() => {
      if (reducedMotion()) return;

      // Shared scroll configuration
      const st = (extra = {}) => ({
        trigger: root.current,
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        invalidateOnRefresh: true,
        ...extra,
      });

      // Fog animation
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

      // Cinematic video intro
      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: 'power4.out' },
      });

      tl.fromTo(
        '.hero-img video',
        {
          clipPath: 'inset(0 0 100% 0)',
        },
        {
          clipPath: 'inset(0 0 0% 0)',
          duration: 1.5,
          ease: 'power4.inOut',
        }
      )
        .fromTo(
          '.hero-img video',
          {
            scale: 1.25,
          },
          {
            scale: 1.05,
            duration: 3,
            ease: 'power2.out',
          },
          0
        )
        .fromTo(
          '.hero-fog',
          {
            opacity: 1,
            yPercent: 0,
          },
          {
            opacity: 0.55,
            yPercent: 8,
            duration: 3.2,
            ease: 'power2.inOut',
          },
          0.6
        )
        .from(
          '.hero-fade',
          {
            y: 22,
            autoAlpha: 0,
            duration: 1,
            stagger: 0.12,
            clearProps: 'transform,opacity,visibility',
          },
          1.5
        );

      // Wait for the video to provide a frame before revealing it
      videoElement = root.current.querySelector('.hero-img video');

      const playIntro = () => {
        if (!dead) {
          tl.play();
        }
      };

      if (videoElement) {
        if (videoElement.readyState >= 2) {
          playIntro();
        } else {
          videoElement.addEventListener('loadeddata', playIntro, {
            once: true,
          });
        }
      }

      // Parallax on video wrapper
      gsap.to('.hero-parallax', {
        scale: 1.12,
        yPercent: 5,
        ease: 'none',
        force3D: true,
        scrollTrigger: st(),
      });

      // Hero mist
      gsap.to('.hero-mist', {
        opacity: 1,
        ease: 'none',
        scrollTrigger: st({
          start: '40% top',
          end: 'bottom 30%',
        }),
      });

      // Hero text scroll movement
      gsap.to('.hero-copy', {
        yPercent: -18,
        opacity: 0.2,
        ease: 'none',
        force3D: true,
        scrollTrigger: st(),
      });
    }, root);

    return () => {
      dead = true;

      if (videoElement) {
        videoElement.removeEventListener('loadeddata', () => {});
      }

      ctx.revert();
    };
  }, []);

  // Scroll to structure section
  const toStructure = (e) => {
    e.preventDefault();

    const el = document.getElementById('structure');

    if (el) {
      scrollToY(
        el.getBoundingClientRect().top +
          window.scrollY +
          window.innerHeight * 0.9
      );
    }
  };

  return (
    <section
      ref={root}
      className="hero"
      data-nav="light"
      aria-label="Introduction"
    >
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

          <a
            href="#structure"
            onClick={toStructure}
            className="ulink"
          >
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
