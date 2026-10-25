"use client";

import Link from "next/link";
import { Zap, ArrowLeft, Eye, Sun, Moon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface WorldHUDProps {
  canInteractBillboard: boolean;
  isBillboardOpen: boolean;
  onOpenBillboard: () => void;
  timeOfDay: number;
  isNight: boolean;
}

export default function WorldHUD({
  canInteractBillboard,
  isBillboardOpen,
  onOpenBillboard,
  timeOfDay,
  isNight,
}: WorldHUDProps) {
  // Format 24hr simulated clock
  const totalMinutes = Math.floor(timeOfDay * 24 * 60);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const timeFormatted = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;

  return (
    <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between p-4 sm:p-6 select-none font-mono transition-colors">
      {/* Top Bar */}
      <div className="w-full flex items-center justify-between gap-4 pointer-events-auto">
        {/* Left Branding & Time Indicator */}
        <div
          className={`flex items-center gap-3 px-3.5 py-2 rounded-xl border shadow-pixel backdrop-blur-md transition-colors ${
            isNight
              ? "bg-black/85 border-zinc-800 text-white"
              : "bg-[#fcfaf2]/90 border-zinc-300 text-zinc-900 shadow-md"
          }`}
        >
          <div
            className={`w-2.5 h-2.5 rounded-full animate-pulse ${
              isNight ? "bg-emerald-400" : "bg-emerald-600"
            }`}
          />
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-xs font-heading tracking-wider">SURYA CN // 3D WORLD</span>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border ${
                  isNight
                    ? "bg-zinc-800 text-cyan-300 border-zinc-700"
                    : "bg-amber-100 text-amber-900 border-amber-300"
                }`}
              >
                {isNight ? <Moon className="w-2.5 h-2.5" /> : <Sun className="w-2.5 h-2.5" />}
                <span>{timeFormatted}</span>
              </span>
            </div>
            <span className={`text-[10px] font-mono ${isNight ? "text-zinc-400" : "text-zinc-600"}`}>
              Day/Night City Block • Rapier Physics
            </span>
          </div>
        </div>

        {/* Right Persistent Button: Switch to Classic Site */}
        <Link
          href="/classic"
          className={`flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-mono shadow-pixel backdrop-blur-md transition-all hover:scale-105 active:scale-95 group focus-visible:outline focus-visible:outline-2 ${
            isNight
              ? "bg-black/85 hover:bg-black text-[var(--accent-yellow)] hover:text-white border-[var(--accent-yellow)]/50 hover:border-[var(--accent-yellow)] focus-visible:outline-[var(--accent-yellow)]"
              : "bg-[#f2ebd4] hover:bg-[#e8dfc2] text-amber-950 border-amber-500/50 hover:border-amber-600 focus-visible:outline-amber-600 shadow-sm"
          }`}
          aria-label="Switch to Classic Site"
        >
          <Zap
            className={`w-3.5 h-3.5 group-hover:scale-110 transition-transform ${
              isNight ? "text-[var(--accent-yellow)]" : "text-amber-700"
            }`}
          />
          <span className="font-bold tracking-wider hidden sm:inline">Switch to Classic Site</span>
          <span className="font-bold sm:hidden">Classic</span>
          <ArrowLeft
            className={`w-3 h-3 group-hover:-translate-x-0.5 transition-transform ${
              isNight ? "text-zinc-400 group-hover:text-white" : "text-zinc-600 group-hover:text-black"
            }`}
          />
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
              className={`pointer-events-auto flex items-center gap-3 px-5 py-3 rounded-2xl border-2 cursor-pointer hover:scale-105 active:scale-95 transition-all group ${
                isNight
                  ? "bg-black/90 hover:bg-black text-white border-emerald-400 shadow-[0_0_35px_rgba(16,185,129,0.5)]"
                  : "bg-[#fbf9ee] hover:bg-white text-zinc-950 border-emerald-600 shadow-[0_0_35px_rgba(5,150,105,0.35)]"
              }`}
            >
              <span
                className={`flex items-center justify-center w-8 h-8 rounded-lg font-heading font-black text-sm shadow-md animate-bounce ${
                  isNight ? "bg-emerald-500 text-black" : "bg-emerald-600 text-white"
                }`}
              >
                E
              </span>
              <div className="flex flex-col text-left">
                <span
                  className={`text-xs font-heading tracking-wider flex items-center gap-1.5 ${
                    isNight
                      ? "text-emerald-300 group-hover:text-white"
                      : "text-emerald-800 group-hover:text-emerald-950"
                  }`}
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>INSPECT BILLBOARD</span>
                </span>
                <span className={`text-[10px] ${isNight ? "text-zinc-400" : "text-zinc-600"}`}>
                  View Surya CN Career &amp; Anti-Cheat Dossier
                </span>
              </div>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls Info Bar */}
      <div className="w-full flex justify-center pointer-events-auto">
        <div
          className={`flex flex-wrap items-center justify-center gap-3 text-[11px] px-4 py-2 rounded-2xl border shadow-pixel max-w-2xl text-center backdrop-blur-md transition-colors ${
            isNight
              ? "bg-black/75 border-zinc-800 text-zinc-300"
              : "bg-[#fcfaf2]/90 border-zinc-300 text-zinc-800 shadow-sm"
          }`}
        >
          <span className={`font-bold ${isNight ? "text-emerald-400" : "text-emerald-700"}`}>
            WASD
          </span>
          <span className="text-zinc-500">•</span>
          <span>Move</span>
          <span className="text-zinc-500">•</span>
          <span className={`font-bold ${isNight ? "text-cyan-400" : "text-teal-700"}`}>
            Mouse Drag
          </span>
          <span className="text-zinc-500">•</span>
          <span>Orbit</span>
          <span className="text-zinc-500">•</span>
          <span className={`font-bold ${isNight ? "text-amber-400" : "text-amber-700"}`}>
            GTA Auto-Follow
          </span>
          <span className="text-zinc-500">•</span>
          <span className={`font-bold ${isNight ? "text-purple-400" : "text-purple-700"}`}>
            Right-Click Menu (Sleep / Theme)
          </span>
        </div>
      </div>
    </div>
  );
}
