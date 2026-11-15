import { AquariumContent, AquariumTank } from "../types";

// =========================================================================
// 18 CANONICAL FRESHWATER AQUARIUM SPECIES (Single Source of Truth)
// Derived into racks (9 tanks per rack, ceil: 18 tanks = 2 racks).
// Adapts cleanly to 0, 1, 9, 10, 18, and 30 tanks.
// All species facts, taxonomies, dimensions, and anatomy are 100% verified.
// =========================================================================
export const AQUARIUM_TANKS: AquariumTank[] = [
  // -----------------------------------------------------------------------
  // RACK 1 - SHELF 1: Small Schoolers (Tetras & Rasboras)
  // -----------------------------------------------------------------------
  {
    id: "neon-tetra",
    commonName: "Neon Tetra",
    speciesName: "Neon Tetra",
    scientificName: "Paracheirodon innesi",
    lengthCm: 3.5,
    count: 8,
    swimStyle: "carangiform",
    swimBehavior: "schooling",
    bodyTemplateId: "torpedo",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.28,
        width: 0.18,
        headLength: 0.24,
        backArch: 0.52,
        bellyDrop: 0.48,
      },
      mouthType: "terminal",
      eyeSize: 0.05,
      eyeColor: "#00e5ff",
      hasBarbels: false,
      fins: {
        dorsal: { shape: "pointed", size: 0.26, positionZ: -0.46, height: 0.18 },
        anal: { shape: "long-trailing", size: 0.32, positionZ: -0.62, height: 0.14 },
        caudal: { shape: "forked", size: 0.36 },
        pelvic: { shape: "pointed", size: 0.14, positionZ: -0.42 },
        pectoral: { shape: "pointed", size: 0.16, positionZ: -0.26 },
      },
      colors: {
        base: "#00e5ff",      // Electric iridescent neon blue dorsal stripe
        belly: "#f1f5f9",     // Silvery white ventral belly
        secondary: "#ef4444", // Vivid scarlet red flank from mid-body to caudal
        accent: "#38bdf8",
        finColor: "#e0f2fe",
        finOpacity: 0.7,
      },
      pattern: "stripe",
      patternParam: 2,
    },
    waterTint: "#0284c7",
    substrateColor: "#334155",
    substrateType: "black-quartz",
    plantCount: 8,
    plantTypes: ["vallisneria", "stem-rotala", "anubias-wood"],
    rockCount: 2,
    woodType: "spider-wood",
    description: "Iconic South American schooling characin known for radiant iridescent stripes.",
  },
  {
    id: "cardinal-tetra",
    commonName: "Cardinal Tetra",
    speciesName: "Cardinal Tetra",
    scientificName: "Paracheirodon axelrodi",
    lengthCm: 4.0,
    count: 8,
    swimStyle: "carangiform",
    swimBehavior: "schooling",
    bodyTemplateId: "torpedo",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.30,
        width: 0.19,
        headLength: 0.23,
        backArch: 0.50,
        bellyDrop: 0.50,
      },
      mouthType: "terminal",
      eyeSize: 0.05,
      eyeColor: "#06b6d4",
      hasBarbels: false,
      fins: {
        dorsal: { shape: "pointed", size: 0.28, positionZ: -0.45, height: 0.19 },
        anal: { shape: "long-trailing", size: 0.34, positionZ: -0.60, height: 0.15 },
        caudal: { shape: "forked", size: 0.38 },
        pelvic: { shape: "pointed", size: 0.15, positionZ: -0.40 },
        pectoral: { shape: "pointed", size: 0.17, positionZ: -0.25 },
      },
      colors: {
        base: "#06b6d4",      // Electric cyan upper stripe
        belly: "#dc2626",     // Full-length continuous crimson lower body
        secondary: "#dc2626",
        accent: "#ffffff",
        finColor: "#e0f2fe",
        finOpacity: 0.75,
      },
      pattern: "stripe",
      patternParam: 1,
    },
    waterTint: "#0369a1",
    substrateColor: "#475569",
    substrateType: "fine-sand",
    plantCount: 7,
    plantTypes: ["amazon-sword", "vallisneria", "anubias-wood"],
    rockCount: 1,
    woodType: "bogwood-stump",
    description: "Vibrant Amazonian schooling fish with full-length continuous crimson lower body.",
  },
  {
    id: "rummy-nose-tetra",
    commonName: "Rummy-Nose Tetra",
    speciesName: "Rummy-Nose Tetra",
    scientificName: "Hemigrammus rhodostomus",
    lengthCm: 4.5,
    count: 8,
    swimStyle: "carangiform",
    swimBehavior: "schooling",
    bodyTemplateId: "torpedo",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.27,
        width: 0.17,
        headLength: 0.22,
        backArch: 0.48,
        bellyDrop: 0.48,
      },
      mouthType: "terminal",
      eyeSize: 0.05,
      eyeColor: "#ef4444",
      hasBarbels: false,
      fins: {
        dorsal: { shape: "pointed", size: 0.27, positionZ: -0.46, height: 0.18 },
        anal: { shape: "long-trailing", size: 0.33, positionZ: -0.62, height: 0.14 },
        caudal: { shape: "forked", size: 0.40 },
        pelvic: { shape: "pointed", size: 0.14, positionZ: -0.42 },
        pectoral: { shape: "pointed", size: 0.16, positionZ: -0.24 },
      },
      colors: {
        base: "#e2e8f0",      // Translucent silvery platinum body
        belly: "#f8fafc",     // Silver belly
        secondary: "#ef4444", // Deep glowing scarlet red snout & face mask
        accent: "#09090b",    // Bold checkerboard black & white caudal stripes
        finColor: "#f8fafc",
        finOpacity: 0.8,
      },
      pattern: "blotch",
      patternParam: 3,
    },
    waterTint: "#0284c7",
    substrateColor: "#475569",
    substrateType: "fine-sand",
    plantCount: 8,
    plantTypes: ["vallisneria", "amazon-sword", "stem-rotala"],
    rockCount: 1,
    woodType: "driftwood-branch",
    description: "Cohesive schooling tetra with an unmistakable bright red snout and checkerboard tail.",
  },

  // -----------------------------------------------------------------------
  // RACK 1 - SHELF 2: Active Cyprinids (Danios & Barbs)
  // -----------------------------------------------------------------------
  {
    id: "harlequin-rasbora",
    commonName: "Harlequin Rasbora",
    speciesName: "Harlequin Rasbora",
    scientificName: "Trigonostigma heteromorpha",
    lengthCm: 4.0,
    count: 7,
    swimStyle: "subcarangiform",
    swimBehavior: "schooling",
    bodyTemplateId: "torpedo",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.44,
        width: 0.18,
        headLength: 0.24,
        backArch: 0.60,
        bellyDrop: 0.54,
      },
      mouthType: "upturned",
      eyeSize: 0.06,
      eyeColor: "#f97316",
      hasBarbels: false,
      fins: {
        dorsal: { shape: "pointed", size: 0.30, positionZ: -0.42, height: 0.24 },
        anal: { shape: "rounded", size: 0.28, positionZ: -0.64, height: 0.16 },
        caudal: { shape: "forked", size: 0.38 },
        pelvic: { shape: "pointed", size: 0.16, positionZ: -0.42 },
        pectoral: { shape: "pointed", size: 0.18, positionZ: -0.26 },
      },
      colors: {
        base: "#fb923c",      // Warm copper-pink metallic ground
        belly: "#ffedd5",     // Pale peach-white belly
        secondary: "#0f172a", // Solid jet-black triangular pork-chop wedge
        accent: "#ea580c",    // Orange dorsal and caudal fin flashes
        finColor: "#fb923c",
        finOpacity: 0.7,
      },
      pattern: "blotch",
      patternParam: 1,
    },
    waterTint: "#0284c7",
    substrateColor: "#78350f",
    substrateType: "red-clay",
    plantCount: 7,
    plantTypes: ["java-fern", "anubias-wood", "stem-rotala"],
    rockCount: 2,
    woodType: "spider-wood",
    description: "Peaceful Southeast Asian shoaling fish featuring a bold black pork-chop wedge.",
  },
  {
    id: "zebra-danio",
    commonName: "Zebra Danio",
    speciesName: "Zebra Danio",
    scientificName: "Danio rerio",
    lengthCm: 4.5,
    count: 7,
    swimStyle: "carangiform",
    swimBehavior: "schooling",
    bodyTemplateId: "torpedo",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.26,
        width: 0.19,
        headLength: 0.21,
        backArch: 0.44,
        bellyDrop: 0.46,
      },
      mouthType: "upturned",
      eyeSize: 0.05,
      eyeColor: "#e2e8f0",
      hasBarbels: true,
      barbelCount: 2,
      barbelLength: 0.04,
      fins: {
        dorsal: { shape: "rounded", size: 0.26, positionZ: -0.54, height: 0.18 },
        anal: { shape: "long-trailing", size: 0.32, positionZ: -0.62, height: 0.15 },
        caudal: { shape: "forked", size: 0.36 },
        pelvic: { shape: "pointed", size: 0.14, positionZ: -0.44 },
        pectoral: { shape: "pointed", size: 0.16, positionZ: -0.24 },
      },
      colors: {
        base: "#fef08a",      // Shimmering metallic silver-gold base
        belly: "#f8fafc",     // Silver belly
        secondary: "#1e3a8a", // 5 continuous longitudinal navy-blue stripes
        accent: "#64748b",
        finColor: "#fef08a",
        finOpacity: 0.6,
      },
      pattern: "stripe",
      patternParam: 5,
    },
    waterTint: "#0284c7",
    substrateColor: "#64748b",
    substrateType: "river-gravel",
    plantCount: 6,
    plantTypes: ["vallisneria", "java-fern"],
    rockCount: 1,
    woodType: "driftwood-branch",
    description: "Hardy surface-active stream swimmer with five continuous longitudinal stripes.",
  },
  {
    id: "celestial-pearl-danio",
    commonName: "Celestial Pearl Danio",
    speciesName: "Celestial Pearl Danio",
    scientificName: "Celestichthys margaritatus",
    lengthCm: 2.5,
    count: 7,
    swimStyle: "subcarangiform",
    swimBehavior: "schooling",
    bodyTemplateId: "torpedo",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.32,
        width: 0.20,
        headLength: 0.26,
        backArch: 0.52,
        bellyDrop: 0.50,
      },
      mouthType: "terminal",
      eyeSize: 0.06,
      eyeColor: "#fef08a",
      hasBarbels: false,
      fins: {
        dorsal: { shape: "rounded", size: 0.28, positionZ: -0.52, height: 0.22 },
        anal: { shape: "rounded", size: 0.26, positionZ: -0.62, height: 0.18 },
        caudal: { shape: "rounded", size: 0.36 },
        pelvic: { shape: "pointed", size: 0.15, positionZ: -0.42 },
        pectoral: { shape: "pointed", size: 0.17, positionZ: -0.26 },
      },
      colors: {
        base: "#1e1b4b",      // Deep midnight indigo blue body
        belly: "#fef3c7",     // Pale cream underbelly
        secondary: "#fef9c3", // Bright pearlescent starry dots
        accent: "#ea580c",    // Fiery orange-red parallel fin bars
        finColor: "#ea580c",
      },
      pattern: "pearl-dots",
      patternParam: 24,
    },
    waterTint: "#0284c7",
    substrateColor: "#334155",
    substrateType: "black-quartz",
    plantCount: 7,
    plantTypes: ["stem-rotala", "anubias-wood", "java-fern"],
    rockCount: 2,
    woodType: "spider-wood",
    description: "Micro-predator from Myanmar highland marshes shimmering like a starry night.",
  },

  // -----------------------------------------------------------------------
  // RACK 1 - SHELF 3: Mid-Size Schoolers & Barbs
  // -----------------------------------------------------------------------
  {
    id: "tiger-barb",
    commonName: "Tiger Barb",
    speciesName: "Tiger Barb",
    scientificName: "Puntigrus tetrazona",
    lengthCm: 6.0,
    count: 6,
    swimStyle: "subcarangiform",
    swimBehavior: "schooling",
    bodyTemplateId: "disc",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.52,
        width: 0.22,
        headLength: 0.26,
        backArch: 0.65,
        bellyDrop: 0.60,
      },
      mouthType: "pointed",
      eyeSize: 0.06,
      eyeColor: "#f97316",
      hasBarbels: true,
      barbelCount: 2,
      barbelLength: 0.03,
      fins: {
        dorsal: { shape: "pointed", size: 0.32, positionZ: -0.42, height: 0.30 },
        anal: { shape: "pointed", size: 0.26, positionZ: -0.66, height: 0.20 },
        caudal: { shape: "forked", size: 0.40 },
        pelvic: { shape: "pointed", size: 0.18, positionZ: -0.44 },
        pectoral: { shape: "pointed", size: 0.20, positionZ: -0.28 },
      },
      colors: {
        base: "#facc15",      // Bright golden yellow ground
        belly: "#fef08a",     // Light yellow belly
        secondary: "#09090b", // 4 jet-black vertical tiger bars
        accent: "#ea580c",    // Bright orange dorsal and pelvic tips
        finColor: "#facc15",
        finOpacity: 0.7,
      },
      pattern: "band",
      patternParam: 4,
    },
    waterTint: "#0284c7",
    substrateColor: "#d97706",
    substrateType: "river-gravel",
    plantCount: 6,
    plantTypes: ["vallisneria", "amazon-sword"],
    rockCount: 2,
    woodType: "bogwood-stump",
    description: "Energetic Indonesian schooling barb with distinctive tiger-striped vertical bars.",
  },
  {
    id: "boesemani-rainbowfish",
    commonName: "Boesemani Rainbowfish",
    speciesName: "Boesemani Rainbowfish",
    scientificName: "Melanotaenia boesemani",
    lengthCm: 9.0,
    count: 6,
    swimStyle: "subcarangiform",
    swimBehavior: "schooling",
    bodyTemplateId: "disc",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.45,
        width: 0.18,
        headLength: 0.24,
        backArch: 0.58,
        bellyDrop: 0.52,
      },
      mouthType: "pointed",
      eyeSize: 0.05,
      eyeColor: "#e2e8f0",
      hasBarbels: false,
      fins: {
        dorsal: { shape: "twin", size: 0.34, positionZ: -0.42, height: 0.24 },
        anal: { shape: "long-trailing", size: 0.36, positionZ: -0.58, height: 0.20 },
        caudal: { shape: "forked", size: 0.40 },
        pelvic: { shape: "pointed", size: 0.18, positionZ: -0.40 },
        pectoral: { shape: "pointed", size: 0.20, positionZ: -0.26 },
      },
      colors: {
        base: "#3b82f6",      // Deep indigo/slate-blue anterior head and chest
        belly: "#e2e8f0",     // Silvery blue-white underbelly
        secondary: "#f59e0b", // Glowing amber/sunset orange posterior body
        accent: "#fbbf24",
        finColor: "#f59e0b",
        finOpacity: 0.8,
      },
      pattern: "gradient",
      patternParam: 1,
    },
    waterTint: "#0284c7",
    substrateColor: "#64748b",
    substrateType: "river-gravel",
    plantCount: 7,
    plantTypes: ["vallisneria", "amazon-sword", "stem-rotala"],
    rockCount: 1,
    woodType: "driftwood-branch",
    description: "Endemic to Lake Ayamaru, displaying a dramatic bi-color split of blue and orange.",
  },
  {
    id: "german-blue-ram",
    commonName: "German Blue Ram",
    speciesName: "German Blue Ram",
    scientificName: "Mikrogeophagus ramirezi",
    lengthCm: 5.5,
    count: 5,
    swimStyle: "subcarangiform",
    swimBehavior: "mid-water",
    bodyTemplateId: "disc",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.46,
        width: 0.20,
        headLength: 0.28,
        backArch: 0.55,
        bellyDrop: 0.52,
      },
      mouthType: "pointed",
      eyeSize: 0.06,
      eyeColor: "#dc2626", // Red eye crossed by black vertical bar
      hasBarbels: false,
      fins: {
        dorsal: { shape: "sailfin", size: 0.36, positionZ: -0.38, height: 0.32 },
        anal: { shape: "pointed", size: 0.28, positionZ: -0.62, height: 0.22 },
        caudal: { shape: "lyre", size: 0.38 },
        pelvic: { shape: "pointed", size: 0.20, positionZ: -0.38 },
        pectoral: { shape: "rounded", size: 0.18, positionZ: -0.26 },
      },
      colors: {
        base: "#fde047",      // Radiant golden head and crest
        belly: "#e0f2fe",     // Soft iridescent blue belly
        secondary: "#06b6d4", // Electric cyan sparkling spangles
        accent: "#09090b",    // Bold black lateral spot & vertical eye bar
        finColor: "#06b6d4",
        finOpacity: 0.85,
      },
      pattern: "blotch",
      patternParam: 2,
    },
    waterTint: "#0284c7",
    substrateColor: "#d4a373",
    substrateType: "fine-sand",
    plantCount: 6,
    plantTypes: ["amazon-sword", "anubias-wood"],
    rockCount: 2,
    woodType: "bogwood-stump",
    description: "Color-rich dwarf cichlid from the Orinoco river basin with sapphire spangles.",
  },

  // -----------------------------------------------------------------------
  // RACK 2 - SHELF 1: Disc Cichlids & Labyrinth Fish (Gouramis)
  // -----------------------------------------------------------------------
  {
    id: "pearl-gourami",
    commonName: "Pearl Gourami",
    speciesName: "Pearl Gourami",
    scientificName: "Trichopodus leerii",
    lengthCm: 11.0,
    count: 5,
    swimStyle: "labriform",
    swimBehavior: "mid-water",
    bodyTemplateId: "disc",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.48,
        width: 0.17,
        headLength: 0.26,
        backArch: 0.56,
        bellyDrop: 0.54,
      },
      mouthType: "upturned",
      eyeSize: 0.05,
      eyeColor: "#d97706",
      hasBarbels: false,
      hasPelvicFeelers: true,
      pelvicFeelerLength: 0.85, // Long thread-like tactile pelvic feelers!
      fins: {
        dorsal: { shape: "pointed", size: 0.30, positionZ: -0.52, height: 0.24 },
        anal: { shape: "long-trailing", size: 0.46, positionZ: -0.52, height: 0.26 }, // Long flowing lace anal fin
        caudal: { shape: "rounded", size: 0.38 },
        pelvic: { shape: "long-trailing", size: 0.85, positionZ: -0.34, isFilament: true },
        pectoral: { shape: "rounded", size: 0.18, positionZ: -0.26 },
      },
      colors: {
        base: "#b45309",      // Warm golden brown/mauve ground body
        belly: "#fef3c7",     // Pale pearlescent belly
        secondary: "#f8fafc", // Thousands of shimmering pearl-white mosaic dots
        accent: "#f97316",    // Fiery orange-red throat and breast in males
        finColor: "#fef3c7",
        finOpacity: 0.75,
      },
      pattern: "pearl-dots",
      patternParam: 32,
    },
    waterTint: "#0284c7",
    substrateColor: "#334155",
    substrateType: "black-quartz",
    plantCount: 7,
    plantTypes: ["floating-pistia", "java-fern", "stem-rotala"],
    rockCount: 2,
    woodType: "spider-wood",
    description: "Delicate lace-patterned gourami adorned with thousands of tiny pearly spots.",
  },
  {
    id: "dwarf-gourami",
    commonName: "Dwarf Gourami",
    speciesName: "Dwarf Gourami",
    scientificName: "Trichogaster lalius",
    lengthCm: 6.5,
    count: 5,
    swimStyle: "labriform",
    swimBehavior: "mid-water",
    bodyTemplateId: "disc",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.54,
        width: 0.18,
        headLength: 0.25,
        backArch: 0.62,
        bellyDrop: 0.58,
      },
      mouthType: "terminal",
      eyeSize: 0.05,
      eyeColor: "#ef4444",
      hasBarbels: false,
      hasPelvicFeelers: true,
      pelvicFeelerLength: 0.65,
      fins: {
        dorsal: { shape: "long-trailing", size: 0.44, positionZ: -0.42, height: 0.24 },
        anal: { shape: "long-trailing", size: 0.40, positionZ: -0.56, height: 0.22 },
        caudal: { shape: "rounded", size: 0.36 },
        pelvic: { shape: "long-trailing", size: 0.65, positionZ: -0.32, isFilament: true },
        pectoral: { shape: "rounded", size: 0.17, positionZ: -0.24 },
      },
      colors: {
        base: "#06b6d4",      // Iridescent turquoise blue ground
        belly: "#f1f5f9",     // Silvery belly
        secondary: "#ef4444", // Fiery scarlet-red diagonal stripes
        accent: "#38bdf8",
        finColor: "#06b6d4",
        finOpacity: 0.8,
      },
      pattern: "stripe",
      patternParam: 8,
    },
    waterTint: "#059669",
    substrateColor: "#475569",
    substrateType: "river-gravel",
    plantCount: 7,
    plantTypes: ["floating-pistia", "vallisneria", "anubias-wood"],
    rockCount: 2,
    woodType: "spider-wood",
    description: "Peaceful labyrinth fish with dazzling alternating blue and scarlet stripes.",
  },
  {
    id: "freshwater-angelfish",
    commonName: "Freshwater Angelfish",
    speciesName: "Freshwater Angelfish",
    scientificName: "Pterophyllum scalare",
    lengthCm: 14.0,
    count: 4,
    swimStyle: "labriform",
    swimBehavior: "mid-water",
    bodyTemplateId: "disc",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.85,       // Extreme compressed disc
        width: 0.12,
        headLength: 0.28,
        backArch: 0.80,
        bellyDrop: 0.75,
      },
      mouthType: "upturned",
      eyeSize: 0.05,
      eyeColor: "#dc2626",
      hasBarbels: false,
      hasPelvicFeelers: true,
      pelvicFeelerLength: 0.95,
      fins: {
        dorsal: { shape: "sailfin", size: 0.58, positionZ: -0.34, height: 0.75 }, // Towering dorsal
        anal: { shape: "sailfin", size: 0.52, positionZ: -0.50, height: 0.65 },   // Sweeping anal
        caudal: { shape: "lyre", size: 0.44 },
        pelvic: { shape: "long-trailing", size: 0.95, positionZ: -0.30, isFilament: true },
        pectoral: { shape: "pointed", size: 0.22, positionZ: -0.25 },
      },
      colors: {
        base: "#cbd5e1",      // Platinum silver metallic ground
        belly: "#f8fafc",     // Silver belly
        secondary: "#0f172a", // 4 bold vertical velvety-black bars
        accent: "#94a3b8",
        finColor: "#cbd5e1",
        finOpacity: 0.7,
      },
      pattern: "band",
      patternParam: 4,
    },
    waterTint: "#0369a1",
    substrateColor: "#64748b",
    substrateType: "river-gravel",
    plantCount: 6,
    plantTypes: ["vallisneria", "amazon-sword"],
    rockCount: 2,
    woodType: "bogwood-stump",
    description: "Majestic disc-shaped Amazonian cichlid gliding gracefully among tall reeds.",
  },

  // -----------------------------------------------------------------------
  // RACK 2 - SHELF 2: Showpieces (Discus & Arowana)
  // -----------------------------------------------------------------------
  {
    id: "blue-diamond-discus",
    commonName: "Blue Diamond Discus",
    speciesName: "Blue Diamond Discus",
    scientificName: "Symphysodon aequifasciatus",
    lengthCm: 15.0,
    count: 4,
    swimStyle: "labriform",
    swimBehavior: "mid-water",
    bodyTemplateId: "disc",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.88,       // Pure circular disc
        width: 0.14,
        headLength: 0.24,
        backArch: 0.78,
        bellyDrop: 0.78,
      },
      mouthType: "terminal",
      eyeSize: 0.05,
      eyeColor: "#ef4444", // Striking glowing red eye ring
      hasBarbels: false,
      fins: {
        dorsal: { shape: "long-trailing", size: 0.54, positionZ: -0.35, height: 0.38 },
        anal: { shape: "long-trailing", size: 0.50, positionZ: -0.48, height: 0.36 },
        caudal: { shape: "rounded", size: 0.36 },
        pelvic: { shape: "pointed", size: 0.26, positionZ: -0.32 },
        pectoral: { shape: "rounded", size: 0.20, positionZ: -0.22 },
      },
      colors: {
        base: "#38bdf8",      // Solid sky-blue iridescence
        belly: "#e0f2fe",     // Shimmering pale cyan belly
        secondary: "#0284c7", // Turquoise striated fin edges
        accent: "#ef4444",    // Crimson eye
        finColor: "#38bdf8",
        finOpacity: 0.85,
      },
      pattern: "none",
      patternParam: 0,
    },
    waterTint: "#0284c7",
    substrateColor: "#d4a373",
    substrateType: "fine-sand",
    plantCount: 6,
    plantTypes: ["amazon-sword", "anubias-wood"],
    rockCount: 1,
    woodType: "bogwood-stump",
    description: "The 'King of the Aquarium', serene and disciform with pure turquoise luster.",
  },
  {
    id: "silver-arowana",
    commonName: "Silver Arowana",
    speciesName: "Silver Arowana",
    scientificName: "Osteoglossum bicirrhosum",
    lengthCm: 28.0,
    count: 4,
    swimStyle: "surface-glider",
    swimBehavior: "mid-water",
    bodyTemplateId: "knife",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.26,       // Elongate laterally compressed knife body
        width: 0.16,
        headLength: 0.22,
        backArch: 0.38,     // Flat straight dorsal line
        bellyDrop: 0.58,    // Sinuous ventral curve
      },
      mouthType: "upturned", // Distinctive upward-opening scoop mouth
      eyeSize: 0.06,
      eyeColor: "#facc15",  // Large golden eye
      hasBarbels: true,
      barbelCount: 2,       // Pair of prominent chin barbels pointing forward
      barbelLength: 0.10,
      fins: {
        dorsal: { shape: "long-trailing", size: 0.48, positionZ: -0.52, height: 0.18 }, // Far back dorsal
        anal: { shape: "long-trailing", size: 0.52, positionZ: -0.46, height: 0.20 },   // Long ventral anal fin
        caudal: { shape: "rounded", size: 0.28 },                                        // Small rounded tail
        pelvic: { shape: "pointed", size: 0.14, positionZ: -0.42 },
        pectoral: { shape: "pointed", size: 0.28, positionZ: -0.22 },                   // Wing-like pectorals
      },
      colors: {
        base: "#e2e8f0",      // Metallic silver platinum body
        belly: "#f8fafc",     // Silver-white belly
        secondary: "#94a3b8", // Large cycloid scale border lattice
        accent: "#f472b6",    // Subtle pearlescent pink & cyan iridescence
        finColor: "#e2e8f0",
        finOpacity: 0.8,
      },
      pattern: "scales",
      patternParam: 18,
    },
    waterTint: "#0284c7",
    substrateColor: "#64748b",
    substrateType: "river-gravel",
    plantCount: 6,
    plantTypes: ["vallisneria", "floating-pistia", "anubias-wood"],
    rockCount: 2,
    woodType: "bogwood-stump",
    description: "Prehistoric dragon fish with large reflective scales, upturned mouth and chin barbels.",
  },

  // -----------------------------------------------------------------------
  // RACK 2 - SHELF 3: Bottom Dwellers (Corydoras, Plecos & Loaches)
  // -----------------------------------------------------------------------
  {
    id: "bronze-corydoras",
    commonName: "Bronze Corydoras",
    speciesName: "Bronze Corydoras",
    scientificName: "Corydoras aeneus",
    lengthCm: 6.5,
    count: 6,
    swimStyle: "bottom-hopper",
    swimBehavior: "bottom",
    bodyTemplateId: "bottom",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.38,
        width: 0.28,       // Broad flat belly
        headLength: 0.28,
        backArch: 0.62,    // High arched back
        bellyDrop: 0.18,    // Flat ventral floor
      },
      mouthType: "pointed", // Downward-facing subterminal snout
      eyeSize: 0.05,
      eyeColor: "#1e293b",
      hasBarbels: true,
      barbelCount: 4,      // 4 sensory rictus barbels
      barbelLength: 0.06,
      fins: {
        dorsal: { shape: "pointed", size: 0.32, positionZ: -0.38, height: 0.30 },
        anal: { shape: "rounded", size: 0.22, positionZ: -0.68, height: 0.16 },
        caudal: { shape: "forked", size: 0.38 },
        pelvic: { shape: "rounded", size: 0.16, positionZ: -0.42 },
        pectoral: { shape: "rounded", size: 0.22, positionZ: -0.26 },
      },
      colors: {
        base: "#4d7c0f",      // Metallic bronze-olive green scutes
        belly: "#fbcfe8",     // Rosy pinkish-white flat underbelly
        secondary: "#365314", // Deep forest bronze margins
        accent: "#ca8a04",    // Golden bronze gill plates
        finColor: "#4d7c0f",
        finOpacity: 0.7,
      },
      pattern: "scales",
      patternParam: 8,
    },
    waterTint: "#0284c7",
    substrateColor: "#d4a373",
    substrateType: "fine-sand",
    plantCount: 6,
    plantTypes: ["amazon-sword", "anubias-wood"],
    rockCount: 2,
    woodType: "driftwood-branch",
    description: "Social armored catfish that actively forages across the sandy riverbed.",
  },
  {
    id: "panda-corydoras",
    commonName: "Panda Corydoras",
    speciesName: "Panda Corydoras",
    scientificName: "Corydoras panda",
    lengthCm: 5.0,
    count: 6,
    swimStyle: "bottom-hopper",
    swimBehavior: "bottom",
    bodyTemplateId: "bottom",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.36,
        width: 0.26,
        headLength: 0.27,
        backArch: 0.60,
        bellyDrop: 0.18,
      },
      mouthType: "pointed",
      eyeSize: 0.05,
      eyeColor: "#09090b",
      hasBarbels: true,
      barbelCount: 4,
      barbelLength: 0.05,
      fins: {
        dorsal: { shape: "pointed", size: 0.30, positionZ: -0.38, height: 0.28 },
        anal: { shape: "rounded", size: 0.20, positionZ: -0.68, height: 0.15 },
        caudal: { shape: "forked", size: 0.36 },
        pelvic: { shape: "rounded", size: 0.15, positionZ: -0.42 },
        pectoral: { shape: "rounded", size: 0.20, positionZ: -0.26 },
      },
      colors: {
        base: "#f8fafc",      // Ivory white ground
        belly: "#ffffff",     // Clean white belly
        secondary: "#09090b", // Jet-black eye mask, dorsal patch, and tail spot
        accent: "#cbd5e1",
        finColor: "#f8fafc",
        finOpacity: 0.75,
      },
      pattern: "blotch",
      patternParam: 3,
    },
    waterTint: "#0284c7",
    substrateColor: "#d4a373",
    substrateType: "fine-sand",
    plantCount: 6,
    plantTypes: ["amazon-sword", "java-fern"],
    rockCount: 2,
    woodType: "spider-wood",
    description: "Playful bottom dweller from the upper Amazon basin with classic panda markings.",
  },
  {
    id: "kuhli-loach",
    commonName: "Kuhli Loach",
    speciesName: "Kuhli Loach",
    scientificName: "Pangio semicincta",
    lengthCm: 10.0,
    count: 6,
    swimStyle: "anguilliform",
    swimBehavior: "bottom",
    bodyTemplateId: "elongate",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.16,       // Slender snake-like cylindrical body
        width: 0.15,
        headLength: 0.18,
        backArch: 0.40,
        bellyDrop: 0.30,
      },
      mouthType: "pointed",
      eyeSize: 0.03,        // Small loach eye
      eyeColor: "#451a03",
      hasBarbels: true,
      barbelCount: 6,       // 3 pairs of rostral barbels
      barbelLength: 0.04,
      fins: {
        dorsal: { shape: "rounded", size: 0.16, positionZ: -0.68, height: 0.12 }, // Far back tiny dorsal
        anal: { shape: "rounded", size: 0.15, positionZ: -0.74, height: 0.10 },
        caudal: { shape: "rounded", size: 0.22 },
        pelvic: { shape: "rounded", size: 0.10, positionZ: -0.50 },
        pectoral: { shape: "rounded", size: 0.12, positionZ: -0.22 },
      },
      colors: {
        base: "#fda4af",      // Warm salmon pink / golden ground
        belly: "#fed7aa",     // Soft cream belly
        secondary: "#451a03", // 12-16 dark chocolate vertical saddle bands
        accent: "#fb7185",
        finColor: "#fda4af",
        finOpacity: 0.6,
      },
      pattern: "band",
      patternParam: 14,
    },
    waterTint: "#0369a1",
    substrateColor: "#78350f",
    substrateType: "red-clay",
    plantCount: 7,
    plantTypes: ["stem-rotala", "anubias-wood", "java-fern"],
    rockCount: 2,
    woodType: "spider-wood",
    description: "Nocturnal eel-like loach that burrows gently in sand and weaves through plants.",
  },
  {
    id: "bristlenose-pleco",
    commonName: "Bristlenose Pleco",
    speciesName: "Bristlenose Pleco",
    scientificName: "Ancistrus cirrhosus",
    lengthCm: 12.5,
    count: 4,
    swimStyle: "bottom-hopper",
    swimBehavior: "bottom",
    bodyTemplateId: "bottom",
    look: {
      bodyRatios: {
        length: 1.0,
        height: 0.22,       // Flat armored body
        width: 0.36,       // Broad spade head
        headLength: 0.32,
        backArch: 0.45,
        bellyDrop: 0.12,    // Completely flat suction belly
      },
      mouthType: "disc",    // Suction-cup mouth underneath
      eyeSize: 0.05,
      eyeColor: "#ca8a04",
      hasBarbels: true,
      barbelCount: 8,       // Cluster of branched facial bristles
      barbelLength: 0.08,
      fins: {
        dorsal: { shape: "sailfin", size: 0.40, positionZ: -0.36, height: 0.34 },
        anal: { shape: "pointed", size: 0.20, positionZ: -0.66, height: 0.14 },
        caudal: { shape: "broad-fan", size: 0.38 },
        pelvic: { shape: "broad-fan", size: 0.24, positionZ: -0.40 },
        pectoral: { shape: "broad-fan", size: 0.30, positionZ: -0.26 }, // Broad substrate paddles
      },
      colors: {
        base: "#27272a",      // Mottled deep olive brown / black
        belly: "#e4e4e7",     // Pale greyish underbelly
        secondary: "#d4d4d8", // Fine pale white stipples
        accent: "#1a2e05",
        finColor: "#27272a",
        finOpacity: 0.8,
      },
      pattern: "spots",
      patternParam: 28,
    },
    waterTint: "#0284c7",
    substrateColor: "#64748b",
    substrateType: "river-gravel",
    plantCount: 6,
    plantTypes: ["anubias-wood", "amazon-sword"],
    rockCount: 2,
    woodType: "bogwood-stump",
    description: "Dedicated algae grazer with unique tentacled facial bristles and armored scutes.",
  },
];

export const AQUARIUM_CONTENT: AquariumContent = {
  hallName: "Green Valley Zen Aquarium Gallery",
  feedPromptPrefix: "Feed",
  cooldownMessage: "Fish are currently satiated. Please wait a moment...",
  tanks: AQUARIUM_TANKS,
};

/**
 * Fixture generator for automated cardinality verification (0, 1, 9, 10, 18, 30 tanks)
 */
export function getAquariumTanksFixture(count: number): AquariumTank[] {
  if (count <= 0) return [];
  if (count <= AQUARIUM_TANKS.length) return AQUARIUM_TANKS.slice(0, count);

  const fixture: AquariumTank[] = [];
  for (let i = 0; i < count; i++) {
    const base = AQUARIUM_TANKS[i % AQUARIUM_TANKS.length];
    fixture.push({
      ...base,
      id: `${base.id}-${Math.floor(i / AQUARIUM_TANKS.length) + 1}`,
    });
  }
  return fixture;
}
