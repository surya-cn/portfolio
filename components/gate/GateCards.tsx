"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Box, Terminal, Sparkles, Zap, ArrowRight, CheckCircle2 } from "lucide-react";
import { ROUTES } from "@/lib/routes";
import { useWorldSupported } from "@/lib/world/deviceSupport";

export default function GateCards() {
  const [lastMode, setLastMode] = useState<string | null>(null);
  const worldOff = useWorldSupported() === false;

  useEffect(() => {
    try {
      const saved = localStorage.getItem("portfolio_last_mode");
      if (saved) {
        setLastMode(saved);
      }
    } catch {
      // LocalStorage access may fail in private mode
    }
  }, []);

  const handleSelectMode = (mode: "world" | "classic") => {
    try {
      localStorage.setItem("portfolio_last_mode", mode);
    } catch {
      // Ignore
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 w-full max-w-5xl mx-auto my-8">
      {/* Option 1: The 3D World (desktop only; phones and touch-only devices get a disabled card) */}
      {(() => {
        const body = (
          <>
        {/* Glow & Backdrop highlights */}
        <div className="absolute -right-16 -top-16 w-48 h-48 bg-emerald-500/10 rounded-full blur-3xl pointer-events-none group-hover:bg-emerald-500/20 transition-all duration-500" />
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-emerald-500 via-teal-400 to-cyan-500 opacity-60 group-hover:opacity-100 transition-opacity" />

        <div>
          {/* Header Row */}
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[14px] font-mono font-bold uppercase tracking-wider bg-emerald-950/80 text-emerald-400 border border-emerald-500/30">
              <Sparkles className="w-4 h-4" />
              <span>3D Interactive Hub</span>
            </div>

            {lastMode === "world" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[14px] font-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Previous Choice
              </span>
            )}
          </div>

          {/* Title */}
          <h2 className="text-2xl sm:text-3xl font-heading text-white group-hover:text-emerald-300 transition-colors tracking-tight leading-tight mb-3">
            Enter the World of Surya
          </h2>

          <p className="text-[15px] sm:text-[16px] text-zinc-300 font-mono leading-relaxed mb-6">
            Explore an interactive 3D physics-driven world. Inspect interactive stations for Javelin Anti-Cheat validation, featured engineering projects, game dev showcases, and technical skills in real-time WebGL.
          </p>

          {/* Badges / Tech specs */}
          <div className="flex flex-wrap gap-2.5 mb-8">
            <span className="text-[14px] font-mono px-3 py-1 rounded-lg bg-zinc-800/80 text-zinc-200 border border-zinc-700/60 font-medium">
              WebGL 3D
            </span>
            <span className="text-[14px] font-mono px-3 py-1 rounded-lg bg-zinc-800/80 text-zinc-200 border border-zinc-700/60 font-medium">
              Rapier Physics
            </span>
            <span className="text-[14px] font-mono px-3 py-1 rounded-lg bg-zinc-800/80 text-zinc-200 border border-zinc-700/60 font-medium">
              Interactive Stations
            </span>
          </div>
        </div>

        {/* Action Button Strip */}
        <div className="pt-4 border-t border-zinc-800/80 flex items-center justify-between">
          <span className="text-[15px] font-mono font-bold text-emerald-400 group-hover:text-emerald-300 flex items-center gap-2">
            {worldOff ? "Desktop only: needs a mouse and keyboard" : "Launch 3D World"}
            {!worldOff && <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform duration-200" />}
          </span>
          <Box className="w-6 h-6 text-emerald-400/60 group-hover:text-emerald-400 group-hover:rotate-12 transition-all duration-300" />
        </div>
          </>
        );
        return worldOff ? (
          <div
            aria-disabled="true"
            className="relative flex flex-col justify-between p-7 sm:p-8 rounded-xl bg-gradient-to-b from-zinc-900/90 to-black/95 border-2 border-zinc-700/60 text-left overflow-hidden opacity-60 cursor-not-allowed"
          >
            {body}
          </div>
        ) : (
          <Link
            href={ROUTES.world}
            onClick={() => handleSelectMode("world")}
            className="group relative flex flex-col justify-between p-7 sm:p-8 rounded-xl bg-gradient-to-b from-zinc-900/90 to-black/95 border-2 border-emerald-500/40 hover:border-emerald-400 text-left transition-all duration-300 hover:shadow-[0_0_35px_rgba(16,185,129,0.25)] hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-emerald-400 overflow-hidden"
            aria-label="Enter the World of Surya - 3D Interactive WebGL Experience"
          >
            {body}
          </Link>
        );
      })()}

      {/* Option 2: The Classic Site */}
      <Link
        href={ROUTES.classic}
        onClick={() => handleSelectMode("classic")}
        className="group relative flex flex-col justify-between p-7 sm:p-8 rounded-xl bg-gradient-to-b from-zinc-900/90 to-black/95 border-2 border-[var(--accent-yellow)]/40 hover:border-[var(--accent-yellow)] text-left transition-all duration-300 hover:shadow-[0_0_35px_rgba(255,215,0,0.2)] hover:-translate-y-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-yellow)] overflow-hidden"
        aria-label="No time, keep it simple - High-Speed Classic Portfolio"
      >
        {/* Glow & Backdrop highlights */}
        <div className="absolute -right-16 -top-16 w-48 h-48 bg-[var(--accent-yellow)]/10 rounded-full blur-3xl pointer-events-none group-hover:bg-[var(--accent-yellow)]/20 transition-all duration-500" />
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-[var(--accent-yellow)] via-amber-400 to-orange-500 opacity-60 group-hover:opacity-100 transition-opacity" />

        <div>
          {/* Header Row */}
          <div className="flex items-center justify-between gap-3 mb-5">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-[14px] font-mono font-bold uppercase tracking-wider bg-amber-950/80 text-[var(--accent-yellow)] border border-[var(--accent-yellow)]/30">
              <Zap className="w-4 h-4" />
              <span>Fast Classic Portfolio</span>
            </div>

            {lastMode === "classic" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[14px] font-mono font-bold bg-amber-500/20 text-amber-300 border border-amber-400/30">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Previous Choice
              </span>
            )}
          </div>

          {/* Title */}
          <h2 className="text-2xl sm:text-3xl font-heading text-white group-hover:text-[var(--accent-yellow)] transition-colors tracking-tight leading-tight mb-3">
            No time, keep it simple
          </h2>

          <p className="text-[15px] sm:text-[16px] text-zinc-300 font-mono leading-relaxed mb-6">
            Jump straight into the clean, high-speed classic portfolio. Features complete resume timelines, project case studies, the interactive terminal shell, retro Mario runner, and games log with instant zero-overhead loading.
          </p>

          {/* Badges / Tech specs */}
          <div className="flex flex-wrap gap-2.5 mb-8">
            <span className="text-[14px] font-mono px-3 py-1 rounded-lg bg-zinc-800/80 text-zinc-200 border border-zinc-700/60 font-medium">
              Instant Load
            </span>
            <span className="text-[14px] font-mono px-3 py-1 rounded-lg bg-zinc-800/80 text-zinc-200 border border-zinc-700/60 font-medium">
              Interactive Terminal
            </span>
            <span className="text-[14px] font-mono px-3 py-1 rounded-lg bg-zinc-800/80 text-zinc-200 border border-zinc-700/60 font-medium">
              Full Case Studies
            </span>
          </div>
        </div>

        {/* Action Button Strip */}
        <div className="pt-4 border-t border-zinc-800/80 flex items-center justify-between">
          <span className="text-[15px] font-mono font-bold text-[var(--accent-yellow)] group-hover:text-amber-300 flex items-center gap-2">
            Open Classic Site
            <ArrowRight className="w-4 h-4 group-hover:translate-x-1.5 transition-transform duration-200" />
          </span>
          <Terminal className="w-6 h-6 text-[var(--accent-yellow)]/60 group-hover:text-[var(--accent-yellow)] group-hover:-rotate-6 transition-all duration-300" />
        </div>
      </Link>
    </div>
  );
}
