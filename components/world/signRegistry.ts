import * as THREE from "three";
import { InteractionTarget } from "./CharacterController";

export interface SignTargetDef {
  id: string;
  name: string;
  signType: "spawn_directional" | "kiosk";
  plateCenter: [number, number, number];
  faceNormal: [number, number, number];
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  destination: string;
  distance: number | string;
  subtitle: string;
  activeDistrictId?: string;
}

/**
 * Checks if the player is within range (<= maxDist, default 3.0m) AND "roughly in front" of the sign face.
 * "roughly in front" requires dot((p - plateCenter), faceNormal) / dist > minDot (default 0.15).
 */
export function checkSignProximity(
  playerPos: THREE.Vector3,
  sign: SignTargetDef,
  maxDist: number = 3.0,
  minDot: number = 0.15
): boolean {
  const dx = playerPos.x - sign.plateCenter[0];
  const dz = playerPos.z - sign.plateCenter[2];
  const dist = Math.hypot(dx, dz);

  if (dist > maxDist) return false;

  // Dot product between horizontal displacement from sign to player and the face normal
  const dot = (dx * sign.faceNormal[0] + dz * sign.faceNormal[2]) / (dist || 1);
  return dot >= minDot;
}

/**
 * Converts a SignTargetDef to an InteractionTarget with live distance.
 */
export function toInteractionTarget(
  sign: SignTargetDef,
  liveDistance?: number | string
): InteractionTarget {
  return {
    id: sign.id,
    name: sign.destination || sign.name,
    type: sign.signType === "kiosk" ? "kiosk" : "sign",
    cameraPos: sign.cameraPos,
    lookAt: sign.lookAt,
    destination: sign.destination,
    distance: liveDistance !== undefined ? liveDistance : sign.distance,
    subtitle: sign.subtitle,
    activeDistrictId: sign.activeDistrictId,
  };
}

/**
 * Generates interactive sign and kiosk targets for the Central City Block.
 * Contains exactly:
 * 1. Single Wayfinding Sign at spawn pointing to Portal Plaza with live distance.
 * 2. Travel Map Kiosk at spawn.
 * 3. Travel Map Kiosk in Portal Plaza.
 */
export function getCitySignTargets(playerPos: THREE.Vector3): SignTargetDef[] {
  // Live distance from player to the Portal Plaza center [0, 0, -56]
  const distToPlaza = Math.round(Math.hypot(playerPos.x - 0, playerPos.z - -56));

  return [
    // 1. Single Wayfinding Sign at spawn pointing to Portal Plaza (elevated to y = 3.2m for 0 character occlusion)
    {
      id: "spawn-wayfinding-plaza",
      name: "SIGN",
      signType: "spawn_directional",
      plateCenter: [4.5, 3.2, -1.5],
      faceNormal: [0, 0, 1], // Facing South towards oncoming player from spawn
      cameraPos: [4.5, 3.2, 1.0], // Squarely 2.5m in front of sign face
      lookAt: [4.5, 3.2, -1.5],
      destination: "PORTAL PLAZA",
      distance: `${distToPlaza} M`,
      subtitle: "SECTOR PORTALS // ARCADE & TRANSIT NETWORK",
      activeDistrictId: "arcade",
    },

    // 2. Travel Map Kiosk at Spawn (East sidewalk at [3.5, 0.2, 2.0], facing West)
    {
      id: "kiosk-spawn",
      name: "TRAVEL MAP",
      signType: "kiosk",
      plateCenter: [3.5, 1.1, 2.0],
      faceNormal: [-1, 0, 0], // Facing West towards avenue
      cameraPos: [1.7, 1.45, 2.0], // Squarely 1.8m in front of console screen
      lookAt: [3.5, 1.05, 2.0],
      destination: "TRAVEL MAP",
      distance: "STAND",
      subtitle: "DISTRICT TRANSIT NETWORK // PRESS [E] TO TRAVEL",
    },

    // 3. Travel Map Kiosk in Portal Plaza (East sidewalk at [4.5, 0.2, -50.0], facing West)
    {
      id: "kiosk-plaza",
      name: "TRAVEL MAP",
      signType: "kiosk",
      plateCenter: [4.5, 1.1, -50.0],
      faceNormal: [-1, 0, 0], // Facing West towards avenue
      cameraPos: [2.7, 1.45, -50.0], // Squarely 1.8m in front of console screen
      lookAt: [4.5, 1.05, -50.0],
      destination: "TRAVEL MAP",
      distance: "STAND",
      subtitle: "DISTRICT TRANSIT NETWORK // PRESS [E] TO TRAVEL",
    },
  ];
}

/**
 * Generates interactive sign and kiosk targets for the Arcade District.
 * Contains exactly:
 * 1. Travel Map Kiosk near arrival point ([3.5, 0, 26.0], facing West).
 */
export function getArcadeSignTargets(playerPos?: THREE.Vector3): SignTargetDef[] {
  void playerPos;
  return [
    // 1. Travel Map Kiosk near Arcade arrival point
    {
      id: "kiosk-arcade",
      name: "TRAVEL MAP",
      signType: "kiosk",
      plateCenter: [3.5, 0.9, 26.0],
      faceNormal: [-1, 0, 0], // Facing West towards arrival point
      cameraPos: [1.7, 1.25, 26.0], // Squarely 1.8m in front of console screen
      lookAt: [3.5, 0.85, 26.0],
      destination: "TRAVEL MAP",
      distance: "STAND",
      subtitle: "DISTRICT TRANSIT NETWORK // PRESS [E] TO RETURN",
    },
  ];
}
