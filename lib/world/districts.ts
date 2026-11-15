/**
 * lib/world/districts.ts
 *
 * CANONICAL DISTRICT REGISTRY (Single Source of Truth)
 *
 * Defines all world districts, colors, single portal locations, single kiosks,
 * and arrival pads for any-to-any travel.
 * Adding or modifying a district here is a 100% data-only change.
 */

import { DISTRICTS as CONTENT_DISTRICTS } from "@/lib/content";

export interface DistrictRegistryEntry {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  badge: string;
  caption: string;
  color: string;           // Primary theme & portal glow color
  secondaryColor: string;  // Swirl vortex accent color
  centerColor: string;     // Singularity core color
  isActive: boolean;
  arrivalPoint: [number, number, number];
  arrivalFacing: number;   // Radians: 0 = North (-Z), Math.PI = South (+Z)
  portalPos: [number, number, number]; // Exactly ONE portal per district
  portalFacing: number;    // Portal arch orientation
  kioskPos: [number, number, number];  // Exactly ONE kiosk per district
  kioskFacing: number;     // Kiosk console orientation
  arrivalPadRadius: number;
}

export const DISTRICT_REGISTRY: Record<string, DistrictRegistryEntry> = {
  city: {
    id: "city",
    name: CONTENT_DISTRICTS.city.name,
    subtitle: CONTENT_DISTRICTS.city.subtitle,
    description: CONTENT_DISTRICTS.city.description,
    badge: CONTENT_DISTRICTS.city.badge || "CENTRAL HUB",
    caption: CONTENT_DISTRICTS.city.caption || "CAREER PROFILE // VERIFIED QA DOSSIER",
    color: "#10b981",          // Emerald green
    secondaryColor: "#00f0ff", // Electric cyan
    centerColor: "#ffffff",
    isActive: true,
    arrivalPoint: [0, 1.2, -50.0], // South entrance of Portal Plaza (18m south of portal)
    arrivalFacing: Math.PI,        // Facing South down the avenue
    portalPos: [0, 0, -68.0],      // Single portal at North arc of Portal Plaza, backed by central landmark tower
    portalFacing: 0,               // Facing South into Portal Plaza (+Z)
    kioskPos: [4.5, 0.2, -50.0],   // East sidewalk near arrival point
    kioskFacing: -Math.PI / 2,     // Facing West towards the plaza center
    arrivalPadRadius: 2.2,
  },
  arcade: {
    id: "arcade",
    name: CONTENT_DISTRICTS.arcade.name,
    subtitle: CONTENT_DISTRICTS.arcade.subtitle,
    description: CONTENT_DISTRICTS.arcade.description,
    badge: CONTENT_DISTRICTS.arcade.badge || "PORTFOLIO & GAMES",
    caption: CONTENT_DISTRICTS.arcade.caption || "ARCADE PLAZA // FEATURED PROJECTS",
    color: "#00f0ff",          // Neon cyan
    secondaryColor: "#a855f7", // Cyber purple
    centerColor: "#ffffff",
    isActive: true,
    arrivalPoint: [0, 1.2, 24.0], // 7m north of portal, outside trigger volume
    arrivalFacing: 0,             // Facing North towards Holo-Tower
    portalPos: [0, 0, 31.0],      // Single portal at South perimeter against South enclosure wall
    portalFacing: Math.PI,        // Facing North into plaza
    kioskPos: [3.5, 0, 24.0],     // East side near arrival pad
    kioskFacing: -Math.PI / 2,    // Facing West
    arrivalPadRadius: 2.0,
  },
  skills: {
    id: "skills",
    name: CONTENT_DISTRICTS.skills.name,
    subtitle: CONTENT_DISTRICTS.skills.subtitle,
    description: CONTENT_DISTRICTS.skills.description,
    badge: CONTENT_DISTRICTS.skills.badge || "SKILLS & FORGE",
    caption: CONTENT_DISTRICTS.skills.caption || "FOUNDRY LAB // SHADER SANDBOX",
    color: "#a855f7",          // Foundry purple
    secondaryColor: "#f97316", // Forge orange
    centerColor: "#ffffff",
    isActive: true,
    arrivalPoint: [0, 1.2, 19.0], // 7m north of portal, outside trigger volume
    arrivalFacing: 0,             // Facing North towards Holo-Orbit
    portalPos: [0, 0, 26.0],      // Single portal at South perimeter against solid bulkhead
    portalFacing: Math.PI,        // Facing North into foundry
    kioskPos: [3.5, 0, 19.0],     // East walkway near arrival pad
    kioskFacing: -Math.PI / 2,    // Facing West
    arrivalPadRadius: 2.0,
  },
  contact: {
    id: "contact",
    name: CONTENT_DISTRICTS.contact.name,
    subtitle: CONTENT_DISTRICTS.contact.subtitle,
    description: CONTENT_DISTRICTS.contact.description,
    badge: CONTENT_DISTRICTS.contact.badge || "DIRECT DISPATCH",
    caption: CONTENT_DISTRICTS.contact.caption || "ROYAL CYBER POST // SECURE RELAY",
    color: "#ec4899",          // Comms pink
    secondaryColor: "#3b82f6", // Transmission blue
    centerColor: "#ffffff",
    isActive: true,
    arrivalPoint: [0, 1.2, 17.0], // 7m north of portal, outside trigger volume
    arrivalFacing: 0,             // Facing North towards Spire
    portalPos: [0, 0, 24.0],      // Single portal at South perimeter against solid bulkhead
    portalFacing: Math.PI,        // Facing North into spire plaza
    kioskPos: [3.5, 0, 17.0],     // East walkway near arrival pad
    kioskFacing: -Math.PI / 2,    // Facing West
    arrivalPadRadius: 2.0,
  },
  "green-valley": {
    id: "green-valley",
    name: CONTENT_DISTRICTS["green-valley"]?.name || "Green Valley",
    subtitle: CONTENT_DISTRICTS["green-valley"]?.subtitle || "Nature & Zen Audio Lab",
    description: CONTENT_DISTRICTS["green-valley"]?.description || "Sprawling natural landscape with procedural foliage, ambient field recordings, and an acoustic zen garden.",
    badge: CONTENT_DISTRICTS["green-valley"]?.badge || "EXPANSION",
    caption: CONTENT_DISTRICTS["green-valley"]?.caption || "ACOUSTIC ZEN // PROCEDURAL BIOME",
    color: "#22c55e",          // Emerald green
    secondaryColor: "#eab308", // Sun yellow
    centerColor: "#ffffff",
    isActive: true,            // Active district
    arrivalPoint: [0, 1.2, 35.0], // 7m North of portal, outside trigger volume
    arrivalFacing: 0,             // Facing North into valley
    portalPos: [0, 0, 42.0],      // Single portal at South perimeter against rocky cliff
    portalFacing: Math.PI,        // Facing North into valley
    kioskPos: [3.5, 0.3, 35.0],     // East side near arrival pad
    kioskFacing: -Math.PI / 2,    // Facing West
    arrivalPadRadius: 2.0,
  },
  valley: {
    id: "green-valley",
    name: CONTENT_DISTRICTS.valley?.name || "Green Valley",
    subtitle: CONTENT_DISTRICTS.valley?.subtitle || "Nature & Zen Audio Lab",
    description: CONTENT_DISTRICTS.valley?.description || "Sprawling natural landscape with procedural foliage, ambient field recordings, and an acoustic zen garden.",
    badge: CONTENT_DISTRICTS.valley?.badge || "EXPANSION",
    caption: CONTENT_DISTRICTS.valley?.caption || "ACOUSTIC ZEN // PROCEDURAL BIOME",
    color: "#22c55e",
    secondaryColor: "#eab308",
    centerColor: "#ffffff",
    isActive: true,
    arrivalPoint: [0, 1.2, 35.0],
    arrivalFacing: 0,
    portalPos: [0, 0, 42.0],
    portalFacing: Math.PI,
    kioskPos: [3.5, 0.3, 35.0],
    kioskFacing: -Math.PI / 2,
    arrivalPadRadius: 2.0,
  },
};

