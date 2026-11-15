import {
  Experience,
  PersonalInfo,
  Product,
  Project,
  SkillCategory,
  Interest,
  SocialLink,
} from "../types";
import { PERSONAL_INFO as CANONICAL_PERSONAL } from "./personal";
import { EXPERIENCES as CANONICAL_EXPERIENCES } from "./experience";
import { PROJECTS as CANONICAL_PROJECTS, PRODUCTS as CANONICAL_PRODUCTS } from "./projects";
import { SKILL_CATEGORIES as CANONICAL_SKILLS } from "./skills";
import { INTERESTS as CANONICAL_INTERESTS } from "./interests";

export interface ContentSnapshot {
  personal: PersonalInfo;
  experiences: Experience[];
  projects: Project[];
  products: Product[];
  skills: SkillCategory[];
  interests: Interest[];
  socials: SocialLink[];
}

// ---------------------------------------------------------------------------
// 1. CANONICAL CONTENT SNAPSHOT
// ---------------------------------------------------------------------------
export const CANONICAL_SNAPSHOT: ContentSnapshot = {
  personal: CANONICAL_PERSONAL,
  experiences: CANONICAL_EXPERIENCES,
  projects: CANONICAL_PROJECTS,
  products: CANONICAL_PRODUCTS,
  skills: CANONICAL_SKILLS,
  interests: CANONICAL_INTERESTS,
  socials: CANONICAL_PERSONAL.socials || [],
};

// ---------------------------------------------------------------------------
// 2. "ADDED" FIXTURE (+1 skill, +1 exp with 6 bullets, +1 project, +1 interest)
// ---------------------------------------------------------------------------
export const ADDED_FIXTURE: ContentSnapshot = {
  personal: {
    ...CANONICAL_PERSONAL,
    headline: "Senior QA Engineer & Security Lead | Driving AAA Platform Quality",
  },
  experiences: [
    {
      id: "sony-sie",
      company: "Sony Interactive Entertainment",
      role: "Senior Platform Compliance Specialist",
      duration: "Jan 2026 – Present",
      location: "Tokyo / Remote",
      themeColor: "cyan",
      tags: ["PlayStation 5", "TRC Compliance", "Kernel Auditing", "Automation"],
      metrics: [{ label: "Certification Sweeps", value: 50, suffix: "+" }],
      bullets: [
        "Conducted advanced pre-certification runs on unannounced PlayStation hardware with 100% submission pass rate.",
        "Architected automated TRC compliance suites reducing manual verification time by 45%.",
        "Audited kernel driver interfaces and platform security sandboxes across multiple devkits.",
        "Collaborated directly with studio leads on critical blocking bug resolutions.",
        "Authored definitive QA checklists adopted across 8 partner studios worldwide.",
        "Mentored specialized compliance squads and standardized platform release criteria.",
      ],
    },
    ...CANONICAL_EXPERIENCES,
  ],
  projects: [
    {
      id: "aegis-shield",
      name: "Project 'Aegis'",
      subtitle: "Kernel Security Framework",
      duration: "Jan 2026 – Present",
      colSpan: 1,
      projectType: "testing",
      confidential: false,
      tags: ["Security", "Ring 0", "Validation"],
      description: [
        "Next-generation kernel driver validation and compliance monitoring framework.",
        "Automates driver signature and tamper detection across simulated hostile runtime environments.",
      ],
    },
    ...CANONICAL_PROJECTS,
  ],
  products: [
    {
      id: "aegis-suite",
      name: "AegisSuite",
      type: "Security Tool",
      status: "Live Project",
      statusType: "released",
      colSpan: 1,
      projectType: "testing",
      iconType: "shield",
      tags: ["Security", "Automation"],
      description: "Next-gen kernel security and driver verification suite.",
      url: "https://github.com/surya-cn/aegis-suite",
    },
    ...CANONICAL_PRODUCTS,
  ],
  skills: CANONICAL_SKILLS.map((cat, idx) =>
    idx === 0
      ? {
          ...cat,
          skills: ["PlayStation VR2", ...cat.skills],
        }
      : cat
  ),
  interests: [
    {
      id: "retro-hardware",
      name: "Retro Hardware Restoration",
      description:
        "Restoring and recapping 90s CRT monitors, arcade chassis, and classic gaming hardware.",
      icon: "Cpu",
    },
    ...CANONICAL_INTERESTS,
  ],
  socials: [
    ...(CANONICAL_PERSONAL.socials || []),
    {
      id: "bluesky",
      name: "Bluesky",
      url: "https://bsky.app/profile/surya-cn.bsky.social",
      handle: "surya-cn.bsky.social",
    },
  ],
};

// ---------------------------------------------------------------------------
// 3. "EMPTY" FIXTURE (0 items everywhere)
// ---------------------------------------------------------------------------
export const EMPTY_FIXTURE: ContentSnapshot = {
  personal: {
    ...CANONICAL_PERSONAL,
    headline: "QA Engineer | Standing By",
    summary: "System initialized. No dossier records active in current buffer.",
  },
  experiences: [],
  projects: [],
  products: [],
  skills: [],
  interests: [],
  socials: [],
};

