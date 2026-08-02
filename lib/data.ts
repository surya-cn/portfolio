import { Experience, PersonalInfo, Product, Project, SkillCategory, Interest } from "./types";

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
      "Deep technical security analysis on proprietary anti-cheat systems, including kernel-level (Ring 0) disruption and driver integrity validation.",
      "Verified VM detection behavior, tested overlay integrations (Discord, Steam, NVIDIA) for conflicts, and confirmed anti-cheat enforcement against debugging tools.",
      "Validated migration of the proprietary 'Javelin' anti-cheat system into native Steam Depots, replacing the legacy EA App dependency.",
      "Supported anti-cheat/security validation across 16 live AAA titles simultaneously, including Battlefield, EA Sports FC, Madden NFL, and F1.",
      "Audited real-time mobile ad pipelines (iOS/Android) via Charles Proxy and ADB logs, verified GDPR/CCPA compliance, and tracked telemetry across multiple ad SDKs."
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
      "Directed PlayStation TRC compliance runs on physical hardware, filing 200+ certification blockers to secure platform approval.",
      "Managed age-rating certification checks against ESRB, PEGI, ACB, and CERO standards via PMATS.",
      "Owned full QA lifecycles for major 3D platformer titles, driving test coverage up to 95% across multi-platform builds.",
      "Documented and tracked 600+ gameplay/engine/UI regressions in JIRA; designed reusable test templates that cut script-creation overhead by 30%.",
      "Mentored and onboarded 20+ junior engineers, standardizing defect-reporting practices."
    ],
    projects: [
      {
        id: "nyx",
        name: "Project 'NYX'",
        subtitle: "3D Multiplayer Platformer",
        duration: "Nov 2024 – Sep 2025",
        bullets: [
          "Primary technical point of contact for external clients, aligning testing milestones and running build triage reviews with engineering leads.",
          "Managed functionality and platform compliance sweeps on physical PlayStation hardware to guarantee build stability."
        ]
      },
      {
        id: "jacket",
        name: "Project 'Jacket'",
        subtitle: "Action-Adventure Title",
        duration: "Oct 2022 – Oct 2024",
        bullets: [
          "Executed cross-platform build validation across PC, Xbox, and PlayStation for a fast-paced action game environment.",
          "Isolated and logged 600+ unique bugs plus 200+ platform-specific deployment defects."
        ]
      }
    ],
    awards: [
      {
        title: "Guardian of Honor",
        org: "Side (Formerly Pole to Win)",
        description: "Awarded for exceptional client management and triage leadership."
      }
    ]
  },
];

export const INTERESTS: Interest[] = [
  {
    id: "ethical-hacking",
    name: "Ethical Hacking",
    description: "When I'm not breaking anti-cheat systems professionally, I'm breaking them for fun. CTFs, reverse engineering, and figuring out how things fail before someone else does.",
    icon: "Shield"
  },
  {
    id: "dog-lover",
    name: "Dog Lover",
    description: "Firm believer that every good debugging session needs a dog judging you from across the room. Certified good-boy enthusiast.",
    icon: "Dog"
  },
  {
    id: "basketball",
    name: "Basketball",
    description: "Court time is my reset button. Mid-range jumper is more reliable than most of my code on a Friday deploy.",
    icon: "Target"
  },
  {
    id: "gamer",
    name: "Gamer",
    description: "Tested 16+ AAA titles for a living, and somehow still come home to play more games. Occupational hazard, zero regrets.",
    icon: "Gamepad2"
  },
  {
    id: "vibe-coder",
    name: "Vibe Coder",
    description: "Half engineering, half intuition — I build fast, break things faster, and let the late-night flow state do the rest.",
    icon: "Sparkles"
  },
  {
    id: "aquascaper",
    name: "Aquascaper",
    description: "Building tiny underwater worlds, one tank at a time. There's something about watching plants grow and fish settle in that just quiets everything else down.",
    icon: "Waves"
  }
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
