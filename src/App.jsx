import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import { gsap, ScrollTrigger, reducedMotion } from './lib/gsap';
import { initSmoothScroll, scrollToY } from './lib/smooth';
import { media } from './data/media';
import LogoIntro from './intro/LogoIntro';
import Nav from './components/Nav';
import SiteDock from './components/SiteDock';
import Footer from './components/Footer';
import ScrollProgress from './components/ScrollProgress';
import Home from './pages/Home';
import About from './pages/About';
import Projects from './pages/Projects';
import ProjectDetail from './pages/ProjectDetail';
import Services from './pages/Services';
import Catalog from './pages/Catalog';
import Architecture from './pages/Architecture';
import Construction from './pages/Construction';
import Contact from './pages/Contact';
import CustomCursor from "./components/CustomCursor";

export default function App() {
  const { pathname } = useLocation();
  const main = useRef(null);
  const first = useRef(true);

  // 'playing' -> 'reveal' (site mounts under the fading overlay) -> 'done'
  // Intro only plays when the visit starts on the homepage.
  const [phase, setPhase] = useState(() => (window.location.pathname === '/' ? 'playing' : 'done'));

  useEffect(() => {
    history.scrollRestoration = 'manual';
    return initSmoothScroll();
  }, []);

  useLayoutEffect(() => {
    if (phase === 'done') delete document.body.dataset.intro;
    else document.body.dataset.intro = phase;
    document.documentElement.classList.toggle('intro-lock', phase === 'playing');
  }, [phase]);

  useLayoutEffect(() => {
    scrollToY(0, true);
    if (!first.current && !reducedMotion()) {
      gsap.fromTo(main.current, { opacity: 0, y: 24 }, { opacity: 1, y: 0, duration: 0.9, clearProps: 'transform,opacity' });
    }
    first.current = false;
    const t = setTimeout(() => ScrollTrigger.refresh(), 250);
    return () => clearTimeout(t);
  }, [pathname]);

  return (
    <>
      <a href="#main" className="sr-only">Skip to content</a>
      <ScrollProgress />
      <Nav />
      <main id="main" ref={main}>
        {phase !== 'playing' && (
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<About />} />
            <Route path="/projects" element={<Projects />} />
            <Route path="/projects/:slug" element={<ProjectDetail />} />
            <Route path="/services" element={<Services />} />
            <Route path="/catalog" element={<Catalog />} />
            <Route path="/catalogs" element={<Catalog />} />
            <Route path="/architecture" element={<Architecture />} />
            <Route path="/construction" element={<Construction />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="*" element={<Home />} />
          </Routes>
        )}
      </main>
      <Footer />
      <SiteDock />
      <CustomCursor />
      {phase !== 'done' && (
        <LogoIntro
          preload={media.hero.src}
          onReveal={() => { setPhase('reveal'); setTimeout(() => ScrollTrigger.refresh(), 300); }}
          onDone={() => setPhase('done')}
        />
      )}
    </>
  );
}
