"use client";

import { useSyncExternalStore } from "react";

export type FishingState =
  | "STANDBY"
  | "IDLE"
  | "EQUIPPED_IDLE"
  | "CASTING"
  | "WAITING"
  | "BITE"
  | "REELING"
  | "HOLDING"
  | "FISH_ON_ROD"
  | "DEPOSITING"
  | "CAUGHT"
  | "MISSED";

export type StoneState =
  | "STANDBY"
  | "HELD_IDLE"
  | "FLYING"
  | "RESULT";

export interface PondActivityState {
  activeMode: "none" | "fishing" | "stone";
  fishingState: FishingState;
  lastCaughtFish?: { name: string; sizeCm: number } | null;
  fishingMessage?: string | null;
  stoneState: StoneState;
  lastSkipCount: number | null;
  bestSkips: number;
  stoneMessage?: string | null;
}

const DEFAULT_STATE: PondActivityState = {
  activeMode: "none",
  fishingState: "STANDBY",
  lastCaughtFish: null,
  fishingMessage: null,
  stoneState: "STANDBY",
  lastSkipCount: null,
  bestSkips: 0,
  stoneMessage: null,
};

let currentState: PondActivityState = { ...DEFAULT_STATE };
const listeners = new Set<() => void>();

export const pondActivityStore = {
  getState(): PondActivityState {
    return currentState;
  },
  setState(partial: Partial<PondActivityState>) {
    currentState = { ...currentState, ...partial };
    listeners.forEach((l) => l());
  },
  reset() {
    currentState = { ...DEFAULT_STATE };
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
  (window as unknown as { __pondActivityStore?: typeof pondActivityStore }).__pondActivityStore = pondActivityStore;
}

export function usePondActivity(): PondActivityState {
  return useSyncExternalStore(
    pondActivityStore.subscribe,
    pondActivityStore.getState,
    () => DEFAULT_STATE
  );
}
