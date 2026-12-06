"use client";

import { useSyncExternalStore } from "react";

export type InputMode = "LOOK" | "FREE";

export interface InputLockState {
  isLocked: boolean;
  reason: string | null;
  previousMode: InputMode;
  lockedAt: number;
}

const DEFAULT_STATE: InputLockState = {
  isLocked: false,
  reason: null,
  previousMode: "FREE",
  lockedAt: 0,
};

let currentState: InputLockState = { ...DEFAULT_STATE };
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

export const inputLockStore = {
  getState(): InputLockState {
    return currentState;
  },

  isLocked(): boolean {
    return currentState.isLocked;
  },

  lock(reason: string, previousMode: InputMode = "FREE") {
    currentState = {
      isLocked: true,
      reason,
      previousMode,
      lockedAt: Date.now(),
    };
    notify();
  },

  unlock(): InputMode {
    if (!currentState.isLocked) return currentState.previousMode;
    const prevMode = currentState.previousMode;
    currentState = {
      isLocked: false,
      reason: null,
      previousMode: "FREE",
      lockedAt: 0,
    };
    notify();
    return prevMode;
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

export function useInputLock(): InputLockState {
  return useSyncExternalStore(
    inputLockStore.subscribe,
    inputLockStore.getState,
    inputLockStore.getState
  );
}

if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
  (window as unknown as { __inputLockStore?: typeof inputLockStore }).__inputLockStore = inputLockStore;
}