// ---------------------------------------------------------------------------
// 4. "SINGLE" FIXTURE (Exactly 1 item in every array)
// ---------------------------------------------------------------------------
export const SINGLE_FIXTURE: ContentSnapshot = {
  personal: {
    ...CANONICAL_PERSONAL,
    headline: "QA Specialist | Singular Node Configuration",
  },
  experiences: [
    {
      id: "solo-qa",
      company: "Standalone Studio",
      role: "Lead QA Engineer",
      duration: "Aug 2022 – Present",
      location: "Global",
      themeColor: "green",
      tags: ["QA Lead", "Compliance"],
      metrics: [{ label: "Titles", value: 1 }],
      bullets: ["Sole verification engineer managing end-to-end certification."],
    },
  ],
  projects: [
    {
      id: "single-project",
      name: "Project 'Monolith'",
      subtitle: "Sole Production System",
      duration: "2023 – Present",
      colSpan: 1,
      projectType: "testing",
      tags: ["Primary"],
      description: ["Single flagship validation pipeline."],
    },
  ],
  products: [
    {
      id: "solo-tool",
      name: "SoloTool",
      type: "Validation CLI",
      status: "Live Project",
      statusType: "released",
      colSpan: 1,
      projectType: "automation",
      iconType: "terminal",
      tags: ["CLI"],
      description: "Dedicated single-purpose validation utility.",
      url: "https://github.com/surya-cn/SoloTool",
    },
  ],
  skills: [
    {
      id: "core-skill-cat",
      name: "Core Testing Discipline",
      theme: "testing",
      ringLevel: 1,
      skills: ["End-to-End Test Automation"],
    },
  ],
  interests: [
    {
      id: "game-design",
      name: "Game Design",
      description: "Exploring mechanics, physics engines and emergent systems.",
      icon: "Gamepad2",
    },
  ],
  socials: [
    {
      id: "github",
      name: "GitHub",
      url: "https://github.com/surya-cn",
      handle: "surya-cn",
    },
  ],
};

// ---------------------------------------------------------------------------
// 5. "OVERFLOW 30" FIXTURE (30 items in each list)
// ---------------------------------------------------------------------------
export const OVERFLOW_30_FIXTURE: ContentSnapshot = {
  personal: {
    ...CANONICAL_PERSONAL,
    headline: "Senior QA Engineer & Scale Architect | 30+ Distributed Production Workflows",
  },
  experiences: Array.from({ length: 30 }, (_, i) => ({
    id: `exp-${i + 1}`,
    company: `Global Interactive Studio #${i + 1}`,
    role: `QA Specialist Rank ${i + 1}`,
    duration: `${2026 - Math.floor(i / 2)} – Present`,
    location: `Sector ${i + 1}`,
    themeColor: (["green", "purple", "cyan", "red"] as const)[i % 4],
    tags: [`Tier-${i + 1}`, "Cross-Platform", "Automation"],
    metrics: [{ label: "Deployments", value: (i + 1) * 10 }],
    bullets: [
      `Managed continuous quality sweeps across cluster #${i + 1}.`,
      `Documented platform compliance metrics and certified regression runs.`,
    ],
  })),
  projects: Array.from({ length: 30 }, (_, i) => ({
    id: `proj-${i + 1}`,
    name: `Project 'Scale-${i + 1}'`,
    subtitle: `Production Pipeline ${i + 1}`,
    duration: `2024 – 2026`,
    colSpan: 1 as const,
    projectType: "testing" as const,
    tags: [`Node-${i + 1}`, "WebGL", "Physics"],
    description: [`High-density test harness simulation module #${i + 1}.`],
  })),
  products: Array.from({ length: 30 }, (_, i) => ({
    id: `prod-pod-${i + 1}`,
    name: `PodTool-${i + 1}`,
    type: `Utility ${i + 1}`,
    status: "Live Project",
    statusType: "released" as const,
    colSpan: 1 as const,
    projectType: (["automation", "testing", "game-dev"] as const)[i % 3],
    iconType: (["terminal", "network", "shield", "database", "checklist"] as const)[i % 5],
    tags: [`Pod-${i + 1}`, "Engine"],
    description: `Scalable automated pod verification component #${i + 1} operating across cluster boundaries.`,
    url: `https://github.com/surya-cn/tool-${i + 1}`,
  })),
  skills: Array.from({ length: 30 }, (_, i) => ({
    id: `domain-${i + 1}`,
    name: `Skill Domain #${i + 1}`,
    theme: (["testing", "network", "compliance", "code", "tools"] as const)[i % 5],
    ringLevel: (i % 5) + 1,
    skills: Array.from({ length: Math.min(30, 4 + (i % 8)) }, (_, si) => `Tool-${i + 1}.${si + 1}`),
  })),
  interests: Array.from({ length: 30 }, (_, i) => ({
    id: `interest-${i + 1}`,
    name: `Creative Pursuit #${i + 1}`,
    description: `Exploring specialized sub-discipline #${i + 1} with analytical curiosity and patience.`,
    icon: (["Shield", "Dog", "Target", "Gamepad2", "Sparkles", "Waves", "Cpu"] as const)[i % 7],
  })),
  socials: Array.from({ length: 30 }, (_, i) => ({
    id: `soc-${i + 1}`,
    name: `Relay Channel #${i + 1}`,
    url: `https://network.local/user/${i + 1}`,
    handle: `@node_${i + 1}`,
  })),
};

export const FIXTURE_MAP: Record<string, ContentSnapshot> = {
  canonical: CANONICAL_SNAPSHOT,
  added: ADDED_FIXTURE,
  empty: EMPTY_FIXTURE,
  single: SINGLE_FIXTURE,
  overflow30: OVERFLOW_30_FIXTURE,
};
