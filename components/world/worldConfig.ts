import * as THREE from "three";
import { DISTRICTS } from "@/lib/content";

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

// Central Block first-arrival spawn: 6 m back down the avenue so the billboard and street frame the opening view
export const WORLD_SPAWN: [number, number, number] = [0, 1.2, 6];
export const BILLBOARD_POSITION: [number, number, number] = [0, 0, -9];

// Character Model Mode Gate: default FALSE. Only load GLB if explicitly enabled and validated.
export const USE_GLB_CHARACTER = true;

// =========================================================================
// CITY ROAD & FOOTPATH GEOMETRY CONSTANTS
// All spatial props (billboard, wayfinding sign, planters, lamps) derive from these.
// Zero hard-coded coordinates; road rectangle is strictly preserved.
// =========================================================================
export const CITY_ROAD_CONFIG = {
  roadWidth: 14.0,
  roadHalfWidth: 7.0, // Curb line at |x| = 7.0m
  roadLength: 69.0,
  roadCenterZ: -11.5,
  roadZMin: -46.0, // North entrance at Portal Plaza
  roadZMax: 23.0,  // South perimeter terminus
  activeRoadZMax: 22.0, // Start of south barricade / perimeter closure
  curbX: 7.0,
  buildingFacadeX: 11.0, // Building facade alignment line
  walkableFootpathWidth: 4.0, // Footpath strip between curb (7.0) and facade (11.0)
  footpathWidth: 7.0, // Total sidewalk slab width (x = 7.0 to 14.0)
  gantryClearanceY: 6.0, // Mandatory road clearance in meters
} as const;

export const CITY_WAYFINDING_CONFIG = {
  id: "spawn-wayfinding-plaza",
  z: -24.0,
  side: "left" as const, // "left" = West footpath (x < 0) as seen walking north towards Portal Plaza
  facing: Math.PI / 4,   // Radians (45°): faces both oncoming pedestrian traffic walking north (+z) and the road (+x)
  width: 1.9,
  height: 1.15,
  plateCenterY: 3.2,
  offsetFromCurb: 1.8,   // 1.8m set back from curb onto the footpath (|x| = 8.8m)
} as const;

export const CITY_BILLBOARD_GANTRY_CONFIG = {
  z: -9.0,
  poleOffsetFromCurb: 1.5, // 1.5m set back from curb onto footpath (|x| = 8.5m)
  poleRadius: 0.25,
  clearanceY: 6.2,         // Overhead gantry bottom clearance above road (road at 0.02 -> 6.18m clear >= 6.0m)
  frameHeight: 4.4,
  frameWidth: 8.4,
  boardHeight: 4.0,
  boardWidth: 8.0,
  poleHeight: 10.8,        // Ground y = 0 to y = 10.8m
} as const;

export const CITY_STREET_TREE_CONFIG = {
  trunkRadius: 0.18,
  trunkHeight: 3.6,
  canopyRadius: 1.0,       // Base radius of conical canopy
  canopyHeight: 3.8,
  margin: 1.0,             // Mandatory 1m margin to buildings, road, and other props
} as const;

/**
 * Derives the world positions of street trees on footpaths strictly maintaining
 * 1m clearance from road curb, building facades, and adjacent props.
 */
export function getCityStreetTreePositions(): [number, number, number][] {
  const xOffset = CITY_ROAD_CONFIG.curbX + (CITY_ROAD_CONFIG.walkableFootpathWidth / 2); // 9.0m
  return [
    [-xOffset, 0.2, -8.5],
    [-xOffset, 0.2, 3.5],
    [-xOffset, 0.2, 13.0],
    [xOffset, 0.2, -12.0],
    [xOffset, 0.2, -2.5],
    [xOffset, 0.2, 10.5],
  ];
}

/**
 * Derives the world position of the City Wayfinding Sign on the specified footpath.
 */
export function getCityWayfindingPosition(): [number, number, number] {
  const sideMultiplier = CITY_WAYFINDING_CONFIG.side === "left" ? -1 : 1;
  const x = sideMultiplier * (CITY_ROAD_CONFIG.curbX + CITY_WAYFINDING_CONFIG.offsetFromCurb);
  return [x, 0.2, CITY_WAYFINDING_CONFIG.z];
}

/**
 * Derives the layout geometry of the Billboard Gantry across the avenue.
 */
export function getCityBillboardGantryGeometry() {
  const poleX = CITY_ROAD_CONFIG.curbX + CITY_BILLBOARD_GANTRY_CONFIG.poleOffsetFromCurb;
  const boardCenterY = CITY_BILLBOARD_GANTRY_CONFIG.clearanceY + CITY_BILLBOARD_GANTRY_CONFIG.frameHeight / 2;
  const gantrySpan = poleX * 2;
  return {
    poleX,
    leftPolePos: [-poleX, CITY_BILLBOARD_GANTRY_CONFIG.poleHeight / 2, 0] as [number, number, number],
    rightPolePos: [poleX, CITY_BILLBOARD_GANTRY_CONFIG.poleHeight / 2, 0] as [number, number, number],
    boardCenterY,
    gantrySpan,
    poleRadius: CITY_BILLBOARD_GANTRY_CONFIG.poleRadius,
    poleHeight: CITY_BILLBOARD_GANTRY_CONFIG.poleHeight,
    clearanceY: CITY_BILLBOARD_GANTRY_CONFIG.clearanceY,
  };
}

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

/**
 * Derives the outward facing angle (radians) directed AWAY from the portal door.
 * The door is behind the player; outward vector points from portalPos towards arrivalPoint.
 * In world space: North (-z) is 0 rad; South (+z) is Math.PI rad.
 */