// Aliases for compatibility
DISTRICT_REGISTRY["tech-foundry"] = DISTRICT_REGISTRY.skills;
DISTRICT_REGISTRY["comms-tower"] = DISTRICT_REGISTRY.contact;


// Optional E2E/test fixture expansion entries for testing 6 destinations
const FIXTURE_EXTRA_DISTRICTS: DistrictRegistryEntry[] = [
  {
    id: "outpost",
    name: "Outpost Zero",
    subtitle: "Frontier Listening Station",
    description: "Deep-range signal telemetry and network latency testbed perched on the northern boundary ridges.",
    badge: "EXPANSION",
    caption: "TELEMETRY LAB // SIGNAL ARRAY",
    color: "#f59e0b",
    secondaryColor: "#ef4444",
    centerColor: "#ffffff",
    isActive: false,
    arrivalPoint: [0, 1.2, 0],
    arrivalFacing: 0,
    portalPos: [0, 0, 20],
    portalFacing: Math.PI,
    kioskPos: [3.5, 0, 0],
    kioskFacing: -Math.PI / 2,
    arrivalPadRadius: 2.0,
  },
  {
    id: "observatory",
    name: "Zenith Spire",
    subtitle: "High-Altitude Atmospheric Array",
    description: "Multi-spectral planetary sensors and orbital telemetry hub surveying the upper world boundary.",
    badge: "EXPANSION",
    caption: "ZENITH OBSERVATORY // SKY SCAN",
    color: "#06b6d4",
    secondaryColor: "#3b82f6",
    centerColor: "#ffffff",
    isActive: false,
    arrivalPoint: [0, 1.2, 0],
    arrivalFacing: 0,
    portalPos: [0, 0, 20],
    portalFacing: Math.PI,
    kioskPos: [3.5, 0, 0],
    kioskFacing: -Math.PI / 2,
    arrivalPadRadius: 2.0,
  },
];

