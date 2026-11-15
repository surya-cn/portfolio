/**
 * components/world/aquariumConfig.ts
 *
 * Physical and numeric tuning constants for the Green Valley Curved Zen Aquarium Gallery.
 * Single source of truth for the 3-stepped-tier amphitheatrical curved layout.
 * All species data and labels are imported exclusively from lib/content.
 */

export const FISH_SPEED_SCALE = 0.55;

export const AQUARIUM_CONFIG = {
  // Viewing spot / arc center in Green Valley coordinates (flat meadow plateau)
  viewingSpot: [20.0, 0.256, 11.5] as [number, number, number],
  origin: [20.0, 0.256, 11.5] as [number, number, number],

  // Curved stepped-tier layout parameters
  maxTiers: 3,
  defaultTanksCount: 18,
  tierRise: 0.88,         // Vertical rise per tier (about 0.9m)
  tierSetback: 0.52,      // Radial setback per tier (about 0.5m)
  plinthHeight: 0.28,     // Base plinth height off ground
  baseArcRadius: 5.4,     // Arc radius for Tier 0 (lowest front tier)
  maxArcAngle: (108 * Math.PI) / 180, // Clamped total arc angle (~1.885 rad, within +-60 deg)

  // Tank internal & external dimensions
  tankWidth: 1.20,        // Width along arc tangent
  tankDepth: 0.60,        // Radial depth
  tankHeight: 0.65,       // Vertical height
  tankGap: 0.22,          // Minimum gap between adjacent tanks on Tier 0
  glassThickness: 0.015,  // Glass panel thickness

  // Substrate & water inside tank
  substrateHeight: 0.06,
  waterSurfaceY: 0.26,    // Relative to tank center
  substrateY: -0.26,      // Relative to tank center

  // Nameplate dimensions
  plateWidth: 0.72,
  plateHeight: 0.18,
  plateLipOffset: 0.02,

  // Viewing spot floor ring
  viewingRingRadius: 1.2,
  viewingRingWidth: 0.06,

  // Targeting & Distance limits
  aimMaxDistance: 4.0,    // Target selection within 4m of player
  cullingDistance: 25.0,  // Distance culling: simulate & render within 25m

  // Feeding mechanics
  pelletsPerFeedMin: 5,
  pelletsPerFeedMax: 8,
  pelletSinkSpeed: 0.15,  // Slow downward sink rate (~0.15 m/s)
  feedCooldownSec: 1.5,   // Cooldown per tank
  maxPelletsPerTank: 12,  // Cap per tank
  pelletDissolveSec: 15.0,// Dissolve after 15s if uneaten

  // Single config scaling constant for aquarium fish dynamics
  // Reduces wander speed by 45%, feeding seek speed by 30%, and scales tail-wave frequency
  FISH_SPEED_SCALE: 0.55,

  // Fish swimming speeds & physics limits
  swimSpeedBase: 0.42 * 0.55, // 0.231 m/s (45% reduction from 0.42 m/s)
  swimSpeedSeek: 0.85 * (1.0 - (1.0 - 0.55) * (0.30 / 0.45)), // 0.595 m/s (30% reduction from 0.85 m/s)
  tailWaveFreq: 6.8 * 0.55,   // 3.74 rad/s (scaled to match swimming cadence)
  eatRadius: 0.09,        // Contact distance for consuming pellet
  seekRadius: 0.75,       // Distance at which fish notices pellet

  // Instanced pool capacities
  maxTotalFish: 256,
  maxTotalPlants: 300,
  maxTotalPellets: 160,
};
