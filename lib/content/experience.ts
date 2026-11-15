import { Experience } from "../types";
import { AWARD } from "./personal";

// =========================================================================
// SHARED EXPERIENCE HELPER
// Calculates years of experience from canonical start date: August 2022
// Derives from August 2022 and floors to one decimal (returns format e.g. "4.2+")
// One shared helper used in classic and 3D.
// =========================================================================
export function getYearsOfExperience(startDateStr: string = "2022-08-18"): string {
  const startDate = new Date(startDateStr);
  const now = new Date();
  const diffMs = now.getTime() - startDate.getTime();
  const years = diffMs / (365.25 * 24 * 60 * 60 * 1000);
  const floored = Math.floor(years * 10) / 10;
  return `${floored.toFixed(1)}+`;
}

// =========================================================================
// CANONICAL EXPERIENCES (Sorted chronologically: Newest first)
// =========================================================================
export const EXPERIENCES: Experience[] = [
  {
    id: "ea-games",
    company: "Electronic Arts Games India Private Limited",
    role: "QA 2, Anti-Cheat & AdTech Validation Tester",
    duration: "Oct 2025 – Present",
    location: "Hyderabad",
    themeColor: "green",
    tags: ["Ring 0", "Anti-Cheat", "AdTech", "Charles Proxy", "Network Analysis"],
    metrics: [{ label: "AAA Titles", value: 16 }],
    bullets: [
      "Anti-cheat auditing: technical security analysis of proprietary anti-cheat systems, kernel-level (Ring 0) disruptions and driver integrity validation.",
      "Bypass verification: VM detection behaviour; compatibility with monitoring and diagnostic tools (CPU-Z, HWiNFO, Process Hacker) to find false positives; overlay conflicts (Discord, Steam, NVIDIA, MSI Afterburner); confirmed enforcement against debugging and analysis tools (Procmon, Cheat Engine, WinDbg), including blocking execution while the anti-cheat is active and detecting pre-existing instances.",
      "Launcher and depot integration: validated migration and deployment of the Javelin anti-cheat into native Steam Depots, with automated background install via Steam launch commands, replacing the legacy EA App dependency.",
      "Multi-title support across a live portfolio of 16 AAA titles: Battlefield (BF6, BF2042, BFV, BF1), EA Sports FC (24, 25, 26), Madden NFL (24, 25, 26), F1 (24, 25), WRC, Plants vs. Zombies (GW2, BFN), Skate.",
      "AdTech, privacy and pipeline auditing: iOS/Android network streams via Charles Proxy and ADB logs, Gzip decompression to read payloads, verifying GDPR/CCPA/COPPA mandates, tracking advertising IDs and telemetry across service layers (RevSDK, GluAds, GluAnalytics, GluIAP/Marketing IDs), ironSource dashboards for ad distribution and clean-state regression.",
    ],
  },
  {
    id: "side-ptw",
    company: "Side (formerly Pole to Win)",
    role: "Senior Test Engineer",
    duration: "Aug 2022 – Sep 2025",
    location: "Bangalore",
    themeColor: "purple",
    tags: ["PlayStation TRC", "PMATS", "JIRA", "Cross-Platform", "Compliance"],
    metrics: [
      { label: "Bugs Filed", value: 600, suffix: "+" },
      { label: "TRC Blockers", value: 200, suffix: "+" },
      { label: "Test Coverage", value: 95, suffix: "%" },
    ],
    bullets: [
      "PlayStation TRC compliance runs on physical hardware, filing 200+ certification blockers.",
      "Age rating compliance matrix via PMATS against ESRB, PEGI, ACB, CERO.",
      "Owned QA lifecycles for major 3D platformer titles, test coverage up to 95%.",
      "Documented 600+ gameplay, engine and UI regressions in JIRA.",
      "Reusable scenario templates cut test-case script creation effort by 30%.",
      "Multiplayer and cross-platform testing: performance, save/load, network progression.",
      "Mentored and onboarded 20+ junior engineers, standardizing defect reports and test asset quality.",
    ],
    projects: [
      {
        id: "nyx",
        name: "Project 'NYX'",
        subtitle: "3D Multiplayer Platformer",
        duration: "Nov 2024 – Sep 2025",
        bullets: [
          "Primary technical contact for external clients, build triage reviews, functionality and compliance sweeps on physical PlayStation hardware.",
        ],
      },
      {
        id: "jacket",
        name: "Project 'Jacket'",
        subtitle: "Action-Adventure Title",
        duration: "Oct 2022 – Oct 2024",
        bullets: [
          "Cross-platform validation on PC, Xbox, PlayStation; 600+ unique bugs and 200+ platform-specific deployment defects.",
        ],
      },
    ],
    awards: [AWARD],
  },
];
