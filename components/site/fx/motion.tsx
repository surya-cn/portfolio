"use client";

/**
 * Shared motion primitives for the portfolio, built on GSAP (SplitText, ScrambleText, ScrollTrigger)
 * and patterns from React Bits (Split Text, Count Up, Decrypted Text, Scroll Velocity, Magnet).
 * Every effect checks prefers-reduced-motion and falls back to the final, static state.
 */

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import { ScrambleTextPlugin } from "gsap/ScrambleTextPlugin";

gsap.registerPlugin(ScrollTrigger, SplitText, ScrambleTextPlugin);

const useIsoLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
export const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const SCRAMBLE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*+=/<>";

type Tag = "h1" | "h2" | "h3" | "p" | "span" | "div";

/**
 * Text that rises into place line by line (or word / char) when it scrolls into view.
 * The text is server-rendered, so it is readable without JavaScript.
 */
export function SplitReveal({
  as: As = "p",
  children,
  className,
  by = "lines",
  delay = 0,
  onMount = false,
  stagger,
  instant = false,
}: {
  as?: Tag;
  children: string;
  className?: string;
  by?: "lines" | "words" | "chars";
  delay?: number;
  /** animate immediately instead of on scroll-in */
  onMount?: boolean;
  stagger?: number;
  /** render in place with no animation (e.g. on a return visit within the session) */
  instant?: boolean;
}) {
  const ref = useRef<HTMLElement>(null);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el || instant || prefersReducedMotion()) return;
    let split: SplitText | null = null;
    const ctx = gsap.context(() => {
      split = SplitText.create(el, { type: by === "chars" ? "words,chars" : by, mask: by === "lines" ? "lines" : undefined, linesClass: "split-line" });
      const targets = by === "lines" ? split.lines : by === "words" ? split.words : split.chars;
      gsap.from(targets, {
        yPercent: by === "chars" ? 110 : 105,
        opacity: by === "lines" ? 1 : 0,
        rotate: by === "chars" ? 6 : 0,
        duration: by === "chars" ? 0.7 : 0.9,
        ease: "expo.out",
        stagger: stagger ?? (by === "chars" ? 0.025 : by === "words" ? 0.04 : 0.09),
        delay,
        scrollTrigger: onMount ? undefined : { trigger: el, start: "top 88%", once: true },
      });
    }, el);
    return () => {
      ctx.revert();
      split?.revert();
    };
  }, [by, delay, onMount, stagger, children, instant]);
  const Comp = As as "p";
  return (
    <Comp ref={ref as React.RefObject<HTMLParagraphElement>} className={className}>
      {children}
    </Comp>
  );
}

/** Number that counts up from zero when it scrolls into view (tabular figures, no layout shift). */
export function CountUp({ value, suffix = "", className, duration = 1.6 }: { value: number; suffix?: string; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const fmt = (n: number) => `${Math.round(n).toLocaleString("en-US")}${suffix}`;
    const o = { v: 0 };
    el.textContent = fmt(0);
    const tw = gsap.to(o, {
      v: value,
      duration,
      ease: "power3.out",
      onUpdate: () => {
        el.textContent = fmt(o.v);
      },
      scrollTrigger: { trigger: el, start: "top 90%", once: true },
    });
    return () => {
      tw.scrollTrigger?.kill();
      tw.kill();
      el.textContent = fmt(value);
    };
  }, [value, suffix, duration]);
  return (
    <span ref={ref} className={`tabular-nums ${className ?? ""}`}>
      {`${value.toLocaleString("en-US")}${suffix}`}
    </span>
  );
}

/**
 * Text that decrypts from random glyphs (React Bits "Decrypted Text" idea, GSAP ScrambleText).
 * trigger: "view" runs once on scroll-in; "hover" re-runs whenever the closest [data-scramble-host]
 * (or the element itself) is hovered or focused.
 */