export function derivePortalOutwardFacing(
  arrivalPoint: [number, number, number],
  portalPos: [number, number, number]
): number {
  const dx = arrivalPoint[0] - portalPos[0];
  const dz = arrivalPoint[2] - portalPos[2];
  return Math.atan2(dx, -dz);
}

export const CITY_RETURN_FACING: number = derivePortalOutwardFacing(CITY_RETURN_ARRIVAL, CITY_PORTAL_PLAZA_CENTER); // Facing South towards the avenue

// Central Districts Configuration
export const WORLD_DISTRICTS: Record<string, DistrictConfig> = {
  city: {
    id: "city",
    name: DISTRICTS.city.name,
    subtitle: DISTRICTS.city.subtitle,
    description: DISTRICTS.city.description,
    isActive: true,
    arrivalPoint: CITY_RETURN_ARRIVAL, // Portal plaza return arrival
    arrivalFacing: derivePortalOutwardFacing(CITY_RETURN_ARRIVAL, CITY_PORTAL_PLAZA_CENTER), // Facing South towards the avenue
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
    name: DISTRICTS.arcade.name,
    subtitle: DISTRICTS.arcade.subtitle,
    description: DISTRICTS.arcade.description,
    isActive: true,
    arrivalPoint: [0, 1.2, 26], // Spawn near return portal facing North into plaza
    arrivalFacing: derivePortalOutwardFacing([0, 1.2, 26], [0, 0, 32]), // Facing North away from South portal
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
  "green-valley": {
    id: "green-valley",
    name: DISTRICTS["green-valley"]?.name || "Green Valley",
    subtitle: DISTRICTS["green-valley"]?.subtitle || "Nature & Zen Audio Lab",
    description: DISTRICTS["green-valley"]?.description || "Sprawling natural landscape with procedural foliage, ambient field recordings, and an acoustic zen garden.",
    isActive: true,
    arrivalPoint: [0, 1.2, 35.0],
    arrivalFacing: derivePortalOutwardFacing([0, 1.2, 35.0], [0, 0, 42.0]), // Facing North away from South portal
    returnPortalPos: [0, 0, 42.0],
    portalPosInCity: [0, 0, 0],
    portalFacingInCity: 0,
    mood: {
      skyTint: "#22c55e",
      fogColor: "#dcfce7",
      fogNear: 55,
      fogFar: 180,
      ambientColor: "#86efac",
      lampColor: "#fef08a",
      musicId: "valley_birds",
    },
  },
  valley: {
    id: "green-valley",
    name: DISTRICTS.valley?.name || "Green Valley",
    subtitle: DISTRICTS.valley?.subtitle || "Nature & Zen Audio Lab",
    description: DISTRICTS.valley?.description || "Sprawling natural landscape with procedural foliage, ambient field recordings, and an acoustic zen garden.",
    isActive: true,
    arrivalPoint: [0, 1.2, 35.0],
    arrivalFacing: derivePortalOutwardFacing([0, 1.2, 35.0], [0, 0, 42.0]), // Facing North away from South portal
    returnPortalPos: [0, 0, 42.0],
    portalPosInCity: [0, 0, 0],
    portalFacingInCity: 0,
    mood: {
      skyTint: "#22c55e",
      fogColor: "#dcfce7",
      fogNear: 55,
      fogFar: 180,
      ambientColor: "#86efac",
      lampColor: "#fef08a",
      musicId: "valley_birds",
    },
  },
  skills: {
    id: "skills",
    name: DISTRICTS.skills.name,
    subtitle: DISTRICTS.skills.subtitle,
    description: DISTRICTS.skills.description,
    isActive: true,
    arrivalPoint: [0, 1.2, 20.0],
    arrivalFacing: derivePortalOutwardFacing([0, 1.2, 20.0], [0, 0, 26.0]), // Facing North away from South portal
    returnPortalPos: [0, 0, 26.0],
    portalPosInCity: [-12.01, 0, -60.97], // West arc of City Portal Plaza
    portalFacingInCity: -1.9635, // Facing East-South-East towards plaza center
    mood: {
      skyTint: "#a855f7",
      fogColor: "#1a1026",
      fogNear: 55,
      fogFar: 185,
      ambientColor: "#c084fc",
      lampColor: "#a855f7",
      musicId: "foundry_pulse",
    },
  },
  contact: {
    id: "contact",
    name: DISTRICTS.contact.name,
    subtitle: DISTRICTS.contact.subtitle,
    description: DISTRICTS.contact.description,
    isActive: true,
    arrivalPoint: [0, 1.2, 18],
    arrivalFacing: derivePortalOutwardFacing([0, 1.2, 18], [0, 0, 24]), // Facing North away from South portal
    returnPortalPos: [0, 0, 24],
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
WORLD_DISTRICTS["tech-foundry"] = WORLD_DISTRICTS.skills;
WORLD_DISTRICTS["comms-tower"] = WORLD_DISTRICTS.contact;
WORLD_DISTRICTS["valley"] = WORLD_DISTRICTS["green-valley"];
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
    position: [-(CITY_ROAD_CONFIG.curbX + 1.2), 0.2, -22],
    rotationY: -Math.PI / 2, // West sidewalk facing East towards the avenue
    label: "PORTAL PLAZA // 34 M",
    destinationName: "PORTAL PLAZA & ARCADE",
    targetPos: [0, 0, -56],
  },
  {
    id: "city-milestone-2",
    position: [CITY_ROAD_CONFIG.curbX + 1.2, 0.2, -42],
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

export function getDistrictArrivalFacing(districtId: string): number {
  const district = WORLD_DISTRICTS[districtId];
  return district ? district.arrivalFacing : Math.PI;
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
