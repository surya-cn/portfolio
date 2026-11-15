import { DISTRICT_REGISTRY } from "@/lib/world/districts";

export type PortalState =
  | "OFFLINE"
  | "RISING"
  | "ONLINE"
  | "SINKING"
  // Backwards compatibility aliases
  | "OFF"
  | "BOOTING"
  | "SHUTTING_DOWN";

export interface PortalFramingDef {
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
}

/**
 * Camera framing positions for the SINGLE portal in each district.
 * Positions camera squarely ~5.8m in front of the 3.0m x 4.2m arch opening, looking at arch center.
 */
export const PORTAL_FRAMING_CONFIG: Record<string, PortalFramingDef> = {
  city: {
    cameraPos: [0, 2.4, -62.2],
    lookAt: [0, 2.1, -68.0],
  },
  arcade: {
    cameraPos: [0, 2.4, 25.2],
    lookAt: [0, 2.1, 31.0],
  },
  skills: {
    cameraPos: [0, 2.4, 20.2],
    lookAt: [0, 2.1, 26.0],
  },
  contact: {
    cameraPos: [0, 2.4, 18.2],
    lookAt: [0, 2.1, 24.0],
  },
  "green-valley": {
    cameraPos: [0, 2.4, 36.2],
    lookAt: [0, 2.1, 42.0],
  },
  valley: {
    cameraPos: [0, 2.4, 36.2],
    lookAt: [0, 2.1, 42.0],
  },
};

/**
 * Returns the world coordinate of the single portal in the given district.
 */
export function getPortalWorldPosition(districtId: string): [number, number, number] {
  const d = DISTRICT_REGISTRY[districtId];
  return d ? d.portalPos : [0, 0, 0];
}

/**
 * Helper to normalize state string (OFF -> OFFLINE, BOOTING -> RISING, etc.)
 */
export function normalizePortalState(s: PortalState): "OFFLINE" | "RISING" | "ONLINE" | "SINKING" {
  if (s === "OFF" || s === "OFFLINE") return "OFFLINE";
  if (s === "BOOTING" || s === "RISING") return "RISING";
  if (s === "SHUTTING_DOWN" || s === "SINKING") return "SINKING";
  return "ONLINE";
}
