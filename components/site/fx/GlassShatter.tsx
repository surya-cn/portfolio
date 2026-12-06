"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { gsap } from "gsap";
import { ArrowRight } from "lucide-react";
import { prefersReducedMotion } from "./motion";

type Pt = [number, number];
interface Shard {
  poly: Pt[];
  ring: number;
  cx: number;
  cy: number;
  /** -1..1 random seeds */
  r: [number, number, number, number];
}

const SPOKES = 9;
const RINGS = [0.07, 0.18, 0.38, 1.15]; // fractions of the viewport diagonal (last ring past the corners)

/** Radial fracture: spokes from the impact point crossed by jittered rings; cells tile the screen exactly. */
function fracture(w: number, h: number, px: number, py: number) {
  const diag = Math.hypot(w, h);
  const step = (Math.PI * 2) / SPOKES;
  const angles = Array.from({ length: SPOKES }, (_, i) => i * step + (Math.random() - 0.5) * step * 0.5);
  const V = angles.map((a) =>
    RINGS.map((f, j) => {
      const r = f * diag * (j === RINGS.length - 1 ? 1 : 0.8 + Math.random() * 0.4);
      return [px + Math.cos(a) * r, py + Math.sin(a) * r] as Pt;
    })
  );
  const rnd = () => Math.random() * 2 - 1;
  const shards: Shard[] = [];
  for (let i = 0; i < SPOKES; i++) {
    const n = (i + 1) % SPOKES;
    RINGS.forEach((_, j) => {
      const poly: Pt[] = j === 0 ? [[px, py], V[i][0], V[n][0]] : [V[i][j - 1], V[i][j], V[n][j], V[n][j - 1]];
      const cx = poly.reduce((s, p) => s + p[0], 0) / poly.length;
      const cy = poly.reduce((s, p) => s + p[1], 0) / poly.length;
      shards.push({ poly, ring: j, cx, cy, r: [rnd(), rnd(), rnd(), rnd()] });
    });
  }
  // crack lines: every spoke and every ring, as polylines from the impact outward
  const cracks: string[] = [];
  angles.forEach((_, i) => cracks.push(`M${px},${py} ` + V[i].map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ")));
  RINGS.slice(0, -1).forEach((_, j) => {
    const pts = angles.map((_, i) => V[i][j]);
    cracks.push(`M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)} ` + pts.slice(1).map((p) => `L${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" ") + " Z");
  });
  return { shards, cracks };
}

/**
 * One bitmap of the visible viewport (taken at the top of the page), plus a frosted copy for the
 * glass. Every shard paints the same image, so the break is cheap to composite.
 */
async function snapshotViewport(root: HTMLElement, w: number, h: number) {
  const { toCanvas } = await import("html-to-image");
  const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
  const sharp = await toCanvas(root, {
    pixelRatio: ratio,
    backgroundColor: getComputedStyle(root).getPropertyValue("--site-bg").trim() || "#0b0c0e",
    width: w,
    height: h,
    style: { height: `${h}px`, overflow: "hidden" },
    // the overlay itself, WebGL canvases (they read back blank) and anything marked to skip
    filter: (node) => !(node instanceof HTMLCanvasElement) && !(node instanceof HTMLElement && node.dataset.shatterSkip !== undefined),
  });
  const frost = document.createElement("canvas");
  frost.width = sharp.width;
  frost.height = sharp.height;
  const g = frost.getContext("2d")!;
  g.filter = `blur(${Math.round(7 * ratio)}px) saturate(1.5) brightness(1.15)`;
  g.drawImage(sharp, 0, 0);
  return { sharp: sharp.toDataURL("image/jpeg", 0.9), frost: frost.toDataURL("image/jpeg", 0.85) };
}

/**
 * Contact success moment: the page scrolls back to the top, a crack spreads from the centre, and the
 * screen breaks into glass shards (frosted, edge-lit, refracting what was behind them) that fall away
 * to reveal the confirmation page underneath. Reduced motion: the confirmation simply fades in.
 */
export default function GlassShatter({ title, body, homeLabel, againLabel, onClose }: { title: string; body: string; homeLabel: string; againLabel: string; onClose: () => void }) {
  const [host, setHost] = useState<HTMLElement | null>(null);
  const [shatter, setShatter] = useState<{ shards: Shard[]; cracks: string[]; w: number; h: number; px: number; py: number; sharp: string; frost: string } | null>(null);
  const [revealed, setRevealed] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const shardEls = useRef<(HTMLDivElement | null)[]>([]);
  const crackSvg = useRef<SVGSVGElement>(null);
  const success = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);

  // 1. scroll home, then fracture the frozen viewport
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".site-root");
    if (!root) return;
    setHost(root);
    const html = document.documentElement;
    const prevOverflow = html.style.overflow;
    let cancelled = false;
    const start = performance.now();
    const reduce = prefersReducedMotion();
    window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
    const wait = () => {
      if (cancelled) return;
      if (window.scrollY > 1 && performance.now() - start < 1600) return void requestAnimationFrame(wait);
      window.scrollTo(0, 0);
      html.style.overflow = "hidden";
      if (reduce) return setRevealed(true);
      const w = document.documentElement.clientWidth;
      const h = window.innerHeight;
      const px = w * 0.5;
      const py = h * 0.42;
      // a slow device gets the confirmation straight away rather than a long frozen frame
      const timeout = new Promise<null>((r) => window.setTimeout(() => r(null), 2500));
      Promise.race([snapshotViewport(root, w, h), timeout])
        .then((snap) => {
          if (cancelled) return;
          if (!snap) return setRevealed(true);
          setShatter({ ...fracture(w, h, px, py), w, h, px, py, ...snap });
        })
        .catch(() => !cancelled && setRevealed(true));
    };
    requestAnimationFrame(wait);
    return () => {
      cancelled = true;
      html.style.overflow = prevOverflow;
      root.classList.remove("site-shattered");
    };
  }, []);

  // 2. fill each shard with a snapshot of the page and run the break
  useLayoutEffect(() => {
    if (!shatter || !host) return;
    const els = shardEls.current.filter(Boolean) as HTMLDivElement[];
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        onComplete: () => {
          setShatter(null);
          setRevealed(true);
        },
      });
      // impact flash + cracks race outward
      tl.fromTo("[data-flash]", { opacity: 0, scale: 0.2 }, { opacity: 1, scale: 1, duration: 0.12, ease: "power2.out" })
        .to("[data-flash]", { opacity: 0, duration: 0.5, ease: "power2.out" }, ">")
        .fromTo("[data-crack]", { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 0.34, ease: "power3.out", stagger: 0.012 }, 0.02)
        // pieces shift a few pixels along the fractures
        .to(
          els,
          {
            x: (i) => (shatter.shards[i].cx - shatter.px) * 0.012 + shatter.shards[i].r[0] * 1.5,
            y: (i) => (shatter.shards[i].cy - shatter.py) * 0.012 + shatter.shards[i].r[1] * 1.5,
            rotation: (i) => shatter.shards[i].r[2] * 0.6,
            duration: 0.18,
            ease: "power2.out",
          },
          0.3
        )
        // the real page goes; what is left is glass over the confirmation
        .add(() => {
          host.classList.add("site-shattered");
          els.forEach((el) => el.classList.add("is-glass"));
        }, 0.62)
        .to("[data-crack]", { opacity: 0, duration: 0.3 }, 0.62)
        // each piece turns from a sharp copy of the page into frosted glass
        .to(
          els.map((el) => el.querySelector("[data-frost]")),
          { opacity: 0.9, duration: 0.5, ease: "power1.out" },
          0.62
        )
        .to(
          els.map((el) => el.querySelector("[data-frost]")),
          { opacity: 0.35, duration: 0.8, ease: "power1.in" },
          1.15
        )
        .to(
          els,
          {
            x: (i) => {
              const s = shatter.shards[i];
              return (s.cx - shatter.px) * (0.5 + Math.abs(s.r[0]) * 0.6) + s.r[1] * 140;
            },
            y: (i) => shatter.h * (1.05 + Math.abs(shatter.shards[i].r[1]) * 0.4) + (shatter.shards[i].cy - shatter.py) * 0.4,
            z: (i) => 120 + Math.abs(shatter.shards[i].r[2]) * 420,
            rotationX: (i) => shatter.shards[i].r[0] * 85,
            rotationY: (i) => shatter.shards[i].r[1] * 70,
            rotation: (i) => shatter.shards[i].r[3] * 120,
            duration: (i) => 1.3 + Math.abs(shatter.shards[i].r[3]) * 0.5,
            ease: "power2.in",
            delay: (i) => shatter.shards[i].ring * 0.05 + Math.abs(shatter.shards[i].r[2]) * 0.08,
          },
          0.64
        )
        .to(els, { opacity: 0, duration: 0.45, ease: "power1.in" }, 1.75);
    }, stage);
    return () => ctx.revert();
  }, [shatter, host]);

  // 3. confirmation in, focus on its heading; Esc closes
  useEffect(() => {
    if (!revealed) return;
    heading.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [revealed, onClose]);

  useEffect(() => {
    const el = success.current;
    if (!el || (!revealed && !shatter)) return;
    const ctx = gsap.context(() => {
      gsap.fromTo("[data-rise]", { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: 0.9, ease: "expo.out", stagger: 0.08, delay: shatter ? 1.0 : 0 });
    }, el);
    return () => ctx.revert();
    // run once, when the break starts (or straight away with reduced motion)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [!!shatter || revealed]);

  if (!host) return null;
  return createPortal(
    <div role="dialog" aria-modal="true" aria-labelledby="shatter-title" data-shatter-skip className="fixed inset-0 z-[200]" style={{ visibility: shatter || revealed ? "visible" : "hidden" }}>
      {/* the page behind the glass */}
      <div
        ref={success}
        className="absolute inset-0 flex items-center overflow-hidden bg-[var(--site-bg)]"
        style={{ visibility: shatter || revealed ? "visible" : "hidden" }}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_50%_42%,rgba(92,255,157,0.12),transparent_70%)]" />
        <div className="relative mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
          <svg data-rise aria-hidden viewBox="0 0 64 64" className="h-16 w-16 text-[var(--fix)] sm:h-20 sm:w-20">
            <circle cx="32" cy="32" r="30" fill="none" stroke="currentColor" strokeWidth="2" />
            <path d="M19 33l9 9 17-19" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h2 id="shatter-title" ref={heading} tabIndex={-1} data-rise className="mt-8 text-[clamp(56px,11vw,168px)] font-bold leading-[0.88] tracking-[-0.055em] outline-none">
            {title}
          </h2>
          <p data-rise className="mt-6 max-w-xl text-[clamp(17px,1.5vw,21px)] leading-relaxed text-[var(--site-muted)]">
            {body}
          </p>
          <div data-rise className="mt-10 flex flex-wrap gap-3">
            <Link href="/" className="site-btn site-btn--solid inline-flex min-h-[56px] items-center gap-2 rounded-full bg-[var(--site-accent)] px-8 text-[16px] font-semibold text-[#0b0c0e]">
              {homeLabel} <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
            <button type="button" onClick={onClose} className="site-btn site-btn--line inline-flex min-h-[56px] items-center rounded-full border border-[var(--site-border-strong)] px-8 text-[16px] font-medium">
              {againLabel}
            </button>
          </div>
        </div>
      </div>

      {/* the breaking glass */}
      {shatter && (
        <div ref={stage} aria-hidden className="absolute inset-0 overflow-hidden" style={{ perspective: "1400px" }}>
          {shatter.shards.map((s, i) => {
            const clip = `polygon(${s.poly.map(([x, y]) => `${x.toFixed(1)}px ${y.toFixed(1)}px`).join(",")})`;
            const pts = s.poly.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
            const angle = Math.round(110 + s.r[0] * 70);
            return (
              <div
                key={i}
                ref={(el) => {
                  shardEls.current[i] = el;
                }}
                className="glass-shard absolute inset-0"
                style={{ clipPath: clip, transformOrigin: `${s.cx.toFixed(1)}px ${s.cy.toFixed(1)}px`, ["--sheen" as string]: `${angle}deg` }}
              >
                {/* refraction: the snapshot sits a pixel or two off inside each piece */}
                <div className="absolute inset-0" style={{ backgroundImage: `url(${shatter.sharp})`, backgroundSize: `${shatter.w}px ${shatter.h}px` }} />
                {/* frosted glass: the same view blurred, shifted a pixel or two (refraction) */}
                <div
                  data-frost
                  className="absolute inset-0 opacity-0"
                  style={{
                    backgroundImage: `url(${shatter.frost})`,
                    backgroundSize: `${shatter.w}px ${shatter.h}px`,
                    backgroundPosition: `${(s.r[1] * 2).toFixed(1)}px ${(s.r[2] * 2).toFixed(1)}px`,
                  }}
                />
                <div className="glass-sheen absolute inset-0" />
                <svg className="absolute inset-0 h-full w-full overflow-visible" width={shatter.w} height={shatter.h}>
                  <polygon points={pts} fill="none" stroke="rgba(0,0,0,0.55)" strokeWidth="5" />
                  <polygon points={pts} fill="none" stroke="rgba(220,255,236,0.75)" strokeWidth="1.4" />
                </svg>
              </div>
            );
          })}
          <svg ref={crackSvg} className="pointer-events-none absolute inset-0 h-full w-full" width={shatter.w} height={shatter.h}>
            {shatter.cracks.map((d, i) => (
              <path key={i} data-crack d={d} pathLength={1} fill="none" stroke="rgba(235,255,244,0.9)" strokeWidth="1.2" strokeDasharray="1" strokeDashoffset="1" />
            ))}
          </svg>
          <div
            data-flash
            className="pointer-events-none absolute h-[44vmin] w-[44vmin] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-0"
            style={{ left: shatter.px, top: shatter.py, background: "radial-gradient(circle, rgba(255,255,255,0.85), rgba(160,255,200,0.25) 30%, transparent 65%)" }}
          />
        </div>
      )}
    </div>,
    host
  );
}
