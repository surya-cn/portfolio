export type PortalState = "OFF" | "BOOTING" | "ONLINE" | "SHUTTING_DOWN";

export interface PortalFramingDef {
  targetPortalId: string;
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
}

/**
 * Camera framing positions for each active-capable portal in each district.
 * Placed ~5.8m in front of the 3.0m x 4.2m arch opening, looking at arch center.
 */
export const PORTAL_FRAMING_CONFIG: Record<string, Record<string, PortalFramingDef>> = {
  city: {
    // Arcade Portal in Portal Plaza at [-4.97, 0, -68.01], rotationY = -2.7489
    // Face normal: [0.3823, 0, 0.9240]
    arcade: {
      targetPortalId: "arcade",
      cameraPos: [-2.75, 2.4, -62.65],
      lookAt: [-4.97, 2.1, -68.01],
    },
  },
  arcade: {
    // Return Portal to City at [0, 0, 32.0], rotationY = Math.PI
    // Face normal: [0, 0, -1]
    city: {
      targetPortalId: "city",
      cameraPos: [0, 2.4, 26.2],
      lookAt: [0, 2.1, 32.0],
    },
  },
};

/**
 * Returns the world coordinate of a portal for distance calculations.
 */
export function getPortalWorldPosition(districtId: string, portalId: string): [number, number, number] {
  if (districtId === "city") {
    if (portalId === "arcade") return [-4.97, 0, -68.01];
    if (portalId === "valley") return [12.01, 0, -60.97];
    if (portalId === "skills") return [-12.01, 0, -60.97];
    if (portalId === "contact") return [4.97, 0, -68.01];
  } else if (districtId === "arcade") {
    if (portalId === "city") return [0, 0, 32.0];
  }
  return [0, 0, 0];
}
