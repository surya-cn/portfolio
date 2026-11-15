/**
 * components/world/petMeadowConfig.ts
 *
 * Physical coordinates, wander bounds, avoidance radii, and animation timings
 * for the Green Valley Pet Meadow.
 * All pet breeds, palettes, and names import strictly from lib/content.
 */

export const PET_MEADOW_CONFIG = {
  // Meadow center in Green Valley coordinates
  meadowCenter: [4.0, 0.45, 20.0] as [number, number, number],
  wanderRadius: 11.5,

  // Water / Terrain boundary avoidance
  pondCenter: [-18.0, -12.0] as [number, number],
  pondMinDistance: 17.5,

  // Distance culling limit: freeze simulation when player is > 40m away
  cullingDistance: 40.0,

  // Movement speeds
  dogWalkSpeed: 1.15,
  catWalkSpeed: 0.92,
  runSpeedMultiplier: 1.4,

  // Player proximity triggers
  dogApproachDistance: 6.2,  // Dog notices and trots towards player
  dogStopDistance: 1.75,     // Dog stops and sits in front of player
  catNoticeDistance: 4.8,    // Cat notices player and stops at a distance
  catComfortDistance: 2.6,   // Cat keeps polite buffer

  // Petting interaction
  pettingRangeDog: 2.4,
  pettingRangeCat: 2.8,
  petCooldownSec: 1.0,
  headNudgeDurationSec: 1.4,

  // Particle pool tuning (hearts & sparkles)
  maxParticles: 48,
  particleLifetimeSec: 1.6,
  particleRiseSpeed: 0.95,
} as const;
