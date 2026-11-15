import { DistrictContent } from "../types";

// =========================================================================
// CANONICAL 3D WORLD DISTRICTS METADATA
// =========================================================================
export const DISTRICTS: Record<string, DistrictContent> = {
  city: {
    id: "city",
    name: "Central Block",
    subtitle: "Career Dossier & Avenue",
    description:
      "Main urban boulevard featuring the interactive career dossier billboard, urban architecture, and the northern Portal Gateway Plaza.",
    badge: "CENTRAL HUB",
    caption: "CAREER PROFILE // VERIFIED QA DOSSIER",
  },
  arcade: {
    id: "arcade",
    name: "Arcade District",
    subtitle: "Cyber Plaza & Retro Games",
    description:
      "Futuristic neon plaza equipped with playable retro arcade cabinets, floating project pods, a central hologram tower, and cyber perimeter towers.",
    badge: "PORTFOLIO & GAMES",
    caption: "ARCADE PLAZA // FEATURED PROJECTS",
  },
  "green-valley": {
    id: "green-valley",
    name: "Green Valley",
    subtitle: "Nature & Zen Audio Lab",
    description:
      "Sprawling natural landscape with procedural foliage, ambient field recordings, and an acoustic zen garden.",
    badge: "EXPANSION",
    caption: "ACOUSTIC ZEN // PROCEDURAL BIOME",
  },
  valley: {
    id: "green-valley",
    name: "Green Valley",
    subtitle: "Nature & Zen Audio Lab",
    description:
      "Sprawling natural landscape with procedural foliage, ambient field recordings, and an acoustic zen garden.",
    badge: "EXPANSION",
    caption: "ACOUSTIC ZEN // PROCEDURAL BIOME",
  },
  skills: {
    id: "skills",
    name: "Tech Foundry",
    subtitle: "Skills Matrix & Shader Forge",
    description:
      "Industrial tech laboratory featuring interactive GPU shader demonstrations, live physics sandboxes, and skill matrices.",
    badge: "SKILLS & FORGE",
    caption: "FOUNDRY LAB // SHADER SANDBOX",
  },
  contact: {
    id: "contact",
    name: "Comms Tower",
    subtitle: "Transmission Hub & Direct Uplink",
    description:
      "High-altitude transmission spire with telemetry matrixes, direct messaging relays, and audio spectrograms.",
    badge: "DIRECT DISPATCH",
    caption: "ROYAL CYBER POST // SECURE RELAY",
  },
};
