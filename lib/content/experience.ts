import { Experience } from "../types";
import { AWARD } from "./personal";

// =========================================================================
// SHARED EXPERIENCE HELPER
// Calculates years of experience from canonical start date: August 2022
// Derives from August 2022 and floors to one decimal (returns format e.g. "4.2+")
// One shared helper used in classic and 3D.
// =========================================================================
/** Career start date: single source for every experience counter (classic, 3D world, portfolio). */
export const EXPERIENCE_START_DATE = "2022-08-18";

export function getYearsOfExperience(startDateStr: string = EXPERIENCE_START_DATE): string {
  const startDate = new Date(startDateStr);
  const now = new Date();
  const diffMs = now.getTime() - startDate.getTime();
  const years = diffMs / (365.25 * 24 * 60 * 60 * 1000);
  const floored = Math.floor(years * 10) / 10;
  return `${floored.toFixed(1)}+`;
}

/**
 * Calendar breakdown of experience since EXPERIENCE_START_DATE, for live counters.
 * Pure function of `now` so callers can recompute on the client (pages are static).
 */
export function getExperienceBreakdown(now: Date = new Date(), startDateStr: string = EXPERIENCE_START_DATE) {
  const start = new Date(`${startDateStr}T00:00:00`);
  let years = now.getFullYear() - start.getFullYear();
  let months = now.getMonth() - start.getMonth();
  let days = now.getDate() - start.getDate();
  if (days < 0) {
    months -= 1;
    days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  const totalDays = Math.floor((now.getTime() - start.getTime()) / 86400000);
  return { years, months, days, totalDays, decimal: getYearsOfExperience(startDateStr) };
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
    metrics: [{ label: "Live EA Titles", value: 20 }],
    bullets: [
      "Anti-cheat validation: stability testing of the kernel-level (Ring 0) anti-cheat client, driver, software and hardware compatibility checks, false-detection investigation and exit verification.",
      "Bypass verification: VM detection behaviour; compatibility with monitoring and diagnostic tools (CPU-Z, HWiNFO, Process Hacker) to find false positives; overlay conflicts (Discord, Steam, NVIDIA, MSI Afterburner); confirmed enforcement against debugging and analysis tools (Procmon, Cheat Engine, WinDbg), including blocking execution while the anti-cheat is active and detecting pre-existing instances.",
      "Launcher and depot integration: validated migration and deployment of the Javelin anti-cheat into native Steam Depots, with automated background install via Steam launch commands, replacing the legacy EA App dependency.",
      "Multi-title support across a live portfolio of 20 AAA titles: Battlefield (BF1, BFV, BF2042, BF6), Apex Legends, EA Sports FC (24, 25, 26, 27), Madden NFL (24, 25, 26, 27), College Football 27, Plants vs. Zombies (BFN, GW2), Skate, WRC, F1 (24, 25).",
      "AdTech, privacy and pipeline auditing: iOS/Android network streams via Charles Proxy and ADB logs, Gzip decompression to read payloads, verifying GDPR/CCPA/COPPA mandates, tracking advertising IDs and telemetry across service layers (RevSDK, GluAds, GluAnalytics, GluIAP/Marketing IDs), ironSource dashboards for ad distribution and clean-state regression.",
    ],
    projects: [
      {
        id: "sonar",
        name: "SONAR LiveQV GPS",
        subtitle: "Anti-Cheat Validation",
        duration: "Oct 2025 – Present",
        bullets: [
          "Stability, compatibility and false-detection validation of the kernel-level anti-cheat across a live portfolio of 20 AAA titles, including the Javelin move into native Steam Depots.",
        ],
      },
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
      { label: "TRC Blockers", value: 80, suffix: "+" },
    ],
    bullets: [
      "PlayStation TRC compliance runs on physical hardware, reporting ~80 certification blockers across Project 'Jacket' (50+) and Project 'NYX' (30+).",
      "Age rating compliance matrix via PMATS against ESRB, PEGI, ACB, CERO.",
      "Owned QA lifecycles for major 3D platformer titles.",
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
          "Primary technical contact for external clients, build triage reviews, functionality and compliance sweeps on physical PlayStation hardware; 30+ TRC blockers reported.",
        ],
      },
      {
        id: "jacket",
        name: "Project 'Jacket'",
        subtitle: "Action-Adventure Title",
        duration: "Oct 2022 – Oct 2024",
        bullets: [
          "Cross-platform validation on PC, Xbox, PlayStation; 600+ unique bugs, 200+ platform-specific deployment defects and 50+ TRC blockers reported.",
        ],
      },
    ],
    awards: [AWARD],
  },
];
