import { Experience, PersonalInfo, Product, Project, SkillCategory } from "./types";

export const PERSONAL_INFO: PersonalInfo = {
  name: "Surya CN",
  title: "Senior QA Engineer | Anti-Cheat & AdTech Validation Specialist",
  subtitle: "Driving AAA Game Quality & Compliance",
  email: "suryankapali9@gmail.com",
  phone: "+91 9900977527",
  location: "Hyderabad, India",
  linkedin: "https://www.linkedin.com/in/surya-c-n/",
};

export const EXPERIENCES: Experience[] = [
  {
    id: "ea-games",
    company: "Electronic Arts Games India Pvt. Ltd.",
    role: "QA 2 – Anti-Cheat & AdTech Validation Tester",
    duration: "Oct 2025 – Present",
    location: "Hyderabad",
    themeColor: "green",
    tags: ["Ring 0", "Anti-Cheat", "AdTech", "Charles Proxy", "Network Analysis"],
    metrics: [
      { label: "AAA Titles", value: 16 }
    ],
    bullets: [
      "Deep technical security analysis on proprietary anti-cheat systems, focusing on kernel-level (Ring 0) disruptions and driver integrity validation",
      "Bypass Verification: VM detection, compatibility with CPU-Z, HWiNFO, Process Hacker; overlay testing (Discord, Steam, NVIDIA, MSI Afterburner); enforcement validation against Procmon, Cheat Engine, WinDbg",
      "Launcher & Depot Integration: Validated migration of Javelin anti-cheat into native Steam Depots to replace EA App dependency",
      "Multi-Title Portfolio: Anti-cheat and security validation across 16 AAA titles — Battlefield (BF6, BF2042, BFV, BF1), EA Sports FC (24/25/26), Madden NFL (24/25/26), F1 (24/25), WRC, Plants vs. Zombies (GW2, BFN), Skate",
      "AdTech & Privacy: Intercepted iOS/Android mobile network streams via Charles Proxy & ADB; Gzip decompression for payload decryption; GDPR/CCPA/COPPA verification; GORT framework for hardware Ad ID tracking (RevSDK, GluAds, GluAnalytics, GluIAP); ironSource dashboards; Penguin tool",
    ],
  },
  {
    id: "side-ptw",
    company: "Side (Formerly Pole to Win)",
    role: "Senior Test Engineer",
    duration: "Aug 2022 – Sep 2025",
    location: "Bangalore",
    themeColor: "purple",
    tags: ["TRC", "PlayStation", "JIRA", "Cross-platform", "Compliance"],
    metrics: [
      { label: "Bugs Filed", value: 600, suffix: "+" },
      { label: "TRC Blockers", value: 200, suffix: "+" },
      { label: "Test Coverage", value: 95, suffix: "%" },
    ],
    bullets: [
      "200+ PlayStation TRC certification blockers filed and resolved",
      "Age rating certification (PMATS): ESRB, PEGI, ACB, CERO",
      "95% test coverage metrics on major 3D platformer titles",
      "600+ complex bugs documented in JIRA across gameplay, engine, UI",
      "Reusable scenario templates → 30% reduction in test-case creation overhead",
      "Cross-platform: multiplayer, save/load, network progression testing",
      "Mentored & onboarded 20+ junior engineers",
    ],
  },
];

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: "testing",
    name: "Testing Ecosystems",
    ringLevel: 1,
    skills: ["JIRA", "TestRail", "Confluence", "Git", "GitHub", "PlayStation DevKit", "Xbox Manager"],
  },
  {
    id: "security",
    name: "Security & Anti-Cheat",
    ringLevel: 2,
    skills: ["Ring 0 / Kernel", "WinDbg", "CheatEngine", "ProcMon", "VMWare"],
  },
  {
    id: "network",
    name: "AdTech & Network",
    ringLevel: 3,
    skills: ["Charles Proxy", "ADB", "Wireshark", "ironSource", "GORT"],
  },
  {
    id: "compliance",
    name: "Compliance",
    ringLevel: 4,
    skills: ["TRC", "PMATS", "GDPR", "CCPA", "COPPA"],
  },
  {
    id: "languages",
    name: "Languages",
    ringLevel: 5,
    skills: ["Python", "C", "C#"],
  },
];

