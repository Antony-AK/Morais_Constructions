import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { gsap, ScrollTrigger, reducedMotion } from '../lib/gsap';
import { useSiteData } from '../context/SiteDataContext';
import { api, getApiError } from '../lib/api';

const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const services = ['Architecture', 'Construction', 'Architecture + Construction', 'Painting', 'Plumbing', 'Remodeling', 'Demolishing', 'Not sure yet'];
const budgets = ['Under ₹1 Cr', '₹1–3 Cr', '₹3–6 Cr', '₹6 Cr and above', 'Not sure yet'];
const EMPTY = { name: '', email: '', service: '', budget: '', message: '' };
const SMOOTH_SCROLL = true;

const validate = (v) => {
  const e = {};
  if (v.name.trim().length < 2) e.name = 'Enter your full name.';
  if (!emailRe.test(v.email.trim())) e.email = 'Enter a valid email, like name@example.com.';
  if (!v.service) e.service = 'Choose what you need.';
  if (!v.budget) e.budget = 'Choose an approximate budget.';
  if (v.message.trim().length < 20) e.message = 'Tell us a little more, at least 20 characters.';
  return e;
};

const STYLES = `
.ct{--bg:#fff;--fg:#101436;--ac:#2B3AFF;--err:#D63A2F;background:var(--bg);color:var(--fg)}
.roll{position:relative;display:inline-flex;overflow:hidden;line-height:1.25;vertical-align:bottom}
.roll-row{display:inline-flex}.roll-row.alt{position:absolute;left:0;top:100%}
.roll-c{display:inline-block;transition:transform .6s cubic-bezier(.76,0,.24,1)}
.rollhost:hover .roll-c,.rollhost:focus-visible .roll-c{transform:translateY(-100%)}
.ct-ln{display:block;overflow:hidden;padding:.05em 0 .14em}
.ct-ln>span{display:block;will-change:transform}
.ct-outline{color:transparent;-webkit-text-stroke:1.5px currentColor}
.ct-in{background:linear-gradient(var(--ac),var(--ac)) no-repeat 0 100%/0% 3px;border:0;border-bottom:1.5px solid rgba(16,20,54,.3);padding:0 .15em;color:var(--ac);font:inherit;outline:none;max-width:100%;transition:background-size .7s cubic-bezier(.16,1,.3,1),border-color .3s}
.ct-in::placeholder{color:rgba(16,20,54,.28)}
.ct-in:focus{background-size:100% 3px}
.ct-in[aria-invalid=true]{border-bottom-color:var(--err)}
.ct-form:focus-within .ct-seg:not(:focus-within){opacity:.35}
.ct-seg{transition:opacity .5s ease}
.ct-chip span{display:inline-block;border:1px solid rgba(16,20,54,.3);border-radius:999px;padding:.55rem 1.1rem;cursor:pointer;transition:background-color .4s ease,color .4s ease,border-color .4s ease,transform .5s cubic-bezier(.16,1,.3,1)}
.ct-chip:hover span{transform:translateY(-2px);border-color:var(--fg)}
.ct-chip input:checked+span{background:var(--ac);border-color:var(--ac);color:#fff}
.ct-chip input:focus-visible+span{outline:2px solid var(--ac);outline-offset:3px}
.ct-grp[aria-invalid=true] .ct-chip span{border-color:var(--err)}
.ct-fill{position:absolute;inset:0;background:var(--ac);transform:scaleX(0);transform-origin:left;transition:transform .7s cubic-bezier(.76,0,.24,1)}
.ct-send:hover .ct-fill,.ct-send:focus-visible .ct-fill{transform:scaleX(1)}
.ct-send:hover,.ct-send:focus-visible{color:#fff}
.ct-pulse{position:relative;display:inline-block;width:.5rem;height:.5rem;border-radius:999px;background:var(--ac)}
.ct-pulse::after{content:"";position:absolute;inset:0;border-radius:inherit;background:var(--ac);animation:ctPulse 2s ease-out infinite}
@keyframes ctPulse{from{transform:scale(1);opacity:.7}to{transform:scale(3.2);opacity:0}}
@media(prefers-reduced-motion:reduce){.ct-pulse::after{animation:none}}
`;

const Roll = ({ children }) => {
  const chars = [...String(children)];
  const row = (alt) => (
    <span className={`roll-row${alt ? ' alt' : ''}`} aria-hidden="true">
      {chars.map((c, i) => <span key={i} className="roll-c" style={{ transitionDelay: `${i * 18}ms` }}>{c === ' ' ? '\u00A0' : c}</span>)}
    </span>
  );
  return <span className="roll"><span className="sr-only">{children}</span>{row(false)}{row(true)}</span>;
};
const Ln = ({ children }) => <span className="ct-ln"><span>{children}</span></span>;

