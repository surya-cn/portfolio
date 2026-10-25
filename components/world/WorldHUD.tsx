"use client";

import Link from "next/link";
import { Zap, ArrowLeft, Eye } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface WorldHUDProps {
  canInteractBillboard: boolean;
  isBillboardOpen: boolean;
  onOpenBillboard: () => void;
  timeOfDay?: number;
  dayFactor?: number;
}

export default function WorldHUD({
  canInteractBillboard,
  isBillboardOpen,
  onOpenBillboard,
  dayFactor = 1.0,
}: WorldHUDProps) {
  const isNight = dayFactor < 0.5;

  return (
    <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between p-4 sm:p-6 select-none font-mono">
      {/* Top-Left Corner: Switch to Classic Site Button with Safe-Area Offset */}
      <div className="w-full flex items-center justify-start pointer-events-auto">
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
    </div>
  );
}
