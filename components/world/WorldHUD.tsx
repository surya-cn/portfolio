"use client";

import Link from "next/link";
import { Zap, ArrowLeft, Eye, Sun, Moon } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface WorldHUDProps {
  canInteractBillboard: boolean;
  isBillboardOpen: boolean;
  onOpenBillboard: () => void;
  timeOfDay: number;
  dayFactor?: number;
}

export default function WorldHUD({
  canInteractBillboard,
  isBillboardOpen,
  onOpenBillboard,
  timeOfDay,
  dayFactor = 1.0,
}: WorldHUDProps) {
  // 0.25 is High Noon (12:00), 0.50 is Dusk (18:00), 0.75 is Midnight (00:00), 0.00 is Dawn (06:00)
  const clockTime = (timeOfDay + 0.25) % 1.0;
  const totalMinutes = Math.floor(clockTime * 24 * 60);
  const hours = Math.floor(totalMinutes / 60) % 24;
  const minutes = totalMinutes % 60;
  const timeFormatted = `${hours.toString().padStart(2, "0")}:${minutes.toString().padStart(2, "0")}`;

  const isNight = dayFactor < 0.5;

  return (
    <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between p-4 sm:p-6 select-none font-mono">
      {/* Top Bar */}
      <div className="w-full flex items-center justify-between gap-4 pointer-events-auto">
        {/* Left Branding & Time Indicator */}
        <div
          style={{
            backgroundColor: "var(--world-ui-bg)",
            borderColor: "var(--world-ui-border)",
            color: "var(--world-ui-text)",
            textShadow: "var(--world-ui-text-shadow)",
          }}
          className="flex items-center gap-3 px-3.5 py-2 rounded-xl border shadow-pixel backdrop-blur-md transition-all duration-[1500ms] ease-out"
        >
          <div
            className={`w-2.5 h-2.5 rounded-full animate-pulse transition-colors duration-[1500ms] ${
              isNight ? "bg-emerald-400" : "bg-emerald-600"
            }`}
          />
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="text-xs font-heading tracking-wider">SURYA CN // 3D WORLD</span>
              <span
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold border transition-colors duration-[1500ms] ${
                  isNight
                    ? "bg-zinc-800 text-cyan-300 border-zinc-700"
                    : "bg-amber-100 text-amber-900 border-amber-300"
                }`}
              >
                {isNight ? <Moon className="w-2.5 h-2.5" /> : <Sun className="w-2.5 h-2.5" />}
                <span>{timeFormatted}</span>
              </span>
            </div>
            <span
              style={{ color: "var(--world-ui-muted)" }}
              className="text-[10px] font-mono transition-colors duration-[1500ms]"
            >
              Day/Night City Block • Rapier Physics
            </span>
          </div>
        </div>

        {/* Right Persistent Button: Switch to Classic Site */}
        <Link
          href="/classic"
          style={{
            backgroundColor: "var(--world-ui-bg)",
            borderColor: "var(--world-ui-border)",
            color: "var(--world-ui-text)",
            textShadow: "var(--world-ui-text-shadow)",
          }}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-mono shadow-pixel backdrop-blur-md transition-all duration-[1500ms] ease-out hover:scale-105 active:scale-95 group focus-visible:outline focus-visible:outline-2"
          aria-label="Switch to Classic Site"
        >
          <Zap
            className={`w-3.5 h-3.5 group-hover:scale-110 transition-transform ${
              isNight ? "text-[var(--accent-yellow)]" : "text-amber-600"
            }`}
          />
          <span className="font-bold tracking-wider hidden sm:inline">Switch to Classic Site</span>
          <span className="font-bold sm:hidden">Classic</span>
          <ArrowLeft
            style={{ color: "var(--world-ui-muted)" }}
            className="w-3 h-3 group-hover:-translate-x-0.5 transition-transform"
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
              style={{
                backgroundColor: "var(--world-ui-bg)",
                borderColor: "var(--world-ui-accent)",
                color: "var(--world-ui-text)",
                textShadow: "var(--world-ui-text-shadow)",
              }}
              className="pointer-events-auto flex items-center gap-3 px-5 py-3 rounded-2xl border-2 cursor-pointer hover:scale-105 active:scale-95 transition-all duration-[1500ms] group shadow-[0_0_35px_rgba(16,185,129,0.35)]"
            >
              <span
                className={`flex items-center justify-center w-8 h-8 rounded-lg font-heading font-black text-sm shadow-md animate-bounce ${
                  isNight ? "bg-emerald-500 text-black" : "bg-emerald-600 text-white"
                }`}
              >
                E
              </span>
              <div className="flex flex-col text-left">
                <span className="text-xs font-heading tracking-wider flex items-center gap-1.5 text-emerald-500 group-hover:text-emerald-400">
                  <Eye className="w-3.5 h-3.5" />
                  <span>INSPECT BILLBOARD</span>
                </span>
                <span
                  style={{ color: "var(--world-ui-muted)" }}
                  className="text-[10px] transition-colors duration-[1500ms]"
                >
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
          style={{
            backgroundColor: "var(--world-ui-bg)",
            borderColor: "var(--world-ui-border)",
            color: "var(--world-ui-text)",
            textShadow: "var(--world-ui-text-shadow)",
          }}
          className="flex flex-wrap items-center justify-center gap-3 text-[11px] px-4 py-2 rounded-2xl border shadow-pixel max-w-2xl text-center backdrop-blur-md transition-all duration-[1500ms] ease-out"
        >
          <span className="font-bold text-emerald-500">W / A / D</span>
          <span style={{ color: "var(--world-ui-muted)" }}>•</span>
          <span>Move &amp; Turn</span>
          <span style={{ color: "var(--world-ui-muted)" }}>•</span>
          <span className="font-bold text-cyan-500">Mouse Drag</span>
          <span style={{ color: "var(--world-ui-muted)" }}>•</span>
          <span>Orbit</span>
          <span style={{ color: "var(--world-ui-muted)" }}>•</span>
          <span className="font-bold text-amber-500">GTA Auto-Follow</span>
          <span style={{ color: "var(--world-ui-muted)" }}>•</span>
          <span className="font-bold text-purple-500">Right-Click Menu (Sleep)</span>
        </div>
      </div>
    </div>
  );
}
