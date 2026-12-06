"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { Plus } from "lucide-react";
import type { SkillCategory } from "@/lib/content";

gsap.registerPlugin(ScrollTrigger);

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/** cursor colours: the site's fix green and signal blue, then warm accents (never violet) */
const CURSOR_COLORS = ["#5cff9d", "#60a5fa", "#f59e0b", "#2dd4bf", "#f472b6"];
const MAX_CURSORS = CURSOR_COLORS.length;

/** the build plays once per page load; later visits show the finished rows */
let BUILT_THIS_LOAD = false;

const prefersReducedMotion = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Toolkit, built live: when the section scrolls in, a few "agent" cursors fly in, each drags a
 * row's rule across the page and types its category name, then leaves. Once every row stands,
 * the rows become a flowing menu (React Bits "Flowing Menu"): hover, tap or focus a row and a
 * band slides in from the nearest edge, streaming that category's tools.
 * Rows, cursors and timings all come from the data, so any number of categories works.
 */
export default function ToolkitBuild({ categories }: { categories: SkillCategory[] }) {
  const root = useRef<HTMLDivElement>(null);
  const ready = useRef(false);
  const cursorCount = Math.min(categories.length, MAX_CURSORS);

  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el || categories.length === 0) return;
    if (BUILT_THIS_LOAD || prefersReducedMotion()) {
      ready.current = true;
      return;
    }
    const rows = Array.from(el.querySelectorAll<HTMLElement>("[data-row]"));
    const cursors = Array.from(el.querySelectorAll<HTMLElement>("[data-cursor]"));
    const ctx = gsap.context(() => {
      gsap.set(el.querySelectorAll("[data-line]"), { scaleX: 0 });
      gsap.set(el.querySelectorAll("[data-ch]"), { opacity: 0, y: "0.25em" });
      gsap.set(el.querySelectorAll("[data-plus]"), { opacity: 0 });
      gsap.set(cursors, { opacity: 0, x: 0, y: 0 });

      const build = () => {
        const W = el.clientWidth;
        const H = el.clientHeight;
        const master = gsap.timeline({
          onComplete: () => {
            BUILT_THIS_LOAD = true;
            ready.current = true;
            gsap.set(el.querySelectorAll("[data-line], [data-ch], [data-plus]"), { clearProps: "all" });
          },
        });
        cursors.forEach((cur, k) => {
          const mine = rows.filter((_, i) => i % cursorCount === k);
          if (mine.length === 0) return;
          const ring = cur.querySelector("[data-ring]");
          const color = CURSOR_COLORS[k];
          // enter from alternating sides, spread down the section
          const fromLeft = k % 2 === 1;
          const startX = fromLeft ? -60 : W + 60;
          const startY = (H * (k + 0.5)) / cursorCount;
          const tl = gsap.timeline();
          tl.set(cur, { x: startX, y: startY, opacity: 1, scale: 1 });
          mine.forEach((row) => {
            const line = row.querySelector("[data-line]");
            const title = row.querySelector<HTMLElement>("[data-title]");
            const chars = row.querySelectorAll("[data-ch]");
            const plus = row.querySelector("[data-plus]");
            const lineY = row.offsetTop + row.offsetHeight;
            const rest = line ? getComputedStyle(line).backgroundColor : "";
            const tx = title ? title.offsetLeft : 0;
            const tw = title ? title.offsetWidth : 0;
            const ty = row.offsetTop + row.offsetHeight / 2;
            // grab the rule's start and drag it across
            tl.to(cur, { x: 0, y: lineY, duration: 0.55, ease: "power3.inOut" });
            tl.to(cur, { scale: 0.82, duration: 0.08 });
            tl.to(cur, { x: W, duration: 0.6, ease: "power2.inOut" });
            // the rule glows in the agent's colour while it is dragged, then settles
            tl.set(line, { backgroundColor: color }, "<");
            tl.to(line, { scaleX: 1, duration: 0.6, ease: "power2.inOut" }, "<");
            tl.to(cur, { scale: 1, duration: 0.08 });
            // type the category name, the cursor riding the caret
            const typing = Math.min(0.9, Math.max(0.35, chars.length * 0.03));
            tl.to(cur, { x: tx, y: ty, duration: 0.45, ease: "power3.inOut" });
            tl.to(line, { backgroundColor: rest, duration: 0.45 }, "<");
            tl.to(chars, { opacity: 1, y: 0, duration: 0.12, stagger: typing / Math.max(1, chars.length) }, ">");
            tl.to(cur, { x: tx + tw, duration: typing, ease: "none" }, "<");
            // click to commit
            tl.to(cur, { scale: 0.82, duration: 0.07, yoyo: true, repeat: 1 });
            if (ring) tl.fromTo(ring, { scale: 0.3, opacity: 0.9 }, { scale: 2.4, opacity: 0, duration: 0.45, ease: "power2.out" }, "<");
            if (plus) tl.to(plus, { opacity: 1, duration: 0.3 }, "<");
          });
          tl.to(cur, { x: fromLeft ? -80 : W + 80, y: `+=${60}`, opacity: 0, duration: 0.5, ease: "power2.in" });
          master.add(tl, k * 0.22);
        });
      };

      ScrollTrigger.create({ trigger: el, start: "top 72%", once: true, onEnter: build });
    }, el);
    return () => {
      ctx.revert();
      // leaving mid-build: show the rows as built next time rather than half-typed
      ready.current = BUILT_THIS_LOAD;
    };
  }, [categories, cursorCount]);

  if (categories.length === 0) return null;

  return (
    <div ref={root} className="relative">
      <ul className="border-t border-[var(--site-border)]">
        {categories.map((c) => (
          <FlowRow key={c.id} category={c} ready={ready} />
        ))}
      </ul>
      {/* the agents */}
      <div aria-hidden className="pointer-events-none absolute inset-0 z-20">
        {CURSOR_COLORS.slice(0, cursorCount).map((color) => (
          <div key={color} data-cursor className="absolute left-0 top-0 opacity-0 will-change-transform">
            <span
              data-ring
              className="absolute -left-3 -top-3 h-6 w-6 rounded-full border-2 opacity-0"
              style={{ borderColor: color }}
            />
            <svg width="28" height="30" viewBox="0 0 22 24" className="drop-shadow-[0_3px_8px_rgba(0,0,0,0.55)]">
              <path d="M2 1.5 L2 19.5 L7 15 L10.4 22.5 L13.6 21 L10.3 13.8 L17 13.8 Z" fill={color} stroke="#07080a" strokeWidth="1.4" strokeLinejoin="round" />
            </svg>
          </div>
        ))}
      </div>
    </div>
  );
}

