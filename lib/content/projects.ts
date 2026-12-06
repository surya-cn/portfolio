import { Project, Product } from "../types";

// =========================================================================
// CANONICAL CLIENT / MAJOR PRODUCTIONS
// =========================================================================
export const PROJECTS: Project[] = [
  {
    id: "sonar",
    name: "SONAR LiveQV GPS",
    subtitle: "Anti-Cheat Validation",
    company: "Electronic Arts",
    duration: "Oct 2025 – Present",
    colSpan: 1,
    projectType: "testing",
    confidential: false,
    tags: ["PC", "Ring 0 Anti-Cheat", "Steam Depots", "20 Live EA Titles"],
    metrics: [{ label: "Live EA Titles", value: 20 }],
    description: [
      "Stability and compatibility validation of EA's kernel-level (Ring 0) anti-cheat across drivers, software and hardware, with false-detection investigation and exit verification.",
      "Bypass verification against VMs, overlays and analysis tools, plus validation of the Javelin anti-cheat moving into native Steam Depots across a live portfolio of 20 AAA titles.",
    ],
  },
  {
    id: "nyx",
    name: "Project 'NYX'",
    subtitle: "3D Multiplayer Platformer",
    company: "Side Inc.",
    duration: "Nov 2024 – Sep 2025",
    colSpan: 1,
    projectType: "testing",
    confidential: true,
    tags: ["PlayStation 5", "PC", "Xbox", "Compliance"],
    metrics: [{ label: "TRC Blockers", value: 30, suffix: "+" }],
    description: [
      "Primary technical contact for external clients, aligning testing milestones and leading build triage reviews with engineering teams.",
      "Functionality and compliance sweeps on physical PlayStation hardware to guarantee build stability and platform submission approval, reporting 30+ TRC blockers.",
    ],
  },
  {
    id: "jacket",
    name: "Project 'Jacket'",
    subtitle: "Action-Adventure Title",
    company: "Side Inc.",
    duration: "Oct 2022 – Oct 2024",
    colSpan: 1,
    projectType: "testing",
    confidential: true,
    tags: ["PC", "Xbox", "PlayStation"],
    metrics: [
      { label: "Bugs", value: 600, suffix: "+" },
      { label: "Deployment Defects", value: 200, suffix: "+" },
      { label: "TRC Blockers", value: 50, suffix: "+" },
    ],
    description: [
      "Cross-platform validation on PC, Xbox, PlayStation for a fast-paced action-adventure title.",
      "600+ unique bugs, 200+ platform-specific deployment defects and 50+ TRC blockers isolated and logged in JIRA.",
    ],
  },
];

// =========================================================================
// CANONICAL FEATURED SIDE PROJECTS & TOOLS
// =========================================================================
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
    description:
      "An AI aim trainer that analyzes your gameplay and suggests in-game sensitivity. AI-driven sensitivity analyzer.",
    url: "https://github.com/surya-cn/ReflexNet",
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
    description:
      "A lightweight WinForm app to monitor an active process and export logs.",
    url: "https://github.com/surya-cn/PerfAudit",
  },
];
