import { SkillCategory } from "../types";

// =========================================================================
// CANONICAL SKILL CATEGORIES (Grouped according to canonical facts)
// =========================================================================
export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: "testing-ecosystems",
    name: "Testing Ecosystems",
    theme: "testing",
    ringLevel: 1,
    skills: [
      "JIRA",
      "TestRail",
      "Confluence",
      "Git",
      "GitHub",
      "PlayStation DevKit",
      "Xbox Manager",
    ],
  },
  {
    id: "adtech-network",
    name: "AdTech & Network Debugging",
    theme: "network",
    ringLevel: 2,
    skills: [
      "Charles Proxy",
      "ADB logging",
      "Gzip decompression",
      "iOS & Android SDK validation",
      "ironSource dashboard",
      "3UTools",
      "Wireshark",
    ],
  },
  {
    id: "compliance",
    name: "Technical & Privacy Compliance",
    theme: "compliance",
    ringLevel: 3,
    skills: [
      "PlayStation TRC checks",
      "Age rating certification (PMATS)",
      "GDPR/CCPA/COPPA flag verification",
      "Telemetry & analytical ID tracking",
      "Kernel-level (Ring 0) integrity",
    ],
  },
  {
    id: "languages",
    name: "Core Languages",
    theme: "code",
    ringLevel: 4,
    skills: ["Python", "C", "C# (basic automation)"],
  },
  {
    id: "environment-tools",
    name: "Environment & Tools",
    theme: "tools",
    ringLevel: 5,
    skills: [
      "VMware Workstation sandbox",
      "Wireshark",
      "WinDbg",
      "Cheat Engine",
      "Process Monitor",
      "Process Hacker",
      "CPU-Z",
      "HWiNFO",
    ],
  },
];