/**
 * Returns all district registry entries as a deduplicated ordered list.
 */
export function getAllDistricts(): DistrictRegistryEntry[] {
  const seen = new Set<string>();
  const res: DistrictRegistryEntry[] = [];
  for (const d of Object.values(DISTRICT_REGISTRY)) {
    if (!seen.has(d.id)) {
      seen.add(d.id);
      res.push(d);
    }
  }
  return res;
}

/**
 * Returns only currently active districts capable of travel.
 */
export function getActiveDistricts(): DistrictRegistryEntry[] {
  return getAllDistricts().filter((d) => d.isActive);
}

/**
 * Returns available travel destinations from a given source district.
 * Always excludes the current district, adapting cleanly to 1..N entries.
 * Supports E2E test fixture ?kioskDestinations=6 to audit layout density.
 */
export function getAvailableDestinations(currentDistrictId: string, fixtureCount?: number): DistrictRegistryEntry[] {
  const normalizedCurrentId = currentDistrictId === "valley" ? "green-valley" : currentDistrictId;
  let list = getAllDistricts().filter((d) => d.id !== normalizedCurrentId && d.id !== currentDistrictId);
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
    try {
      const params = new URLSearchParams(window.location.search);
      const count = fixtureCount ?? (params.has("kioskDestinations") ? parseInt(params.get("kioskDestinations")!, 10) : undefined);
      if (count === 6) {
        list = [...list, ...FIXTURE_EXTRA_DISTRICTS].slice(0, 6);
      }
    } catch {
      // Ignore
    }
  }
  return list;
}

/**
 * Retrieves registry entry for a specific district ID, falling back to City.
 */
export function getDistrict(id: string): DistrictRegistryEntry {
  const normalizedId = id === "valley" ? "green-valley" : id;
  return DISTRICT_REGISTRY[normalizedId] || DISTRICT_REGISTRY[id] || DISTRICT_REGISTRY.city;
}

/**
 * Validates whether a district ID exists and is active.
 */
export function isDistrictActive(id: string): boolean {
  const normalizedId = id === "valley" ? "green-valley" : id;
  return !!DISTRICT_REGISTRY[normalizedId]?.isActive;
}
