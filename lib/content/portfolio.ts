// =========================================================================
// PRODUCTION PORTFOLIO CONTENT (thelazygeniusxd.com)
// Every fact here is derived from the canonical modules (experience, projects,
// skills, personal). Copy paraphrases verified bullets only; no new claims.
// =========================================================================
import { EXPERIENCES } from "./experience";
import { PROJECTS } from "./projects";
import { SKILL_CATEGORIES } from "./skills";

export type DeviceKind = "pc" | "controller" | "ps5" | "xbox" | "phone";

export interface ChapterFact {
  value: string;
  label: string;
}

export interface DeviceChapter {
  id: string;
  device: DeviceKind;
  /** Platform name: set in giant type behind the device, and in the progress rail */
  platform: string;
  title: string;
  body: string;
  facts: ChapterFact[];
  tools: string[];
  /** Device light accent (3D emissives only; never violet, per taste-skill grounds) */
  accent: string;
}

// ---- lookups into canonical data (so numbers never drift) ----------------
function metric(expId: string, label: string): ChapterFact | null {
  const m = EXPERIENCES.find((e) => e.id === expId)?.metrics?.find((x) => x.label === label);
  return m ? { value: `${m.value}${m.suffix ?? ""}`, label: m.label } : null;
}
function projectMetric(projectId: string, label: string): ChapterFact | null {
  const m = PROJECTS.find((p) => p.id === projectId)?.metrics?.find((x) => x.label === label);
  return m ? { value: `${m.value}${m.suffix ?? ""}`, label: m.label } : null;
}
function skills(categoryId: string, pick?: string[]): string[] {
  const all = SKILL_CATEGORIES.find((c) => c.id === categoryId)?.skills ?? [];
  return pick ? all.filter((s) => pick.includes(s)) : all;
}
const facts = (...xs: (ChapterFact | null)[]) => xs.filter((x): x is ChapterFact => x !== null);
const jacketPlatforms = PROJECTS.find((p) => p.id === "jacket")?.tags ?? [];

// ---- scroll story: one chapter per device -----------------------------------
export const DEVICE_CHAPTERS: DeviceChapter[] = [
  {
    id: "anti-cheat",
    device: "pc",
    platform: "PC",
    title: "Kernel-level anti-cheat, validated where it runs.",
    body:
      "Stability and compatibility validation of a Ring 0 anti-cheat across drivers, software and hardware: false-detection checks, VM and overlay behaviour, exit verification and the Javelin move into native Steam Depots.",
    facts: facts(metric("ea-games", "Live EA Titles"), { value: "Ring 0", label: "Kernel scope" }),
    tools: skills("environment-tools", ["WinDbg", "Cheat Engine", "Process Monitor", "Process Hacker"]),
    accent: "#f59e0b",
  },
  {
    id: "gameplay",
    device: "controller",
    platform: "Gameplay",
    title: "Hundreds of bugs found before players ever could.",
    body:
      "Owned QA lifecycles for major 3D platformer titles: gameplay, engine and UI regressions, multiplayer and cross-platform sessions, save/load and network progression, with reusable scenario templates that cut script effort by 30%.",
    facts: facts(metric("side-ptw", "Bugs Filed"), { value: "30%", label: "Less scripting effort" }),
    tools: skills("testing-ecosystems", ["JIRA", "TestRail", "Confluence"]),
    accent: "#38bdf8",
  },
  {
    id: "playstation",
    device: "ps5",
    platform: "PlayStation",
    title: "Certification-ready on physical hardware.",
    body:
      "PlayStation TRC compliance runs on devkits, age-rating matrices via PMATS against ESRB, PEGI, ACB and CERO, and primary technical contact for external clients on Project 'NYX'.",
    facts: facts(metric("side-ptw", "TRC Blockers"), { value: "4", label: "Rating boards" }),
    tools: [...skills("testing-ecosystems", ["PlayStation DevKit"]), ...skills("compliance", ["PlayStation TRC checks", "Age rating certification (PMATS)"])],
    accent: "#60a5fa",
  },
  {
    id: "cross-platform",
    device: "xbox",
    platform: "Xbox",
    title: "One build. Every platform. Same quality bar.",
    body:
      "Cross-platform validation for a fast-paced action-adventure title (Project 'Jacket'), isolating platform-specific deployment defects and logging them in JIRA.",
    facts: facts(projectMetric("jacket", "Deployment Defects"), { value: String(jacketPlatforms.length), label: "Platforms" }),
    tools: skills("testing-ecosystems", ["Xbox Manager", "JIRA", "Git"]),
    accent: "#4ade80",
  },
  {
    id: "mobile-adtech",
    device: "phone",
    platform: "Mobile",
    title: "Every request inspected. Every privacy flag verified.",
    body:
      "iOS and Android network streams through Charles Proxy and ADB logs, Gzip payload decoding, advertising-ID and telemetry tracking across SDK layers, and GDPR, CCPA and COPPA mandate verification.",
    facts: facts({ value: "3", label: "Privacy regimes" }, { value: "iOS + Android", label: "Platforms" }),
    tools: skills("adtech-network", ["Charles Proxy", "ADB logging", "ironSource dashboard", "Wireshark"]),
    accent: "#2dd4bf",
  },
];