const Err = ({ id, error }) => (
  <p id={`${id}-error`} className="mt-1 font-sans text-sm text-[var(--err)]" role={error ? 'alert' : undefined}>{error}</p>
);

function Inline({ id, type = 'text', value, onChange, placeholder, error, autoComplete }) {
  const w = Math.max(value.length, placeholder.length) + 1;
  return (
    <input
      id={id} name={id} type={type} autoComplete={autoComplete} value={value} onChange={onChange} placeholder={placeholder}
      className="ct-in" style={{ width: `${w}ch` }}
      aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-error` : undefined}
    />
  );
}

function Chips({ id, label, options, value, onChange, error }) {
  return (
    <div id={id} tabIndex={-1} role="radiogroup" aria-label={label} className="ct-grp mt-4 flex flex-wrap gap-2 font-sans text-sm outline-none"
      aria-invalid={error ? 'true' : undefined} aria-describedby={error ? `${id}-error` : undefined}>
      {options.map((o) => (
        <label key={o} className="ct-chip">
          <input type="radio" name={id} value={o} checked={value === o} onChange={onChange} className="sr-only" />
          <span>{o}</span>
        </label>
      ))}
    </div>
  );
}

const timeInIndia = () => new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' }).format(new Date());

export default function Contact() {
  const { settings: site } = useSiteData();
  useEffect(() => { document.title = 'Contact - Morais Constructions'; }, []);

  const root = useRef(null), spot = useRef(null), doneRef = useRef(null), barRef = useRef(null);
  const [v, setV] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState(false);
  const [time, setTime] = useState(timeInIndia);

  const set = (k) => (e) => {
    const n = { ...v, [k]: e.target.value };
    setV(n);
    if (errors[k]) setErrors((p) => ({ ...p, [k]: validate(n)[k] }));
  };

  const submit = async (e) => {
    e.preventDefault();
    setSubmitError('');
    const errs = validate(v);
    setErrors(errs);
    const first = Object.keys(errs)[0];
    if (first) { document.getElementById(first)?.focus(); return; }

    setSubmitting(true);
    try {
      await api.post('/api/public/enquiries', { ...v, sourcePage: '/contact' });
      setSent(true);
    } catch (err) {
      setSubmitError(getApiError(err, 'Could not send your enquiry. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const copyEmail = async () => {
    try { await navigator.clipboard.writeText(site.email); setCopied(true); setTimeout(() => setCopied(false), 1800); } catch { window.location.href = `mailto:${site.email}`; }
  };

  const filled = 5 - Object.keys(validate(v)).length;

  useEffect(() => {
    const id = setInterval(() => setTime(timeInIndia()), 20000);
    return () => clearInterval(id);
  }, []);

  /* ---------- progress bar follows how much of the sentence is complete ---------- */
  useEffect(() => {
    if (!barRef.current) return;
    if (reducedMotion()) gsap.set(barRef.current, { scaleX: filled / 5 });
    else gsap.to(barRef.current, { scaleX: filled / 5, duration: 0.8, ease: 'power3.out', overwrite: 'auto' });
  }, [filled, sent]);

  /* ---------- page motion ---------- */
  useLayoutEffect(() => {
    if (reducedMotion()) return undefined;
    const mm = gsap.matchMedia();
    const ctx = gsap.context(() => {
      gsap.timeline()
        .from('.ct-hero .ct-ln > span', { yPercent: 115, skewY: 7, duration: 1.2, stagger: 0.12, ease: 'power4.out' }, 0.1)
        .from('.ct-hero-fade', { autoAlpha: 0, y: 20, duration: 0.9, stagger: 0.1, ease: 'power3.out' }, 0.8);

      gsap.utils.toArray('.ct-seg').forEach((el) => {
        gsap.from(el, { autoAlpha: 0, y: 36, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
      });
      gsap.from('.ct-aside > *', { autoAlpha: 0, x: 30, duration: 1, stagger: 0.1, ease: 'power3.out', scrollTrigger: { trigger: '.ct-aside', start: 'top 85%', once: true } });

      // a soft blue spotlight follows the cursor around the form (desktop, hover devices)
      mm.add('(hover: hover) and (min-width: 1024px)', () => {
        const sec = root.current.querySelector('.ct-main'), s = spot.current;
        if (!sec || !s) return undefined;
        const qx = gsap.quickTo(s, 'x', { duration: 0.9, ease: 'power3' });
        const qy = gsap.quickTo(s, 'y', { duration: 0.9, ease: 'power3' });
        const move = (e) => { const r = sec.getBoundingClientRect(); qx(e.clientX - r.left - 260); qy(e.clientY - r.top - 260); };
        const enter = () => gsap.to(s, { autoAlpha: 1, duration: 0.6 });
        const leave = () => gsap.to(s, { autoAlpha: 0, duration: 0.6 });
        gsap.set(s, { autoAlpha: 0 });
        sec.addEventListener('mousemove', move); sec.addEventListener('mouseenter', enter); sec.addEventListener('mouseleave', leave);
        return () => { sec.removeEventListener('mousemove', move); sec.removeEventListener('mouseenter', enter); sec.removeEventListener('mouseleave', leave); };
      });
    }, root);
    document.fonts?.ready?.then(() => ScrollTrigger.refresh());
    return () => { mm.revert(); ctx.revert(); };
  }, []);

  /* ---------- success: lines rise, a circle and tick draw themselves ---------- */
  useLayoutEffect(() => {
    if (!sent) return;
    doneRef.current?.focus({ preventScroll: true });
    if (reducedMotion()) return;
    const ctx = gsap.context(() => {
      const c = doneRef.current.querySelector('.ct-circle'), t = doneRef.current.querySelector('.ct-tick');
      const cl = c.getTotalLength(), tl = t.getTotalLength();
      gsap.set(c, { strokeDasharray: cl, strokeDashoffset: cl });
      gsap.set(t, { strokeDasharray: tl, strokeDashoffset: tl });
      gsap.timeline()
        .to(c, { strokeDashoffset: 0, duration: 1.1, ease: 'power3.inOut' })
        .to(t, { strokeDashoffset: 0, duration: 0.6, ease: 'power3.out' }, '-=0.3')
        .from('.ct-done .ct-ln > span', { yPercent: 115, skewY: 6, duration: 1, stagger: 0.12, ease: 'power4.out' }, 0.3)
        .from('.ct-done-fade', { autoAlpha: 0, y: 20, duration: 0.8, stagger: 0.1, ease: 'power3.out' }, 0.9);
    }, doneRef);
    return () => ctx.revert();
  }, [sent]);

  /* ---------- smooth wheel scrolling ---------- */
  useEffect(() => {
    if (!SMOOTH_SCROLL || reducedMotion() || !window.matchMedia('(pointer: fine)').matches) return undefined;
    let target = window.scrollY, cur = window.scrollY, raf = 0;
    const max = () => document.documentElement.scrollHeight - window.innerHeight;
    const loop = () => {
      cur += (target - cur) * 0.1;
      if (Math.abs(target - cur) < 0.4) cur = target;
      window.scrollTo(0, cur);
      raf = cur === target ? 0 : requestAnimationFrame(loop);
    };
    const wheel = (e) => {
      if (e.ctrlKey || e.defaultPrevented) return;
      e.preventDefault();
      const u = e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
      target = Math.max(0, Math.min(max(), target + e.deltaY * u));
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const sync = () => { if (Math.abs(window.scrollY - cur) > 3) target = cur = window.scrollY; };
    window.addEventListener('wheel', wheel, { passive: false });
    window.addEventListener('scroll', sync, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('wheel', wheel); window.removeEventListener('scroll', sync); };
  }, []);

  const firstName = v.name.trim().split(' ')[0];

  return (
    <div ref={root} className="ct overflow-x-clip">
      <style>{STYLES}</style>

      {/* ───────── Hero ───────── */}
      <header className="ct-hero shell pb-16 pt-[clamp(120px,18vh,190px)]">
        <h1 className="font-[var(--serif)] text-[clamp(3.2rem,10vw,10.5rem)] leading-[0.92] tracking-[-0.04em]">
          <Ln>Let’s talk</Ln>
          <Ln><span className="ct-outline">about your home.</span></Ln>
        </h1>
        <div className="mt-12 grid gap-6 border-t border-current/25 pt-6 lg:grid-cols-12">
          <p className="ct-hero-fade max-w-md text-base leading-relaxed opacity-80 lg:col-span-5">
            Tell us about the plot, the plan or the idea. Our studio team will review your brief and reply with clear next steps.
          </p>
          <p className="ct-hero-fade flex items-center gap-3 text-sm lg:col-span-4 lg:col-start-9">
            <span className="ct-pulse" aria-hidden="true" />
            Thoothukudi <span className="tabular-nums opacity-70">{time}</span>
          </p>
        </div>
      </header>

      {/* ───────── Form as a sentence ───────── */}
      <section className="ct-main relative overflow-hidden pb-28 pt-6 lg:pb-40">
        <div ref={spot} className="pointer-events-none absolute left-0 top-0 hidden h-[520px] w-[520px] rounded-full lg:block" style={{ background: 'radial-gradient(circle, rgba(43,58,255,.14), transparent 68%)' }} aria-hidden="true" />

        <div className="shell relative grid gap-16 lg:grid-cols-12">
          <div className="lg:col-span-8">
            {sent ? (
              <div ref={doneRef} tabIndex={-1} role="status" className="ct-done outline-none">
                <svg viewBox="0 0 80 80" className="h-20 w-20 text-[var(--ac)]" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <circle className="ct-circle" cx="40" cy="40" r="35" />
                  <path className="ct-tick" d="M24 41l11 11 21-24" />
                </svg>
                <h2 className="mt-8 font-[var(--serif)] text-[clamp(2.6rem,6vw,5.5rem)] leading-[0.98] tracking-[-0.03em]">
                  <Ln>Thank you,</Ln>
                  <Ln><span className="ct-outline">{firstName}.</span></Ln>
                </h2>
                <p className="ct-done-fade mt-6 max-w-md text-base leading-relaxed opacity-80">
                  Your enquiry has been received by our studio. Rajesh Morais and our architecture team will be in touch shortly.
                </p>
                <button type="button" className="ct-done-fade rollhost mt-8 inline-flex items-center gap-4 rounded-full border border-current px-6 py-3 text-xs font-medium" onClick={() => { setSent(false); setV(EMPTY); setErrors({}); }}>
                  <Roll>Send another</Roll><span aria-hidden="true">→</span>
                </button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate className="ct-form font-[var(--serif)] text-[clamp(1.6rem,3vw,2.8rem)] leading-[1.7] tracking-[-0.01em]">
                <div className="mb-10 flex items-center gap-4 font-sans text-xs" aria-hidden="true">
                  <span className="opacity-60">{filled} of 5 done</span>
                  <span className="h-px flex-1 bg-current/20"><span ref={barRef} className="block h-full origin-left scale-x-0 bg-[var(--ac)]" style={{ height: 2, marginTop: -0.5 }} /></span>
                </div>

                <div className="ct-seg">
                  <p>
                    Hello, my name is{' '}
                    <Inline id="name" value={v.name} onChange={set('name')} placeholder="your name" error={errors.name} autoComplete="name" />{' '}
                    and you can reach me at{' '}
                    <Inline id="email" type="email" value={v.email} onChange={set('email')} placeholder="name@example.com" error={errors.email} autoComplete="email" />.
                  </p>
                  <Err id="name" error={errors.name} />
                  <Err id="email" error={errors.email} />
                </div>

                <div className="ct-seg mt-10">
                  <p>I’m looking for</p>
                  <Chips id="service" label="What do you need?" options={services} value={v.service} onChange={set('service')} error={errors.service} />
                  <Err id="service" error={errors.service} />
                </div>

                <div className="ct-seg mt-10">
                  <p>with an approximate budget of</p>
                  <Chips id="budget" label="Approximate budget" options={budgets} value={v.budget} onChange={set('budget')} error={errors.budget} />
                  <Err id="budget" error={errors.budget} />
                </div>

                <div className="ct-seg mt-10">
                  <label htmlFor="message">Here’s the project:</label>
                  <textarea
                    id="message" name="message" rows={4} value={v.message} onChange={set('message')}
                    placeholder="Location, size, timeline and anything that inspires you"
                    className="ct-in mt-2 block w-full resize-none"
                    aria-invalid={errors.message ? 'true' : undefined} aria-describedby={errors.message ? 'message-error' : undefined}
                  />
                  <Err id="message" error={errors.message} />
                </div>

                <div className="ct-seg mt-14">
                  {submitError && (
                    <p role="alert" className="mb-4 font-sans text-sm text-[var(--err)]">{submitError}</p>
                  )}
                  <button type="submit" disabled={submitting} className="ct-send relative flex w-full items-center justify-between overflow-hidden rounded-full border border-current px-8 py-6 text-left font-sans transition-colors duration-500 disabled:opacity-60 sm:px-10">
                    <span className="ct-fill" />
                    <span className="relative text-lg font-medium"><Roll>{submitting ? 'Sending...' : 'Send enquiry'}</Roll></span>
                    <span className="relative text-3xl" aria-hidden="true">↗</span>
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* ───────── Studio details ───────── */}
          <aside className="ct-aside lg:col-span-3 lg:col-start-10">
            <p className="text-xs opacity-60">Studio</p>
            <address className="mt-4 grid gap-5 text-base not-italic">
              <div>
                <button type="button" onClick={copyEmail} className="rollhost group flex w-fit items-center gap-3 text-left" aria-label={`Copy ${site.email}`}>
                  <span className="font-[var(--serif)] text-2xl leading-tight"><Roll>{site.email}</Roll></span>
                </button>
                <span className="mt-1 block text-xs opacity-60" aria-live="polite">{copied ? 'Copied to clipboard ✓' : 'Click to copy'}</span>
              </div>
              <a href={`tel:${site.phone}`} className="rollhost w-fit text-lg"><Roll>{site.phone}</Roll></a>
              <p className="max-w-xs opacity-80">{site.address}</p>
            </address>
          </aside>
        </div>
      </section>
    </div>
  );
}