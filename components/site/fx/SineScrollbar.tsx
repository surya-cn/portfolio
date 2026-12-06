"use client";

import { useEffect, useRef } from "react";

const FIX = "92,255,157";

/**
 * Scrollbar as a signal line: a faint sine wave runs down the right edge, the part you have scrolled
 * through is lit green and ends in a bright head. The wave flows with the scroll and swells with
 * scroll speed, then settles. Drag it (or click) to scroll. Replaces the native bar on site pages;
 * wheel, keys and touch scrolling are untouched.
 */
export default function SineScrollbar() {
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    const html = document.documentElement;
    html.classList.add("site-scroll");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let w = 0;
    let h = 0;
    let dpr = 1;
    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    let lastY = window.scrollY;
    let energy = 0; // 0 calm .. 1 scrolling fast
    let phase = 0;
    let raf = 0;
    let dragging = false;

    const progress = () => {
      const max = html.scrollHeight - window.innerHeight;
      return max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
    };

    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const amp = 2.2 + energy * 4.5;
      const wl = 34; // px per wave
      const p = progress();
      const head = p * h;
      const xAt = (y: number) => cx + Math.sin((y / wl) * Math.PI * 2 - phase) * amp * (0.35 + 0.65 * Math.exp(-Math.abs(y - head) / 140));
      // full track, faint
      ctx.beginPath();
      for (let y = 0; y <= h; y += 2) (y ? ctx.lineTo : ctx.moveTo).call(ctx, xAt(y), y);
      ctx.strokeStyle = "rgba(255,255,255,0.14)";
      ctx.lineWidth = 1.2;
      ctx.stroke();
      // travelled part, lit
      if (head > 1) {
        const g = ctx.createLinearGradient(0, 0, 0, head);
        g.addColorStop(0, `rgba(${FIX},0.15)`);
        g.addColorStop(1, `rgba(${FIX},0.95)`);
        ctx.beginPath();
        for (let y = 0; y <= head; y += 2) (y ? ctx.lineTo : ctx.moveTo).call(ctx, xAt(y), y);
        ctx.lineTo(xAt(head), head);
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      // head
      const hx = xAt(head);
      const glow = ctx.createRadialGradient(hx, head, 0, hx, head, 14);
      glow.addColorStop(0, `rgba(${FIX},${0.35 + energy * 0.4})`);
      glow.addColorStop(1, `rgba(${FIX},0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(hx - 14, head - 14, 28, 28);
      ctx.beginPath();
      ctx.arc(hx, Math.min(h - 3, Math.max(3, head)), 3, 0, Math.PI * 2);
      ctx.fillStyle = `rgb(${FIX})`;
      ctx.fill();
    };

    const tick = () => {
      const y = window.scrollY;
      const v = y - lastY;
      lastY = y;
      if (!reduce) {
        phase += v * 0.045;
        energy = Math.min(1, energy * 0.9 + Math.min(1, Math.abs(v) / 60) * 0.25);
      }
      draw();
      raf = energy > 0.01 || dragging ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(tick);
    };

    // drag / click to scroll
    const scrollToPointer = (clientY: number) => {
      const r = c.getBoundingClientRect();
      const t = Math.min(1, Math.max(0, (clientY - r.top) / r.height));
      window.scrollTo(0, t * (html.scrollHeight - window.innerHeight));
    };
    const down = (e: PointerEvent) => {
      dragging = true;
      c.setPointerCapture(e.pointerId);
      html.classList.add("site-scroll-dragging");
      scrollToPointer(e.clientY);
      wake();
    };
    const move = (e: PointerEvent) => dragging && scrollToPointer(e.clientY);
    const up = (e: PointerEvent) => {
      dragging = false;
      html.classList.remove("site-scroll-dragging");
      if (c.hasPointerCapture(e.pointerId)) c.releasePointerCapture(e.pointerId);
    };

    size();
    draw();
    const ro = new ResizeObserver(() => {
      size();
      draw();
    });
    ro.observe(c);
    // page height changes (images, route content) move the head too
    const body = new ResizeObserver(() => draw());
    body.observe(document.body);
    window.addEventListener("scroll", wake, { passive: true });
    c.addEventListener("pointerdown", down);
    c.addEventListener("pointermove", move);
    c.addEventListener("pointerup", up);
    c.addEventListener("pointercancel", up);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      body.disconnect();
      window.removeEventListener("scroll", wake);
      c.removeEventListener("pointerdown", down);
      c.removeEventListener("pointermove", move);
      c.removeEventListener("pointerup", up);
      c.removeEventListener("pointercancel", up);
      html.classList.remove("site-scroll", "site-scroll-dragging");
    };
  }, []);

  return <canvas ref={canvas} aria-hidden className="sine-scrollbar fixed right-0 top-[76px] z-50 h-[calc(100svh-88px)] w-[18px] cursor-grab touch-none" />;
}