// ---- the 20-title live portfolio named in the EA Games bullet --
export const LIVE_TITLES: string[] = [
  "BF1",
  "BFV",
  "BF2042",
  "BF6",
  "Apex Legends",
  "FC 24",
  "FC 25",
  "FC 26",
  "FC 27",
  "Madden 24",
  "Madden 25",
  "Madden 26",
  "Madden 27",
  "College Football 27",
  "PvZ: BFN",
  "PvZ: GW2",
  "Skate",
  "WRC",
  "F1 24",
  "F1 25",
];

/** Every AAA title worked on: the live EA portfolio plus the client productions (confidential projects). */
export const AAA_TITLE_COUNT = LIVE_TITLES.length + PROJECTS.filter((p) => p.confidential).length;

// ---- page copy ----------------------------------------------------------------
export const HOME_COPY = {
  heroLead: "I break games so players never have to.",
  scrollHint: "Scroll to run the inspection",
  storyIntro: "Every platform. Every build. Verified.",
  titlesTitle: "AAA titles",
  titlesLive: "live at EA",
  titlesAnd: "and",
  titlesProductions: "client productions",
  recordTitle: "The record",
  recordLead: "Every number below is a real count from my work, drawn one square per item.",
  daysLabel: "days in game QA",
  toolsTitle: "Tools I built",
  toolsLink: "All projects",
  ctaTitle: "Shipping a game? Let's make it bulletproof.",
  ctaBody: "Open to Lead QA, anti-cheat and platform compliance roles.",
};

export const ABOUT_COPY = {
  title: "About",
  lead: "Senior QA engineer specialising in anti-cheat, platform compliance and AdTech validation across PC, console and mobile.",
  timelineTitle: "Career",
  experienceTitle: "Where the hours went",
  yearsLabel: "in game QA",
  titlesLabel: "AAA titles",
  projectsLabel: "Client productions",
  awardLabel: "Recognition",
  skillsTitle: "Toolkit",
  credentialsTitle: "Credentials",
  languagesLabel: "Languages",
  interestsTitle: "Off the clock",
};

export const PROJECTS_COPY = {
  title: "Projects",
  lead: "Confidential client productions I helped ship, and open-source tools I build for testing and automation.",
  productionsTitle: "Client productions",
  productionsNote: "Codenames used under NDA.",
  toolsTitle: "Tools & side projects",
  allFilter: "All",
  indexLabel: "On this page",
};

export const CONTACT_COPY = {
  title: "Contact",
  lead: "Hiring for Lead QA, anti-cheat or platform compliance? Send a message and I'll get back to you.",
  directTitle: "Or reach me directly",
  submit: "Send message",
  sending: "Sending",
  successTitle: "Message sent.",
  successBody: "Thanks for reaching out. I'll reply to the email you provided.",
  formTitle: "Write to me",
  homeLabel: "Back to home",
  resumeLabel: "Download resume",
  againLabel: "Write another",
  emailLabel: "Email",
  copyLabel: "Copy",
  copiedLabel: "Copied",
  elsewhereLabel: "Elsewhere",
  localTimeLabel: "Local time",
  timeZone: "Asia/Kolkata",
};
