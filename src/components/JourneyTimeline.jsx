/**
 * JourneyTimeline.jsx
 * MORAIS Architecture & Construction — horizontal winding-road timeline (2002–2026)
 *
 * Stack: React + Tailwind + GSAP/ScrollTrigger (works with your existing Lenis setup).
 * Usage:  import JourneyTimeline from "@/components/about/JourneyTimeline";
 *         <JourneyTimeline />            // or <JourneyTimeline milestones={myData} />
 *
 * Desktop (>=1024px, motion allowed): pinned section, vertical scroll drives the road horizontally.
 * Mobile / tablet / prefers-reduced-motion: simplified vertical road with stacked cards.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

gsap.registerPlugin(ScrollTrigger);

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

/* ------------------------------------------------------------------ */
/*  EDITABLE CONTENT — replace images with real MORAIS project photos   */
/* ------------------------------------------------------------------ */
export const DEFAULT_MILESTONES = [
  {
    year: "2002",
    title: "The Beginning",
    text: "The foundation of MORAIS Construction and its vision: to build honest, lasting work with care for every detail.",
    image: "/images/c1.jpg",
    alt: "Early MORAIS construction site",
  },
  {
    year: "2006",
    title: "Building Foundations",
    text: "The first major construction projects and growing experience that shaped our methods and our team.",
    image: "/images/c2.jpg",
    alt: "Foundation works on a MORAIS project",
  },
  {
    year: "2010",
    title: "Expanding Horizons",
    text: "Growth in architectural design and construction capabilities, taking on larger and more varied commissions.",
    image: "/images/c3.jpg",
    alt: "Completed MORAIS building from 2010",
  },
  {
    year: "2014",
    title: "A New Perspective",
    text: "Expanding into more ambitious residential and architectural projects with a sharper design language.",
    image: "/images/c4.jpg",
    alt: "MORAIS residential project",
  },
  {
    year: "2018",
    title: "Design Meets Construction",
    text: "Bringing architecture, interiors and construction together under one roof, from first sketch to final handover.",
    image: "/images/c5.jpg",
    alt: "Integrated architecture and interior project",
  },
  {
    year: "2022",
    title: "A New Chapter",
    text: "Embracing modern design, technology and advanced building methods to deliver smarter, more refined spaces.",
    image: "/images/c6.jpg",
    alt: "Modern MORAIS project using advanced methods",
  },
  {
    year: "2026",
    title: "Looking Forward",
    text: "Continuing to create meaningful spaces and lasting structures, guided by 24 years of craft and trust.",
    image: "/images/g1.jpg",
    alt: "Latest MORAIS architectural project",
  },
];

/* Map these to your existing CSS variables (fallbacks used if not defined). */
const COLORS = {
  bg: "var(--background, #FFFFFF)",
  ink: "var(--foreground, #1c1c1c)",
  muted: "var(--muted-foreground, #6b665e)",
  accent: "var(--accent, #b08d57)",
  road: "#0d0d0f", // active (driven) asphalt
  ghost: "#8f8c86", // faint road not yet travelled
  tint: "#ddd6c9",
};
const FONT_DISPLAY = { fontFamily: "var(--font-heading, var(--font-display, inherit))" };

/* ------------------------------------------------------------------ */
/*  Geometry — one shared coordinate system (SVG units)                 */
/* ------------------------------------------------------------------ */
const UNIT_W = 1200; // horizontal space per milestone
const H = 800; // track height (scales with viewport height)
const ROAD_W = 64;
const UPPER_Y = 190;
const LOWER_Y = 610;
const BLOCK_W = 770;
const BLOCK_H = 280;
const pad2 = (n) => String(n).padStart(2, "0");

