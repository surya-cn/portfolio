"use client";

import { useEffect, useRef } from "react";
import { CountUp, prefersReducedMotion } from "@/components/site/fx/motion";
import { ScrollTrigger } from "gsap/ScrollTrigger";

export interface WallMetric {
  key: string;
  value: number;
  suffix?: string;
  label: string;
  where: string;
}

const BUG = [255, 61, 223];
const FIX = [92, 255, 157];
const IDLE = [255, 255, 255];
const MAX_CELLS = 1200;

/** Deterministic shuffle so the fill order looks random but is stable between renders */
function order(n: number) {
  const a = Array.from({ length: n }, (_, i) => i);
  let s = 1234567;
  for (let i = n - 1; i > 0; i--) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const j = s % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * One square per item: each square is logged in magenta (found) and settles to green (closed).
 * Percentages draw a 10 x 10 field with that many squares filled.
 */
function CellField({ value, suffix }: { value: number; suffix?: string }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const percent = suffix === "%";
  const total = percent ? 100 : Math.max(0, Math.min(MAX_CELLS, Math.round(value)));
  const filled = percent ? Math.max(0, Math.min(100, Math.round(value))) : total;

  useEffect(() => {
    const c = canvas.current;
    if (!c || total === 0) return;
    const ctx = c.getContext("2d");
    if (!ctx) return;
    const seq = order(filled);
    const revealAt = new Float32Array(total).fill(-1);
    // cells fill in a shuffled order across the first 80% of the run
    const span = 0.8;
    const cellOrder = order(total);
    const filledSet = cellOrder.slice(0, filled);
    seq.forEach((k, rank) => {
      revealAt[filledSet[k]] = (rank / Math.max(1, filled)) * span;
    });

    let size = 0;
    let gap = 0;
    let cols = 1;
    let dpr = 1;
    const layout = () => {
      const w = c.parentElement?.clientWidth ?? 400;
      size = total <= 24 ? 30 : total <= 120 ? 18 : total <= 320 ? 12 : 9;
      gap = size >= 18 ? 5 : 3;
      cols = Math.max(1, Math.floor((w + gap) / (size + gap)));
      if (percent) cols = Math.min(cols, 10);
      const rows = Math.ceil(total / cols);
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cw = cols * (size + gap) - gap;
      const ch = rows * (size + gap) - gap;
      c.width = Math.round(cw * dpr);
      c.height = Math.round(ch * dpr);
      c.style.width = `${cw}px`;
      c.style.height = `${ch}px`;
    };

    let t = 0; // 0..1 run progress
    const draw = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      for (let i = 0; i < total; i++) {
        const x = (i % cols) * (size + gap);
        const y = Math.floor(i / cols) * (size + gap);
        const r = revealAt[i];
        if (r < 0 || t < r) {
          ctx.fillStyle = `rgba(${IDLE.join(",")},0.06)`;
          ctx.fillRect(x, y, size, size);
          continue;
        }
        // logged: flash magenta, settle to green over 0.12 of the run
        const k = Math.min(1, (t - r) / 0.12);
        const col = percent ? FIX : BUG.map((b, j) => Math.round(b + (FIX[j] - b) * k));
        const a = percent ? 0.85 : 1 - 0.35 * k;
        ctx.fillStyle = `rgba(${col.join(",")},${a})`;
        ctx.fillRect(x, y, size, size);
      }
    };

    layout();
    let raf = 0;
    const reduce = prefersReducedMotion();
    if (reduce) {
      t = 1;
      draw();
    } else {
      draw();
    }
    const run = () => {
      const start = performance.now();
      const dur = Math.min(2600, 900 + total * 2.2);
      const tick = (now: number) => {
        t = Math.min(1, (now - start) / dur);
        draw();
        if (t < 1) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    const st = reduce ? null : ScrollTrigger.create({ trigger: c, start: "top 85%", once: true, onEnter: run });
    const ro = new ResizeObserver(() => {
      layout();
      draw();
    });
    if (c.parentElement) ro.observe(c.parentElement);
    return () => {
      st?.kill();
      ro.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [total, filled, percent]);

  if (total === 0) return null;
  return <canvas ref={canvas} aria-hidden className="block max-w-full" />;
}

export default function MetricWall({ metrics }: { metrics: WallMetric[] }) {
  if (metrics.length === 0) return null;
  return (
    <dl className="mt-16 space-y-20 md:space-y-28">
      {metrics.map((m) => (
        <div key={m.key} className="grid items-end gap-8 md:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] md:gap-14">
          <div className="flex flex-col-reverse">
            <dt className="mt-3 text-[17px] text-[var(--site-muted)]">
              {m.label} <span className="text-[var(--site-faint)]">· {m.where}</span>
            </dt>
            <dd className="font-display text-[88px] font-bold leading-[0.85] tracking-[-0.06em] sm:text-[140px]">
              <CountUp value={m.value} suffix={m.suffix} />
            </dd>
          </div>
          <div aria-hidden className="min-w-0">
            <CellField value={m.value} suffix={m.suffix} />
          </div>
        </div>
      ))}
    </dl>
  );
}
