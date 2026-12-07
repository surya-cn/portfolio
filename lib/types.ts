export type ProjectType = "testing" | "automation" | "game-dev";

export type StatusType = "released" | "beta" | "wip" | "prototype";

export interface Experience {
  id: string;
  company: string;
  role: string;
  duration: string;
  location: string;
  bullets: string[];
  tags: string[];
  themeColor: "green" | "purple" | "cyan" | "red";
  metrics?: {
    label: string;
    value: number;
    prefix?: string;
    suffix?: string;
  }[];
  projects?: {
    id: string;
    name: string;
    subtitle: string;
    duration: string;
    bullets: string[];
  }[];
  awards?: {
    title: string;
    org: string;
    description: string;
  }[];
}

export interface Education {
  degree: string;
  institution: string;
  location: string;
  duration: string;
  grade: string;
}

export interface Award {
  title: string;
  org: string;
  description: string;
}

export type InterestAnchor = "aquarium" | "pets" | "pond" | "hilltop" | "trail";

export interface Interest {
  id: string;
  name: string;
  description: string;
  icon: string;
  anchor?: InterestAnchor;
}

export type SkillBenchTheme = "testing" | "network" | "compliance" | "code" | "tools" | "default";

export interface SkillCategory {
  id: string;
  name: string;
  skills: string[];
  ringLevel?: number; // Legacy ring order
  theme?: SkillBenchTheme; // Workstation kit theme
}

export interface Project {
  id: string;
  name: string;
  subtitle: string;
  duration: string;
  description: string[];
  tags: string[];
  colSpan: 1 | 2 | 3; // Defines grid sizing (1=default, 2=wide, 3=full)
  projectType: ProjectType;
  metrics?: {
    label: string;
    value: number;
    suffix?: string;
  }[];
  confidential?: boolean;
  /** Studio or employer the production was delivered for (shown above the codename). */
  company?: string;
}

export interface Product {
  id: string;
  name: string;
  type: string;
  description: string;
  tags: string[];
  status: string;
  statusType: StatusType;
  iconType: "terminal" | "network" | "shield" | "database" | "checklist";
  colSpan: 1 | 2 | 3; // For Bento grid scalable sizing
  projectType: ProjectType;
  url?: string;
}

export interface SocialLink {
  id: string;
  name: string;
  url: string;
  handle: string;
  icon?: string;
}

export interface DistrictContent {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  badge?: string;
  caption?: string;
}

export interface PersonalInfo {
  name: string;
  title: string;
  subtitle: string;
  headline: string;
  summary: string;
  email: string;
  location: string;
  linkedin: string;
  github?: string;
  education: Education;
  award: Award;
  languages: string[];
  socials?: SocialLink[];
  status?: string;
  /** Default resume link; the live one can be changed from the private admin page */
  resumeUrl?: string;
  // Note: Phone number is intentionally omitted to protect user privacy.
}

export interface FishSpecies {
  id: string;
  name: string;
  minSizeCm: number;
  maxSizeCm: number;
  rarity: "common" | "uncommon" | "rare";
  description: string;
}

export interface PondActivityContent {
  fishing: {
    spotName: string;
    equipPrompt: string;
    unequipPrompt: string;
    castPrompt: string;
    hookPrompt: string;
    reelPrompt: string;
    biteMessage: string;
    missedMessage: string;
    catchToastPrefix: string;
    species: FishSpecies[];
  };
  stoneSkipping: {
    spotName: string;
    pickPrompt: string;
    chargePrompt: string;
    throwPrompt: string;
    cancelPrompt: string;
    skipCountLabel: string;
    bestLabel: string;
    sinkMessage: string;
    plopMessage: string;
  };
}

// =========================================================================
// AQUARIUM HALL TYPES
// =========================================================================
export type FishBodyTemplate = "torpedo" | "disc" | "bottom" | "elongate" | "knife";
export type FishSwimBehavior = "schooling" | "mid-water" | "bottom";
export type FishMouthType = "terminal" | "upturned" | "pointed" | "disc";
export type FishFinShape = "rounded" | "pointed" | "long-trailing" | "forked" | "lyre" | "broad-fan" | "sailfin" | "twin";
export type FishPatternType = "stripe" | "band" | "spots" | "pearl-dots" | "scales" | "gradient" | "blotch" | "none";
export type FishSwimStyle = "carangiform" | "subcarangiform" | "anguilliform" | "labriform" | "surface-glider" | "bottom-hopper";
export type AquariumPlantType = "vallisneria" | "amazon-sword" | "java-fern" | "stem-rotala" | "anubias-wood" | "floating-pistia";

export interface FishFinDef {
  shape: FishFinShape;
  size: number;
  positionZ: number; // 0 = head, -1 = caudal base
  height?: number;
  length?: number;
  isFilament?: boolean;
}

export interface FishLookDescriptor {
  id?: string;
  bodyRatios: {
    length: number;
    height: number;
    width: number;
    headLength: number;
    backArch: number;
    bellyDrop: number;
  };
  mouthType: FishMouthType;
  eyeSize: number;
  eyeColor?: string;
  hasBarbels: boolean;
  barbelCount?: number;
  barbelLength?: number;
  hasPelvicFeelers?: boolean;
  pelvicFeelerLength?: number;
  fins: {
    dorsal: FishFinDef;
    anal: FishFinDef;
    caudal: {
      shape: FishFinShape;
      size: number;
    };
    pelvic?: FishFinDef;
    pectoral?: FishFinDef;
  };
  colors: {
    base: string;
    belly: string;
    secondary: string;
    accent?: string;
    finColor?: string;
    finOpacity?: number;
    patternColor?: string;
  };
  pattern: FishPatternType;
  patternParam?: number;
}

export interface AquariumTank {
  id: string;
  speciesName: string;
  commonName: string;
  scientificName: string;
  lengthCm: number;
  count: number; // min 4
  swimStyle: FishSwimStyle;
  swimBehavior: FishSwimBehavior;
  bodyTemplateId?: FishBodyTemplate;
  look: FishLookDescriptor;
  colors?: {
    primary: string;
    secondary?: string;
    accent?: string;
  };
  size?: number;
  waterTint: string;
  substrateColor: string;
  substrateType?: "fine-sand" | "black-quartz" | "river-gravel" | "red-clay";
  plantCount: number; // min 6
  plantTypes: AquariumPlantType[];
  rockCount: number;
  woodType?: "spider-wood" | "bogwood-stump" | "driftwood-branch" | "mopani";
  description: string;
}

export interface AquariumContent {
  hallName: string;
  feedPromptPrefix: string;
  cooldownMessage: string;
  tanks: AquariumTank[];
}

// =========================================================================
// SKY STATION & PET MEADOW TYPES
// =========================================================================
export interface SkyStationContent {
  stationName: string;
  dayPrompt: string;
  dayReelPrompt: string;
  dayFlyingLabel: string;
  dayDisabledAtNight: string;
  nightPrompt: string;
  nightFlyingLabel: string;
  nightDisabledAtDay: string;
}

export type PetKind = "dog" | "cat";

export interface PetContent {
  id: string;
  name: string;
  kind: PetKind;
  breed?: string;
  colors: {
    primary: string;
    secondary: string;
    collar: string;
  };
  personality?: string;
}

export interface PetMeadowContent {
  meadowName: string;
  petPromptPrefix: string;
  pettedToastSuffix: string;
  pets: PetContent[];
}
