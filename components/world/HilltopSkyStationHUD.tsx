"use client";

import React from "react";
import { SKY_STATION_CONTENT } from "@/lib/content/skyStation";

export interface HilltopSkyStationHUDProps {
  nearStand: boolean;
  nearTable: boolean;
  isDaytime: boolean;
  kiteState: "STANDBY" | "CLIMBING" | "FLYING" | "REELING";
  activeLanternsCount: number;
}

export default function HilltopSkyStationHUD({
  nearStand,
  nearTable,
  isDaytime,
  kiteState,
  activeLanternsCount,
}: HilltopSkyStationHUDProps) {
  // If not near either station point, render nothing
  if (!nearStand && !nearTable) {
    return null;
  }

  const {
    dayPrompt,
    dayReelPrompt,
    dayFlyingLabel,
    dayDisabledAtNight,
    nightPrompt,
    nightFlyingLabel,
    nightDisabledAtDay,
  } = SKY_STATION_CONTENT;

  return (
    <div
      className="pointer-events-none fixed inset-x-0 bottom-8 z-40 flex flex-col items-center justify-end px-4 select-none animate-in fade-in slide-in-from-bottom-2 duration-150"
      aria-live="polite"
    >
      <div className="w-full max-w-md rounded-xl border border-slate-700/80 bg-slate-950/90 p-3.5 shadow-2xl backdrop-blur-md">
        {/* Header: Station Identity */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-2">
          <div className="flex items-center gap-2">
            <span className="text-[15px] font-semibold tracking-wide text-slate-100">
              {nearStand ? "🪁 Alpine Kite Stand" : "🏮 Sky Lantern Terrace"}
            </span>
            <span
              className={`rounded border px-2.5 py-0.5 text-[14px] font-mono uppercase tracking-wider ${
                isDaytime
                  ? "text-amber-300 border-amber-500/40 bg-amber-950/40"
                  : "text-indigo-300 border-indigo-500/40 bg-indigo-950/40"
              }`}
            >
              {isDaytime ? "Day" : "Night"}
            </span>
          </div>

          {nearTable && activeLanternsCount > 0 && (
            <div className="flex items-center gap-1.5 rounded bg-amber-950/50 border border-amber-500/30 px-2.5 py-0.5 text-[14px] font-mono text-amber-300">
              <span>🏮</span>
              <span>{activeLanternsCount} ascending</span>
            </div>
          )}

          {nearStand && (kiteState === "FLYING" || kiteState === "CLIMBING") && (
            <div className="flex items-center gap-1.5 rounded bg-cyan-950/50 border border-cyan-500/30 px-2.5 py-0.5 text-[14px] font-mono text-cyan-300">
              <span>🪁</span>
              <span>Soaring</span>
            </div>
          )}
        </div>

        {/* Action Prompt / Information Banner */}
        <div className="mt-3 flex items-center justify-between">
          {nearStand ? (
            isDaytime ? (
              <div className="flex items-center gap-2 text-[14px] text-slate-200">
                <kbd className="rounded border border-emerald-500/60 bg-emerald-950/80 px-2.5 py-0.5 font-mono text-[14px] font-bold text-emerald-300 shadow-sm">
                  E
                </kbd>
                <span className="font-medium text-emerald-400 text-[14px]">
                  {kiteState === "FLYING" || kiteState === "CLIMBING"
                    ? dayReelPrompt
                    : dayPrompt}
                </span>
              </div>
            ) : (
              <div className="flex items-center gap-2 text-[14px] text-slate-400">
                <span className="inline-block h-2 w-2 rounded-full bg-slate-500" />
                <span>{dayDisabledAtNight}</span>
              </div>
            )
          ) : isDaytime ? (
            <div className="flex items-center gap-2 text-[14px] text-slate-400">
              <span className="inline-block h-2 w-2 rounded-full bg-slate-500" />
              <span>{nightDisabledAtDay}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-[14px] text-slate-200">
              <kbd className="rounded border border-amber-500/60 bg-amber-950/80 px-2.5 py-0.5 font-mono text-[14px] font-bold text-amber-300 shadow-sm">
                E
              </kbd>
              <span className="font-medium text-amber-300 text-[14px]">{nightPrompt}</span>
            </div>
          )}

          {/* Subtitle / Ambient state indicator */}
          <span className="text-[14px] font-mono text-slate-400">
            {nearStand && kiteState === "FLYING"
              ? dayFlyingLabel
              : nearTable && activeLanternsCount > 0
              ? nightFlyingLabel
              : "Hilltop Summit (24m)"}
          </span>
        </div>
      </div>
    </div>
  );
}
