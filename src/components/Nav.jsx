import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import { getLenis } from '../lib/smooth';
import { useSiteData } from '../context/SiteDataContext';
import logo from '../assests/mc_logo.png'

const Grid = () => (<svg viewBox="0 0 12 12" aria-hidden="true"><circle cx="2" cy="2" r="1.3"/><circle cx="6" cy="2" r="1.3"/><circle cx="10" cy="2" r="1.3"/><circle cx="2" cy="6" r="1.3"/><circle cx="6" cy="6" r="1.3"/><circle cx="10" cy="6" r="1.3"/><circle cx="2" cy="10" r="1.3"/><circle cx="6" cy="10" r="1.3"/><circle cx="10" cy="10" r="1.3"/></svg>);



export default function Nav() {
  const { settings: site } = useSiteData();
  const navLinks = site.navLinks || [];
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [theme, setTheme] = useState('dark');
  const menu = useRef(null);
  const firstRun = useRef(true);

const [atTop, setAtTop] = useState(() => window.scrollY <= 10);

useEffect(() => {
  const handleScroll = () => {
    setAtTop(window.scrollY <= 10);
  };

  handleScroll();

  window.addEventListener('scroll', handleScroll, { passive: true });

  return () => {
    window.removeEventListener('scroll', handleScroll);
  };
}, [pathname]);

  

  

  // Theme follows the section under the nav: sections declare data-nav="light" | "dark".
  useEffect(() => {
    const t = setTimeout(() => {
      ScrollTrigger.getAll().filter((s) => s.vars.id === 'nav-theme').forEach((s) => s.kill());
      document.querySelectorAll('[data-nav]').forEach((el) => {
        ScrollTrigger.create({ id: 'nav-theme', trigger: el, start: 'top 40px', end: 'bottom 40px', onToggle: (s) => s.isActive && setTheme(el.dataset.nav) });
      });
    }, 350);
    return () => clearTimeout(t);
  }, [pathname]);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    const l = getLenis();
    if (open) { l?.stop(); document.body.style.overflow = 'hidden'; } else { l?.start(); document.body.style.overflow = ''; }
    const key = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('keydown', key);
    return () => { window.removeEventListener('keydown', key); document.body.style.overflow = ''; };
  }, [open]);

  useLayoutEffect(() => {
    const el = menu.current;
    if (firstRun.current) { firstRun.current = false; return undefined; }
    const items = el.querySelectorAll('li a');
    gsap.killTweensOf([el, items]);
    const fast = reducedMotion();
    if (open) {
      gsap.set(el, { autoAlpha: 1 });
      gsap.fromTo(el, { clipPath: 'inset(0 0 100% 0)' }, { clipPath: 'inset(0 0 0% 0)', duration: fast ? 0 : 0.9, ease: 'power4.inOut' });
      gsap.fromTo(items, { yPercent: 110 }, { yPercent: 0, duration: fast ? 0 : 1, stagger: 0.07, delay: fast ? 0 : 0.4, ease: 'power4.out' });
    } else {
      gsap.to(el, { clipPath: 'inset(0 0 100% 0)', duration: fast ? 0 : 0.7, ease: 'power4.inOut', onComplete: () => gsap.set(el, { autoAlpha: 0 }) });
    }
    return undefined;
  }, [open]);

  return (
    <>
{ atTop && (
  <header
    className={`nav ${open ? 'menu-open' : ''}`}
    data-theme={theme}
  >        <Link to="/" className="brand" aria-label={`${site.name} home`}><img
          src={logo}
          className="h-8 w-28 object-cover ms-5 z-99"
          alt=""
        />
        <div className="flex flex-col justify-center items-start">
  <span
    className="text-[1.03rem] font-extrabold font-sans ms-9"
    style={{ color: '#233B78' }}
  >
    Morais
  </span>

  <span
    className="text-[0.6rem] font-medium ms-7 -mt-1"
    style={{ color: '#233B78' }}
  >
    Constructions
  </span>
</div>
        </Link>
        {/* <button type="button" className="menu-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls="site-menu">{open ? 'Close' : 'Menu'}<Grid /></button> */}
      </header>
)}
      <div ref={menu} id="site-menu" className="menu" style={{ visibility: 'hidden', clipPath: 'inset(0 0 100% 0)' }} role="dialog" aria-label="Site menu" aria-hidden={!open}>
        <nav aria-label="Primary"><ul>
          {navLinks.map((l, i) => (<li key={l.to}><Link to={l.to} tabIndex={open ? 0 : -1}>{l.label}<small>{String(i + 1).padStart(2, '0')}</small></Link></li>))}
        </ul></nav>
        <div className="menu-foot"><span>{site.email}</span><span>{site.tagline}</span></div>
      </div>
    </>
  );
}
