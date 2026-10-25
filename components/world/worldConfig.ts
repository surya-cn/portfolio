import * as THREE from "three";

export interface ZoneMood {
  skyTint: string;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  ambientColor: string;
  lampColor?: string;
  musicId?: string;
}

export interface ZoneConfig {
  id: string;
  name: string;
  subtitle: string;
  center: [number, number, number];
  entryRoadDirection: [number, number, number];
  streamingRadius: number; // in meters
  mood: ZoneMood;
}

export const WORLD_SPAWN: [number, number, number] = [0, 1.2, 0];
export const BILLBOARD_POSITION: [number, number, number] = [0, 0, -9];

// Reference Scale Specifications
export const REFERENCE_SCALES = {
  characterHeight: 1.8, // in meters
  storeyHeight: 3.2,    // typical floor-to-floor height
  doorHeight: 2.2,      // ground floor entrance doors
  benchSeatHeight: 0.45,// urban bench seating surface
  carHeight: 1.5,       // passenger vehicle
  lampHeight: 6.0,      // municipal street light fixture
} as const;

// Safe Respawn Checkpoints for Kill-Plane
export const SAFE_CHECKPOINTS: [number, number, number][] = [
  [0, 1.2, 0],         // City Spawn
  [-15, 1.2, -185],     // Arcade Plaza Centre
];

export function getNearestCheckpoint(pos: { x: number; y: number; z: number }): [number, number, number] {
  const distSpawn = Math.hypot(pos.x - SAFE_CHECKPOINTS[0][0], pos.z - SAFE_CHECKPOINTS[0][2]);
  const distPlaza = Math.hypot(pos.x - SAFE_CHECKPOINTS[1][0], pos.z - SAFE_CHECKPOINTS[1][2]);
  return distPlaza < distSpawn ? SAFE_CHECKPOINTS[1] : SAFE_CHECKPOINTS[0];
}

// Central World Layout Configuration
export const WORLD_ZONES: Record<string, ZoneConfig> = {
  city: {
    id: "city",
    name: "Central Block",
    subtitle: "Career Dossier & Avenue",
    center: [0, 0, 0],
    entryRoadDirection: [0, 0, -1],
    streamingRadius: 70,
    mood: {
      skyTint: "#f97316",
      fogColor: "#9fc0d8",
      fogNear: 90,
      fogFar: 220,
      ambientColor: "#bae6fd",
      lampColor: "#fef08a",
      musicId: "city_ambient",
    },
  },
  arcade: {
    id: "arcade",
    name: "Arcade District",
    subtitle: "Cyber Plaza & Retro Games",
    center: [-15, 0, -185],
    entryRoadDirection: [0, 0, 1], // Entering from south along the curving road
    streamingRadius: 85,
    mood: {
      skyTint: "#06b6d4", // Cyber cyan tint
      fogColor: "#0f172a", // Deep slate blue/cyan fog
      fogNear: 85,
      fogFar: 210,
      ambientColor: "#0ea5e9", // Cyan ambient bounce
      lampColor: "#00f0ff", // Electric neon cyan
      musicId: "arcade_synth",
    },
  },
  valley: {
    id: "valley",
    name: "Green Valley",
    subtitle: "Nature & Zen (Coming Soon)",
    center: [160, 0, 0],
    entryRoadDirection: [-1, 0, 0],
    streamingRadius: 65,
    mood: {
      skyTint: "#22c55e",
      fogColor: "#dcfce7",
      fogNear: 80,
      fogFar: 200,
      ambientColor: "#86efac",
      lampColor: "#fef08a",
      musicId: "valley_birds",
    },
  },
  skills: {
    id: "skills",
    name: "Tech Foundry",
    subtitle: "Skills Matrix (Coming Soon)",
    center: [-150, 0, 0],
    entryRoadDirection: [1, 0, 0],
    streamingRadius: 65,
    mood: {
      skyTint: "#a855f7",
      fogColor: "#3b0764",
      fogNear: 75,
      fogFar: 190,
      ambientColor: "#c084fc",
      lampColor: "#e879f9",
      musicId: "foundry_pulse",
    },
  },
  contact: {
    id: "contact",
    name: "Comms Tower",
    subtitle: "Transmission Hub (Coming Soon)",
    center: [0, 0, 150],
    entryRoadDirection: [0, 0, -1],
    streamingRadius: 65,
    mood: {
      skyTint: "#ec4899",
      fogColor: "#1e1b4b",
      fogNear: 80,
      fogFar: 200,
      ambientColor: "#f472b6",
      lampColor: "#fb7185",
      musicId: "comms_transmission",
    },
  },
};

// Road Waypoint Spline function for the curving Arcade Road
export function getArcadeRoadCenterAtZ(z: number): number {
  // Road goes from z = -24 (City north end) to z = -155 (Arcade Gate)
  if (z >= -24) return 0;
  if (z <= -155) return -15;

  // Normalized progress from 0 (at z = -24) to 1 (at z = -155)
  const t = (-24 - z) / (-24 - -155);
  // Smooth cubic S-curve
  const smoothT = t * t * (3 - 2 * t);
  return -15 * smoothT;
}

// Milestone marker configurations along the Arcade road (every 50m)
export interface RoadMilestone {
  position: [number, number, number];
  rotationY: number;
  label: string;
  distanceToArcade: number;
}

export const ARCADE_ROAD_MILESTONES: RoadMilestone[] = [
  {
    position: [getArcadeRoadCenterAtZ(-50) - 7.2, 0.2, -50],
    rotationY: Math.PI / 2,
    label: "ARCADE DISTRICT // 135 M",
    distanceToArcade: 135,
  },
  {
    position: [getArcadeRoadCenterAtZ(-95) + 7.2, 0.2, -95],
    rotationY: -Math.PI / 2,
    label: "ARCADE DISTRICT // 90 M",
    distanceToArcade: 90,
  },
  {
    position: [getArcadeRoadCenterAtZ(-140) - 7.2, 0.2, -140],
    rotationY: Math.PI / 2,
    label: "ARCADE DISTRICT // 45 M",
    distanceToArcade: 45,
  },
];

// Arcade Gate Position
export const ARCADE_GATE_POSITION: [number, number, number] = [-15, 0, -155];

// Helper to compute live 2D ground distance between player and a zone
export function getDistanceToZone(playerPos: THREE.Vector3, zoneId: string): number {
  const zone = WORLD_ZONES[zoneId];
  if (!zone) return 9999;
  return Math.hypot(playerPos.x - zone.center[0], playerPos.z - zone.center[2]);
}