export function Scramble({ text, className, trigger = "view", duration = 0.9, instant = false }: { text: string; className?: string; trigger?: "view" | "hover" | "mount"; duration?: number; instant?: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || instant || prefersReducedMotion()) return;
    const run = () =>
      gsap.to(el, { duration, scrambleText: { text, chars: SCRAMBLE_CHARS, revealDelay: 0.15, speed: 0.6 }, ease: "none", overwrite: true });
    if (trigger === "mount") {
      const tw = run();
      return () => {
        tw.kill();
        el.textContent = text;
      };
    }
    if (trigger === "view") {
      const st = ScrollTrigger.create({ trigger: el, start: "top 90%", once: true, onEnter: () => run() });
      return () => {
        st.kill();
        el.textContent = text;
      };
    }
    const host = (el.closest("[data-scramble-host]") as HTMLElement) ?? el;
    const on = () => run();
    host.addEventListener("mouseenter", on);
    host.addEventListener("focusin", on);
    return () => {
      host.removeEventListener("mouseenter", on);
      host.removeEventListener("focusin", on);
      el.textContent = text;
    };
  }, [text, trigger, duration, instant]);
  return (
    <span ref={ref} className={className}>
      {text}
    </span>
  );
}

/**
 * Endless row whose speed follows the scroll velocity (React Bits "Scroll Velocity").
 * Pauses off-screen; reduced motion shows the items as a static wrapped list.
 */