function buildGeometry(count) {
  const W = count * UNIT_W;
  const anchors = Array.from({ length: count }, (_, i) => ({
    x: (i + 0.5) * UNIT_W,
    y: i % 2 === 0 ? UPPER_Y : LOWER_Y,
  }));
  const pts = [{ x: 0, y: H / 2 }, ...anchors, { x: W, y: H / 2 }];
  let d = `M ${pts[0].x} ${pts[0].y}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i];
    const b = pts[i + 1];
    const dx = (b.x - a.x) * 0.5; // horizontal tangents => smooth continuous S-curves
    d += ` C ${a.x + dx} ${a.y} ${b.x - dx} ${b.y} ${b.x} ${b.y}`;
  }
  return { W, anchors, d };
}

/* ------------------------------------------------------------------ */
/*  Mode detection: horizontal (desktop) vs stacked (mobile / reduced)  */
/* ------------------------------------------------------------------ */
function useJourneyMode() {
  const [state, setState] = useState({ mode: "stacked", reduced: false });
  useIsoLayoutEffect(() => {
    const desktop = window.matchMedia("(min-width: 1024px)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () =>
      setState({
        reduced: reduce.matches,
        mode: desktop.matches && !reduce.matches ? "horizontal" : "stacked",
      });
    update();
    desktop.addEventListener("change", update);
    reduce.addEventListener("change", update);
    return () => {
      desktop.removeEventListener("change", update);
      reduce.removeEventListener("change", update);
    };
  }, []);
  return state;
}

/* ------------------------------------------------------------------ */
/*  Shared bits                                                         */
/* ------------------------------------------------------------------ */
function Photo({ src, alt, eager, imgProps = {} }) {
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: COLORS.tint }}>
      <img
        src={src}
        alt={alt}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        onError={(e) => (e.currentTarget.style.display = "none")}
        className="absolute inset-0 h-full w-full object-cover"
        {...imgProps}
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/*  Desktop: SVG road                                                   */
/* ------------------------------------------------------------------ */
function Road({ geo, roadRef, revealRef }) {
  const { W, anchors, d } = geo;
  return (
    <svg
      className="absolute inset-0 h-full w-full"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="xMidYMid meet"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* The mask is "drawn" along the road as you scroll — it reveals the black road */}
        <mask id="morais-road-reveal" maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={H}>
          <path
            ref={revealRef}
            d={d}
            pathLength="1000"
            fill="none"
            stroke="#fff"
            strokeWidth={ROAD_W + 40}
            strokeDasharray="1000"
            strokeDashoffset="1000"
          />
        </mask>
      </defs>

      {/* 1) Ghost road: soft, low-opacity grey, always visible */}
      <path ref={roadRef} d={d} fill="none" stroke={COLORS.ghost} strokeOpacity="0.16" strokeWidth={ROAD_W} />
      <path d={d} fill="none" stroke={COLORS.ghost} strokeOpacity="0.3" strokeWidth="2" strokeDasharray="18 16" />

      {/* 2) Active road: black asphalt + white edge lines + dashed centre, revealed by scroll */}
      <g mask="url(#morais-road-reveal)">
        <path d={d} fill="none" stroke={COLORS.road} strokeWidth={ROAD_W} />
        <path d={d} fill="none" stroke="#fff" strokeOpacity="0.9" strokeWidth={ROAD_W - 8} />
        <path d={d} fill="none" stroke={COLORS.road} strokeWidth={ROAD_W - 12} />
        <path d={d} fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="18 16" />
      </g>

      {anchors.map((a, i) => {
        const upper = a.y === UPPER_Y;
        const y1 = upper ? a.y + ROAD_W / 2 : a.y - ROAD_W / 2;
        const y2 = upper ? 370 : 430;
        return (
          <g key={i}>
            <line
              x1={a.x}
              x2={a.x}
              y1={y1}
              y2={y2}
              stroke={COLORS.ink}
              strokeOpacity="0.35"
              strokeWidth="1.5"
              strokeDasharray="4 6"
            />
            <circle cx={a.x} cy={a.y} r="24" fill={COLORS.bg} stroke={COLORS.accent} strokeWidth="2.5" />
            <text
              x={a.x}
              y={a.y + 5}
              textAnchor="middle"
              fontSize="14"
              fontWeight="600"
              letterSpacing="1"
              fill={COLORS.ink}
              style={{ fontFamily: "inherit" }}
            >
              {pad2(i + 1)}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/* ------------------------------------------------------------------ */
/*  Main component                                                      */
/* ------------------------------------------------------------------ */
export default function JourneyTimeline({
  milestones = DEFAULT_MILESTONES,
  eyebrow = "Our Journey",
  heading = "Twenty-four years, one road.",
}) {
  const count = milestones.length;
  const geo = useRef(buildGeometry(count)).current;
  const { mode, reduced } = useJourneyMode();

  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const fillRef = useRef(null);
  const roadRef = useRef(null);
  const revealRef = useRef(null);
  const lastIdx = useRef(0);
  const [active, setActive] = useState(0);

  /* ---------------- Horizontal pinned journey (desktop) ---------------- */
  useIsoLayoutEffect(() => {
    if (mode !== "horizontal") return;
    const section = sectionRef.current;
    const track = trackRef.current;
    if (!section || !track) return;

    lastIdx.current = 0;
    setActive(0);

    const ctx = gsap.context(() => {
      const getDist = () => Math.max(0, track.offsetWidth - window.innerWidth);
      const unit = () => track.offsetWidth / geo.W; // px per SVG unit

      // Lookup table: track x-position -> fraction of road length (for the scroll-driven road reveal)
      const path = roadRef.current;
      const total = path.getTotalLength();
      const SAMPLES = 900;
      const xs = new Float32Array(SAMPLES + 1);
      for (let i = 0; i <= SAMPLES; i++) xs[i] = path.getPointAtLength((total * i) / SAMPLES).x;
      const fracAtX = (x) => {
        if (x <= xs[0]) return 0;
        if (x >= xs[SAMPLES]) return 1;
        let lo = 0, hi = SAMPLES;
        while (hi - lo > 1) {
          const mid = (lo + hi) >> 1;
          if (xs[mid] <= x) lo = mid; else hi = mid;
        }
        return (lo + (x - xs[lo]) / (xs[hi] - xs[lo] || 1)) / SAMPLES;
      };
      // The black road is painted up to a "head" slightly right of screen centre
      const paint = (progress) => {
        const head = (progress * getDist() + window.innerWidth * 0.55) / unit();
        gsap.set(revealRef.current, { strokeDashoffset: 1000 * (1 - fracAtX(head)) });
      };
      paint(0);

      // Vertical scroll -> horizontal travel. Lenis already smooths scroll, so scrub:true.
      const travel = gsap.to(track, {
        x: () => -getDist(),
        ease: "none",
        scrollTrigger: {
          trigger: section,
          start: "top top",
          end: () => `+=${getDist()}`,
          pin: true,
          scrub: true,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onRefresh: (self) => paint(self.progress),
          onUpdate: (self) => {
            paint(self.progress);
            gsap.set(fillRef.current, { scaleX: self.progress });
            const s = self.progress * getDist();
            const raw = (s + window.innerWidth / 2) / (UNIT_W * unit()) - 0.5;
            const idx = Math.min(count - 1, Math.max(0, Math.round(raw)));
            if (idx !== lastIdx.current) {
              lastIdx.current = idx;
              setActive(idx);
            }
          },
        },
      });

      gsap.utils.toArray("[data-ms]", track).forEach((block) => {
        const photo = block.querySelector("[data-ms-photo]");
        const reveal = block.querySelector("[data-ms-reveal]");
        const img = block.querySelector("[data-ms-img]");
        const year = block.querySelector("[data-ms-year]");
        const copy = block.querySelectorAll("[data-ms-copy]");
        const st = (start, end, scrub) => ({ trigger: block, containerAnimation: travel, start, end, scrub });

        // 1) Photo only appears when you are close to that year:
        //    it fades/unmasks and grows 75% -> 100% between "block 55% across the screen" and "block centred".
        //    scrub:1.2 adds a soft trailing lag so it arrives slowly and calmly.
        gsap.fromTo(
          reveal,
          { opacity: 0, clipPath: "inset(14% 14% 14% 14%)" },
          { opacity: 1, clipPath: "inset(0% 0% 0% 0%)", ease: "power2.out", scrollTrigger: st("left 55%", "center center", 1.2) }
        );
        gsap.fromTo(
          photo,
          { scale: 0.75 },
          { scale: 1, ease: "power2.out", scrollTrigger: st("left 55%", "center center", 1.2) }
        );

        // 2) After it is centred, it gently shrinks as the next milestone approaches
        gsap.fromTo(
          photo,
          { scale: 1 },
          { scale: 0.88, ease: "power1.in", immediateRender: false, scrollTrigger: st("center center", "right 10%", 1.2) }
        );

        // 3) Subtle parallax across the full pass
        gsap.fromTo(
          img,
          { xPercent: -7, scale: 1.2 },
          { xPercent: 7, scale: 1.2, ease: "none", scrollTrigger: st("left 95%", "right 5%", true) }
        );

        // 4) Year + text reveal later, only when the milestone is nearly centred
        gsap
          .timeline({
            scrollTrigger: {
              trigger: block,
              containerAnimation: travel,
              start: "left 42%",
              toggleActions: "play none none reverse",
            },
          })
          .from(year, { yPercent: 110, duration: 1.1, ease: "power3.out" })
          .from(copy, { opacity: 0, x: 40, duration: 1, stagger: 0.15, ease: "power3.out" }, "<0.2");
      });

      // Re-measure once fonts are ready (year typography can change widths)
      document.fonts?.ready.then(() => ScrollTrigger.refresh());
    }, section);

    return () => ctx.revert(); // kills all ScrollTriggers, tweens and the pin spacer
  }, [mode, count, geo.W]);

  /* ---------------- Light reveal for stacked layout ---------------- */
  useEffect(() => {
    if (mode !== "stacked" || reduced) return;
    const ctx = gsap.context(() => {
      gsap.utils.toArray("[data-m-card]").forEach((el) => {
        gsap.from(el, {
          opacity: 0,
          y: 36,
          duration: 0.8,
          ease: "power3.out",
          scrollTrigger: { trigger: el, start: "top 88%", once: true },
        });
      });
    }, sectionRef);
    return () => ctx.revert();
  }, [mode, reduced]);

  const horizontal = mode === "horizontal";

  return (
    <section
      ref={sectionRef}
      aria-label="MORAIS company journey, 2002 to 2026"
      className={horizontal ? "relative w-full overflow-hidden" : "relative w-full py-20 px-6"}
      style={{ background: COLORS.bg, color: COLORS.ink, height: horizontal ? "100vh" : undefined }}
    >
      {horizontal ? (
        <>
          {/* Fixed frame: eyebrow + progress */}
          <div className="pointer-events-none absolute left-[6vw] top-[3.5vh] z-20">
            <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: COLORS.accent }}>
              {eyebrow}
            </p>
          </div>

          <div
            className="pointer-events-none absolute bottom-[3.5vh] left-[6vw] right-[6vw] z-20"
            role="progressbar"
            aria-valuemin={2002}
            aria-valuemax={2026}
            aria-valuenow={Number(milestones[active]?.year) || undefined}
            aria-label="Journey progress"
          >
            <div className="mb-2 flex justify-between text-[11px] tracking-[0.2em]">
              {milestones.map((m, i) => (
                <span
                  key={m.year}
                  className="transition-opacity duration-300"
                  style={{ opacity: i === active ? 1 : 0.35, color: i === active ? COLORS.accent : COLORS.ink }}
                >
                  {m.year}
                </span>
              ))}
            </div>
            <div className="relative h-px w-full" style={{ background: "rgba(0,0,0,0.15)" }}>
              <div
                ref={fillRef}
                className="absolute inset-0 origin-left"
                style={{ background: COLORS.accent, transform: "scaleX(0)", height: 2, top: -0.5 }}
              />
            </div>
          </div>

          {/* Track: width is proportional to viewport height so the SVG scales uniformly */}
          <div
            ref={trackRef}
            className="relative h-full will-change-transform"
            style={{ width: `${count * 150}vh` }}
          >
            <Road geo={geo} roadRef={roadRef} revealRef={revealRef} />

            {milestones.map((m, i) => {
              const upper = i % 2 === 0; // upper bend -> content below the road, and vice versa
              const cx = geo.anchors[i].x;
              const top = upper ? 330 : 70;
              const reverse = i % 2 === 1;
              return (
                <article
                  key={m.year}
                  data-ms
                  className={`absolute flex items-stretch ${reverse ? "flex-row-reverse" : "flex-row"}`}
                  style={{
                    left: `${((cx - BLOCK_W / 2) / geo.W) * 100}%`,
                    width: `${(BLOCK_W / geo.W) * 100}%`,
                    top: `${(top / H) * 100}%`,
                    height: `${(BLOCK_H / H) * 100}%`,
                  }}
                >
                  {/* Photograph — the visual focus */}
                  <div className="relative h-full" style={{ flex: "0 0 59.5%" }}>
                    <div data-ms-reveal className="absolute inset-0">
                      <div data-ms-photo className="absolute inset-0 will-change-transform" style={{ transformOrigin: "center" }}>
                        <Photo src={m.image} alt={m.alt || m.title} eager={i < 2} imgProps={{ "data-ms-img": true }} />
                      </div>
                    </div>
                  </div>

                  {/* Year + copy */}
                  <div className="flex flex-1 flex-col justify-center" style={{ padding: "0 4.3%" }}>
                    <span
                      data-ms-copy
                      className="mb-[1.2vh] text-[11px] uppercase tracking-[0.25em]"
                      style={{ color: COLORS.muted }}
                    >
                      {pad2(i + 1)} / {pad2(count)}
                    </span>
                    <div className="overflow-hidden">
                      <div
                        data-ms-year
                        className="leading-[0.95] tracking-tight"
                        style={{ ...FONT_DISPLAY, fontSize: "max(44px, 8vh)" }}
                      >
                        {m.year}
                      </div>
                    </div>
                    <h3
                      data-ms-copy
                      className="mt-[1.4vh] font-medium"
                      style={{ ...FONT_DISPLAY, fontSize: "max(15px, 2.4vh)", color: COLORS.accent }}
                    >
                      {m.title}
                    </h3>
                    <p
                      data-ms-copy
                      className="mt-[1vh] leading-relaxed"
                      style={{ fontSize: "max(12px, 1.5vh)", color: COLORS.muted }}
                    >
                      {m.text}
                    </p>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      ) : (
        /* ---------------- Simplified, touch-friendly layout ---------------- */
        <div className="mx-auto max-w-xl">
          <p className="text-[11px] uppercase tracking-[0.3em]" style={{ color: COLORS.accent }}>
            {eyebrow}
          </p>
          <h2 className="mb-12 mt-3 text-3xl leading-tight" style={FONT_DISPLAY}>
            {heading}
          </h2>

          <ol className="relative pl-10">
            {/* vertical road */}
            <span
              aria-hidden="true"
              className="absolute bottom-0 left-3 top-0 w-3 rounded-full"
              style={{
                background: COLORS.road,
                backgroundImage: "repeating-linear-gradient(to bottom, transparent 0 10px, #fff 10px 18px)",
                backgroundSize: "2px 100%",
                backgroundRepeat: "no-repeat",
                backgroundPosition: "center",
              }}
            />
            {milestones.map((m, i) => (
              <li key={m.year} data-m-card className="relative pb-14 last:pb-0">
                <span
                  aria-hidden="true"
                  className="absolute -left-[2.375rem] top-1 grid h-8 w-8 place-items-center rounded-full border-2 text-[11px] font-semibold"
                  style={{ background: COLORS.bg, borderColor: COLORS.accent }}
                >
                  {pad2(i + 1)}
                </span>
                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-sm">
                  <Photo src={m.image} alt={m.alt || m.title} eager={i === 0} />
                </div>
                <div className="mt-4 text-6xl leading-none" style={FONT_DISPLAY}>
                  {m.year}
                </div>
                <h3 className="mt-2 text-lg font-medium" style={{ ...FONT_DISPLAY, color: COLORS.accent }}>
                  {m.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed" style={{ color: COLORS.muted }}>
                  {m.text}
                </p>
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}