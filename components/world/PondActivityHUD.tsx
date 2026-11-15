"use client";

import React from "react";
import { POND_ACTIVITIES_CONTENT } from "@/lib/content/pondActivities";

export type FishingState =
  | "STANDBY"
  | "EQUIPPED_IDLE"
  | "CASTING"
  | "WAITING"
  | "BITE"
  | "REELING"
  | "FISH_ON_ROD"
  | "DEPOSITING"
  | "CAUGHT"
  | "MISSED";

export type StoneState =
  | "STANDBY"
  | "HELD_IDLE"
  | "FLYING"
  | "RESULT";

export interface PondActivityHUDProps {
  // Active activity mode
  activeMode: "none" | "fishing" | "stone";

  // Fishing state & props
  fishingState: FishingState;
  reelProgress: number; // 0..1
  lastCaughtFish?: { name: string; sizeCm: number } | null;
  fishingMessage?: string | null;

  // Stone state & props
  stoneState: StoneState;
  chargePower: number; // 0..1
  lastSkipCount: number | null;
  bestSkips: number;
  stoneMessage?: string | null;

  // Proximity flags
  nearFishingStand: boolean;
  nearStonePile: boolean;
}

export default function PondActivityHUD({
  activeMode,
  fishingState,
  lastCaughtFish,
  fishingMessage,
  stoneState,
  lastSkipCount,
  bestSkips,
  stoneMessage,
  nearFishingStand,
  nearStonePile,
}: PondActivityHUDProps) {
  // If not near any activity and idle, render nothing
  if (
    activeMode === "none" &&
    !nearFishingStand &&
    !nearStonePile &&
    !lastCaughtFish &&
    lastSkipCount === null
  ) {
    return null;
  }

  const { fishing, stoneSkipping } = POND_ACTIVITIES_CONTENT;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-8 z-40 flex flex-col items-center justify-end px-4 select-none"
      style={{ width: "100vw", left: 0 }}
      aria-live="polite"
    >
      {/* 1. Caught Fish Toast */}
      {lastCaughtFish && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-slate-900/90 px-4 py-2 text-emerald-300 shadow-lg backdrop-blur-md animate-in fade-in slide-in-from-bottom-2 duration-200">
          <span className="text-base">🐟</span>
          <span className="text-sm font-semibold tracking-wide">
            {fishing.catchToastPrefix}: {lastCaughtFish.name} ({lastCaughtFish.sizeCm} cm)
          </span>
        </div>
      )}

      {/* 2. Fishing Missed Toast */}
      {fishingMessage && (
        <div className="mb-3 rounded-lg border border-amber-500/40 bg-slate-900/90 px-4 py-2 text-[14px] font-medium text-amber-300 shadow-md backdrop-blur-md">
          {fishingMessage}
        </div>
      )}

      {/* 3. Stone Skip Toast / Message */}
      {stoneMessage && (
        <div className="mb-3 rounded-lg border border-cyan-500/40 bg-slate-900/90 px-4 py-2 text-[14px] font-medium text-cyan-300 shadow-md backdrop-blur-md">
          {stoneMessage}
        </div>
      )}

      {/* 4. Fishing Activity HUD Card */}
      {activeMode === "fishing" && (
        <div className="w-full max-w-sm rounded-xl border border-slate-700/80 bg-slate-950/85 p-3.5 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-[14px] font-semibold uppercase tracking-wider text-emerald-400">
              {fishing.spotName}
            </span>
            <span className="text-[14px] font-mono text-slate-400">
              {fishing.unequipPrompt}
            </span>
          </div>

          <div className="mt-2.5 flex flex-col items-center gap-2">
            {fishingState === "EQUIPPED_IDLE" && (
              <div className="flex items-center gap-2 text-[14px] text-slate-200">
                <kbd className="rounded border border-slate-600 bg-slate-800 px-2.5 py-0.5 font-mono text-[14px] text-emerald-400">
                  E
                </kbd>
                <span>{fishing.castPrompt}</span>
              </div>
            )}

            {fishingState === "CASTING" && (
              <span className="text-[14px] text-slate-400 italic animate-pulse">
                Casting line...
              </span>
            )}

            {fishingState === "WAITING" && (
              <div className="flex items-center gap-2 text-[14px] text-slate-300">
                <span className="inline-block h-2 w-2 rounded-full bg-cyan-400 animate-ping" />
                <span>{fishing.biteMessage}</span>
                <span className="text-slate-400 text-xs">(Press [E] to Cancel)</span>
              </div>
            )}

            {fishingState === "BITE" && (
              <div className="flex animate-bounce items-center gap-2 rounded-md bg-amber-500/20 px-3 py-1 text-[15px] font-bold text-amber-300">
                <span>⚡</span>
                <span>{fishing.hookPrompt}</span>
                <span>⚡</span>
              </div>
            )}

            {fishingState === "REELING" && (
              <span className="text-[14px] text-emerald-300 italic animate-pulse">
                Reeling line in...
              </span>
            )}

            {fishingState === "FISH_ON_ROD" && (
              <div className="flex items-center gap-2 text-[14px] font-semibold text-emerald-300">
                <span className="text-base">🐟</span>
                <span>Fish on hook! Press [E] to put in bucket</span>
              </div>
            )}

            {fishingState === "DEPOSITING" && (
              <span className="text-[14px] text-emerald-400 italic">
                Putting catch into bucket...
              </span>
            )}
          </div>
        </div>
      )}

      {/* 5. Stone Skipping Activity HUD Card */}
      {activeMode === "stone" && (
        <div className="w-full max-w-sm rounded-xl border border-slate-700/80 bg-slate-950/85 p-3.5 shadow-xl backdrop-blur-md">
          <div className="flex items-center justify-between border-b border-slate-800 pb-2">
            <span className="text-[14px] font-semibold uppercase tracking-wider text-cyan-400">
              {stoneSkipping.spotName}
            </span>
            <span className="text-[14px] font-mono text-slate-400">
              {stoneSkipping.cancelPrompt}
            </span>
          </div>

          <div className="mt-2.5 flex flex-col items-center gap-2">
            {stoneState === "HELD_IDLE" && (
              <div className="flex items-center gap-2 text-[14px] text-slate-200">
                <kbd className="rounded border border-slate-600 bg-slate-800 px-2.5 py-0.5 font-mono text-[14px] text-cyan-400">
                  E
                </kbd>
                <span>Press [E] to Throw Stone</span>
              </div>
            )}

            {stoneState === "FLYING" && (
              <span className="text-[14px] text-cyan-300 italic animate-pulse">
                Stone skipping across pond...
              </span>
            )}

            {/* Score Display */}
            <div className="flex w-full items-center justify-around rounded-lg bg-slate-900/60 py-2 text-[14px] text-slate-300">
              <div>
                <span className="text-slate-400 mr-1.5">{stoneSkipping.skipCountLabel}:</span>
                <span className="font-mono font-bold text-cyan-300">
                  {lastSkipCount !== null ? lastSkipCount : "—"}
                </span>
              </div>
              <div className="h-3.5 w-px bg-slate-800" />
              <div>
                <span className="text-slate-400 mr-1.5">{stoneSkipping.bestLabel}:</span>
                <span className="font-mono font-bold text-amber-300">{bestSkips}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
