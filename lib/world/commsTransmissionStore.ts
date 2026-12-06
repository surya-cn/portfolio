"use client";

import { useSyncExternalStore } from "react";
import {
  COMMS_CINEMATIC_TIMELINE,
  COMMS_CINEMATIC_CAMERA,
  COMMS_CINEMATIC_SPECS,
} from "./commsTransmissionConfig";
import { inputLockStore, InputMode } from "./inputLockStore";

export type CommsCinematicPhase =
  | "IDLE"
  | "PAN"
  | "CHARGE"
  | "DISCHARGE"
  | "BEAM_RISE"
  | "HOLD"
  | "FADEOUT"
  | "RETURN"
  | "COMPLETE";

export interface CommsTransmissionState {
  isActive: boolean;
  phase: CommsCinematicPhase;
  elapsed: number;
  totalDuration: number;
  progress: number;
  energy: number; // 0 to 1 for arcs frequency, brightness, and tower emissives
  beamHeight: number; // 0 to 165m
  beamOpacity: number; // 0 to 1
  flashIntensity: number; // 0 to 1
  cameraPos: [number, number, number] | null;
  cameraLookAt: [number, number, number] | null;
  isReducedMotion: boolean;
  phaseTimestamps: Record<string, number>;
}

const DEFAULT_STATE: CommsTransmissionState = {
  isActive: false,
  phase: "IDLE",
  elapsed: 0,
  totalDuration: COMMS_CINEMATIC_TIMELINE.TOTAL_DURATION,
  progress: 0,
  energy: 0,
  beamHeight: 0,
  beamOpacity: 0,
  flashIntensity: 0,
  cameraPos: null,
  cameraLookAt: null,
  isReducedMotion: false,
  phaseTimestamps: {},
};

let state: CommsTransmissionState = { ...DEFAULT_STATE };
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

// Ease helpers
function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

function lerpVec3(
  a: [number, number, number],
  b: [number, number, number],
  t: number
): [number, number, number] {
  return [
    a[0] + (b[0] - a[0]) * t,
    a[1] + (b[1] - a[1]) * t,
    a[2] + (b[2] - a[2]) * t,
  ];
}

// Internal variables for camera interpolation and timers
let initialCamPos: [number, number, number] | null = null;
let initialLookAt: [number, number, number] | null = null;
let hardTimeoutId: NodeJS.Timeout | null = null;
let tabHiddenTime: number | null = null;
let visibilityListenerAttached = false;

function handleVisibilityChange() {
  if (typeof document === "undefined") return;
  if (!state.isActive) return;

  if (document.visibilityState === "hidden") {
    tabHiddenTime = Date.now();
  } else if (document.visibilityState === "visible" && tabHiddenTime !== null) {
    const hiddenDuration = Date.now() - tabHiddenTime;
    tabHiddenTime = null;
    if (hiddenDuration > COMMS_CINEMATIC_TIMELINE.TAB_HIDDEN_TIMEOUT_MS) {
      console.warn(
        `[CommsCinematic] Tab was hidden for ${(hiddenDuration / 1000).toFixed(1)}s > 5s. Fast-forwarding to complete.`
      );
      commsTransmissionStore.completeCinematic();
    }
  }
}