export function VelocityMarquee({ items, className, itemClassName, baseSpeed = 40, reverse = false }: { items: string[]; className?: string; itemClassName?: string; baseSpeed?: number; reverse?: boolean }) {
  const wrap = useRef<HTMLDivElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const [still, setStill] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) {
      setStill(true);
      return;
    }
    const w = wrap.current;
    const tr = track.current;
    if (!w || !tr) return;
    let x = 0;
    let vel = 0;
    let lastY = window.scrollY;
    let raf = 0;
    let visible = false;
    let last = performance.now();
    // drag: the row follows the pointer, then coasts back to its cruising speed
    let dragging = false;
    let dragX = 0;
    let fling = 0;
    const dir = reverse ? 1 : -1;
    const wrapX = () => {
      const half = tr.scrollWidth / 2;
      if (half > 0) {
        while (x <= -half) x += half;
        while (x > 0) x -= half;
      }
    };
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const y = window.scrollY;
      const dy = y - lastY;
      lastY = y;
      vel += (dy / Math.max(dt, 0.001) - vel) * 0.1;
      if (!dragging) {
        const boost = 1 + Math.min(6, Math.abs(vel) / 400);
        const sign = vel < -30 ? -1 : 1;
        x += dir * sign * baseSpeed * boost * dt + fling * dt;
        fling *= Math.exp(-dt * 3);
      }
      wrapX();
      tr.style.transform = `translate3d(${x}px,0,0)`;
      if (visible) raf = requestAnimationFrame(loop);
    };
    let lastMove = 0;
    let lastT = 0;
    const down = (e: PointerEvent) => {
      dragging = true;
      dragX = e.clientX;
      lastMove = 0;
      lastT = performance.now();
      fling = 0;
      w.setPointerCapture(e.pointerId);
      w.style.cursor = "grabbing";
    };
    const move = (e: PointerEvent) => {
      if (!dragging) return;
      const dx = e.clientX - dragX;
      dragX = e.clientX;
      x += dx;
      const now = performance.now();
      lastMove = dx / Math.max(1, now - lastT) * 1000;
      lastT = now;
    };
    const up = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      fling = Math.max(-3000, Math.min(3000, lastMove));
      if (w.hasPointerCapture(e.pointerId)) w.releasePointerCapture(e.pointerId);
      w.style.cursor = "";
    };
    w.addEventListener("pointerdown", down);
    w.addEventListener("pointermove", move);
    w.addEventListener("pointerup", up);
    w.addEventListener("pointercancel", up);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible) {
        last = performance.now();
        lastY = window.scrollY;
        raf = requestAnimationFrame(loop);
      }
    });
    io.observe(w);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      w.removeEventListener("pointerdown", down);
      w.removeEventListener("pointermove", move);
      w.removeEventListener("pointerup", up);
      w.removeEventListener("pointercancel", up);
    };
  }, [baseSpeed, reverse]);

  if (items.length === 0) return null;
  if (still) {
    return (
      <ul className={`flex flex-wrap gap-x-8 gap-y-2 ${className ?? ""}`}>
        {items.map((t) => (
          <li key={t} className={itemClassName}>
            {t}
          </li>
        ))}
      </ul>
    );
  }
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center">
      {items.map((t, i) => (
        <li key={`${t}-${i}`} className={`flex items-center ${itemClassName ?? ""}`}>
          {t}
          <span aria-hidden className="mx-[0.6em] inline-block h-[0.18em] w-[0.18em] rotate-45 bg-current opacity-50" />
        </li>
      ))}
    </ul>
  );
  return (
    <div ref={wrap} className={`cursor-grab select-none overflow-hidden [touch-action:pan-y] ${className ?? ""}`}>
      <div ref={track} className="flex w-max will-change-transform">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

/** Element that leans toward the pointer while it is near (React Bits "Magnet"). Fine pointers only. */
export function Magnetic({ children, strength = 0.3, className }: { children: React.ReactNode; strength?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * strength);
      yTo((e.clientY - (r.top + r.height / 2)) * strength);
    };
    const leave = () => {
      xTo(0);
      yTo(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, [strength]);
  return (
    <div ref={ref} className={`inline-block ${className ?? ""}`}>
      {children}
    </div>
  );
}

/**
 * Words whose weight swells as the pointer approaches (React Bits "Variable Proximity"), using the
 * variable Sora axis. Touch screens and reduced motion get the plain words.
 */
export function ProximityWords({ words, className, wordClassName, radius = 180, min = 300, max = 800 }: { words: string[]; className?: string; wordClassName?: string; radius?: number; min?: number; max?: number }) {
  const ref = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const ul = ref.current;
    if (!ul || prefersReducedMotion() || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const els = Array.from(ul.querySelectorAll<HTMLElement>("[data-prox]"));
    els.forEach((el) => (el.style.fontVariationSettings = `"wght" ${min}`));
    let raf = 0;
    let px = -9999;
    let py = -9999;
    const paint = () => {
      raf = 0;
      els.forEach((el) => {
        const r = el.getBoundingClientRect();
        const dx = Math.max(r.left - px, 0, px - r.right);
        const dy = Math.max(r.top - py, 0, py - r.bottom);
        const d = Math.hypot(dx, dy);
        const k = Math.max(0, 1 - d / radius);
        const e = k * k * (3 - 2 * k);
        el.style.fontVariationSettings = `"wght" ${Math.round(min + (max - min) * e)}`;
        el.style.color = e > 0.02 ? `color-mix(in srgb, var(--site-text) ${Math.round(60 + 40 * e)}%, var(--site-muted))` : "";
      });
    };
    const move = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    const leave = () => {
      px = py = -9999;
      if (!raf) raf = requestAnimationFrame(paint);
    };
    window.addEventListener("pointermove", move, { passive: true });
    ul.addEventListener("pointerleave", leave);
    return () => {
      window.removeEventListener("pointermove", move);
      ul.removeEventListener("pointerleave", leave);
      cancelAnimationFrame(raf);
    };
  }, [radius, min, max]);
  return (
    <ul ref={ref} className={className}>
      {words.map((w) => (
        <li key={w} data-prox className={wordClassName} style={{ transition: "color 200ms ease" }}>
          {w}
        </li>
      ))}
    </ul>
  );
}

/** Runs `onEnter` once when the element scrolls into view (or at once with reduced motion). */
export function useInViewOnce<T extends HTMLElement>(onEnter: (reduced: boolean) => void | (() => void), start = "top 85%") {
  const ref = useRef<T>(null);
  const cb = useRef(onEnter);
  cb.current = onEnter;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (prefersReducedMotion()) {
      const r = cb.current(true);
      return typeof r === "function" ? r : undefined;
    }
    let cleanup: void | (() => void);
    const st = ScrollTrigger.create({ trigger: el, start, once: true, onEnter: () => (cleanup = cb.current(false)) });
    return () => {
      st.kill();
      if (typeof cleanup === "function") cleanup();
    };
  }, [start]);
  return ref;
}
