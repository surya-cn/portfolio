"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useProgress } from "@react-three/drei";
import { motion, AnimatePresence } from "framer-motion";
import { Box, ArrowRight, Zap, Play } from "lucide-react";
import { ROUTES } from "@/lib/routes";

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
          style={{
            backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
            color: "var(--world-ui-text, #f1f5f9)",
          }}
          className="fixed inset-0 z-[90] flex flex-col items-center justify-center p-6 font-mono select-none"
        >
          {/* Subtle Cyber Grid Background */}
          <div className="absolute inset-0 bg-[radial-gradient(#22d3ee_1px,transparent_1px)] [background-size:24px_24px] opacity-15 pointer-events-none" />

          <div className="relative z-10 w-full max-w-md flex flex-col items-center text-center">
            {/* Spinning 3D Icon */}
            <div className="relative mb-6">
              <div className="w-16 h-16 rounded-2xl bg-[var(--world-ui-surface,#131c2e)] border-2 border-[var(--world-ui-accent,#22d3ee)] flex items-center justify-center text-[var(--world-ui-accent,#22d3ee)] shadow-[0_0_30px_rgba(34,211,238,0.3)] animate-pulse">
                <Box className="w-8 h-8 animate-spin" style={{ animationDuration: "6s" }} />
              </div>
            </div>

            <h2 className="text-xl sm:text-2xl font-heading tracking-wider text-[var(--world-ui-text,#f1f5f9)] mb-2 font-black">
              BUILDING 3D WORLD
            </h2>

            <p className="text-[14px] text-[var(--world-ui-muted,#aab6cb)] font-mono tracking-widest uppercase mb-6">
              Compiling Shaders &amp; Initializing Physics
            </p>

            {/* Progress Bar Container */}
            <div className="w-full bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] rounded-full h-3 p-0.5 overflow-hidden mb-3 shadow-inner">
              <motion.div
                className="h-full bg-gradient-to-r from-[var(--world-ui-accent,#22d3ee)] to-[var(--world-ui-warning,#fbbf24)] rounded-full shadow-[0_0_12px_rgba(34,211,238,0.6)]"
                initial={{ width: "15%" }}
                animate={{ width: `${displayProgress}%` }}
                transition={{ duration: 0.15 }}
              />
            </div>

            {/* Readout */}
            <div className="w-full flex items-center justify-between text-[14px] text-[var(--world-ui-muted,#aab6cb)] font-mono mb-8 px-1">
              <span className="truncate max-w-[240px]">
                {displayProgress >= 100 ? "Ready!" : (item ? item.slice(0, 30) : "Compiling shaders...")}
              </span>
              <span className="font-bold text-[var(--world-ui-accent,#22d3ee)]">
                {Math.round(displayProgress)}%
              </span>
            </div>

            {/* Action buttons */}
            <div className="w-full pt-4 border-t border-[var(--world-ui-border,#263349)] flex flex-col items-center gap-3">
              <div className="flex items-center gap-3">
                {showDirectEnter && (
                  <button
                    type="button"
                    onClick={() => setForceComplete(true)}
                    className="inline-flex items-center min-h-[44px] gap-2 px-5 py-2.5 rounded-xl bg-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-bg,#0b1220)] text-[14px] font-mono font-bold tracking-wider uppercase transition-all shadow-pixel hover:brightness-110 active:scale-95 cursor-pointer"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Enter World</span>
                  </button>
                )}

                <Link
                  href={ROUTES.classic}
                  className="inline-flex items-center min-h-[44px] gap-2 px-5 py-2.5 rounded-xl bg-[var(--world-ui-surface,#131c2e)] text-[var(--world-ui-warning,#fbbf24)] border border-[var(--world-ui-border,#263349)] hover:border-[var(--world-ui-warning,#fbbf24)] text-[14px] font-mono font-bold tracking-wider uppercase transition-all shadow-pixel active:scale-95 cursor-pointer"
                >
                  <Zap className="w-4 h-4 text-[var(--world-ui-warning,#fbbf24)]" />
                  <span>Skip to classic site</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </Link>
              </div>

              <span className="text-[14px] text-[var(--world-ui-muted,#aab6cb)]">
                Prefer zero loading times? Classic mode is always available.
              </span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
