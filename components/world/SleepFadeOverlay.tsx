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
          transition={{ duration: 0.8, ease: "easeInOut" }}
          className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-black pointer-events-auto select-none font-mono text-white"
        >
          {/* Subtle pulsating icon */}
          <motion.div
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: [0.9, 1.05, 0.9], opacity: 1 }}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            className="flex flex-col items-center gap-4"
          >
            <div className="p-4 rounded-full bg-zinc-900/80 border border-zinc-800 text-amber-300 shadow-[0_0_30px_rgba(251,191,36,0.3)]">
              {targetIsDay ? (
                <Sun className="w-8 h-8 text-amber-400 animate-spin" style={{ animationDuration: "12s" }} />
              ) : (
                <Moon className="w-8 h-8 text-cyan-300" />
              )}
            </div>

            <div className="flex flex-col items-center text-center">
              <span className="text-sm font-heading tracking-widest uppercase text-zinc-300">
                {targetIsDay ? "Waking up to Daylight..." : "Resting until Nightfall..."}
              </span>
              <span className="text-xs text-zinc-500 mt-1 font-mono">
                Phase advancing • Controls locked
              </span>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
