"use client";

import { useState, useEffect, useRef } from "react";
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
  isPointerLocked?: boolean;
  distToBillboard?: number;
  distToNearby?: number;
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
  isPointerLocked = false,
  distToBillboard = 999,
  distToNearby = 999,
}: WorldHUDProps) {
  // If multiple triggers are in range, show only the nearest
  const shouldShowNearby =
    nearbyInteraction &&
    !isCustomInteractionOpen &&
    (!canInteractBillboard || isBillboardOpen || distToNearby <= distToBillboard);

  const shouldShowBillboard =
    canInteractBillboard &&
    !isBillboardOpen &&
    (!nearbyInteraction || distToBillboard < distToNearby);

  const showPrompt = !activeInteraction && (shouldShowNearby || shouldShowBillboard);

  // Pointer Lock Hint Lifecycle:
  // "Click to capture mouse" only while unlocked,
  // "ESC to release" for about 3 seconds after capturing, then nothing.
  const [showEscHint, setShowEscHint] = useState(false);
  const prevLockedRef = useRef(isPointerLocked);

  useEffect(() => {
    if (isPointerLocked && !prevLockedRef.current) {
      setShowEscHint(true);
      const timer = setTimeout(() => {
        setShowEscHint(false);
      }, 3000);
      return () => clearTimeout(timer);
    } else if (!isPointerLocked) {
      setShowEscHint(false);
    }
    prevLockedRef.current = isPointerLocked;
  }, [isPointerLocked]);

  const hintMessage = !isPointerLocked
    ? "Click to capture mouse"
    : showEscHint
      ? "ESC to release"
      : null;

  return (
    <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between p-4 sm:p-6 select-none font-mono">
      {/* Top-Left Corner: Switch to Classic Site Button */}
      <div className="w-full flex items-center justify-start pointer-events-auto">
        <Link
          href="/classic"
          style={{
            backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
            borderColor: "var(--world-ui-border, #263349)",
            color: "var(--world-ui-text, #f1f5f9)",
            textShadow: "var(--world-ui-text-shadow)",
          }}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-mono shadow-pixel backdrop-blur-md hover:scale-105 active:scale-95 group focus-visible:outline focus-visible:outline-2"
          aria-label="Switch to Classic Site"
        >
          <Zap className="w-3.5 h-3.5 text-[var(--world-ui-warning,#fbbf24)] group-hover:scale-110 transition-transform" />
          <span className="font-bold tracking-wider hidden sm:inline">Switch to Classic Site</span>
          <span className="font-bold sm:hidden">Classic</span>
          <ArrowLeft
            style={{ color: "var(--world-ui-muted, #aab6cb)" }}
            className="w-3 h-3 group-hover:-translate-x-0.5 transition-transform"
          />
        </Link>
      </div>

      {/* Center Screen: Interactive Prompts (Billboard or Arcade Cabinet / Pod / Sign) */}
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
                backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
                borderColor: "var(--world-ui-accent, #22d3ee)",
                color: "var(--world-ui-text, #f1f5f9)",
                textShadow: "var(--world-ui-text-shadow)",
              }}
              className="pointer-events-auto flex items-center gap-3 px-5 py-3 rounded-2xl border-2 cursor-pointer hover:scale-105 active:scale-95 transition-all group shadow-[0_0_35px_rgba(34,211,238,0.25)]"
            >
              <span className="flex items-center justify-center w-8 h-8 rounded-lg font-heading font-black text-sm shadow-md animate-bounce bg-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-bg,#0b1220)]">
                E
              </span>
              <div className="flex flex-col text-left">
                <span className="text-xs font-heading font-bold tracking-wider flex items-center gap-1.5 text-[var(--world-ui-accent,#22d3ee)] group-hover:brightness-110">
                  {nearbyInteraction ? (
                    nearbyInteraction.type === "cabinet" ? (
                      <>
                        <Gamepad2 className="w-3.5 h-3.5 text-[var(--world-ui-accent,#22d3ee)]" />
                        <span>PLAY {nearbyInteraction.name.toUpperCase()}</span>
                      </>
                    ) : nearbyInteraction.type === "kiosk" ? (
                      <>
                        <Compass className="w-3.5 h-3.5 text-[var(--world-ui-accent,#22d3ee)]" />
                        <span>OPEN TRAVEL MAP</span>
                      </>
                    ) : nearbyInteraction.type === "sign" || nearbyInteraction.id === "fast-travel-directory" ? (
                      <>
                        <Compass className="w-3.5 h-3.5 text-[var(--world-ui-accent,#22d3ee)]" />
                        <span>READ SIGN</span>
                      </>
                    ) : (
                      <>
                        <Layers className="w-3.5 h-3.5 text-[var(--world-ui-accent,#22d3ee)]" />
                        <span>INSPECT {nearbyInteraction.name.toUpperCase()}</span>
                      </>
                    )
                  ) : (
                    <>
                      <Eye className="w-3.5 h-3.5 text-[var(--world-ui-accent,#22d3ee)]" />
                      <span>INSPECT BILLBOARD</span>
                    </>
                  )}
                </span>
                <span
                  style={{ color: "var(--world-ui-muted, #aab6cb)" }}
                  className="text-[10px]"
                >
                  {nearbyInteraction
                    ? nearbyInteraction.type === "cabinet"
                      ? "Arcade Retro Cabinet // Press E to Play"
                      : nearbyInteraction.type === "kiosk"
                      ? "District Transit Kiosk // Press E to Open Map"
                      : nearbyInteraction.type === "sign" || nearbyInteraction.id === "fast-travel-directory"
                      ? "Wayfinding Directory // Press E to Inspect"
                      : "Project Showcase Pod // Press E to Inspect"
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
              backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
              borderColor: "var(--world-ui-border, #263349)",
              color: "var(--world-ui-text, #f1f5f9)",
              boxShadow: "0 0 40px rgba(0, 0, 0, 0.85), 0 0 20px rgba(34, 211, 238, 0.2)",
            }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 pointer-events-auto flex flex-col items-center gap-1.5 px-6 py-3 rounded-2xl border-2 backdrop-blur-md select-none font-mono"
          >
            <div className="flex items-center gap-3">
              <Compass className="w-4 h-4 text-[var(--world-ui-accent,#22d3ee)]" />
              <span className="font-heading font-black tracking-wider text-base text-[var(--world-ui-text,#f1f5f9)]">
                {activeInteraction.destination || activeInteraction.name}
              </span>
              {activeInteraction.distance !== undefined && (
                <span className="px-2 py-0.5 rounded text-xs font-bold font-mono bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)]">
                  {typeof activeInteraction.distance === "number"
                    ? `${activeInteraction.distance} M`
                    : activeInteraction.distance}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-xs text-[var(--world-ui-muted,#aab6cb)] font-medium">
              {activeInteraction.subtitle && (
                <span className="tracking-wide text-[var(--world-ui-muted,#aab6cb)]">
                  {activeInteraction.subtitle}
                </span>
              )}
              <button
                onClick={onCloseInteraction}
                className="px-2.5 py-0.5 rounded bg-[var(--world-ui-surface,#131c2e)] hover:bg-[var(--world-ui-border,#263349)] border border-[var(--world-ui-border,#263349)] text-[var(--world-ui-text,#f1f5f9)] cursor-pointer transition-colors"
              >
                [ESC] RETURN
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hint text: "Click to capture mouse" while unlocked, "ESC to release" for 3s after capture.
          Positioned bottom-centre so it NEVER overlaps the minimap (bottom right) */}
      {hintMessage && !isCustomInteractionOpen && !activeInteraction && !isBillboardOpen && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-40 pointer-events-none">
          <div
            data-testid="mouse-lock-hint"
            style={{
              backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
              borderColor: "var(--world-ui-border, #263349)",
              color: "var(--world-ui-text, #f1f5f9)",
              boxShadow: "0 4px 20px rgba(0, 0, 0, 0.6)",
            }}
            className="flex items-center gap-2 px-3.5 py-1.5 rounded-xl border text-xs font-mono shadow-md backdrop-blur-md select-none"
          >
            <span className="w-2 h-2 rounded-full bg-[var(--world-ui-accent,#22d3ee)] animate-pulse" />
            <span className="font-medium tracking-wide">{hintMessage}</span>
          </div>
        </div>
      )}
    </div>
  );
}
