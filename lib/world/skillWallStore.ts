"use client";

import { useSyncExternalStore } from "react";
import { interactionManager } from "./interactionManager";

export interface SkillWallState {
  isOpen: boolean;
  selectedTileIndex: number;
  triggerSource: "wall" | "bench" | null;
  activeDomainId: string | null;
}

const DEFAULT_STATE: SkillWallState = {
  isOpen: false,
  selectedTileIndex: 0,
  triggerSource: null,
  activeDomainId: null,
};

let currentState: SkillWallState = { ...DEFAULT_STATE };
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((l) => l());
}

export const skillWallStore = {
  getState(): SkillWallState {
    return currentState;
  },

  openWall(initialTileIndex = 0, domainId: string | null = null, triggerSource: "wall" | "bench" = "wall") {
    interactionManager.setPanelOpen(true);
    currentState = {
      isOpen: true,
      selectedTileIndex: Math.max(0, initialTileIndex),
      triggerSource,
      activeDomainId: domainId,
    };
    notify();
  },

  closeWall() {
    if (currentState.isOpen) {
      interactionManager.setPanelOpen(false);
      currentState = {
        ...DEFAULT_STATE,
      };
      notify();
    }
  },

  setSelectedTileIndex(index: number, domainId: string | null = null) {
    if (currentState.selectedTileIndex !== index || currentState.activeDomainId !== domainId) {
      currentState = {
        ...currentState,
        selectedTileIndex: Math.max(0, index),
        activeDomainId: domainId || currentState.activeDomainId,
      };
      notify();
    }
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};

if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
  (window as unknown as { __skillWallStore?: typeof skillWallStore }).__skillWallStore = skillWallStore;
}

export function useSkillWall(): SkillWallState {
  return useSyncExternalStore(
    skillWallStore.subscribe,
    skillWallStore.getState,
    () => DEFAULT_STATE
  );
}
