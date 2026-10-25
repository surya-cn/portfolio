"use client";

import Link from "next/link";
import { Zap, ArrowLeft, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface WorldHUDProps {
  canInteractBillboard: boolean;
  isBillboardOpen: boolean;
  onOpenBillboard: () => void;
}

export default function WorldHUD({
  canInteractBillboard,
  isBillboardOpen,
  onOpenBillboard,
}: WorldHUDProps) {
  return (
    <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between p-4 sm:p-6 select-none font-mono">
      {/* Top Bar */}
      <div className="w-full flex items-center justify-between gap-4 pointer-events-auto">
        {/* Left Branding */}
        <div className="flex items-center gap-3 bg-black/85 backdrop-blur-md px-3.5 py-2 rounded-xl border border-zinc-800 shadow-pixel">
          <div className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse" />
          <div className="flex flex-col">
            <span className="text-xs font-heading text-white tracking-wider">
              SURYA CN // 3D WORLD
            </span>
            <span className="text-[10px] text-zinc-400 font-mono">
              Third-Person City Block • Rapier Physics
            </span>
          </div>
        </div>

        {/* Right Persistent Button: Switch to Classic Site */}
        <Link
          href="/classic"
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-black/85 hover:bg-black text-[var(--accent-yellow)] hover:text-white border border-[var(--accent-yellow)]/50 hover:border-[var(--accent-yellow)] text-xs font-mono shadow-pixel backdrop-blur-md transition-all hover:scale-105 active:scale-95 group focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent-yellow)]"
          aria-label="Switch to Classic Site"
        >
          <Zap className="w-3.5 h-3.5 text-[var(--accent-yellow)] group-hover:scale-110 transition-transform" />
          <span className="font-bold tracking-wider hidden sm:inline">Switch to Classic Site</span>
          <span className="font-bold sm:hidden">Classic</span>
          <ArrowLeft className="w-3 h-3 text-zinc-400 group-hover:text-white group-hover:-translate-x-0.5 transition-transform" />
        </Link>
      </div>

      {/* Center Screen: Interactive Billboard Prompt */}
      <div className="w-full flex items-center justify-center my-auto pointer-events-none">
        <AnimatePresence>
          {canInteractBillboard && !isBillboardOpen && (
            <motion.button
              initial={{ opacity: 0, scale: 0.85, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 10 }}
              transition={{ duration: 0.18 }}
              onClick={onOpenBillboard}
              className="pointer-events-auto flex items-center gap-3 px-5 py-3 rounded-2xl bg-black/90 hover:bg-black text-white border-2 border-emerald-400 shadow-[0_0_35px_rgba(16,185,129,0.5)] cursor-pointer hover:scale-105 active:scale-95 transition-all group"
            >
              <span className="flex items-center justify-center w-8 h-8 rounded-lg bg-emerald-500 text-black font-heading font-black text-sm shadow-md animate-bounce">
                E
              </span>
              <div className="flex flex-col text-left">
                <span className="text-xs font-heading tracking-wider text-emerald-300 group-hover:text-white flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" />
                  <span>INSPECT BILLBOARD</span>
                </span>
                <span className="text-[10px] text-zinc-400">
                  View Surya CN Career &amp; Anti-Cheat Dossier
                </span>
              </div>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls Info Bar */}
      <div className="w-full flex justify-center pointer-events-auto">
        <div className="flex flex-wrap items-center justify-center gap-3 text-[11px] text-zinc-300 bg-black/75 backdrop-blur-md px-4 py-2 rounded-2xl border border-zinc-800 shadow-pixel max-w-2xl text-center">
          <span className="font-bold text-emerald-400">WASD</span>
          <span className="text-zinc-500">•</span>
          <span>Move</span>
          <span className="text-zinc-500">•</span>
          <span className="font-bold text-cyan-400">Mouse Drag</span>
          <span className="text-zinc-500">•</span>
          <span>Orbit</span>
          <span className="text-zinc-500">•</span>
          <span className="font-bold text-amber-400">Auto-Follow Camera</span>
          <span className="text-zinc-500">•</span>
          <span className="font-bold text-purple-400">Right-Click Menu</span>
        </div>
      </div>
    </div>
  );
}
