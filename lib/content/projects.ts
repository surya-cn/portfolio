import { Project, Product } from "../types";

// =========================================================================
// CANONICAL CLIENT / MAJOR PRODUCTIONS
// =========================================================================
export const PROJECTS: Project[] = [
  {
    id: "nyx",
    name: "Project 'NYX'",
    subtitle: "3D Multiplayer Platformer",
    duration: "Nov 2024 – Sep 2025",
    colSpan: 1,
    projectType: "testing",
    confidential: true,
    tags: ["PlayStation 5", "PC", "Xbox", "Compliance"],
    description: [
      "Primary technical contact for external clients, aligning testing milestones and leading build triage reviews with engineering teams.",
      "Functionality and compliance sweeps on physical PlayStation hardware to guarantee build stability and platform submission approval.",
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
      { label: "Deployment Defects", value: 200, suffix: "+" },
    ],
    description: [
      "Cross-platform validation on PC, Xbox, PlayStation for a fast-paced action-adventure title.",
      "600+ unique bugs and 200+ platform-specific deployment defects isolated and logged in JIRA.",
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
    id: "ppm",
    name: "PPM",
    type: "Windows App",
    status: "Live Project",
    statusType: "released",
    colSpan: 1,
    projectType: "automation",
    iconType: "terminal",
    tags: ["C#", ".NET 8"],
    description:
      "A lightweight and intuitive Windows desktop application built with .NET 8 that allows users to easily view, switch, and manage system power plans.",
    url: "https://github.com/surya-cn/PPM",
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
    description: "Automate wireless assessment processes.",
    url: "https://github.com/surya-cn/autofi",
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
    description: "Phishing detection and security testing script.",
    url: "https://github.com/surya-cn/golmal",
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
    url: "https://github.com/surya-cn/OpenFck",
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
    description:
      "Simple WinForm App to lock/disable keys in your keyboard so you can clean it without shutting down.",
    url: "https://github.com/surya-cn/KeyClean",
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
    description:
      "Batch script to lookup Wi-Fi profiles previously configured on the system.",
    url: "https://github.com/surya-cn/PassLookUp",
  },
];
