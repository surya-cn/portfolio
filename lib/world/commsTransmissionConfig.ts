/**
 * lib/world/commsTransmissionConfig.ts
 *
 * CANONICAL CONFIGURATION FOR COMMS TOWER POST-SEND CINEMATIC
 *
 * All timeline values, vantage camera coordinates, rendering specs,
 * color palettes, and fail-safe timeouts are defined here in one place.
 */

export const COMMS_CINEMATIC_TIMELINE = {
  // Phase start and end times in seconds (Total duration: 11.55s)
  PAN_START: 0.0,
  PAN_END: 1.6, // 0.0 - 1.6s: Camera ease to vantage framing the whole Transmission Spire
  CHARGE_START: 1.6,
  CHARGE_END: 5.1, // 1.6 - 5.1s: Electric arcs crawl up lattice, jump electrodes, energy ramps 0->1
  DISCHARGE_START: 5.1,
  DISCHARGE_END: 5.35, // 5.1 - 5.35s: Bright discharge flash at top beacon
  BEAM_RISE_START: 5.35,
  BEAM_RISE_END: 6.15, // 5.35 - 6.15s: Vertical beam shoots 160m+ into the sky
  HOLD_START: 6.15,
  HOLD_END: 8.65, // 6.15 - 8.65s: Camera tilts gently up to follow the pulsing beam
  FADEOUT_START: 8.65,
  FADEOUT_END: 10.15, // 8.65 - 10.15s: Beam and glow fade out, arcs stop
  RETURN_START: 10.15,
  TOTAL_DURATION: 11.55, // 10.15 - 11.55s: Camera eases smoothly back to player follow camera

  // Fail-Safe Timeouts
  HARD_TIMEOUT_SEC: 20.0, // Hard watchdog timeout force-completing sequence and unlocking
  TAB_HIDDEN_TIMEOUT_MS: 5000, // If tab hidden > 5s, fast-forward to completion

  // Reduced Motion
  REDUCED_MOTION_DURATION: 2.0, // Short glow + beam fade without camera pan or arcs
};

export const COMMS_CINEMATIC_CAMERA = {
  // Tower anchor is at [0, 0, -10] with total height 41m (y: 0 to 41)
  // Optimal vantage framing entire tower base to top with clear line of sight
  VANTAGE_POS: [5.5, 4.2, 22.0] as [number, number, number],
  VANTAGE_LOOKAT: [0, 18.0, -10.0] as [number, number, number],

  // Camera lookAt during HOLD phase (gentle tilt up to frame beam rising into space)
  TILT_UP_LOOKAT: [0, 52.0, -10.0] as [number, number, number],
};

export const COMMS_CINEMATIC_COLORS = {
  // Day Lighting Colors (dayFactor >= 0.5)
  DAY: {
    coreColor: "#ffffff",
    glowColor: "#00f0ff",
    arcColor: "#a5f3fc",
    particleColor: "#38bdf8",
    ringColor: "#00f0ff",
    flashColor: "#ffffff",
    intensityMultiplier: 1.45,
  },
  // Night Lighting Colors (dayFactor < 0.5)
  NIGHT: {
    coreColor: "#e0f2fe",
    glowColor: "#ec4899",
    arcColor: "#38bdf8",
    particleColor: "#ec4899",
    ringColor: "#f472b6",
    flashColor: "#38bdf8",
    intensityMultiplier: 1.15,
  },
};

export const COMMS_CINEMATIC_SPECS = {
  // Tower geometry references in CommsTowerDistrict
  TOWER_POS: [0, 0, -10] as [number, number, number],
  TOWER_BASE_Y: 0.2,
  TOWER_RINGS_Y: [7.0, 14.0, 21.0, 26.0],
  TOWER_MAST_TOP_Y: 38.0,
  TOWER_BEACON_Y: 38.2,
  TOWER_TIP_Y: 39.5,

  // Beam dimensions (>= 150m, penetrates high into sky dome)
  BEAM_HEIGHT: 165.0,
  BEAM_CORE_RADIUS: 0.38,
  BEAM_GLOW_RADIUS: 1.25,

  // Arcs pool and jitter
  ARC_RIBBON_COUNT: 16,
  ARC_SEGMENTS: 8,
  ARC_UPDATE_FPS: 24, // 20-30Hz CPU update rate

  // Rings and particles
  RING_COUNT: 8,
  PARTICLE_COUNT: 140,

  // Budget
  MAX_DRAW_CALLS: 5,
};
