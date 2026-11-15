"use client";

import { motion, AnimatePresence } from "framer-motion";

interface PortalTransitionOverlayProps {
  isTransitioning: boolean;
  destinationName: string;
  destinationSubtitle?: string;
  progress: number; // 0 to 100
}

export default function PortalTransitionOverlay({
  isTransitioning,
  destinationName,
  destinationSubtitle = "WARPING SPATIAL COORDINATES...",
  progress,
}: PortalTransitionOverlayProps) {
  return (
    <AnimatePresence>
      {isTransitioning && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35, ease: "easeInOut" }}
          className="fixed inset-0 z-[120] flex flex-col items-center justify-center bg-black/92 backdrop-blur-xl select-none font-mono text-white p-6"
        >
          {/* Swirling CSS Portal Vortex */}
          <div className="relative w-48 h-48 sm:w-56 sm:h-56 flex items-center justify-center mb-8">
            {/* Outer Conic Swirl */}
            <div
              className="absolute inset-0 rounded-full animate-spin"
              style={{
                animationDuration: "3s",
                background:
                  "conic-gradient(from 0deg, #00f0ff, transparent 40%, #f000ff 70%, #00f0ff 100%)",
                filter: "blur(6px)",
                opacity: 0.85,
              }}
            />

            {/* Inner Counter-Rotating Ring */}
            <div
              className="absolute inset-4 rounded-full animate-spin"
              style={{
                animationDuration: "2s",
                animationDirection: "reverse",
                background:
                  "conic-gradient(from 180deg, #f000ff, transparent 35%, #00f0ff 75%, #f000ff 100%)",
                filter: "blur(4px)",
                opacity: 0.9,
              }}
            />

            {/* Dark Mask Core */}
            <div className="absolute inset-8 rounded-full bg-black/90 border border-cyan-500/40 flex items-center justify-center shadow-[inset_0_0_30px_rgba(0,240,255,0.4)]">
              {/* Pulsing Core Particle */}
              <div className="w-8 h-8 rounded-full bg-cyan-300 animate-ping opacity-75 shadow-[0_0_20px_#00f0ff]" />
              <div className="absolute w-4 h-4 rounded-full bg-white shadow-[0_0_15px_#ffffff]" />
            </div>
          </div>

          {/* Destination Readout */}
          <div className="flex flex-col items-center text-center max-w-md space-y-2">
            <span className="text-[14px] font-bold uppercase tracking-widest text-cyan-400">
              ⚡ SPATIAL RELAY // TRANSLOCATION ACTIVE
            </span>
            <h2 className="text-2xl sm:text-3xl font-heading font-black tracking-wider uppercase text-white drop-shadow-[0_0_15px_rgba(255,255,255,0.4)]">
              {destinationName}
            </h2>
            <p className="text-[14px] text-zinc-400 font-mono tracking-wide">
              {destinationSubtitle}
            </p>
          </div>

          {/* Progress Bar */}
          <div className="w-64 sm:w-80 mt-6 flex flex-col items-center gap-2">
            <div className="w-full h-2 rounded-full bg-zinc-900 border border-zinc-700/80 overflow-hidden shadow-[inset_0_0_8px_rgba(0,0,0,0.8)]">
              <motion.div
                className="h-full bg-gradient-to-r from-cyan-400 via-blue-500 to-fuchsia-500 rounded-full shadow-[0_0_10px_#00f0ff]"
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                transition={{ ease: "easeOut", duration: 0.1 }}
              />
            </div>
            <div className="w-full flex justify-between text-[14px] text-zinc-400 font-bold font-mono">
              <span>INITIALIZING CHUNKS</span>
              <span className="text-cyan-300">{Math.round(progress)}%</span>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
