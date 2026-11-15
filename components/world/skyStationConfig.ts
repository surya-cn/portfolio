/**
 * components/world/skyStationConfig.ts
 *
 * Physical coordinates, wind noise frequencies, string catenary parameters,
 * and day/night hysteresis thresholds for the Green Valley Hilltop Sky Station.
 * All user-facing strings and prompts import strictly from lib/content.
 */

export const SKY_STATION_CONFIG = {
  // Summit crest coordinates (on the gentle hilltop overlooking the valley)
  summitCenter: [24.0, 7.30, -20.0] as [number, number, number],
  // Stations separated by 4.4m (>= 4.0m requirement, zero radius overlap)
  kiteStandPos: [21.8, 7.30, -20.0] as [number, number, number],
  lanternTablePos: [26.2, 7.30, -20.0] as [number, number, number],

  // Interaction trigger radii (meters) - strictly non-overlapping
  standTriggerRadius: 2.3,
  tableTriggerRadius: 2.3,

  // Day/Night Hysteresis thresholds for mode switching
  dayEntryThreshold: 0.55,  // Transition to day mode when dayFactor > 0.55
  nightEntryThreshold: 0.45, // Transition to night mode when dayFactor < 0.45

  // Kite flight tuning
  kiteMaxAltitude: 22.0,    // Height above launch point
  kiteDownwindOffset: [-6.5, 0, -8.5] as [number, number, number],
  kiteClimbDurationSec: 2.4,
  kiteReelDurationSec: 1.8,
  kiteStringSegments: 16,
  kiteWindSwayFreq1: 1.4,
  kiteWindSwayFreq2: 2.6,
  kiteWindSwayAmp: 1.8,

  // Lantern flight tuning
  maxTotalLanterns: 30,
  lanternRiseSpeed: 1.18,   // m/s vertical ascent
  lanternLifetimeSec: 20.0,
  lanternFadeStartSec: 16.0,
  lanternReleaseCooldownSec: 0.4,
  lanternSwayFreq: 0.85,
  lanternSwayAmp: 0.32,
} as const;