export const commsTransmissionStore = {
  getState(): CommsTransmissionState {
    return state;
  },

  startCinematic(options?: {
    currentCamPos?: [number, number, number];
    currentLookAt?: [number, number, number];
    previousMode?: InputMode;
  }) {
    // Invariant: sequence cannot start twice at once
    if (state.isActive) {
      console.warn("[CommsCinematic] Sequence is already running.");
      return;
    }

    const checkReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Lock input globally via inputLockStore
    inputLockStore.lock("comms-transmission", options?.previousMode || "FREE");

    initialCamPos = options?.currentCamPos || [0, 2.5, 4];
    initialLookAt = options?.currentLookAt || [0, 1.8, -4];

    const now = Date.now();
    state = {
      ...DEFAULT_STATE,
      isActive: true,
      phase: checkReduced ? "HOLD" : "PAN",
      totalDuration: checkReduced
        ? COMMS_CINEMATIC_TIMELINE.REDUCED_MOTION_DURATION
        : COMMS_CINEMATIC_TIMELINE.TOTAL_DURATION,
      isReducedMotion: checkReduced,
      phaseTimestamps: { START: now, [checkReduced ? "HOLD" : "PAN"]: now },
      cameraPos: initialCamPos,
      cameraLookAt: initialLookAt,
    };
    notify();

    // Attach tab visibility listener
    if (typeof document !== "undefined" && !visibilityListenerAttached) {
      document.addEventListener("visibilitychange", handleVisibilityChange);
      visibilityListenerAttached = true;
    }

    // Set 20s hard timeout failsafe
    if (hardTimeoutId) clearTimeout(hardTimeoutId);
    hardTimeoutId = setTimeout(() => {
      if (state.isActive) {
        console.warn("[CommsCinematic] 20s hard timeout reached. Force-completing sequence.");
        commsTransmissionStore.completeCinematic();
      }
    }, COMMS_CINEMATIC_TIMELINE.HARD_TIMEOUT_SEC * 1000);
  },

  update(rawDelta: number) {
    if (!state.isActive) return;

    // dt is clamped to prevent large delta jumps (e.g. background tab or frame hitch)
    const dt = Math.min(0.05, Math.max(0.001, rawDelta));
    const newElapsed = state.elapsed + dt;
    const progress = Math.min(1.0, newElapsed / state.totalDuration);

    if (state.isReducedMotion) {
      // Reduced motion: short 2s glow + beam fade
      const fadeProgress = Math.min(1.0, newElapsed / 2.0);
      state = {
        ...state,
        elapsed: newElapsed,
        progress,
        phase: "HOLD",
        energy: Math.sin(fadeProgress * Math.PI),
        beamHeight: COMMS_CINEMATIC_SPECS.BEAM_HEIGHT,
        beamOpacity: Math.sin(fadeProgress * Math.PI) * 0.8,
        flashIntensity: 0,
      };
      if (newElapsed >= 2.0) {
        this.completeCinematic();
      }
      return;
    }

    // Standard 11.55s timeline
    const T = COMMS_CINEMATIC_TIMELINE;
    let nextPhase: CommsCinematicPhase = state.phase;
    let energy = 0;
    let beamHeight = 0;
    let beamOpacity = 0;
    let flashIntensity = 0;
    let camPos = state.cameraPos;
    let camLookAt = state.cameraLookAt;

    if (newElapsed < T.PAN_END) {
      // 0.0 - 1.6s: Camera Pan to Tower Vantage
      nextPhase = "PAN";
      const t = easeInOutCubic(newElapsed / T.PAN_END);
      if (initialCamPos && initialLookAt) {
        camPos = lerpVec3(initialCamPos, COMMS_CINEMATIC_CAMERA.VANTAGE_POS, t);
        camLookAt = lerpVec3(initialLookAt, COMMS_CINEMATIC_CAMERA.VANTAGE_LOOKAT, t);
      }
    } else if (newElapsed < T.CHARGE_END) {
      // 1.6 - 5.1s: CHARGE (Tesla coil arcs build up, energy 0 -> 1)
      nextPhase = "CHARGE";
      camPos = COMMS_CINEMATIC_CAMERA.VANTAGE_POS;
      camLookAt = COMMS_CINEMATIC_CAMERA.VANTAGE_LOOKAT;
      const chargeT = (newElapsed - T.CHARGE_START) / (T.CHARGE_END - T.CHARGE_START);
      energy = Math.min(1.0, Math.max(0.0, chargeT));
    } else if (newElapsed < T.DISCHARGE_END) {
      // 5.1 - 5.35s: DISCHARGE (Peak flash at tower top)
      nextPhase = "DISCHARGE";
      camPos = COMMS_CINEMATIC_CAMERA.VANTAGE_POS;
      camLookAt = COMMS_CINEMATIC_CAMERA.VANTAGE_LOOKAT;
      energy = 1.0;
      const flashT = (newElapsed - T.DISCHARGE_START) / (T.DISCHARGE_END - T.DISCHARGE_START);
      flashIntensity = Math.sin(flashT * Math.PI);
    } else if (newElapsed < T.BEAM_RISE_END) {
      // 5.35 - 6.15s: BEAM RISE (Shoots 165m into sky)
      nextPhase = "BEAM_RISE";
      camPos = COMMS_CINEMATIC_CAMERA.VANTAGE_POS;
      camLookAt = COMMS_CINEMATIC_CAMERA.VANTAGE_LOOKAT;
      energy = 1.0;
      const riseT = (newElapsed - T.BEAM_RISE_START) / (T.BEAM_RISE_END - T.BEAM_RISE_START);
      beamHeight = COMMS_CINEMATIC_SPECS.BEAM_HEIGHT * easeInOutCubic(riseT);
      beamOpacity = Math.min(1.0, riseT * 1.5);
    } else if (newElapsed < T.HOLD_END) {
      // 6.15 - 8.65s: HOLD (Camera tilts gently up to follow beam)
      nextPhase = "HOLD";
      energy = 0.85 + Math.sin(newElapsed * 8) * 0.15; // Pulsing energy
      beamHeight = COMMS_CINEMATIC_SPECS.BEAM_HEIGHT;
      beamOpacity = 1.0;
      const tiltT = easeInOutCubic((newElapsed - T.HOLD_START) / (T.HOLD_END - T.HOLD_START));
      camPos = COMMS_CINEMATIC_CAMERA.VANTAGE_POS;
      camLookAt = lerpVec3(
        COMMS_CINEMATIC_CAMERA.VANTAGE_LOOKAT,
        COMMS_CINEMATIC_CAMERA.TILT_UP_LOOKAT,
        tiltT
      );
    } else if (newElapsed < T.FADEOUT_END) {
      // 8.65 - 10.15s: FADEOUT (Beam fades, arcs stop)
      nextPhase = "FADEOUT";
      const fadeT = (newElapsed - T.FADEOUT_START) / (T.FADEOUT_END - T.FADEOUT_START);
      beamHeight = COMMS_CINEMATIC_SPECS.BEAM_HEIGHT;
      beamOpacity = Math.max(0.0, 1.0 - fadeT);
      energy = Math.max(0.0, 1.0 - fadeT * 1.5);
      camPos = COMMS_CINEMATIC_CAMERA.VANTAGE_POS;
      camLookAt = COMMS_CINEMATIC_CAMERA.TILT_UP_LOOKAT;
    } else if (newElapsed < T.TOTAL_DURATION) {
      // 10.15 - 11.55s: RETURN (Camera eases back to follow camera behind player)
      nextPhase = "RETURN";
      const returnT = easeInOutCubic(
        (newElapsed - T.RETURN_START) / (T.TOTAL_DURATION - T.RETURN_START)
      );
      if (initialCamPos && initialLookAt) {
        camPos = lerpVec3(COMMS_CINEMATIC_CAMERA.VANTAGE_POS, initialCamPos, returnT);
        camLookAt = lerpVec3(COMMS_CINEMATIC_CAMERA.TILT_UP_LOOKAT, initialLookAt, returnT);
      }
      energy = 0;
      beamHeight = 0;
      beamOpacity = 0;
    } else {
      // Sequence completed!
      this.completeCinematic();
      return;
    }

    // Record phase entry timestamp
    if (nextPhase !== state.phase) {
      state.phaseTimestamps[nextPhase] = Date.now();
    }

    state = {
      ...state,
      elapsed: newElapsed,
      progress,
      phase: nextPhase,
      energy,
      beamHeight,
      beamOpacity,
      flashIntensity,
      cameraPos: camPos,
      cameraLookAt: camLookAt,
    };
  },

  completeCinematic() {
    try {
      if (hardTimeoutId) {
        clearTimeout(hardTimeoutId);
        hardTimeoutId = null;
      }
      state.phaseTimestamps["COMPLETE"] = Date.now();
    } finally {
      // Always unlock in a finally path!
      state = {
        ...DEFAULT_STATE,
        isActive: false,
        phase: "COMPLETE",
        progress: 1.0,
      };
      notify();
      inputLockStore.unlock();
    }
  },

  abortCinematic() {
    this.completeCinematic();
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useCommsTransmission(): CommsTransmissionState {
  return useSyncExternalStore(
    commsTransmissionStore.subscribe,
    commsTransmissionStore.getState,
    commsTransmissionStore.getState
  );
}

if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
  (window as unknown as { __commsTransmissionStore?: typeof commsTransmissionStore }).__commsTransmissionStore =
    commsTransmissionStore;
}
