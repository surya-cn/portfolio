"use client";

import { useSyncExternalStore } from "react";
import { Zap, Compass, X, Home, Monitor } from "lucide-react";
import ModeMenu from "@/components/ui/ModeMenu";
import { motion, AnimatePresence } from "framer-motion";
import { InteractionTarget } from "./CharacterController";
import { useActiveInteractable } from "@/lib/world/interactionManager";
import { getAllDistricts } from "@/lib/world/districts";
import FixedActivityHUD from "./FixedActivityHUD";
import { useQaCampus } from "@/lib/world/qaCampusStore";
import { inputLockStore } from "@/lib/world/inputLockStore";
import { ROUTES } from "@/lib/routes";

interface WorldHUDProps {
  canInteractBillboard?: boolean;
  isBillboardOpen?: boolean;
  onOpenBillboard?: () => void;
  activeInteraction?: InteractionTarget | null;
  onCloseInteraction?: () => void;
  isCustomInteractionOpen?: boolean;
  timeOfDay?: number;
  dayFactor?: number;
  isPointerLocked?: boolean;
  isScriptedCameraActive?: boolean;
  onTriggerKeyE?: () => void;
}

export default function WorldHUD({
  activeInteraction,
  onCloseInteraction,
  isCustomInteractionOpen = false,
  isPointerLocked = false,
  isScriptedCameraActive = false,
  onTriggerKeyE,
}: WorldHUDProps) {
  // Read active target and disabled status from central InteractionManager
  const { activeTarget, isPanelOpen, isTargetDisabled, disabledReason } = useActiveInteractable();
  const { isInspectMode } = useQaCampus();

  const isInputLocked = useSyncExternalStore(
    inputLockStore.subscribe,
    () => inputLockStore.isLocked(),
    () => false
  );

  // Two-mode input status (LOOK vs FREE) with toggle hint
  const modeLabel = isPointerLocked ? "LOOK MODE" : "FREE MODE";
  const modeKeyHint = isPointerLocked ? "[SPACE / MMB] Free Cursor" : "[SPACE / MMB] Mouse Look";

  // Active hint shown above mode chip (WORLD_RULES.md Rule 8)
  const showHint =
    !isInputLocked &&
    activeTarget &&
    !isPanelOpen &&
    !isCustomInteractionOpen &&
    !isScriptedCameraActive;

  return (
    <div className="absolute inset-0 pointer-events-none z-30 flex flex-col justify-between p-4 sm:p-6 select-none font-mono">
      {/* 1. Top-Left Corner: Switch to Classic Site Button (WORLD_RULES.md Rule 9) */}
      <div className="w-full flex items-center justify-start pointer-events-auto">
        <ModeMenu
          label="Switch mode"
          shortLabel="Mode"
          disabled={isInputLocked}
          leading={<Zap className="w-4 h-4 text-[var(--world-ui-warning,#fbbf24)] group-hover:scale-110 transition-transform" />}
          items={[
            { href: ROUTES.home, label: "Main portfolio", hint: "The professional site", icon: Home },
            { href: ROUTES.classic, label: "Classic site", hint: "The retro 2D portfolio", icon: Monitor },
          ]}
          triggerStyle={{
            backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
            borderColor: "var(--world-ui-border, #263349)",
            color: "var(--world-ui-text, #f1f5f9)",
            textShadow: "var(--world-ui-text-shadow)",
          }}
          triggerClassName={`flex items-center gap-2 px-4 py-2.5 rounded-xl border text-[14px] font-mono shadow-pixel backdrop-blur-md transition-transform ${
            isInputLocked ? "opacity-50 cursor-not-allowed" : "hover:scale-105 active:scale-95 focus-visible:outline focus-visible:outline-2"
          }`}
          panelStyle={{
            backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
            borderColor: "var(--world-ui-border, #263349)",
            color: "var(--world-ui-text, #f1f5f9)",
          }}
          panelClassName="overflow-hidden rounded-xl border p-1.5 shadow-pixel backdrop-blur-md antialiased"
          itemClassName="flex items-center gap-3 rounded-lg px-3 py-3 outline-none transition-colors hover:bg-white/10 focus-visible:bg-white/10"
        />
      </div>

      {/* 2. Interactive Target Info Box (WORLD_RULES.md Rule 8):
             Positioned bottom-left above the mode chip.
             Carries asset name and verb. It is the ONLY text for the target.
             Text ALWAYS stays inside the box: no ellipsis, no clipping, no overflow.
             Title 16-18px (standard sans, not the pixel font), verb 14px, width up to 360px with auto height, title may wrap to 2 lines. */}
      <AnimatePresence>
        {showHint && activeTarget && (
          <motion.div
            key={activeTarget.id + (isTargetDisabled ? "-disabled" : "-enabled")}
            initial={{ opacity: 0, y: 10, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.96 }}
            transition={{ duration: 0.15 }}
            style={{
              backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
              borderColor: isTargetDisabled
                ? "rgba(245, 158, 11, 0.6)"
                : "var(--world-ui-accent, #22d3ee)",
              color: "var(--world-ui-text, #f1f5f9)",
              boxShadow: isTargetDisabled
                ? "0 8px 30px rgba(0, 0, 0, 0.8), 0 0 15px rgba(245, 158, 11, 0.15)"
                : "0 8px 30px rgba(0, 0, 0, 0.8), 0 0 15px rgba(34, 211, 238, 0.25)",
            }}
            className={`fixed bottom-20 left-6 z-40 max-w-[360px] w-auto h-auto min-w-[200px] p-3.5 rounded-2xl border-2 backdrop-blur-md flex flex-col justify-center select-none shadow-pixel transition-all ${
              isTargetDisabled
                ? "pointer-events-none opacity-90"
                : "pointer-events-auto cursor-pointer hover:border-cyan-300 active:scale-95"
            }`}
            onClick={() => {
              if (!isTargetDisabled && onTriggerKeyE) {
                onTriggerKeyE();
              }
            }}
            data-testid="interaction-hint-card"
          >
            {/* Target Title (16-18px, standard sans, not pixel font, up to 2 lines, no ellipsis, no clipping) */}
            <h3
              data-testid="interaction-title"
              className="text-[17px] font-sans font-bold text-[var(--world-ui-accent,#22d3ee)] leading-snug break-words tracking-normal m-0"
            >
              {activeTarget.title}
            </h3>

            {/* Target Verb or Disabled Reason (14px, stays inside box, no ellipsis, no clipping) */}
            <div
              data-testid="interaction-verb"
              className={`text-[14px] font-mono leading-normal mt-1 break-words ${
                isTargetDisabled
                  ? "text-amber-300/90 font-medium"
                  : "text-[var(--world-ui-muted,#aab6cb)]"
              }`}
            >
              {isTargetDisabled
                ? disabledReason ||
                  (typeof activeTarget.disabledReason === "function"
                    ? activeTarget.disabledReason()
                    : activeTarget.disabledReason) ||
                  "Unavailable"
                : activeTarget.verb}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3. Read-Sign Small Caption HUD (Active when inspecting milestone signs) */}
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
            className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 pointer-events-auto flex flex-col items-center gap-1.5 px-6 py-3 rounded-2xl border-2 backdrop-blur-md select-none font-mono"
          >
            <div className="flex items-center gap-3">
              <Compass className="w-4 h-4 text-[var(--world-ui-accent,#22d3ee)]" />
              <span className="font-heading font-black tracking-wider text-base text-[var(--world-ui-text,#f1f5f9)]">
                {activeInteraction.destination || activeInteraction.name}
              </span>
              {activeInteraction.distance !== undefined && (
                <span className="px-2.5 py-0.5 rounded text-[14px] font-bold font-mono bg-[var(--world-ui-surface,#131c2e)] border border-[var(--world-ui-accent,#22d3ee)] text-[var(--world-ui-accent,#22d3ee)]">
                  {typeof activeInteraction.distance === "number"
                    ? `${activeInteraction.distance} M`
                    : activeInteraction.distance}
                </span>
              )}
            </div>

            <div className="flex items-center gap-3 text-[14px] text-[var(--world-ui-muted,#aab6cb)] font-medium">
              {activeInteraction.subtitle && (
                <span className="tracking-wide text-[var(--world-ui-muted,#aab6cb)]">
                  {activeInteraction.subtitle}
                </span>
              )}
              <span className="opacity-40">•</span>
              <button
                onClick={() => onCloseInteraction && onCloseInteraction()}
                className="text-[var(--world-ui-accent,#22d3ee)] hover:underline flex items-center gap-1"
              >
                <span>[ESC / E] Close</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 3b. District Directory Compact Panel (Right side, leaving 3D board view clear in center) */}
      <AnimatePresence>
        {activeInteraction && (activeInteraction.type === "directory" || activeInteraction.id === "fast-travel-directory") && (
          <motion.div
            data-testid="district-directory-panel"
            initial={{ opacity: 0, x: 30, scale: 0.95 }}
            animate={{ opacity: 1, x: 0, scale: 1 }}
            exit={{ opacity: 0, x: 30, scale: 0.95 }}
            transition={{ duration: 0.22, ease: "easeOut" }}
            style={{
              backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
              borderColor: "var(--world-ui-border, #263349)",
              color: "var(--world-ui-text, #f1f5f9)",
              boxShadow: "0 10px 40px rgba(0, 0, 0, 0.8), 0 0 20px rgba(34, 211, 238, 0.15)",
            }}
            className="fixed right-8 top-1/2 -translate-y-1/2 z-50 pointer-events-auto w-80 max-w-[340px] rounded-2xl border-2 backdrop-blur-md p-5 flex flex-col gap-4 font-mono select-none"
          >
            {/* Header */}
            <div className="flex items-center justify-between border-b border-slate-700/60 pb-3">
              <div className="flex items-center gap-2.5">
                <Compass className="w-5 h-5 text-cyan-400" />
                <div>
                  <h3 className="font-heading font-black tracking-wider text-base text-slate-100">
                    DISTRICT DIRECTORY
                  </h3>
                  <p className="text-[14px] text-cyan-400 font-medium">CENTRAL WAYFINDING</p>
                </div>
              </div>
              <button
                onClick={() => onCloseInteraction && onCloseInteraction()}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800/60 transition-colors"
                title="Close directory"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Destination List from Canonical District Registry */}
            <div className="flex flex-col gap-2">
              {getAllDistricts().map((d) => {
                const metrics = {
                  city: { arrow: "↓", distance: "HERE", direction: "Central Hub", isCurrent: true },
                  arcade: { arrow: "↑", distance: "32 M", direction: "North (Portal Plaza)", isCurrent: false },
                  skills: { arrow: "←", distance: "150 M", direction: "West Sector", isCurrent: false },
                  contact: { arrow: "→", distance: "120 M", direction: "East Spire", isCurrent: false },
                  "green-valley": { arrow: "↗", distance: "160 M", direction: "Northeast Ridge", isCurrent: false },
                }[d.id] || { arrow: "•", distance: "—", direction: d.name, isCurrent: false };

                return (
                  <div
                    key={d.id}
                    className={`flex items-center justify-between p-2.5 rounded-xl border transition-all ${
                      metrics.isCurrent
                        ? "bg-emerald-950/40 border-emerald-500/50 text-emerald-200"
                        : "bg-slate-900/60 border-slate-800/80 text-slate-200"
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="text-base font-bold text-cyan-400 shrink-0">{metrics.arrow}</span>
                      <div className="min-w-0">
                        <p className="font-bold text-[14px] truncate">{d.name}</p>
                        <p className="text-[14px] text-slate-400 truncate">{metrics.direction}</p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[14px] font-bold font-mono shrink-0 ${
                        metrics.isCurrent
                          ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
                          : "bg-slate-800/80 text-cyan-300 border border-slate-700"
                      }`}
                    >
                      {metrics.distance}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Footer with E / Esc to close */}
            <div className="border-t border-slate-700/60 pt-3 flex items-center justify-between text-[14px] text-slate-400">
              <span className="flex items-center gap-1.5">
                <kbd className="px-2 py-0.5 rounded bg-slate-800 text-cyan-400 font-bold border border-slate-700 text-[14px]">E</kbd>
                <span>/</span>
                <kbd className="px-2 py-0.5 rounded bg-slate-800 text-cyan-400 font-bold border border-slate-700 text-[14px]">ESC</kbd>
                <span>to close</span>
              </span>
              <button
                onClick={() => onCloseInteraction && onCloseInteraction()}
                className="text-cyan-400 hover:underline font-bold"
              >
                Close
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* 4. Tiny Mode Status & Toggle Key Badge (Bottom Left, WORLD_RULES.md Rule 9) */}
      {!isScriptedCameraActive && !isInputLocked && (
        <div className="fixed bottom-6 left-6 z-40 pointer-events-none">
          <div
            data-testid="input-mode-badge"
            style={{
              backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.94))",
              borderColor: "var(--world-ui-border, #263349)",
              color: "var(--world-ui-text, #f1f5f9)",
              boxShadow: "0 4px 20px rgba(0, 0, 0, 0.6)",
            }}
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl border text-[14px] font-mono shadow-md backdrop-blur-md select-none"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isPointerLocked
                  ? "bg-[var(--world-ui-accent,#22d3ee)] animate-pulse shadow-[0_0_8px_rgba(34,211,238,0.85)]"
                  : "bg-emerald-400"
              }`}
            />
            <span className="font-bold tracking-wider">{modeLabel}</span>
            <span className="text-[var(--world-ui-muted,#cbd5e1)] text-[14px]">
              • {modeKeyHint}
            </span>
          </div>
        </div>
      )}

      {/* LOOK Mode Centre Dot Reticle */}
      {isPointerLocked && !isPanelOpen && !isCustomInteractionOpen && !isInputLocked && (
        <div
          data-testid="center-reticle-dot"
          className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-none w-1.5 h-1.5 rounded-full bg-[var(--world-ui-accent,#22d3ee)] shadow-[0_0_8px_rgba(34,211,238,0.95)] z-40"
        />
      )}

      {/* 5. Fixed Center Activity HUD (Fishing & Stone Skipping, QA Lab Campus Station Inspect) */}
      {!isInputLocked && ((!isScriptedCameraActive && !isPanelOpen) || isInspectMode) && <FixedActivityHUD />}

      {/* Test marker hook for automated test suites */}
      {showHint && activeTarget && (
        <div
          data-testid="active-target-marker"
          style={{ opacity: 1.0 }}
          className="sr-only"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
