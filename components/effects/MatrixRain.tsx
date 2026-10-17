"use client";

import { useEffect, useRef } from "react";
import { motion } from "framer-motion";

export default function MatrixRain({ active }: { active: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!active) return;
    
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*";
    const fontSize = 14;

    const renderStaticFrame = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
      ctx.fillStyle = "rgba(5, 5, 8, 0.85)";
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = "rgba(0, 255, 204, 0.3)";
      ctx.font = `${fontSize}px 'JetBrains Mono', monospace`;
      const cols = canvas.width / fontSize;
      const rows = Math.floor(canvas.height / fontSize);
      for (let i = 0; i < cols; i++) {
        for (let j = 1; j < rows; j += 3) {
          const text = chars.charAt((i * 7 + j * 13) % chars.length);
          ctx.fillText(text, i * fontSize, j * fontSize);
        }
      }
    };

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion) {
      renderStaticFrame();
      window.addEventListener("resize", renderStaticFrame);
      return () => {
        window.removeEventListener("resize", renderStaticFrame);
      };
    }

    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const columns = canvas.width / fontSize;
    const drops: number[] = [];

    for (let x = 0; x < columns; x++) {
      drops[x] = 1;
    }

    const draw = () => {
      ctx.fillStyle = "rgba(5, 5, 8, 0.05)"; // matches bg-primary
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.fillStyle = "#00ffcc"; // accent-cyan
      ctx.font = `${fontSize}px 'JetBrains Mono', monospace`;

      for (let i = 0; i < drops.length; i++) {
        const text = chars.charAt(Math.floor(Math.random() * chars.length));
        ctx.fillText(text, i * fontSize, drops[i] * fontSize);

        if (drops[i] * fontSize > canvas.height && Math.random() > 0.975) {
          drops[i] = 0;
        }
        drops[i]++;
      }
    };

    const interval = setInterval(draw, 33);
    
    const handleResize = () => {
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    
    window.addEventListener("resize", handleResize);
    
    return () => {
      clearInterval(interval);
      window.removeEventListener("resize", handleResize);
    };
  }, [active]);

  if (!active) return null;

  return (
    <motion.canvas
      ref={canvasRef}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-0 pointer-events-none mix-blend-screen opacity-30"
    />
  );
}
