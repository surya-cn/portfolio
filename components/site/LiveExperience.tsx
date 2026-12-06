"use client";

import { useEffect, useRef, useState } from "react";
import { getExperienceBreakdown } from "@/lib/content";

type Breakdown = ReturnType<typeof getExperienceBreakdown>;

/**
 * Years of experience since EXPERIENCE_START_DATE (18 Aug 2022), computed in the
 * visitor's browser so statically generated pages are never stale. Re-checks hourly
 * so a page left open across a day boundary stays correct.
 */
export function useLiveExperience(): Breakdown {
  const [b, setB] = useState<Breakdown>(() => getExperienceBreakdown());
  useEffect(() => {
    setB(getExperienceBreakdown());
    const id = setInterval(() => setB(getExperienceBreakdown()), 60 * 60 * 1000);
    return () => clearInterval(id);
  }, []);
  return b;
}

/** "4.3+" style value */
export function YearsDecimal() {
  const { decimal } = useLiveExperience();
  return <span suppressHydrationWarning>{decimal}</span>;
}

/** "4 years, 3 months" style value */
export function YearsAndMonths({ stacked = false }: { stacked?: boolean }) {
  const { years, months } = useLiveExperience();
  const y = `${years} ${years === 1 ? "year" : "years"}`;
  const m = months > 0 ? `${months} ${months === 1 ? "month" : "months"}` : "";
  if (stacked)
    return (
      <span suppressHydrationWarning>
        <span className="block whitespace-nowrap">{y}</span>
        {m && <span className="block whitespace-nowrap">{m}</span>}
      </span>
    );
  return <span suppressHydrationWarning>{m ? `${y}, ${m}` : y}</span>;
}

/** Days since EXPERIENCE_START_DATE, counted up from zero once it scrolls into view */
export function LiveDays() {
  const { totalDays } = useLiveExperience();
  const ref = useRef<HTMLSpanElement>(null);
  const done = useRef(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fmt = (n: number) => Math.round(n).toLocaleString("en-US");
    if (done.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      el.textContent = fmt(totalDays);
      return;
    }
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      done.current = true;
      const start = performance.now();
      const tick = (now: number) => {
        const k = Math.min(1, (now - start) / 1600);
        el.textContent = fmt(totalDays * (1 - Math.pow(1 - k, 3)));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [totalDays]);
  return (
    <span ref={ref} className="tabular-nums" suppressHydrationWarning>
      {totalDays.toLocaleString("en-US")}
    </span>
  );
}
