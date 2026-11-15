"use client";

import React, { useMemo } from "react";
import { useCurrentDistrict } from "@/lib/world/districtStore";
import { usePondActivity } from "@/lib/world/activityStore";
import { useSkillWall } from "@/lib/world/skillWallStore";
import { computeSkillWallLayout, SKILL_WALL_PALETTE } from "@/lib/world/skillWallConfig";
import { POND_ACTIVITIES_CONTENT } from "@/lib/content/pondActivities";
import { useContent } from "@/lib/content";

/**
 * FixedActivityHUD:
 * FIXED HUD located bottom-centre above the bottom margin / mode chip row.
 * Never drifts with camera pitch or yaw.
 * Opaque palette background, compact density, never overlapping bottom-left info box or minimap.
 * Displays:
 *  - Tech Foundry: Periodic Skill Wall Inspection Card (when wall is open)
 *  - Green Valley: Pond activities (Fishing & Stone Skipping)
 */
export default function FixedActivityHUD() {
  const district = useCurrentDistrict();
  const { skills: skillCategories } = useContent();

  // Skill Wall state
  const { isOpen: isSkillWallOpen, selectedTileIndex } = useSkillWall();

  // Green Valley Pond Activity Store
  const {
    activeMode: pondActiveMode,
    fishingState,
    lastCaughtFish,
    fishingMessage,
    stoneState,
    lastSkipCount,
    bestSkips,
    stoneMessage,
  } = usePondActivity();

  // Compute layout for Skill Wall inspect card
  const wallLayout = useMemo(
    () => computeSkillWallLayout(skillCategories),
    [skillCategories]
  );

  // =========================================================================
  // 1. TECH FOUNDRY: Skill Wall Bottom Fixed Card (when Wall Mode is active)
  // =========================================================================
  if (district === "skills") {
    if (!isSkillWallOpen) return null;

    const selectedTile = wallLayout.tiles[selectedTileIndex] || wallLayout.tiles[0];
    if (!selectedTile) return null;

    const domainTiles = wallLayout.tiles.filter((t) => t.domainId === selectedTile.domainId);
    const indexInDomain = domainTiles.findIndex((t) => t.index === selectedTile.index) + 1;
    const totalInDomain = domainTiles.length;
    const palette = SKILL_WALL_PALETTE[selectedTile.theme] || SKILL_WALL_PALETTE.default;
    const atomicNumber = selectedTile.index + 1;

    return (
      <div
        data-testid="fixed-activity-hud"
        style={{
          backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
          borderColor: "var(--world-ui-border, #263349)",
          color: "var(--world-ui-text, #f1f5f9)",
          boxShadow: "0 8px 32px rgba(0, 0, 0, 0.85), 0 0 16px rgba(56, 189, 248, 0.2)",
        }}
        className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-auto min-w-[340px] max-w-[560px] px-5 py-3 rounded-2xl border-2 backdrop-blur-md flex flex-col items-center justify-center select-none font-mono text-[14px] leading-tight transition-all pointer-events-auto"
      >
        {/* Header: Domain chip & k of n count */}
        <div className="w-full flex items-center justify-between gap-3 pb-1.5 border-b border-slate-700/60 text-xs">
          <div className="flex items-center gap-2">
            <span
              className="inline-block w-2.5 h-2.5 rounded-sm shadow-sm"
              style={{ backgroundColor: palette.glow }}
            />
            <span
              className="font-bold tracking-wider uppercase text-[13px]"
              style={{ color: palette.text }}
            >
              {selectedTile.domainName}
            </span>
          </div>
          <span className="text-slate-300 font-semibold">
            {indexInDomain} of {totalInDomain} in this domain
          </span>
        </div>

        {/* Big Skill Name & Symbol */}
        <div className="w-full flex items-center justify-between gap-4 py-2">
          <div className="flex items-center gap-3">
            <span
              className="px-2 py-0.5 rounded-md font-bold text-sm tracking-widest border"
              style={{
                backgroundColor: palette.headerBg,
                borderColor: palette.border,
                color: palette.color,
              }}
            >
              {selectedTile.symbol}
            </span>
            <span className="text-lg sm:text-xl font-bold tracking-wide text-white drop-shadow">
              {selectedTile.skillName}
            </span>
          </div>
          <span className="text-xs text-slate-400 font-mono">
            #{atomicNumber}
          </span>
        </div>

        {/* Controls Hint */}
        <div className="w-full flex flex-wrap items-center justify-center gap-x-3 gap-y-1 pt-1.5 border-t border-slate-700/60 text-[12px] text-slate-300">
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-400 font-bold border border-slate-700">
              WASD / Arrows
            </kbd>
            Navigate
          </span>
          <span className="text-slate-600">•</span>
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-sky-400 font-bold border border-slate-700">
              Tab
            </kbd>
            Next Domain
          </span>
          <span className="text-slate-600">•</span>
          <span className="flex items-center gap-1">
            <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-amber-400 font-bold border border-slate-700">
              E / ESC
            </kbd>
            Exit
          </span>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. GREEN VALLEY: Pond Activities (Fishing & Stone Skipping)
  // =========================================================================
  if (
    pondActiveMode === "none" &&
    !lastCaughtFish &&
    !fishingMessage &&
    !stoneMessage &&
    lastSkipCount === null
  ) {
    return null;
  }

  const { fishing, stoneSkipping } = POND_ACTIVITIES_CONTENT;

  return (
    <div
      data-testid="fixed-activity-hud"
      style={{
        backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
        borderColor: "var(--world-ui-border, #263349)",
        color: "var(--world-ui-text, #f1f5f9)",
        boxShadow: "0 8px 32px rgba(0, 0, 0, 0.8), 0 0 12px rgba(34, 211, 238, 0.15)",
      }}
      className="fixed bottom-6 left-1/2 -translate-x-1/2 z-40 w-auto min-w-[280px] max-w-[420px] px-4 py-2.5 rounded-2xl border-2 backdrop-blur-md flex flex-col items-center justify-center select-none font-mono text-[14px] leading-tight transition-all pointer-events-auto"
    >
      {/* 1. Caught Fish Toast */}
      {lastCaughtFish && (
        <div className="flex items-center gap-2 text-emerald-300 font-bold mb-1">
          <span className="text-base">🐟</span>
          <span>
            {fishing.catchToastPrefix}: {lastCaughtFish.name} ({lastCaughtFish.sizeCm} cm)
          </span>
        </div>
      )}

      {/* 2. Fishing Toast Message */}
      {fishingMessage && (
        <div className="text-amber-300 font-medium mb-1">{fishingMessage}</div>
      )}

      {/* 3. Stone Skip Toast Message */}
      {stoneMessage && (
        <div className="text-cyan-300 font-medium mb-1">{stoneMessage}</div>
      )}

      {/* 4. Fishing Mode Active Panel */}
      {pondActiveMode === "fishing" && (
        <div className="w-full flex flex-col items-center gap-1.5">
          <div className="flex items-center justify-between w-full border-b border-slate-700/60 pb-1 text-[13px]">
            <span className="font-bold uppercase tracking-wider text-emerald-400">
              {fishing.spotName}
            </span>
            <span className="text-slate-400 text-xs">{fishing.unequipPrompt}</span>
          </div>

          <div className="flex items-center justify-center gap-2 py-0.5">
            {(fishingState === "STANDBY" || fishingState === "IDLE" || fishingState === "EQUIPPED_IDLE") && (
              <span className="text-slate-200">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-emerald-400 font-bold border border-slate-700 text-xs mr-1">
                  E
                </kbd>
                Press E to cast
              </span>
            )}

            {fishingState === "CASTING" && (
              <span className="text-slate-400 italic animate-pulse">Casting line...</span>
            )}

            {fishingState === "WAITING" && (
              <span className="text-slate-300 flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
                Waiting for bite... (E to cancel)
              </span>
            )}

            {fishingState === "BITE" && (
              <span className="text-amber-300 font-bold animate-bounce flex items-center gap-1">
                <span>🎣 BITE DETECTED! Press</span>
                <kbd className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-bold border border-amber-400 text-xs mx-1">
                  E
                </kbd>
                <span>to reel!</span>
              </span>
            )}

            {fishingState === "REELING" && (
              <span className="text-amber-400 font-bold animate-pulse">Reeling in catch...</span>
            )}

            {(fishingState === "HOLDING" || fishingState === "FISH_ON_ROD") && (
              <span className="text-emerald-300 font-bold">
                Fish caught! Storing in aquarium...
              </span>
            )}

            {fishingState === "DEPOSITING" && (
              <span className="text-cyan-300 italic">Depositing to tank...</span>
            )}

            {fishingState === "MISSED" && (
              <span className="text-red-400 font-medium">Bite missed! (Press E to cast again)</span>
            )}
          </div>
        </div>
      )}

      {/* 5. Stone Skipping Mode Active Panel */}
      {pondActiveMode === "stone" && (
        <div className="w-full flex flex-col items-center gap-1.5">
          <div className="flex items-center justify-between w-full border-b border-slate-700/60 pb-1 text-[13px]">
            <span className="font-bold uppercase tracking-wider text-cyan-400">
              {stoneSkipping.spotName}
            </span>
            <span className="text-slate-400 text-xs">{stoneSkipping.cancelPrompt}</span>
          </div>

          <div className="flex items-center justify-center gap-2 py-0.5">
            {(stoneState === "STANDBY" || stoneState === "HELD_IDLE") && (
              <span className="text-slate-200">
                <kbd className="px-1.5 py-0.5 rounded bg-slate-800 text-cyan-400 font-bold border border-slate-700 text-xs mr-1">
                  E
                </kbd>
                {stoneSkipping.throwPrompt}
              </span>
            )}

            {stoneState === "FLYING" && (
              <span className="text-cyan-300 italic animate-pulse">Skipping across pond surface...</span>
            )}

            {stoneState === "RESULT" && lastSkipCount !== null && (
              <span className="text-emerald-300 font-bold">
                {lastSkipCount > 0
                  ? `Stone skipped ${lastSkipCount} time${lastSkipCount > 1 ? "s" : ""}!`
                  : "Stone splashed without skipping."}
              </span>
            )}
          </div>

          <div className="w-full flex items-center justify-between pt-1 border-t border-slate-700/60 text-xs">
            <span className="text-slate-400">
              Skips: <strong className="text-cyan-400">{lastSkipCount ?? 0}</strong>
            </span>
            <span className="text-slate-400">
              Best: <strong className="text-amber-400">{bestSkips}</strong>
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
