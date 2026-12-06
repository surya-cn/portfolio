"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import type { Experience } from "@/lib/content";
import { parseRange, monthsBetween, formatSpan, codename } from "@/components/site/dates";
import { prefersReducedMotion } from "@/components/site/fx/motion";

gsap.registerPlugin(ScrollTrigger);

interface Bar {
  key: string;
  label: string;
  sub: string;
  from: number; // months since domain start
  to: number;
  ongoing: boolean;
  level: 0 | 1;
}

const monthStart = (d: Date) => new Date(d.getFullYear(), d.getMonth(), 1);

/**
 * Career as a production schedule: one bar per role, thinner bars for the client projects inside
 * it, on a shared month axis that runs to the current month. Bars draw in on scroll; an ongoing
 * role ends in a live marker. Everything is derived from EXPERIENCES (any number of roles).
 */
export default function CareerTimeline({ experiences }: { experiences: Experience[] }) {
  const root = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(() => monthStart(new Date()));
  useEffect(() => setNow(monthStart(new Date())), []);

  const ranges = experiences.flatMap((e) => {
    const r = parseRange(e.duration);
    return r ? [r.start] : [];
  });

  useEffect(() => {
    const el = root.current;
    if (!el || prefersReducedMotion()) return;
    // gsap.context + revert: a re-run (React Strict Mode) starts from the real end state again
    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ scrollTrigger: { trigger: el, start: "top 80%", once: true } });
      tl.from("[data-tick]", { opacity: 0, duration: 0.6, stagger: 0.05 }).from("[data-bar]", { scaleX: 0, duration: 1.1, ease: "expo.out", stagger: 0.12 }, 0.1);
    }, el);
    return () => ctx.revert();
  }, []);

  if (ranges.length === 0) return null;
  const start = new Date(Math.min(...ranges.map((d) => d.getTime())));
  const domainStart = new Date(start.getFullYear(), 0, 1);
  const total = Math.max(1, monthsBetween(domainStart, now));
  const pos = (d: Date) => monthsBetween(domainStart, d) - 1;

  const bars: Bar[] = experiences.flatMap((e) => {
    const r = parseRange(e.duration);
    if (!r) return [];
    const end = r.end ?? now;
    const role: Bar = {
      key: e.id,
      label: e.company.split(" (")[0],
      sub: `${e.role} · ${formatSpan(monthsBetween(r.start, end))}`,
      from: pos(r.start),
      to: pos(end) + 1,
      ongoing: r.end === null,
      level: 0,
    };
    // a project spanning the whole role is the role itself: name it on the role's bar instead
    const same = (e.projects ?? []).filter((p) => p.duration === e.duration);
    if (same.length > 0) role.sub = `${e.role} · ${same.map((p) => codename(p.name)).join(", ")} · ${formatSpan(monthsBetween(r.start, end))}`;
    const projects: Bar[] = (e.projects ?? []).flatMap((p) => {
      const pr = parseRange(p.duration);
      if (!pr || p.duration === e.duration) return [];
      const pe = pr.end ?? now;
      return [{ key: `${e.id}-${p.id}`, label: codename(p.name), sub: `${p.subtitle} · ${formatSpan(monthsBetween(pr.start, pe))}`, from: pos(pr.start), to: pos(pe) + 1, ongoing: pr.end === null, level: 1 as const }];
    });
    return [role, ...projects];
  });

  const years: number[] = [];
  for (let y = domainStart.getFullYear(); y <= now.getFullYear(); y++) years.push(y);
  const pct = (m: number) => `${((Math.min(total, Math.max(0, m)) / total) * 100).toFixed(2)}%`;

  return (
    <div ref={root} className="relative pt-12">
      {/* year grid */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        {years.map((y) => {
          const m = pos(new Date(y, 0, 1));
          return (
            <div key={y} data-tick className="absolute inset-y-0 border-l border-dashed border-[var(--site-border)]" style={{ left: pct(m) }}>
              <span className="absolute -top-0 left-2 font-site-mono text-[14px] text-[var(--site-faint)]">{y}</span>
            </div>
          );
        })}
      </div>

      <ol className="relative space-y-7">
        {bars.map((b) => {
          const rightSide = b.from / total > 0.55;
          return (
            <li key={b.key} className={b.level === 1 ? "pl-0" : ""}>
              <div className={`relative flex ${rightSide ? "justify-end text-right" : ""}`} style={rightSide ? { paddingRight: pct(total - b.to) } : { paddingLeft: pct(b.from) }}>
                <p className="min-w-0">
                  <span className={`block font-display font-semibold leading-tight ${b.level === 0 ? "text-[18px] sm:text-[22px]" : "text-[16px] text-[var(--site-muted)]"}`}>{b.label}</span>
                  <span className="block text-[14px] text-[var(--site-faint)]">{b.sub}</span>
                </p>
              </div>
              <div className="relative mt-2 h-4">
                <span
                  data-bar
                  className={`absolute top-1/2 origin-left -translate-y-1/2 rounded-full ${
                    b.level === 0 ? "h-3 bg-[linear-gradient(90deg,rgba(92,255,157,0.35),var(--fix))]" : "h-1.5 bg-[var(--signal)] opacity-80"
                  }`}
                  style={{ left: pct(b.from), width: `calc(${pct(b.to - b.from)} - 2px)` }}
                />
                {b.ongoing && (
                  <span aria-hidden className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2" style={{ left: pct(b.to) }}>
                    <span className="absolute inset-0 animate-ping rounded-full bg-[var(--fix)] opacity-60 motion-reduce:hidden" />
                    <span className="relative block h-4 w-4 rounded-full border-2 border-[var(--site-bg)] bg-[var(--fix)]" />
                  </span>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