export const PROJECTS: Project[] = [
  {
    id: "nyx",
    name: "Project 'NYX'",
    subtitle: "3D Multiplayer Platformer",
    duration: "Nov 2024 – Sep 2025",
    colSpan: 1,
    projectType: "testing",
    confidential: true,
    tags: ["PS5", "PC", "Xbox"],
    description: [
      "Primary technical POC for external clients; build triage reviews with engineering leads",
      "PS hardware functionality and platform compliance testing"
    ],
  },
  {
    id: "jacket",
    name: "Project 'Jacket'",
    subtitle: "Action-Adventure Title",
    duration: "Oct 2022 – Oct 2024",
    colSpan: 1,
    projectType: "testing",
    confidential: true,
    tags: ["PC", "Xbox", "PlayStation"],
    metrics: [
      { label: "Bugs", value: 600, suffix: "+" },
      { label: "Defects", value: 200, suffix: "+" }
    ],
    description: [
      "Cross-platform validation: PC, Xbox, PlayStation",
      "600+ unique bugs + 200+ platform-specific deployment defects isolated and logged"
    ],
  },
];

export const PRODUCTS: Product[] = [
  {
    id: "reflexnet",
    name: "ReflexNet",
    type: "AI Aim Trainer",
    status: "Live Project",
    statusType: "released",
    colSpan: 1,
    projectType: "game-dev",
    iconType: "network",
    tags: ["TypeScript", "AI", "Game Dev"],
    description: "An AI aim trainer that analyzes your gameplay and suggests in-game sensitivity. AI-driven sensitivity analyzer.",
    url: "https://github.com/surya-cn/ReflexNet"
  },
  {
    id: "ppm",
    name: "PPM",
    type: "Windows App",
    status: "Live Project",
    statusType: "released",
    colSpan: 1,
    projectType: "automation",
    iconType: "terminal",
    tags: ["C#", ".NET 8"],
    description: "A lightweight and intuitive Windows desktop application built with .NET 8 that allows users to easily view, switch, and manage their system's power plans. Provides quick access to performance modes like 'Ultimate Performance'.",
    url: "https://github.com/surya-cn/PPM"
  },
  {
    id: "autofi",
    name: "Autofi",
    type: "CLI Tool",
    status: "Live Project",
    statusType: "released",
    colSpan: 1,
    projectType: "automation",
    iconType: "network",
    tags: ["Shell", "Wireless"],
    description: "Automate wireless cracking processes.",
    url: "https://github.com/surya-cn/autofi"
  },
  {
    id: "golmal",
    name: "Golmal",
    type: "Security Script",
    status: "Live Project",
    statusType: "released",
    colSpan: 1,
    projectType: "testing",
    iconType: "shield",
    tags: ["Python", "Security"],
    description: "Advanced phishing technique and testing tool.",
    url: "https://github.com/surya-cn/golmal"
  },
  {
    id: "openfck",
    name: "OpenFck",
    type: "C Exploit",
    status: "Live Project",
    statusType: "released",
    colSpan: 1,
    projectType: "testing",
    iconType: "terminal",
    tags: ["C", "Exploit"],
    description: "Updated code of OpenFuck.",
    url: "https://github.com/surya-cn/OpenFck"
  },
  {
    id: "perfaudit",
    name: "PerfAudit",
    type: "WinForm App",
    status: "Live Project",
    statusType: "released",
    colSpan: 1,
    projectType: "automation",
    iconType: "checklist",
    tags: ["C#", "Monitoring"],
    description: "A lightweight WinForm app to monitor an active process and export logs.",
    url: "https://github.com/surya-cn/PerfAudit"
  },
  {
    id: "keyclean",
    name: "KeyClean",
    type: "WinForm App",
    status: "Live Project",
    statusType: "released",
    colSpan: 1,
    projectType: "automation",
    iconType: "terminal",
    tags: ["C#", "Utility"],
    description: "Simple WinForm App to lock/disable keys in your keyboard so you can clean it without shutting down.",
    url: "https://github.com/surya-cn/KeyClean"
  },
  {
    id: "passlookup",
    name: "PassLookUp",
    type: "Batch Script",
    status: "Live Project",
    statusType: "released",
    colSpan: 1,
    projectType: "automation",
    iconType: "database",
    tags: ["Batchfile", "Utility"],
    description: "Batch script to lookup for wifi passwords which are logged in before.",
    url: "https://github.com/surya-cn/PassLookUp"
  }
];
