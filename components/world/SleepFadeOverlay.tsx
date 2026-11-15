"use client";

import { motion, AnimatePresence } from "framer-motion";
import { Moon, Sun } from "lucide-react";

interface SleepFadeOverlayProps {
  isSleeping: boolean;
  targetIsDay: boolean;
}

export default function SleepFadeOverlay({ isSleeping, targetIsDay }: SleepFadeOverlayProps) {
  return (
    <AnimatePresence>
      {isSleeping && (
        <motion.div
          key="sleep-fade"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          className="fixed inset-0 z-[200] pointer-events-none select-none font-mono text-white flex flex-col justify-between items-center p-6"
        >
          {/* Top Letterbox Bar */}
          <div className="w-full h-10 bg-gradient-to-b from-black/60 to-transparent" />

          {/* Central Pill Badge */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0, y: 15 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0, y: 15 }}
            transition={{ duration: 0.4 }}
            className="flex items-center gap-3 px-5 py-2.5 rounded-full bg-slate-900/90 border border-slate-700/80 shadow-2xl backdrop-blur-md"
          >
            <div className="p-1.5 rounded-full bg-slate-800 text-amber-300">
              {targetIsDay ? (
                <Sun className="w-5 h-5 text-amber-400 animate-spin" style={{ animationDuration: "10s" }} />
              ) : (
                <Moon className="w-5 h-5 text-cyan-300" />
              )}
            </div>

            <div className="flex flex-col">
              <span className="text-xs uppercase tracking-wider font-bold text-slate-200">
                {targetIsDay ? "Waking up to Daylight..." : "Resting until Nightfall..."}
              </span>
              <span className="text-[11px] text-slate-400">
                [Esc] Cancel • Timelapse in progress
              </span>
            </div>
          </motion.div>

          {/* Bottom Letterbox Bar */}
          <div className="w-full h-10 bg-gradient-to-t from-black/60 to-transparent" />
        </motion.div>
      )}
    </AnimatePresence>
  );
}
