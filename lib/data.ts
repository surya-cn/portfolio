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
    id: "qa-sentinel",
    name: "QA-SENTINEL",
    type: "Python CLI Tool",
    status: "Personal Tool | v1.0",
    statusType: "released",
    colSpan: 2, // Larger emphasis
    projectType: "automation",
    iconType: "terminal",
    tags: ["Python", "JIRA API", "TestRail", "CLI", "Automation"],
    description: "Automated test case generator and regression tracker built to slash baseline script creation overhead by 30%. Reads JIRA ticket metadata and generates structured test case templates in TestRail-compatible format."
  },
  {
    id: "adwatch",
    name: "ADWATCH",
    type: "Python + ADB Tool",
    status: "Internal Tool | v0.9 Beta",
    statusType: "beta",
    colSpan: 1,
    projectType: "automation",
    iconType: "network",
    tags: ["Python", "ADB", "Gzip", "Privacy", "AdTech"],
    description: "Network payload interceptor and decoder for mobile AdTech validation. Automates Gzip payload decompression from ADB logcat streams and parses Ad SDK event chains (RevSDK, GluAds) for GDPR/CCPA compliance flags."
  },
  {
    id: "cheat-radar",
    name: "CHEAT-RADAR",
    type: "Python Script",
    status: "Prototype",
    statusType: "prototype",
    colSpan: 1,
    projectType: "automation",
    iconType: "shield",
    tags: ["Python", "WinAPI", "Process Scanning", "Anti-Cheat"],
    description: "Pre-launch anti-cheat environment validator that scans for running debuggers, overlay hooks, and blacklisted processes before game sessions to reduce false-positive anti-cheat reports during QA testing."
  },
  {
    id: "bug-vault",
    name: "BUG-VAULT",
    type: "Web App (Python + HTML)",
    status: "Concept / WIP",
    statusType: "wip",
    colSpan: 1,
    projectType: "automation",
    iconType: "database",
    tags: ["Python", "Flask", "HTML/CSS", "JIRA API"],
    description: "Lightweight local bug-tracking dashboard with JIRA export. Designed for rapid defect logging during live test sessions without needing JIRA open — syncs on session close."
  },
  {
    id: "trading-bot",
    name: "PAPER-TRADER",
    type: "Python Trading Bot",
    status: "Live Project",
    statusType: "released",
    colSpan: 1,
    projectType: "automation",
    iconType: "terminal",
    tags: ["Python", "Algorithms", "Indian Stock Market", "GitHub Actions"],
    description: "Automated paper trading bot tailored for the Indian stock market. Features fully automated data resets and is deployed via GitHub repository for seamless execution."
  },
  {
    id: "trc-matrix",
    name: "TRC-MATRIX",
    type: "Excel Macro + Python",
    status: "Personal Tool | v1.2",
    statusType: "released",
    colSpan: 2, // Larger emphasis
    projectType: "automation",
    iconType: "checklist",
    tags: ["Python", "Excel", "PlayStation", "Compliance"],
    description: "PlayStation TRC compliance tracking matrix with auto-flag logic for certification blockers. Reduces manual certification checklist review time by organizing TRC categories with pass/fail status and blocker severity scoring."
  }
];
