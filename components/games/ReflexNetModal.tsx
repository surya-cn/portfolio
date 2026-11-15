"use client";

import { useEffect, useState } from "react";
import { ExternalLink, ShieldAlert, Sparkles } from "lucide-react";
import GameWindow from "./GameWindow";

interface ReflexNetModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Port of Classic Site's ReflexNet Easter Egg Modal
 *
 * Sequence:
 * Stage 1 ('violation'): Retro anti-cheat violation glitch alert.
 * Stage 2 ('promo'): ReflexNet project spotlight with live external link.
 *
 * Hosted inside shared GameWindow for zero scrolling and crisp responsive presentation.
 */
export default function ReflexNetModal({ isOpen, onClose }: ReflexNetModalProps) {
  const [stage, setStage] = useState<"violation" | "promo">("violation");

  // Reset stage when opened
  useEffect(() => {
    if (isOpen) {
      setStage("violation");
      const timer = setTimeout(() => {
        setStage("promo");
      }, 2400);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <GameWindow
      isOpen={isOpen}
      onClose={onClose}
      title={stage === "violation" ? "SECURITY INTEGRITY MONITOR" : "EASTER EGG DISCOVERED"}
      subtitle={stage === "violation" ? "ANTI-CHEAT VIOLATION // 0xEA04" : "PROJECT SPOTLIGHT // REFLEXNET"}
      icon={
        stage === "violation" ? (
          <ShieldAlert className="w-4 h-4 text-red-500" />
        ) : (
          <Sparkles className="w-4 h-4 text-emerald-400" />
        )
      }
      aspectRatio={stage === "violation" ? 1.35 : 1.4}
      pixelated={false}
      showScanlines={stage === "violation"}
      controlsHint={stage === "violation" ? "Click to bypass • Press [ESC] to return" : "Press [ESC] to return to game"}
      footerRight={
        <button
          type="button"
          onClick={onClose}
          className="hover:text-[var(--world-ui-accent,#22d3ee)] cursor-pointer font-bold transition-colors text-[14px]"
        >
          Return to game [ESC]
        </button>
      }
    >
      {stage === "violation" ? (
        /* Stage 1: Anti-Cheat Violation Alert */
        <div
          onClick={() => setStage("promo")}
          className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-3 bg-[#0a0508] cursor-pointer select-none"
        >
          <div className="w-14 h-14 rounded-2xl bg-red-950/80 border-2 border-red-500 flex items-center justify-center text-red-500 shadow-[0_0_20px_rgba(239,68,68,0.5)] animate-pulse">
            <ShieldAlert className="w-7 h-7" />
          </div>

          <div className="flex flex-col gap-1">
            <span className="text-[14px] tracking-widest uppercase font-bold text-red-400">
              KERNEL INTEGRITY AUDIT
            </span>
            <h3 className="text-[20px] font-heading font-black tracking-wide uppercase text-red-500 leading-tight">
              ANTI-CHEAT VIOLATION
            </h3>
            <p className="text-[15px] text-red-200 mt-1 leading-[1.45] max-w-sm">
              UNAUTHORIZED KERNEL ACCESS DETECTED.
              <br />
              CODE INJECTION BLOCKED.
            </p>
          </div>

          <div className="px-3.5 py-1 rounded-lg bg-black/60 border border-red-500/50 text-[14px] text-red-400 font-bold tracking-wider font-mono">
            ERROR_CODE: 0x0000EA04
          </div>

          <span className="text-[14px] text-red-400/90 animate-pulse font-medium">
            [ Click to bypass security ]
          </span>
        </div>
      ) : (
        /* Stage 2: ReflexNet Project Promo */
        <div className="w-full h-full flex flex-col justify-between p-5 text-left bg-[var(--world-ui-bg,#0b1220)]">
          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-[14px] tracking-wider uppercase font-bold text-emerald-400 animate-pulse">
                {"//"} SYSTEM_UNLOCK: SUCCESS
              </span>
              <h3 className="text-[18px] sm:text-[20px] font-heading tracking-wide uppercase font-black text-white leading-tight">
                You&apos;ve Discovered an Easter Egg!
              </h3>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-border,#263349)] text-[15px] text-white leading-[1.45]">
              Check out my project{" "}
              <span className="text-[var(--world-ui-accent,#22d3ee)] font-bold">
                &quot;ReflexNet&quot;
              </span>{" "}
              — An AI aim trainer that analyzes your gameplay telemetry and suggests calibrated in-game sensitivity.
            </div>
          </div>

          <a
            href="https://reflexnet.thelazygeniusxd.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 w-full h-[42px] px-5 rounded-xl text-[15px] font-bold font-sans tracking-wide text-[var(--world-ui-bg,#0b1220)] bg-[var(--world-ui-warning,#fbbf24)] hover:brightness-110 transition-all active:scale-98 cursor-pointer shadow-md"
          >
            <span>TAKE ME THERE</span>
            <ExternalLink className="w-4 h-4" />
          </a>
        </div>
      )}
    </GameWindow>
  );
}
