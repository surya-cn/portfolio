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

export interface DistrictConfig {
  id: string; // "city" | "arcade" | "valley" | "skills" | "contact"
  name: string;
  subtitle: string;
  description: string;
  isActive: boolean;
  arrivalPoint: [number, number, number];
  arrivalFacing: number; // In radians (0 = North, Math.PI = South)
  returnPortalPos: [number, number, number]; // Position of return portal inside this district
  portalPosInCity: [number, number, number]; // Position of this district's portal in City Portal Plaza
  portalFacingInCity: number; // Facing angle of the portal arch in City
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

// Portal Plaza Center & Return Arrival in Central Block
export const CITY_PORTAL_PLAZA_CENTER: [number, number, number] = [0, 0, -56];
export const CITY_RETURN_ARRIVAL: [number, number, number] = [0, 1.2, -50];
export const CITY_RETURN_FACING: number = Math.PI; // Facing South towards the avenue

// Central Districts Configuration
export const WORLD_DISTRICTS: Record<string, DistrictConfig> = {
  city: {
    id: "city",
    name: "Central Block",
    subtitle: "Career Dossier & Avenue",
    description: "Main urban boulevard featuring the interactive career dossier billboard, urban architecture, and the northern Portal Gateway Plaza.",
    isActive: true,
    arrivalPoint: [0, 1.2, -50], // Portal plaza return arrival
    arrivalFacing: Math.PI, // Facing South towards the avenue
    returnPortalPos: [-4.97, 0, -68.01], // Arcade portal in portal plaza
    portalPosInCity: [0, 0, 0],
    portalFacingInCity: 0,
    mood: {
      skyTint: "#f97316",
      fogColor: "#8cb2ce",
      fogNear: 55,
      fogFar: 200,
      ambientColor: "#bae6fd",
      lampColor: "#fef08a",
      musicId: "city_ambient",
    },
  },
  arcade: {
    id: "arcade",
    name: "Arcade District",
    subtitle: "Cyber Plaza & Retro Games",
    description: "Futuristic neon plaza equipped with playable retro arcade cabinets, floating project pods, a central hologram tower, and cyber perimeter towers.",
    isActive: true,
    arrivalPoint: [0, 1.2, 26], // Spawn near return portal facing North into plaza
    arrivalFacing: 0, // Facing North towards Holo-Tower
    returnPortalPos: [0, 0, 32], // South edge return portal
    portalPosInCity: [-4.97, 0, -68.01], // North-West arc of City Portal Plaza (facing plaza center)
    portalFacingInCity: -2.7489, // Facing South-East towards plaza center (0, -56)
    mood: {
      skyTint: "#06b6d4", // Cyber cyan tint
      fogColor: "#0f172a", // Deep slate blue/cyan fog
      fogNear: 50,
      fogFar: 190,
      ambientColor: "#0ea5e9", // Cyan ambient bounce
      lampColor: "#00f0ff", // Electric neon cyan
      musicId: "arcade_synth",
    },
  },
  valley: {
    id: "valley",
    name: "Green Valley",
    subtitle: "Nature & Zen Audio Lab",
    description: "Sprawling natural landscape with procedural foliage, ambient field recordings, and an acoustic zen garden.",
    isActive: false,
    arrivalPoint: [0, 1.2, 0],
    arrivalFacing: 0,
    returnPortalPos: [0, 0, 20],
    portalPosInCity: [12.01, 0, -60.97], // East arc of City Portal Plaza
    portalFacingInCity: 1.9635, // Facing West-South-West towards plaza center
    mood: {
      skyTint: "#22c55e",
      fogColor: "#dcfce7",
      fogNear: 60,
      fogFar: 190,
      ambientColor: "#86efac",
      lampColor: "#fef08a",
      musicId: "valley_birds",
    },
  },
  skills: {
    id: "skills",
    name: "Tech Foundry",
    subtitle: "Skills Matrix & Shader Forge",
    description: "Industrial tech laboratory featuring interactive GPU shader demonstrations, live physics sandboxes, and skill matrices.",
    isActive: false,
    arrivalPoint: [0, 1.2, 0],
    arrivalFacing: 0,
    returnPortalPos: [0, 0, 20],
    portalPosInCity: [-12.01, 0, -60.97], // West arc of City Portal Plaza
    portalFacingInCity: -1.9635, // Facing East-South-East towards plaza center
    mood: {
      skyTint: "#a855f7",
      fogColor: "#3b0764",
      fogNear: 55,
      fogFar: 180,
      ambientColor: "#c084fc",
      lampColor: "#e879f9",
      musicId: "foundry_pulse",
    },
  },
  contact: {
    id: "contact",
    name: "Comms Tower",
    subtitle: "Transmission Hub & Direct Uplink",
    description: "High-altitude transmission spire with terminal matrixes, direct messaging relays, and audio spectrograms.",
    isActive: false,
    arrivalPoint: [0, 1.2, 0],
    arrivalFacing: 0,
    returnPortalPos: [0, 0, 20],
    portalPosInCity: [4.97, 0, -68.01], // North-East arc of City Portal Plaza
    portalFacingInCity: 2.7489, // Facing South-West towards plaza center
    mood: {
      skyTint: "#ec4899",
      fogColor: "#1e1b4b",
      fogNear: 60,
      fogFar: 190,
      ambientColor: "#f472b6",
      lampColor: "#fb7185",
      musicId: "comms_transmission",
    },
  },
};

// Aliases for compatibility
export const WORLD_ZONES = WORLD_DISTRICTS;

// Roadway Milestones
export interface RoadMilestoneDef {
  id: string;
  position: [number, number, number];
  rotationY: number;
  label: string;
  destinationName: string;
  targetPos: [number, number, number];
}

export const CITY_ROAD_MILESTONES: RoadMilestoneDef[] = [
  {
    id: "city-milestone-1",
    position: [-6.8, 0.2, -22],
    rotationY: -Math.PI / 2, // West sidewalk facing East towards the avenue
    label: "PORTAL PLAZA // 34 M",
    destinationName: "PORTAL PLAZA & ARCADE",
    targetPos: [0, 0, -56],
  },
  {
    id: "city-milestone-2",
    position: [6.8, 0.2, -42],
    rotationY: Math.PI / 2, // East sidewalk facing West towards the avenue
    label: "PORTAL PLAZA GATE // 14 M",
    destinationName: "PORTAL GATEWAY",
    targetPos: [0, 0, -56],
  },
];

export const ARCADE_ROAD_MILESTONES: RoadMilestoneDef[] = [
  {
    id: "arcade-milestone-1",
    position: [-6.8, 0.2, 16],
    rotationY: -Math.PI / 2, // West walkway facing East towards Holo-Tower
    label: "CENTRAL HOLO-TOWER // 16 M",
    destinationName: "CENTRAL HOLO-TOWER",
    targetPos: [0, 0, 0],
  },
];

// Blocked Destination Road Barriers
export interface BlockedRoadDef {
  id: string;
  position: [number, number, number];
  rotationY: number;
  destinationName: string;
  distance: number;
}

export const CITY_BLOCKED_ROADS: BlockedRoadDef[] = [
  {
    id: "blocked-skills",
    position: [-12.01, 0.2, -60.97],
    rotationY: -1.9635, // West arc facing East-South-East towards plaza center
    destinationName: "TECH FOUNDRY",
    distance: 150,
  },
  {
    id: "blocked-contact",
    position: [4.97, 0.2, -68.01],
    rotationY: 2.7489, // North-East arc facing South-West towards plaza center
    destinationName: "COMMS TOWER",
    distance: 190,
  },
  {
    id: "blocked-valley",
    position: [12.01, 0.2, -60.97],
    rotationY: 1.9635, // East arc facing West-South-West towards plaza center
    destinationName: "GREEN VALLEY",
    distance: 160,
  },
];

// Helper to get district arrival point for kill plane respawn
export function getDistrictArrivalPoint(districtId: string): [number, number, number] {
  const district = WORLD_DISTRICTS[districtId];
  return district ? district.arrivalPoint : WORLD_SPAWN;
}

export function getNearestCheckpoint(
  pos: { x: number; y: number; z: number },
  districtId: string = "city"
): [number, number, number] {
  if (districtId === "arcade") {
    return WORLD_DISTRICTS.arcade.arrivalPoint;
  }
  // In city: respawn at spawn or portal plaza depending on distance
  const distSpawn = Math.hypot(pos.x - WORLD_SPAWN[0], pos.z - WORLD_SPAWN[2]);
  const distPlaza = Math.hypot(pos.x - CITY_RETURN_ARRIVAL[0], pos.z - CITY_RETURN_ARRIVAL[2]);
  return distPlaza < distSpawn ? CITY_RETURN_ARRIVAL : WORLD_SPAWN;
}

// Helper to compute live 2D ground distance between player and a landmark
export function getDistanceToPoint(playerPos: THREE.Vector3, target: [number, number, number]): number {
  return Math.hypot(playerPos.x - target[0], playerPos.z - target[2]);
}

export function getDistanceToZone(playerPos: THREE.Vector3, zoneId: string): number {
  const district = WORLD_DISTRICTS[zoneId];
  if (!district) return 9999;
  return Math.hypot(playerPos.x - district.arrivalPoint[0], playerPos.z - district.arrivalPoint[2]);
}
