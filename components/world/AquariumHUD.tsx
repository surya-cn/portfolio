"use client";

import React from "react";
import { AquariumTank } from "@/lib/types";
import { AQUARIUM_CONTENT } from "@/lib/content/aquarium";

export interface AquariumHUDProps {
  aimedTank: AquariumTank | null;
  distanceToAimedTank: number;
  isFeedOnCooldown: boolean;
  cooldownRemainingSec: number;
}

export default function AquariumHUD({
  aimedTank,
  distanceToAimedTank,
  isFeedOnCooldown,
  cooldownRemainingSec,
}: AquariumHUDProps) {
  // If not aiming at any tank within range, render nothing
  if (!aimedTank || distanceToAimedTank > 3.2) {
    return null;
  }

  const { feedPromptPrefix, cooldownMessage } = AQUARIUM_CONTENT;

  // Behavior badge color styling
  const behaviorColor =
    aimedTank.swimBehavior === "schooling"
      ? "text-cyan-300 border-cyan-500/40 bg-cyan-950/40"
      : aimedTank.swimBehavior === "mid-water"
      ? "text-amber-300 border-amber-500/40 bg-amber-950/40"
      : "text-emerald-300 border-emerald-500/40 bg-emerald-950/40";

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-8 z-40 flex flex-col items-center justify-end px-4 select-none animate-in fade-in slide-in-from-bottom-2 duration-150"
      aria-live="polite"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-700/80 bg-slate-950/90 p-3.5 shadow-2xl backdrop-blur-md">
        {/* Header: Species Name & Scientific Name */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[15px] font-semibold tracking-wide text-slate-100">
                {aimedTank.speciesName}
              </span>
              <span
                className={`rounded border px-2.5 py-0.5 text-[14px] font-mono uppercase tracking-wider ${behaviorColor}`}
              >
                {aimedTank.swimBehavior}
              </span>
            </div>
            {aimedTank.scientificName && (
              <span className="text-[14px] italic text-slate-400">
                {aimedTank.scientificName}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 rounded bg-slate-900 px-2.5 py-1 text-[14px] font-mono text-slate-300">
            <span>🐟</span>
            <span>{aimedTank.count}</span>
          </div>
        </div>

        {/* Action Prompt / Cooldown Banner */}
        <div className="mt-3 flex items-center justify-between">
          {!isFeedOnCooldown ? (
            <div className="flex items-center gap-2 text-[14px] text-slate-200">
              <kbd className="rounded border border-emerald-500/60 bg-emerald-950/80 px-2.5 py-0.5 font-mono text-[14px] font-bold text-emerald-300 shadow-sm">
                E
              </kbd>
              <span className="font-medium text-emerald-400 text-[14px]">
                {feedPromptPrefix} {aimedTank.speciesName}
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[14px] text-amber-300">
              <span className="inline-block h-2 w-2 rounded-full bg-amber-400 animate-pulse" />
              <span>{cooldownMessage}</span>
              <span className="font-mono text-slate-400 text-[14px]">
                ({cooldownRemainingSec.toFixed(1)}s)
              </span>
            </div>
          )}

          <span className="text-[14px] font-mono text-slate-400">
            {distanceToAimedTank.toFixed(1)}m
          </span>
        </div>
      </div>
    </div>
  );
}
