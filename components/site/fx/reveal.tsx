"use client";

import { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { prefersReducedMotion } from "./motion";

gsap.registerPlugin(ScrollTrigger);

/**
 * Children rise in, in batches, as they scroll into view (GSAP ScrollTrigger.batch).
 * Content is server-rendered and visible without JavaScript; reduced motion skips the movement.
 */
export function RevealList({ children, className, as: As = "div", y = 28 }: { children: React.ReactNode; className?: string; as?: "div" | "ul" | "ol" | "dl"; y?: number }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const items = Array.from(el.children) as HTMLElement[];
    if (items.length === 0) return;
    gsap.set(items, { opacity: 0, y });
    const triggers = ScrollTrigger.batch(items, {
      start: "top 90%",
      once: true,
      onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: 0.8, ease: "expo.out", stagger: 0.08, overwrite: true }),
    });
    return () => {
      triggers.forEach((t) => t.kill());
      gsap.set(items, { clearProps: "opacity,transform" });
    };
  }, [y]);
  const Comp = As as "div";
  return (
    <Comp ref={ref as React.RefObject<HTMLDivElement>} className={className}>
      {children}
    </Comp>
  );
}

/**
 * NDA redaction: a solid bar covers the text and peels away left to right when it scrolls in.
 * Screen readers always get the text.
 */
export function Redacted({ children, className, delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const bar = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const b = bar.current;
    if (!b) return;
    if (prefersReducedMotion()) {
      b.style.transform = "scaleX(0)";
      return;
    }
    const tw = gsap.fromTo(
      b,
      { scaleX: 1 },
      { scaleX: 0, duration: 1.1, ease: "power4.inOut", delay, scrollTrigger: { trigger: b, start: "top 85%", once: true } }
    );
    return () => {
      tw.scrollTrigger?.kill();
      tw.kill();
    };
  }, [delay]);
  return (
    <span className={`relative inline-block ${className ?? ""}`}>
      {children}
      <span ref={bar} aria-hidden className="absolute inset-y-[6%] -left-[0.04em] -right-[0.04em] origin-right bg-[var(--site-text)]" />
    </span>
  );
}

/** A hairline that draws itself downward (or across) on scroll-in. */
export function DrawLine({ className, axis = "y" }: { className?: string; axis?: "x" | "y" }) {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || prefersReducedMotion()) return;
    const tw = gsap.fromTo(
      el,
      axis === "y" ? { scaleY: 0 } : { scaleX: 0 },
      { ...(axis === "y" ? { scaleY: 1 } : { scaleX: 1 }), ease: "none", scrollTrigger: { trigger: el, start: "top 80%", end: "bottom 60%", scrub: 0.6 } }
    );
    return () => {
      tw.scrollTrigger?.kill();
      tw.kill();
    };
  }, [axis]);
  return <span ref={ref} aria-hidden className={`block ${axis === "y" ? "origin-top" : "origin-left"} ${className ?? ""}`} />;
}
