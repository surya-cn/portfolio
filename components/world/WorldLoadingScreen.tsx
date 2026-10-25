"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useProgress } from "@react-three/drei";
import { motion, AnimatePresence } from "framer-motion";
import { Box, ArrowRight, Zap, Play } from "lucide-react";

interface WorldLoadingScreenProps {
  manualFinished?: boolean;
}

export default function WorldLoadingScreen({ manualFinished }: WorldLoadingScreenProps) {
  const { active, progress, item, total } = useProgress();
  const [forceComplete, setForceComplete] = useState(false);
  const [showDirectEnter, setShowDirectEnter] = useState(false);
  const [displayProgress, setDisplayProgress] = useState(15);

  useEffect(() => {
    // Show direct enter bypass after 1s if still loading
    const enterTimer = setTimeout(() => {
      setShowDirectEnter(true);
    }, 1000);

    // Guaranteed failsafe timeout: dismiss loading overlay after 1.8s max under all conditions
    const failsafeTimer = setTimeout(() => {
      setForceComplete(true);
    }, 1800);

    return () => {
      clearTimeout(enterTimer);
      clearTimeout(failsafeTimer);
    };
  }, []);

  // Animate progress smoothly towards 100%
  useEffect(() => {
    const target = manualFinished || forceComplete ? 100 : Math.max(progress, 20);
    const interval = setInterval(() => {
      setDisplayProgress((prev) => {
        if (prev >= target) return target;
        return Math.min(prev + 12, target);
      });
    }, 50);

    return () => clearInterval(interval);
  }, [progress, manualFinished, forceComplete]);

  // Complete if manualFinished, forceComplete, or Drei has no pending assets / reached 100
  const isComplete =
    forceComplete ||
    manualFinished ||
    (!active && (progress >= 100 || total === 0));

  return (
    <AnimatePresence>
      {!isComplete && (
        <motion.div
          key="world-loader"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center p-6 bg-black text-white font-mono select-none"
        >
          {/* Subtle Cyber Grid Background */}
          <div className="absolute inset-0 bg-[radial-gradient(#10b981_1px,transparent_1px)] [background-size:24px_24px] opacity-15 pointer-events-none" />

          <div className="relative z-10 w-full max-w-md flex flex-col items-center text-center">
            {/* Spinning 3D Icon */}
            <div className="relative mb-6">
              <div className="w-16 h-16 rounded-2xl bg-emerald-950/80 border-2 border-emerald-500/50 flex items-center justify-center text-emerald-400 shadow-[0_0_30px_rgba(16,185,129,0.3)] animate-pulse">
                <Box className="w-8 h-8 animate-spin" style={{ animationDuration: "6s" }} />
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-heading tracking-wider text-white mb-2">
              BUILDING 3D WORLD
            </h2>

            <p className="text-xs text-zinc-400 font-mono tracking-widest uppercase mb-6">
              Compiling Shaders & Initializing Physics
            </p>

            {/* Progress Bar Container */}
            <div className="w-full bg-zinc-900 border border-zinc-700/80 rounded-full h-3 p-0.5 overflow-hidden mb-3 shadow-inner">
              <motion.div
                className="h-full bg-gradient-to-r from-emerald-500 to-cyan-400 rounded-full shadow-[0_0_12px_rgba(16,185,129,0.6)]"
                initial={{ width: "15%" }}
                animate={{ width: `${displayProgress}%` }}
                transition={{ duration: 0.15 }}
              />
            </div>

            {/* Readout */}
            <div className="w-full flex items-center justify-between text-xs text-zinc-400 font-mono mb-8 px-1">
              <span className="truncate max-w-[240px] text-zinc-500">
                {displayProgress >= 100 ? "Ready!" : (item ? item.slice(0, 30) : "Compiling shaders...")}
              </span>
              <span className="font-bold text-emerald-400">
                {Math.round(displayProgress)}%
              </span>
            </div>

            {/* Action buttons */}
            <div className="w-full pt-4 border-t border-zinc-800 flex flex-col items-center gap-3">
              <div className="flex items-center gap-3">
                {showDirectEnter && (
                  <button
                    type="button"
                    onClick={() => setForceComplete(true)}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400 text-xs font-mono tracking-wider uppercase transition-all shadow-pixel hover:scale-105 active:scale-95"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Enter World</span>
                  </button>
                )}

                <Link
                  href="/classic"
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 text-[var(--accent-yellow)] hover:text-white border border-[var(--accent-yellow)]/40 hover:border-[var(--accent-yellow)] text-xs font-mono tracking-wider uppercase transition-all shadow-pixel hover:scale-105 active:scale-95"
                >
                  <Zap className="w-3.5 h-3.5 text-[var(--accent-yellow)]" />
                  <span>Skip to classic site</span>
                  <ArrowRight className="w-3.5 h-3.5 ml-1" />
                </Link>
              </div>

              <span className="text-[11px] text-zinc-500">
                Prefer zero loading times? Classic mode is always available.
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
