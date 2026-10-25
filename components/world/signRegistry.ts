import * as THREE from "three";
import { InteractionTarget } from "./CharacterController";

export interface SignTargetDef {
  id: string;
  name: string;
  signType: "spawn_directional" | "milestone" | "gate" | "blocked_road";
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
 * "roughly in front" requires dot((p - plateCenter), faceNormal) / dist > minDot (default 0.2).
 */
export function checkSignProximity(
  playerPos: THREE.Vector3,
  sign: SignTargetDef,
  maxDist: number = 3.0,
  minDot: number = 0.2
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
    name: "SIGN",
    type: "sign",
    cameraPos: sign.cameraPos,
    lookAt: sign.lookAt,
    destination: sign.destination,
    distance: liveDistance !== undefined ? liveDistance : sign.distance,
    subtitle: sign.subtitle,
    activeDistrictId: sign.activeDistrictId,
  };
}

/**
 * Generates all interactive sign targets for the City District.
 */
export function getCitySignTargets(playerPos: THREE.Vector3): SignTargetDef[] {
  const distToArcade = Math.round(Math.hypot(playerPos.x - -4.97, playerPos.z - -68.01));
  const distToPlaza = Math.round(Math.hypot(playerPos.x - 0, playerPos.z - -56));

  return [
    // 1. Spawn Directional Signpost (at [4.6, 0.2, -1.5])
    {
      id: "spawn-sign-arcade",
      name: "SIGN",
      signType: "spawn_directional",
      plateCenter: [5.53, 3.6, -1.46],
      faceNormal: [0, 0, 1], // Facing South towards oncoming player from Spawn
      cameraPos: [5.53, 3.6, 1.04], // Squarely 2.5m in front
      lookAt: [5.53, 3.6, -1.46],
      destination: "ARCADE DISTRICT",
      distance: distToArcade,
      subtitle: "ACTIVE SECTOR // RETRO GAMES & PROJECT PODS",
      activeDistrictId: "arcade",
    },
    {
      id: "spawn-sign-city",
      name: "SIGN",
      signType: "spawn_directional",
      plateCenter: [3.67, 3.1, -1.54],
      faceNormal: [0, 0, -1], // Facing North towards returning player
      cameraPos: [3.67, 3.1, -4.04],
      lookAt: [3.67, 3.1, -1.54],
      destination: "CENTRAL CITY BLOCK",
      distance: "HERE",
      subtitle: "CAREER DOSSIER // MAIN AVENUE",
    },
    {
      id: "spawn-sign-valley",
      name: "SIGN",
      signType: "spawn_directional",
      plateCenter: [4.64, 2.6, -2.43],
      faceNormal: [-1, 0, 0], // Facing West towards the Avenue
      cameraPos: [2.14, 2.6, -2.43],
      lookAt: [4.64, 2.6, -2.43],
      destination: "GREEN VALLEY",
      distance: "160 M",
      subtitle: "ACCESS UNDER CONSTRUCTION // COMING SOON",
    },
    {
      id: "spawn-sign-skills",
      name: "SIGN",
      signType: "spawn_directional",
      plateCenter: [4.56, 2.1, -0.57],
      faceNormal: [1, 0, 0], // Facing East
      cameraPos: [7.06, 2.1, -0.57],
      lookAt: [4.56, 2.1, -0.57],
      destination: "TECH FOUNDRY",
      distance: "150 M",
      subtitle: "ACCESS UNDER CONSTRUCTION // COMING SOON",
    },

    // 2. City Road Milestones along North Avenue
    {
      id: "city-milestone-1",
      name: "SIGN",
      signType: "milestone",
      plateCenter: [-6.76, 1.75, -22],
      faceNormal: [1, 0, 0], // West sidewalk facing East towards avenue
      cameraPos: [-4.26, 1.75, -22], // Squarely 2.5m in front
      lookAt: [-6.76, 1.75, -22],
      destination: "PORTAL PLAZA & ARCADE",
      distance: distToPlaza,
      subtitle: "AVENUE MILESTONE // NORTH TRANSIT CORRIDOR",
      activeDistrictId: "arcade",
    },
    {
      id: "city-milestone-2",
      name: "SIGN",
      signType: "milestone",
      plateCenter: [6.76, 1.75, -42],
      faceNormal: [-1, 0, 0], // East sidewalk facing West towards avenue
      cameraPos: [4.26, 1.75, -42], // Squarely 2.5m in front
      lookAt: [6.76, 1.75, -42],
      destination: "PORTAL GATEWAY PLAZA",
      distance: distToPlaza,
      subtitle: "AVENUE MILESTONE // NORTH TRANSIT CORRIDOR",
      activeDistrictId: "arcade",
    },

    // 3. Portal Plaza Directional Signpost (at [4.5, 0.2, -50])
    {
      id: "plaza-sign-arcade",
      name: "SIGN",
      signType: "spawn_directional",
      plateCenter: [5.43, 3.6, -49.96],
      faceNormal: [0, 0, 1], // Facing South towards avenue entry
      cameraPos: [5.43, 3.6, -47.46],
      lookAt: [5.43, 3.6, -49.96],
      destination: "ARCADE DISTRICT",
      distance: distToArcade,
      subtitle: "ACTIVE SECTOR // RETRO & PODS",
      activeDistrictId: "arcade",
    },
    {
      id: "plaza-sign-city",
      name: "SIGN",
      signType: "spawn_directional",
      plateCenter: [3.57, 3.1, -50.04],
      faceNormal: [0, 0, -1], // Facing North
      cameraPos: [3.57, 3.1, -52.54],
      lookAt: [3.57, 3.1, -50.04],
      destination: "CENTRAL CITY BLOCK",
      distance: "50 M",
      subtitle: "CAREER DOSSIER & SPAWN",
    },

    // 4. City Portal Plaza Entry Gate Sign (at Arcade Portal [-4.97, 0, -68.01])
    {
      id: "city-portal-gate-sign",
      name: "SIGN",
      signType: "gate",
      plateCenter: [-4.97, 5.5, -68.01],
      faceNormal: [0.3823, 0, 0.9240], // Facing South-East towards plaza center
      cameraPos: [-4.01, 5.5, -65.70], // Squarely 2.5m in front
      lookAt: [-4.97, 5.5, -68.01],
      destination: "ARCADE DISTRICT GATEWAY",
      distance: `${distToArcade} M`,
      subtitle: "ACTIVE SECTOR 02 // STEP INTO RING TO WARP",
      activeDistrictId: "arcade",
    },

    // 5. Blocked Road / Dormant Sector Signs in Portal Plaza
    {
      id: "blocked-skills",
      name: "SIGN",
      signType: "blocked_road",
      plateCenter: [-12.01, 2.1, -60.97],
      faceNormal: [0.9240, 0, 0.3823], // Facing East-South-East towards plaza center
      cameraPos: [-9.70, 2.1, -60.01], // Squarely 2.5m in front
      lookAt: [-12.01, 2.1, -60.97],
      destination: "TECH FOUNDRY (ROAD CLOSED)",
      distance: "150 M",
      subtitle: "ACCESS UNDER CONSTRUCTION // COMING SOON",
    },
    {
      id: "blocked-contact",
      name: "SIGN",
      signType: "blocked_road",
      plateCenter: [4.97, 2.1, -68.01],
      faceNormal: [-0.3823, 0, 0.9240], // Facing South-West towards plaza center
      cameraPos: [4.01, 2.1, -65.70], // Squarely 2.5m in front
      lookAt: [4.97, 2.1, -68.01],
      destination: "COMMS TOWER (ROAD CLOSED)",
      distance: "190 M",
      subtitle: "ACCESS UNDER CONSTRUCTION // COMING SOON",
    },
    {
      id: "blocked-valley",
      name: "SIGN",
      signType: "blocked_road",
      plateCenter: [12.01, 2.1, -60.97],
      faceNormal: [-0.9240, 0, 0.3823], // Facing West-South-West towards plaza center
      cameraPos: [9.70, 2.1, -60.01], // Squarely 2.5m in front
      lookAt: [12.01, 2.1, -60.97],
      destination: "GREEN VALLEY (ROAD CLOSED)",
      distance: "160 M",
      subtitle: "ACCESS UNDER CONSTRUCTION // COMING SOON",
    },
  ];
}