function FlowRow({ category, ready }: { category: SkillCategory; ready: React.MutableRefObject<boolean> }) {
  const row = useRef<HTMLLIElement>(null);
  const band = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const open = useRef(false);

  const edgeOf = (clientY: number): "top" | "bottom" => {
    const r = row.current!.getBoundingClientRect();
    return clientY - r.top < r.height / 2 ? "top" : "bottom";
  };
  const show = (edge: "top" | "bottom") => {
    if (!ready.current || !band.current || !inner.current || open.current) return;
    open.current = true;
    row.current?.setAttribute("data-open", "");
    gsap
      .timeline({ defaults: { duration: 0.6, ease: "expo.out" } })
      .set(band.current, { y: edge === "top" ? "-101%" : "101%" })
      .set(inner.current, { y: edge === "top" ? "101%" : "-101%" })
      .to([band.current, inner.current], { y: "0%" });
  };
  const hide = (edge: "top" | "bottom") => {
    if (!band.current || !inner.current || !open.current) return;
    open.current = false;
    gsap
      .timeline({ defaults: { duration: 0.6, ease: "expo.out" }, onComplete: () => void (!open.current && row.current?.removeAttribute("data-open")) })
      .to(band.current, { y: edge === "top" ? "-101%" : "101%" })
      .to(inner.current, { y: edge === "top" ? "101%" : "-101%" }, "<");
  };

  const words = category.name.split(" ");
  // the tool stream: long enough to fill a wide screen, then doubled for a seamless loop
  const reps = Math.max(1, Math.ceil(8 / Math.max(1, category.skills.length)));
  const stream = Array.from({ length: reps }, () => category.skills).flat();

  return (
    <li
      ref={row}
      data-row
      tabIndex={0}
      onPointerEnter={(e) => e.pointerType === "mouse" && show(edgeOf(e.clientY))}
      onPointerLeave={(e) => e.pointerType === "mouse" && hide(edgeOf(e.clientY))}
      onClick={(e) => (open.current ? hide("bottom") : show(edgeOf(e.clientY)))}
      onFocus={() => show("top")}
      onBlur={() => hide("bottom")}
      className="flow-row group relative cursor-pointer overflow-hidden outline-none focus-visible:bg-white/[0.03]"
    >
      <span data-line aria-hidden className="absolute inset-x-0 bottom-0 h-px origin-left bg-[var(--site-border-strong)]" />
      <div className="flex items-center justify-between gap-6 px-1 py-7 sm:px-3 sm:py-10">
        <h3 data-title aria-label={category.name} className="font-display text-[clamp(30px,5.4vw,76px)] font-semibold leading-[0.95] tracking-[-0.045em]">
          {words.map((w, wi) => (
            <span key={wi} aria-hidden className="inline-block whitespace-nowrap">
              {Array.from(w).map((ch, ci) => (
                <span key={ci} data-ch className="inline-block">
                  {ch}
                </span>
              ))}
              {wi < words.length - 1 && <span data-ch className="inline-block">&nbsp;</span>}
            </span>
          ))}
        </h3>
        <Plus
          data-plus
          aria-hidden
          className="h-7 w-7 shrink-0 text-[var(--site-faint)] transition-transform duration-500 [transition-timing-function:var(--ease-out)] group-hover:rotate-90 group-hover:text-[var(--fix)] sm:h-9 sm:w-9"
        />
      </div>
      {/* the flowing band */}
      <div ref={band} aria-hidden className="pointer-events-none absolute inset-0 translate-y-[101%] overflow-hidden bg-[var(--site-text)]">
        <div ref={inner} className="flex h-full translate-y-[-101%] items-center">
          <div className="flow-marquee flex w-max items-center" style={{ ["--flow-dur" as string]: `${Math.max(14, stream.length * 2.6)}s` }}>
            {[0, 1].map((copy) => (
              <div key={copy} className="flex shrink-0 items-center">
                {stream.map((s, i) => (
                  <span key={`${copy}-${i}`} className="flex items-center">
                    <span className="whitespace-nowrap px-5 font-display text-[clamp(22px,3.4vw,46px)] font-semibold tracking-[-0.03em] text-[#08090b] sm:px-8">{s}</span>
                    <span className="h-2.5 w-2.5 rotate-45 bg-[#08090b]/35 sm:h-3 sm:w-3" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
      <ul className="sr-only">
        {category.skills.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </li>
  );
}
