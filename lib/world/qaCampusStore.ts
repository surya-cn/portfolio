import { useSyncExternalStore } from "react";

export interface QaCampusState {
  isInspectMode: boolean;
  activeStationId: string | null;
  selectedSkillIndex: number;
  hoveredSkillIndex: number | null;
}

const DEFAULT_STATE: QaCampusState = {
  isInspectMode: false,
  activeStationId: null,
  selectedSkillIndex: 0,
  hoveredSkillIndex: null,
};

let currentState: QaCampusState = { ...DEFAULT_STATE };
const listeners = new Set<() => void>();

function notify() {
  listeners.forEach((listener) => listener());
}

export const qaCampusStore = {
  getState(): QaCampusState {
    return currentState;
  },

  enterInspect(stationId: string, initialSkillIndex = 0) {
    currentState = {
      ...currentState,
      isInspectMode: true,
      activeStationId: stationId,
      selectedSkillIndex: Math.max(0, initialSkillIndex),
      hoveredSkillIndex: null,
    };
    notify();
  },

  exitInspect() {
    currentState = {
      ...currentState,
      isInspectMode: false,
      activeStationId: null,
      selectedSkillIndex: 0,
      hoveredSkillIndex: null,
    };
    notify();
  },

  setSelectedSkillIndex(index: number) {
    if (currentState.selectedSkillIndex !== index) {
      currentState = {
        ...currentState,
        selectedSkillIndex: Math.max(0, index),
      };
      notify();
    }
  },

  setHoveredSkillIndex(index: number | null) {
    if (currentState.hoveredSkillIndex !== index) {
      currentState = {
        ...currentState,
        hoveredSkillIndex: index,
      };
      notify();
    }
  },

  stepSkill(direction: 1 | -1, totalSkills: number) {
    if (totalSkills <= 0) return;
    const nextIdx = (currentState.selectedSkillIndex + direction + totalSkills) % totalSkills;
    this.setSelectedSkillIndex(nextIdx);
  },

  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },
};

if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
  (window as unknown as { __qaCampusStore?: typeof qaCampusStore }).__qaCampusStore = qaCampusStore;
}

export function useQaCampus(): QaCampusState {
  return useSyncExternalStore(
    qaCampusStore.subscribe,
    qaCampusStore.getState,
    () => DEFAULT_STATE
  );
}
