/**
 * components/world/pondActivityConfig.ts
 *
 * All physical and numeric tuning constants for Green Valley Pond activities.
 * (Timings, angles, distances, ripple pool capacities, and analytic trajectory math).
 * Content strings and fish species are imported exclusively from lib/content.
 */

export const POND_CONFIG = {
  // Center of the pond in Green Valley world coordinates
  center: [-18.0, -0.05, -12.0] as [number, number, number],
  waterRadius: 14.8,
  waterY: -0.05,
} as const;

export const FISHING_CONFIG = {
  // Activity zone bounds (pier area)
  // Starts with E inside zone (radius 3.2m from center [-5.8, 0.22, -8.25])
  // Automatically ENDS when player is > 1.5m outside it (dist > 3.2 + 1.5 = 4.7m)
  zoneCenter: [-5.8, 0.22, -8.25] as [number, number, number],
  zoneRadius: 3.2,
  exitBuffer: 1.5, // 1.5m buffer outside zone before automatic end

  // Shore dock pier stand position and player interaction radius
  spotPos: [-7.8, 0.25, -8.5] as [number, number, number],
  dockStart: [-3.8, 0.22, -8.0] as [number, number, number],
  dockEnd: [-7.8, 0.22, -8.5] as [number, number, number],
  spotFacing: -1.88, // Facing West into the pond center
  interactionRadius: 2.8,

  // Bait bucket position next to player on the dock
  bucketPos: [-7.2, 0.25, -9.2] as [number, number, number],

  // Rod dimensions and held offsets
  rodLength: 2.4,
  rodGripOffset: [0.28, 0.82, 0.38] as [number, number, number], // In front of character in hand

  // Activity timings
  biteWaitMinSec: 2.0,
  biteWaitMaxSec: 6.0,
  biteWindowSec: 1.8, // Generous bite window to press [E]
  castArcDurationSec: 0.9,
  reelLiftDurationSec: 1.2, // ~1.2s reeling lift
  catchArcDurationSec: 0.85,
  watchdogTimeoutSec: 4.0, // Recovers stuck state after 4s

  // Bobber cast distance onto water
  bobberCastDistance: 6.8, // meters in front of player
  bobberDipDepth: 0.28,   // dip under water on bite
} as const;

export const STONE_SKIPPING_CONFIG = {
  // Activity zone bounds (stone pile area)
  // Starts with E inside zone (radius 2.8m from center [-4.2, 0.25, -15.0])
  // Automatically ENDS when player is > 1.5m outside it (dist > 2.8 + 1.5 = 4.3m)
  zoneCenter: [-4.2, 0.25, -15.0] as [number, number, number],
  zoneRadius: 2.8,
  exitBuffer: 1.5, // 1.5m buffer outside zone before automatic end

  // Shore pebble pile position and interaction radius
  spotPos: [-4.2, 0.25, -15.0] as [number, number, number],
  spotFacing: -1.8, // Facing West across the pond expanse
  interactionRadius: 2.8,

  // Pebble pile visuals
  stonePileCount: 7,

  // Throw mechanics (automatic on E, no charge/hold)
  throwCooldownSec: 0.6,
  minSkips: 1,
  maxSkips: 5,
  maxBoundaryRadius: 14.2, // Clamped strictly inside pond boundary of 14.8m

  // Recovery watchdog
  watchdogTimeoutSec: 4.0,

  // Local storage key for session / persistent best
  storageKey: "green_valley_stone_best",
} as const;

export const RIPPLE_POOL_CONFIG = {
  maxRipples: 32, // Fixed pool size (zero per-throw allocation)
  durationSec: 1.6,
  maxRadius: 1.35,
  expansionSpeed: 0.85,
} as const;

export interface AutomaticSkipBounce {
  xDist: number;      // Cumulative distance along throw vector in meters
  travelTime: number; // Flight duration of this hop in seconds
  arcHeight: number;  // Peak hop height in meters
  worldX: number;
  worldZ: number;
}

export interface AutomaticStoneSkipResult {
  skipCount: number;
  totalDistance: number;
  throwAngleRad: number;
  bounces: AutomaticSkipBounce[];
}

/**
 * Pure analytic calculation of automatic stone throw:
 * Direction toward pond center (-18.0, -12.0) with random +-25 degree offset.
 * Computes exact distance to pond boundary circle (R = 14.2m).
 * Random 1-5 skips with geometrically decaying spacing, scaled so all skips
 * strictly land inside the pond boundary polygon/circle.
 */
export function computeAutomaticStoneSkip(
  originPos: [number, number, number] = STONE_SKIPPING_CONFIG.spotPos
): AutomaticStoneSkipResult {
  const Cx = POND_CONFIG.center[0];
  const Cz = POND_CONFIG.center[2];
  const R = STONE_SKIPPING_CONFIG.maxBoundaryRadius;

  const Px = originPos[0];
  const Pz = originPos[2];

  // Base direction toward pond center
  const baseAngle = Math.atan2(Cz - Pz, Cx - Px);
  // Random offset in +-25 degrees (+-0.4363 radians)
  const offsetDeg = (Math.random() - 0.5) * 50.0;
  const throwAngleRad = baseAngle + (offsetDeg * Math.PI) / 180.0;

  const dx = Math.cos(throwAngleRad);
  const dz = Math.sin(throwAngleRad);

  // Ray intersection with pond boundary circle || P + t*d - C || = R
  const vx = Px - Cx;
  const vz = Pz - Cz;
  const b = 2 * (vx * dx + vz * dz);
  const c = vx * vx + vz * vz - R * R;
  const disc = Math.max(0, b * b - 4 * c);
  const tExit = (-b + Math.sqrt(disc)) / 2;

  // Maximum safe throw distance: leave at least 1.8m safety margin inside shore
  const maxSafeDist = Math.max(5.0, tExit - 1.8);

  // Random 1 to 5 skips
  let count = Math.floor(Math.random() * 5) + 1;

  // Base target distance depending on skip count
  const baseTarget = (3.6 + count * 3.2) * (0.92 + Math.random() * 0.16);
  const D_target = Math.min(baseTarget, maxSafeDist);

  // Reduce count if distance would crunch hops too tightly
  while (count > 1 && D_target / count < 2.0) {
    count--;
  }

  // Geometric hop decay factor
  const r = 0.76;
  let sumR = 0;
  for (let k = 0; k < count; k++) {
    sumR += Math.pow(r, k);
  }
  const L1 = D_target / sumR;

  const bounces: AutomaticSkipBounce[] = [];
  let currentDist = 0;

  for (let k = 0; k < count; k++) {
    const hopLen = L1 * Math.pow(r, k);
    currentDist += hopLen;
    const wx = Px + currentDist * dx;
    const wz = Pz + currentDist * dz;
    const travelTime = Math.max(0.28, 0.42 * Math.pow(0.85, k));
    const arcHeight = Math.max(0.08, 0.4 * Math.pow(0.68, k));

    bounces.push({
      xDist: currentDist,
      travelTime,
      arcHeight,
      worldX: wx,
      worldZ: wz,
    });
  }

  return {
    skipCount: count,
    totalDistance: currentDist,
    throwAngleRad,
    bounces,
  };
}

// Retain legacy interfaces/functions for backward compatibility
export type SkipBounce = AutomaticSkipBounce;
export type StoneSkipResult = AutomaticStoneSkipResult;
export function computeStoneSkips(): AutomaticStoneSkipResult {
  return computeAutomaticStoneSkip();
}
