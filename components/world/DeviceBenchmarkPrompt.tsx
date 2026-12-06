"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { getGPUTier, TierResult } from "detect-gpu";
import { AlertTriangle, Zap } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { ROUTES } from "@/lib/routes";

export default function DeviceBenchmarkPrompt() {
  const [tierInfo, setTierInfo] = useState<TierResult | null>(null);
  const [isWeakDevice, setIsWeakDevice] = useState(false);
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    // Check if dismissed previously in this session
    try {
      if (sessionStorage.getItem("portfolio_gpu_warning_dismissed") === "true") {
        setDismissed(true);
        return;
      }
    } catch {
      // Ignore sessionStorage issues
    }

    let isMounted = true;

    async function checkDevice() {
      try {
        if (typeof window !== "undefined") {
          const params = new URLSearchParams(window.location.search);
          if (params.get("debug") === "perf") return;
          if (process.env.NEXT_PUBLIC_E2E && (params.has("debug") || params.has("test"))) return;
        }

        const tier = await getGPUTier();
        if (!isMounted) return;

        setTierInfo(tier);

        // Detect weak GPU or small mobile screen
        const isSmallScreen = typeof window !== "undefined" && window.innerWidth < 768;
        const isLowTier = tier.tier < 2;
        const isLowMobile = Boolean(tier.isMobile && tier.tier < 3);

        if (isLowTier || isLowMobile || isSmallScreen) {
          setIsWeakDevice(true);
        }
      } catch (err) {
        console.warn("GPU detection skipped:", err);
      }
    }

    checkDevice();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleDismiss = () => {
    setDismissed(true);
    try {
      sessionStorage.setItem("portfolio_gpu_warning_dismissed", "true");
    } catch {
      // Ignore
    }
  };

  if (!isWeakDevice || dismissed) return null;

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm pointer-events-auto">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          className="relative w-full max-w-md p-6 bg-zinc-950 border-2 border-amber-500/60 rounded-xl shadow-[0_0_40px_rgba(245,158,11,0.25)] text-left font-mono"
        >
          {/* Header */}
          <div className="flex items-center gap-3 mb-4">
            <div className="p-2 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-heading text-white">Performance Advisory</h3>
              <p className="text-[14px] text-amber-400 font-mono">
                GPU Tier {tierInfo?.tier ?? 1} • {tierInfo?.isMobile ? "Mobile / Integrated" : "Standard GPU"}
              </p>
            </div>
          </div>

          {/* Description */}
          <p className="text-[15px] text-zinc-300 leading-relaxed mb-6 font-mono">
            We detected that your device or viewport may have lower graphics bandwidth. The 3D World runs real-time physics and shaders. For the fastest, smoothest experience, you can switch to the lightweight Classic site instead.
          </p>

          {/* Action buttons */}
          <div className="flex flex-col sm:flex-row items-center gap-3">
            <Link
              href={ROUTES.classic}
              className="w-full sm:flex-1 flex items-center justify-center min-h-[44px] gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-yellow)] hover:bg-amber-400 text-black font-bold text-[14px] uppercase tracking-wider transition-all shadow-pixel cursor-pointer"
            >
              <Zap className="w-4 h-4" />
              Switch to Classic
            </Link>

            <button
              onClick={handleDismiss}
              className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-[14px] font-bold uppercase tracking-wider border border-zinc-700 transition-colors cursor-pointer"
            >
              Continue in 3D
            </button>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
