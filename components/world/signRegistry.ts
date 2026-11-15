import * as THREE from "three";
import { InteractionTarget } from "./CharacterController";
import { DISTRICTS } from "@/lib/content";
import {
  CITY_WAYFINDING_CONFIG,
  getCityWayfindingPosition,
} from "./worldConfig";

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
 * Checks if the player is within range AND "roughly in front" of the sign face.
 * For 2x scaled kiosks: range is 6.0m (scaled 2x from 3.0m).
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

  const effectiveMaxDist = sign.signType === "kiosk" ? 6.0 : maxDist;
  if (dist > effectiveMaxDist) return false;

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
 * 2. Travel Map Kiosk in Portal Plaza (2x scaled kiosk).
 */
export function getCitySignTargets(playerPos: THREE.Vector3): SignTargetDef[] {
  // Live distance from player to the Portal Plaza center [0, 0, -56]
  const distToPlaza = Math.round(Math.hypot(playerPos.x - 0, playerPos.z - -56));

  // Dynamically derived wayfinding sign position, facing normal, and camera inspection frame
  const wayfindingPos = getCityWayfindingPosition();
  const facing = CITY_WAYFINDING_CONFIG.facing;
  const normalX = Math.sin(facing);
  const normalZ = Math.cos(facing);
  const camDist = 2.5;

  const plateCenter: [number, number, number] = [
    wayfindingPos[0],
    CITY_WAYFINDING_CONFIG.plateCenterY,
    wayfindingPos[2],
  ];

  return [
    // 1. Single Wayfinding Sign on LEFT footpath, rotated to face oncoming player walking north
    {
      id: CITY_WAYFINDING_CONFIG.id,
      name: "SIGN",
      signType: "spawn_directional",
      plateCenter,
      faceNormal: [normalX, 0, normalZ],
      cameraPos: [
        plateCenter[0] + normalX * camDist,
        plateCenter[1],
        plateCenter[2] + normalZ * camDist,
      ],
      lookAt: plateCenter,
      destination: "PORTAL PLAZA",
      distance: `${distToPlaza} M`,
      subtitle: DISTRICTS.city.caption || "SECTOR PORTALS // ARCADE, COMMS & TRANSIT",
      activeDistrictId: "arcade",
    },

    // 2. Travel Map Kiosk in Portal Plaza (East sidewalk at [4.5, 0.2, -50.0], 2x scale anchor)
    {
      id: "kiosk-plaza",
      name: "TRAVEL MAP",
      signType: "kiosk",
      plateCenter: [4.5, 2.1, -50.0],
      faceNormal: [-1, 0, 0], // Facing West towards avenue
      cameraPos: [0.9, 2.4, -50.0], // 3.6m in front of 2x console screen
      lookAt: [4.5, 2.1, -50.0],
      destination: "TRAVEL MAP",
      distance: "STAND",
      subtitle: DISTRICTS.city.description || "DISTRICT TRANSIT NETWORK // OPERATE PORTALS",
    },
  ];
}

/**
 * Generates interactive sign and kiosk targets for the Arcade District.
 * Contains exactly:
 * 1. Travel Map Kiosk near arrival point ([3.5, 0, 24.0], 2x scale anchor).
 */
export function getArcadeSignTargets(playerPos?: THREE.Vector3): SignTargetDef[] {
  void playerPos;
  return [
    {
      id: "kiosk-arcade",
      name: "TRAVEL MAP",
      signType: "kiosk",
      plateCenter: [3.5, 2.1, 24.0],
      faceNormal: [-1, 0, 0], // Facing West towards arrival point
      cameraPos: [-0.1, 2.4, 24.0], // 3.6m in front of 2x console screen
      lookAt: [3.5, 2.1, 24.0],
      destination: "TRAVEL MAP",
      distance: "STAND",
      subtitle: DISTRICTS.arcade.caption || "DISTRICT TRANSIT NETWORK // PRESS [E] TO RETURN",
    },
  ];
}

/**
 * Generates interactive sign and kiosk targets for the Comms Tower District.
 * Contains exactly:
 * 1. Travel Map Kiosk near arrival point ([3.5, 0, 17.0], 2x scale anchor).
 */
export function getContactSignTargets(playerPos?: THREE.Vector3): SignTargetDef[] {
  void playerPos;
  return [
    {
      id: "kiosk-contact",
      name: "TRAVEL MAP",
      signType: "kiosk",
      plateCenter: [3.5, 2.1, 17.0],
      faceNormal: [-1, 0, 0], // Facing West towards arrival point
      cameraPos: [-0.1, 2.4, 17.0], // 3.6m in front of 2x console screen
      lookAt: [3.5, 2.1, 17.0],
      destination: "TRAVEL MAP",
      distance: "STAND",
      subtitle: DISTRICTS.contact.caption || "DISTRICT TRANSIT NETWORK // PRESS [E] TO RETURN",
    },
  ];
}

/**
 * Generates interactive sign and kiosk targets for the Tech Foundry District.
 * Contains exactly:
 * 1. Travel Map Kiosk near arrival point ([3.5, 0, 19.0], 2x scale anchor).
 */
export function getSkillsSignTargets(playerPos?: THREE.Vector3): SignTargetDef[] {
  void playerPos;
  return [
    {
      id: "kiosk-skills",
      name: "TRAVEL MAP",
      signType: "kiosk",
      plateCenter: [3.5, 2.1, 19.0],
      faceNormal: [-1, 0, 0], // Facing West towards arrival point
      cameraPos: [-0.1, 2.4, 19.0], // 3.6m in front of 2x console screen
      lookAt: [3.5, 2.1, 19.0],
      destination: "TRAVEL MAP",
      distance: "STAND",
      subtitle: DISTRICTS.skills.caption || "DISTRICT TRANSIT NETWORK // PRESS [E] TO RETURN",
    },
  ];
}

/**
 * Generates interactive sign and kiosk targets for the Green Valley District.
 * Contains exactly:
 * 1. Travel Map Kiosk near arrival point ([3.5, 0.3, 35.0], 2x scale anchor).
 */
export function getGreenValleySignTargets(playerPos?: THREE.Vector3): SignTargetDef[] {
  void playerPos;
  return [
    {
      id: "kiosk-green-valley",
      name: "TRAVEL MAP",
      signType: "kiosk",
      plateCenter: [3.5, 2.1, 35.0],
      faceNormal: [-1, 0, 0], // Facing West towards arrival point
      cameraPos: [-0.1, 2.4, 35.0], // 3.6m in front of 2x console screen
      lookAt: [3.5, 2.1, 35.0],
      destination: "TRAVEL MAP",
      distance: "STAND",
      subtitle: DISTRICTS["green-valley"]?.caption || "DISTRICT TRANSIT NETWORK // SELECT DESTINATION",
      activeDistrictId: "green-valley",
    },
  ];
}