/**
 * Generates all interactive sign targets for the Arcade District.
 */
export function getArcadeSignTargets(playerPos: THREE.Vector3): SignTargetDef[] {
  const distToReturn = Math.round(Math.hypot(playerPos.x - 0, playerPos.z - 32));
  const distToTower = Math.round(Math.hypot(playerPos.x - 0, playerPos.z - 0));

  return [
    // 1. Arcade Entry Gate Signboard (at [0, 0, 24])
    {
      id: "arcade-gate-front",
      name: "SIGN",
      signType: "gate",
      plateCenter: [0, 6.2, 24.67],
      faceNormal: [0, 0, 1], // Facing South towards arrival point
      cameraPos: [0, 6.2, 27.17], // Squarely 2.5m in front
      lookAt: [0, 6.2, 24.67],
      destination: "ARCADE DISTRICT ENTRY GATE",
      distance: "SECTOR 02",
      subtitle: "RETRO GAMING CABINS • INTERACTIVE 3D PODS",
    },
    {
      id: "arcade-gate-back",
      name: "SIGN",
      signType: "gate",
      plateCenter: [0, 6.2, 23.33],
      faceNormal: [0, 0, -1], // Facing North towards plaza
      cameraPos: [0, 6.2, 20.83], // Squarely 2.5m in front
      lookAt: [0, 6.2, 23.33],
      destination: "CENTRAL CITY BLOCK",
      distance: `${distToReturn} M`,
      subtitle: "SURYA CN CAREER DOSSIER • SECTOR 01",
      activeDistrictId: "city",
    },

    // 2. Arcade Road Milestone (at [-6.8, 0.2, 16])
    {
      id: "arcade-milestone-1",
      name: "SIGN",
      signType: "milestone",
      plateCenter: [-6.76, 1.75, 16],
      faceNormal: [1, 0, 0], // Facing East towards plaza center / Holo-Tower
      cameraPos: [-4.26, 1.75, 16], // Squarely 2.5m in front
      lookAt: [-6.76, 1.75, 16],
      destination: "CENTRAL HOLO-TOWER",
      distance: `${distToTower} M`,
      subtitle: "ARCADE PLAZA MILESTONE // RETRO HUB",
    },

    // 3. Arcade Directional Signpost (at [4.5, 0.2, 24])
    {
      id: "arcade-sign-city",
      name: "SIGN",
      signType: "spawn_directional",
      plateCenter: [3.57, 3.1, 23.96],
      faceNormal: [0, 0, -1], // Facing North
      cameraPos: [3.57, 3.1, 21.46], // Squarely 2.5m in front
      lookAt: [3.57, 3.1, 23.96],
      destination: "CENTRAL CITY BLOCK",
      distance: `${distToReturn} M`,
      subtitle: "RETURN PORTAL // STEP TO RETURN",
      activeDistrictId: "city",
    },
    {
      id: "arcade-sign-arcade",
      name: "SIGN",
      signType: "spawn_directional",
      plateCenter: [5.43, 3.6, 24.04],
      faceNormal: [0, 0, 1], // Facing South towards return gate
      cameraPos: [5.43, 3.6, 26.54],
      lookAt: [5.43, 3.6, 24.04],
      destination: "ARCADE DISTRICT PLAZA",
      distance: `${distToTower} M`,
      subtitle: "HOLOGRAM TOWER & RETRO CABINS",
    },
  ];
}
