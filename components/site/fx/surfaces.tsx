"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "./motion";

gsap.registerPlugin(ScrollTrigger);

/**
 * Card whose surface and border pick up a soft light where the pointer is (React Bits
 * "Spotlight Card"). Plain card on touch screens.
 */
export function SpotlightCard({ children, className, as: As = "div" }: { children: React.ReactNode; className?: string; as?: "div" | "article" | "li" }) {
  const ref = useRef<HTMLDivElement>(null);
  const updateSpot = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
    el.dataset.spot = "on";
  };
  const clearSpot = () => {
    const el = ref.current;
    if (!el) return;
    delete el.dataset.spot;
  };
  const Comp = As as "div";
  return (
    <Comp
      ref={ref}
      onPointerEnter={updateSpot}
      onPointerMove={updateSpot}
      onPointerLeave={clearSpot}
      onPointerCancel={clearSpot}
      className={`spotlight-card ${className ?? ""}`}
    >
      {children}
    </Comp>
  );
}

/**
 * Paragraph whose words light up from dim to full as it scrolls through the viewport
 * (React Bits "Scroll Reveal", scrubbed with GSAP). Static and fully lit with reduced motion.
 */
export function ScrollWords({ text, className }: { text: string; className?: string }) {
  const ref = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el.querySelectorAll("[data-w]"),
        { opacity: 0.32 },
        { opacity: 1, ease: "none", stagger: 0.05, scrollTrigger: { trigger: el, start: "top 82%", end: "bottom 62%", scrub: 0.4 } }
      );
    }, el);
    return () => ctx.revert();
  }, [text]);
  const words = text.split(/\s+/);
  return (
    <p ref={ref} className={className} aria-label={text}>
      {words.map((w, i) => (
        <span key={i} data-w aria-hidden>
          {w}
          {i < words.length - 1 ? " " : ""}
        </span>
      ))}
    </p>
  );
}

/** Live wall-clock time in a given time zone, refreshed every 20 seconds. */
export function LocalTime({ timeZone, className }: { timeZone: string; className?: string }) {
  const fmt = () => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone, hour12: false }).format(new Date());
  const [t, setT] = useState(fmt);
  useEffect(() => {
    setT(fmt());
    const id = window.setInterval(() => setT(fmt()), 20000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeZone]);
  return (
    <span className={`tabular-nums ${className ?? ""}`} suppressHydrationWarning>
      {t}
    </span>
  );
}

/** Copy-to-clipboard button with a short confirmation. */
export function CopyButton({ value, label, done, className }: { value: string; label: string; done: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  useEffect(() => {
    if (!copied) return;
    const id = window.setTimeout(() => setCopied(false), 1800);
    return () => window.clearTimeout(id);
  }, [copied]);
  return (
    <button
      type="button"
      onClick={() => {
        navigator.clipboard?.writeText(value).then(() => setCopied(true), () => setCopied(false));
      }}
      className={className}
      aria-live="polite"
    >
      {copied ? done : label}
    </button>
  );
}
