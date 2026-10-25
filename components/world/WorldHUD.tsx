"use client";

import Link from "next/link";
import { Zap, ArrowLeft, Eye, Gamepad2, Layers, Compass } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { InteractionTarget } from "./CharacterController";

interface WorldHUDProps {
  canInteractBillboard: boolean;
  isBillboardOpen: boolean;
  onOpenBillboard: () => void;
  nearbyInteraction?: InteractionTarget | null;
  activeInteraction?: InteractionTarget | null;
  onTriggerInteraction?: (target: InteractionTarget) => void;
  onCloseInteraction?: () => void;
  isCustomInteractionOpen?: boolean;
  timeOfDay?: number;
  dayFactor?: number;
}

export default function WorldHUD({
  canInteractBillboard,
  isBillboardOpen,
  onOpenBillboard,
  nearbyInteraction,
  activeInteraction,
  onTriggerInteraction,
  onCloseInteraction,
  isCustomInteractionOpen = false,
  dayFactor = 1.0,
}: WorldHUDProps) {
  const isNight = dayFactor < 0.5;

  const showPrompt =
    !activeInteraction &&
    ((nearbyInteraction && !isCustomInteractionOpen) ||
      (canInteractBillboard && !isBillboardOpen && !nearbyInteraction));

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

      {/* Center Screen: Interactive Prompts (Billboard or Arcade Cabinet / Pod) */}
      <div className="w-full flex items-center justify-center my-auto pointer-events-none">
        <AnimatePresence>
          {showPrompt && (
            <motion.button
              key={nearbyInteraction ? nearbyInteraction.id : "billboard"}
              initial={{ opacity: 0, scale: 0.85, y: 10 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.85, y: 10 }}
              transition={{ duration: 0.18 }}
              onClick={() => {
                if (nearbyInteraction && onTriggerInteraction) {
                  onTriggerInteraction(nearbyInteraction);
                } else {
                  onOpenBillboard();
                }
              }}
              style={{
                backgroundColor: "var(--world-ui-bg)",
                borderColor: nearbyInteraction
                  ? nearbyInteraction.type === "cabinet"
                    ? "#00f0ff"
                    : nearbyInteraction.type === "kiosk"
                    ? "#00f0ff"
                    : nearbyInteraction.type === "sign" || nearbyInteraction.id === "fast-travel-directory"
                    ? "#38bdf8"
                    : "#a855f7"
                  : "var(--world-ui-accent)",
                color: "var(--world-ui-text)",
                textShadow: "var(--world-ui-text-shadow)",
              }}
              className="pointer-events-auto flex items-center gap-3 px-5 py-3 rounded-2xl border-2 cursor-pointer hover:scale-105 active:scale-95 transition-all duration-[1500ms] group shadow-[0_0_35px_rgba(0,240,255,0.25)]"
            >
              <span
                className={`flex items-center justify-center w-8 h-8 rounded-lg font-heading font-black text-sm shadow-md animate-bounce ${
                  nearbyInteraction
                    ? nearbyInteraction.type === "cabinet" || nearbyInteraction.type === "kiosk"
                      ? "bg-cyan-400 text-black"
                      : nearbyInteraction.type === "sign" || nearbyInteraction.id === "fast-travel-directory"
                      ? "bg-sky-400 text-black"
                      : "bg-purple-500 text-white"
                    : isNight
                    ? "bg-emerald-500 text-black"
                    : "bg-emerald-600 text-white"
                }`}
              >
                E
              </span>
              <div className="flex flex-col text-left">
                <span
                  className={`text-xs font-heading tracking-wider flex items-center gap-1.5 ${
                    nearbyInteraction
                      ? nearbyInteraction.type === "cabinet"
                        ? "text-cyan-400 group-hover:text-cyan-300"
                        : nearbyInteraction.type === "kiosk"
                        ? "text-cyan-300 group-hover:text-white"
                        : nearbyInteraction.type === "sign" || nearbyInteraction.id === "fast-travel-directory"
                        ? "text-sky-400 group-hover:text-sky-300"
                        : "text-purple-400 group-hover:text-purple-300"
                      : "text-emerald-500 group-hover:text-emerald-400"
                  }`}
                >
                  {nearbyInteraction ? (
                    nearbyInteraction.type === "cabinet" ? (
                      <>
                        <Gamepad2 className="w-3.5 h-3.5" />
                        <span>PLAY {nearbyInteraction.name.toUpperCase()}</span>
                      </>
                    ) : nearbyInteraction.type === "kiosk" ? (
                      <>
                        <Compass className="w-3.5 h-3.5" />
                        <span>OPEN TRAVEL MAP</span>
                      </>
                    ) : nearbyInteraction.type === "sign" || nearbyInteraction.id === "fast-travel-directory" ? (
                      <>
                        <Compass className="w-3.5 h-3.5" />
                        <span>READ SIGN</span>
                      </>
                    ) : (
                      <>
                        <Layers className="w-3.5 h-3.5" />
                        <span>INSPECT {nearbyInteraction.name.toUpperCase()}</span>
                      </>
                    )
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5" />
                      <span>INSPECT BILLBOARD</span>
                    </>
                  )}
                </span>
                <span
                  style={{ color: "var(--world-ui-muted)" }}
                  className="text-[10px] transition-colors duration-[1500ms]"
                >
                  {nearbyInteraction
                    ? nearbyInteraction.type === "cabinet"
                      ? "Arcade Retro Cabinet // Press E or Click"
                      : nearbyInteraction.type === "kiosk"
                      ? "District Transit Kiosk // Press E to Open Map"
                      : nearbyInteraction.type === "sign" || nearbyInteraction.id === "fast-travel-directory"
                      ? "Wayfinding Directory // Press E to Inspect"
                      : "Project Showcase Pod // Press E or Click"
                    : "View Surya CN Career & Anti-Cheat Dossier"}
                </span>
              </div>
            </motion.button>
          )}
        </AnimatePresence>
      </div>

      {/* Read-Sign Small Caption HUD */}
      <AnimatePresence>
        {activeInteraction && activeInteraction.type === "sign" && (
          <motion.div
            initial={{ opacity: 0, y: 15, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 15, scale: 0.95 }}
            transition={{ duration: 0.2 }}
            style={{
              backgroundColor: "rgba(10, 15, 26, 0.95)",
              borderColor: "#00f0ff",
              color: "#ffffff",
              boxShadow: "0 0 40px rgba(0, 0, 0, 0.85), 0 0 20px rgba(0, 240, 255, 0.25)",
            }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 pointer-events-auto flex flex-col items-center gap-1.5 px-6 py-3 rounded-2xl border-2 backdrop-blur-md select-none font-mono"
          >
            <div className="flex items-center gap-3">
              <Compass className="w-4 h-4 text-cyan-400" />
              <span className="font-heading font-black tracking-wider text-base text-white">
                {activeInteraction.destination || activeInteraction.name}
              </span>
              {activeInteraction.distance !== undefined && (
                <span className="px-2 py-0.5 rounded text-xs font-bold font-mono bg-cyan-950/80 border border-cyan-500/50 text-cyan-300">
                  {typeof activeInteraction.distance === "number"
                    ? `${activeInteraction.distance} M`
                    : activeInteraction.distance}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-300 font-medium">
              {activeInteraction.subtitle && (
                <span className="tracking-wide text-slate-300">
                  {activeInteraction.subtitle}
                </span>
              )}
              <button
                onClick={onCloseInteraction}
                className="px-2.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-200 cursor-pointer transition-colors"
              >
                [ESC] RETURN
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
