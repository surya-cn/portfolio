"use client";

import { useEffect, useRef } from "react";
import type { ProjectType } from "@/lib/types";
import { prefersReducedMotion } from "@/components/site/fx/motion";

const FIX = "92,255,157";
const SIGNAL = "124,196,255";

type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number, t: number, dt: number) => void;

/** Aim trainer: targets pop up, a crosshair flicks onto each one, a hit ring expands. */
function aimScene(): Draw {
  const rnd = (a: number, b: number) => a + Math.random() * (b - a);
  let target = { x: 0.7, y: 0.4, born: 0 };
  let aim = { x: 0.3, y: 0.6 };
  let hits: { x: number; y: number; t: number }[] = [];
  let next = 0.9;
  const trail: { x: number; y: number }[] = [];
  return (ctx, w, h, t, dt) => {
    ctx.clearRect(0, 0, w, h);
    // range grid
    ctx.strokeStyle = "rgba(255,255,255,0.05)";
    ctx.lineWidth = 1;
    const step = Math.max(24, Math.round(w / 14));
    for (let x = step; x < w; x += step) {
      ctx.beginPath();
      ctx.moveTo(x + 0.5, 0);
      ctx.lineTo(x + 0.5, h);
      ctx.stroke();
    }
    for (let y = step; y < h; y += step) {
      ctx.beginPath();
      ctx.moveTo(0, y + 0.5);
      ctx.lineTo(w, y + 0.5);
      ctx.stroke();
    }
    // flick toward the target (critically damped feel)
    const k = 1 - Math.exp(-dt * 9);
    aim = { x: aim.x + (target.x - aim.x) * k, y: aim.y + (target.y - aim.y) * k };
    trail.push({ ...aim });
    if (trail.length > 18) trail.shift();
    if (t > next) {
      hits.push({ x: target.x, y: target.y, t });
      target = { x: rnd(0.12, 0.88), y: rnd(0.18, 0.82), born: t };
      next = t + rnd(0.7, 1.1);
    }
    hits = hits.filter((hh) => t - hh.t < 0.8);
    // target
    const tx = target.x * w;
    const ty = target.y * h;
    const grow = Math.min(1, (t - target.born) * 6);
    const r = Math.min(w, h) * 0.06 * grow;
    for (let i = 3; i >= 1; i--) {
      ctx.beginPath();
      ctx.arc(tx, ty, (r * i) / 3, 0, Math.PI * 2);
      ctx.fillStyle = i % 2 ? `rgba(${SIGNAL},0.9)` : "rgba(9,10,12,0.9)";
      ctx.fill();
    }
    // hit rings
    hits.forEach((hh) => {
      const p = (t - hh.t) / 0.8;
      ctx.beginPath();
      ctx.arc(hh.x * w, hh.y * h, Math.min(w, h) * (0.05 + p * 0.12), 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(${FIX},${(1 - p) * 0.8})`;
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    // trail
    ctx.beginPath();
    trail.forEach((p, i) => (i ? ctx.lineTo(p.x * w, p.y * h) : ctx.moveTo(p.x * w, p.y * h)));
    ctx.strokeStyle = `rgba(${FIX},0.35)`;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    // crosshair
    const ax = aim.x * w;
    const ay = aim.y * h;
    const s = Math.min(w, h) * 0.05;
    ctx.strokeStyle = `rgba(${FIX},1)`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(ax - s, ay);
    ctx.lineTo(ax - s * 0.35, ay);
    ctx.moveTo(ax + s * 0.35, ay);
    ctx.lineTo(ax + s, ay);
    ctx.moveTo(ax, ay - s);
    ctx.lineTo(ax, ay - s * 0.35);
    ctx.moveTo(ax, ay + s * 0.35);
    ctx.lineTo(ax, ay + s);
    ctx.stroke();
  };
}

/** Process monitor: CPU and memory traces scroll left over a ruled grid. */
function monitorScene(): Draw {
  const N = 90;
  const cpu: number[] = [];
  const mem: number[] = [];
  let c = 0.45;
  let m = 0.55;
  let acc = 0;
  const push = () => {
    c = Math.min(0.92, Math.max(0.12, c + (Math.random() - 0.5) * 0.22 + (Math.random() < 0.06 ? 0.3 : 0) - (c - 0.42) * 0.12));
    m = Math.min(0.85, Math.max(0.35, m + (Math.random() - 0.48) * 0.03));
    cpu.push(c);
    mem.push(m);
    if (cpu.length > N) {
      cpu.shift();
      mem.shift();
    }
  };
  for (let i = 0; i < N; i++) push();
  return (ctx, w, h, _t, dt) => {
    acc += dt;
    while (acc > 0.12) {
      push();
      acc -= 0.12;
    }
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,0.06)";
    ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) {
      const y = Math.round((h * i) / 4) + 0.5;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    const line = (data: number[], rgb: string, fill: boolean) => {
      const dx = w / (N - 1);
      const off = (acc / 0.12) * dx;
      ctx.beginPath();
      data.forEach((v, i) => {
        const x = i * dx - off;
        const y = h - v * h;
        if (i) ctx.lineTo(x, y);
        else ctx.moveTo(x, y);
      });
      ctx.strokeStyle = `rgba(${rgb},1)`;
      ctx.lineWidth = 2;
      ctx.stroke();
      if (fill) {
        ctx.lineTo(w, h);
        ctx.lineTo(0, h);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, `rgba(${rgb},0.22)`);
        g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g;
        ctx.fill();
      }
    };
    line(mem, SIGNAL, false);
    line(cpu, FIX, true);
    // live head
    const y = h - cpu[cpu.length - 1] * h;
    ctx.beginPath();
    ctx.arc(w - 3, y, 4, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(${FIX},1)`;
    ctx.fill();
  };
}

/**
 * Small looping canvas that shows what a tool does, picked by its project type. Pauses off screen;
 * draws a single still frame when reduced motion is on.
 */
export default function ToolVisual({ type, className }: { type: ProjectType; className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const draw = type === "game-dev" ? aimScene() : monitorScene();
    let w = 0;
    let h = 0;
    const size = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      w = canvas.clientWidth;
      h = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(w * dpr));
      canvas.height = Math.max(1, Math.round(h * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    const ro = new ResizeObserver(() => {
      size();
      draw(ctx, w, h, t, 0);
    });
    ro.observe(canvas);
    let t = 0;
    let raf = 0;
    let last = 0;
    let visible = false;
    if (prefersReducedMotion()) {
      draw(ctx, w, h, 0.5, 0.5);
      return () => ro.disconnect();
    }
    const loop = (now: number) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
      last = now;
      t += dt;
      draw(ctx, w, h, t, dt);
      raf = requestAnimationFrame(loop);
    };
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting && !visible) {
        visible = true;
        last = 0;
        raf = requestAnimationFrame(loop);
      } else if (!entry.isIntersecting && visible) {
        visible = false;
        cancelAnimationFrame(raf);
      }
    });
    io.observe(canvas);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      ro.disconnect();
    };
  }, [type]);
  return <canvas ref={ref} aria-hidden className={`block h-full w-full ${className ?? ""}`} />;
}
