# Content Corrections and Canonical Parity Audit

This document records all professional claims corrections, shared content layer updates, and removed unsupported claims across the portfolio (both Classic `/classic` and 3D `/world`), establishing `lib/content` as the single source of truth for all career and biographical data.

---

## 1. Executive Summary & Privacy Protection

- **Phone Number Redaction**: `+91 9900977527` has been permanently removed from all shared content, metadata, and codebase files.
- **Resume File Privacy**: `public/resume.pdf` has been untracked from Git (`git rm --cached`) and permanently added to `.gitignore`. No resume files are published to version control. Download commands and badges now direct users to official contact inquiries (`suryankapali9@gmail.com`).
- **Internal Tool Redaction**: Internal tool names (`GORT`, `Penguin`) have been removed from all public pages, skill rings, and command outputs, and are restricted to an unexported internal array `_INTERNAL_UNEXPORTED_TOOLS` within `lib/content/index.ts`.
- **Experience Calculation**: Standardized on a single shared helper `getYearsOfExperience()` calculating from August 2022 (returning `4.2+`).

---

## 2. Shared Content Layer (`lib/content`)

| Field / Record | Old Value | New Value | Reason |
| :--- | :--- | :--- | :--- |
| `PERSONAL_INFO.phone` | `"+91 9900977527"` | `[REDACTED / REMOVED]` | Strict privacy mandate; phone numbers must not be published. |
| `PERSONAL_INFO.headline` | `"Senior QA Engineer \| Anti-Cheat & AdTech Validation Specialist"`, `"Driving AAA Game Quality & Compliance"` | `"Senior QA Engineer \| Anti-Cheat & AdTech Validation Specialist \| Driving AAA Game Quality & Compliance"` | Exact match with canonical headline specification. |
| `PERSONAL_INFO.location` | `"Hyderabad, India"` | `"Hyderabad, India"` (Location: Hyderabad) | Preserved canonical city location. |
| `PERSONAL_INFO.summary` | Fragmented / unverified strings | `"Highly analytical Senior QA Engineer with specialized experience driving functionality, core platform compliance and technical security testing across PC, console and mobile (iOS/Android). Proven record managing major AAA platform releases, executing kernel-level anti-cheat security audits and using network proxies to validate AdTech pipelines and global data privacy compliance (GDPR, CCPA, COPPA)."` | Exact canonical summary. Replaces ad-hoc copy. |
| `EDUCATION` | Missing or hardcoded `"B.E. Comp Sci"` without university or grade | `{ degree: "B.E. Computer Science and Engineering", institution: "T. John Institute of Technology", location: "Bangalore", duration: "Aug 2018 – Jul 2022", grade: "7.0 CGPA" }` | Complete canonical academic credential record. |
| `AWARD` | Nested or missing | `{ title: "Guardian of Honor", org: "Side (formerly Pole to Win)", description: "Awarded for exceptional client management, end-to-end studio communications and triage standups." }` | Promoted to canonical credential export. |
| `LANGUAGES` | Unspecified | `["English", "Kannada", "Hindi"]` | Added canonical spoken languages. |
| `EXPERIENCES[0].company` (EA) | `"Electronic Arts Games India Pvt. Ltd."` | `"Electronic Arts Games India Private Limited"` | Canonical legal corporate entity name. |
| `EXPERIENCES[0].role` (EA) | `"QA 2 – Anti-Cheat & AdTech Validation Tester"` | `"QA 2, Anti-Cheat & AdTech Validation Tester"` | Canonical title and punctuation. |
| `EXPERIENCES[0].bullets` (EA) | 5 general bullet points | 5 comprehensive canonical bullets: 1. Anti-cheat auditing (Ring 0 disruptions, driver integrity); 2. Bypass verification (VM detection, CPU-Z/HWiNFO/Process Hacker false-positive testing, Discord/Steam/NVIDIA overlay conflicts, Procmon/Cheat Engine/WinDbg enforcement); 3. Launcher & Steam Depot integration (Javelin native Steam Depots, background install via launch commands); 4. Multi-title portfolio (16 AAA titles: Battlefield BF6/BF2042/BFV/BF1, FC 24/25/26, Madden 24/25/26, F1 24/25, WRC, PvZ GW2/BFN, Skate); 5. AdTech, privacy & pipeline auditing (Charles Proxy, ADB logs, Gzip decompression, GDPR/CCPA/COPPA mandates, RevSDK/GluAds/GluAnalytics/GluIAP telemetry, ironSource dashboards). | Detailed technical fidelity reflecting verified responsibilities. |
| `EXPERIENCES[1].company` (Side) | `"Side (Formerly Pole to Win)"` | `"Side (formerly Pole to Win)"` | Exact canonical naming. |
| `EXPERIENCES[1].role` (Side) | `"Senior Test Engineer"` | `"Senior Test Engineer"` | Preserved canonical role. |
| `EXPERIENCES[1].bullets` (Side) | 5 summarized bullets | 7 canonical bullets: 1. PlayStation TRC compliance on physical hardware (200+ blockers); 2. Age rating matrix via PMATS (ESRB, PEGI, ACB, CERO); 3. QA lifecycles for 3D platformers (test coverage up to 95%); 4. Documented 600+ bugs in JIRA; 5. Reusable scenario templates (-30% effort); 6. Multiplayer & cross-platform testing (performance, save/load, network progression); 7. Mentored 20+ junior engineers. | Complete historical scope of responsibilities. |
| `PROJECTS` | Abbreviated tags | Canonical project entries: Project 'NYX' (3D multiplayer platformer, Nov 2024 – Sep 2025; external client POC, build triage, PS hardware compliance sweeps); Project 'Jacket' (action-adventure title, Oct 2022 – Oct 2024; PC/Xbox/PlayStation cross-platform, 600+ bugs, 200+ deployment defects). | Aligned project metadata and descriptions. |
| `SKILL_CATEGORIES` | 5 disparate groups with `"GORT"` | 5 canonical categories: 1. Testing ecosystems (JIRA, TestRail, Confluence, Git, GitHub, PlayStation DevKit, Xbox Manager); 2. AdTech and network debugging (Charles Proxy, ADB logging, Gzip decompression, iOS & Android SDK validation, ironSource dashboard, 3UTools, Wireshark); 3. Technical and privacy compliance (PlayStation TRC checks, PMATS age rating, GDPR/CCPA/COPPA, telemetry & ID tracking, Ring 0 integrity); 4. Core languages (Python, C, C#); 5. Environment & tools (VMware Workstation sandbox, Wireshark, WinDbg, Cheat Engine, Process Monitor, Process Hacker, CPU-Z, HWiNFO). | Structured into the 5 canonical technical groups; unverified items removed. |

---

## 3. Inline Component Corrections & Purged Claims

| File / Component | Old Inline Content | New Corrected Content | Reason |
| :--- | :--- | :--- | :--- |
| `app/page.tsx` (Gate Page) | `"Specializing in functionality and stability testing for Javelin... Experience includes Sony PlayStation TRC/TCR compliance testing..."` | Linked directly to `PERSONAL_INFO.summary` and `PERSONAL_INFO.headline`. Removed `"TCR"` mention. | Eradicated unsupported TCR claim; synced gate page with canonical summary. |
| `components/home/HeroSection.tsx` | Inline `calculateExperience()` function; `"PlayStation compliance"` in summary string | Imported `getYearsOfExperience()` from `@/lib/content`; updated summary ScrambleText to canonical text. | Deduplicated years calculation; synced summary with canonical facts. |
| `components/home/AboutSection.tsx` | Inline `calculateExperience()` function; hardcoded bio text; `"B.E. Comp Sci"` without grade | Imported `getYearsOfExperience()`, `PERSONAL_INFO`, and `EDUCATION` from `@/lib/content`. Bento grid now shows `EDUCATION.degree` and `EDUCATION.grade` (`7.0 CGPA`). | Full content parity with canonical credentials. |
| `components/about/Timeline.tsx` | Did not display Education or Languages | Added dedicated Academic Background & Credentials card displaying `EDUCATION.degree`, `EDUCATION.institution`, `EDUCATION.duration`, `EDUCATION.grade` (`7.0 CGPA`), and `LANGUAGES` (`English, Kannada, Hindi`). | Gives the classic About page full parity with the 3D career dossier. |
| `components/ui/CommandPalette.tsx` | Hardcoded `skillsList` containing `"GORT"`, `"TRC"`, `"TCR"`; hardcoded `projs` array | Dynamic `SKILL_CATEGORIES.flatMap(c => c.skills)` (no GORT, no TCR); `projects` command dynamically renders `PRODUCTS` from `lib/content`. Resume command informs user of off-repo CV status. | Eliminated internal tool disclosure and synced terminal with shared content. |
| `components/ui/FloatingBadge.tsx` | `"'resume' downloads my CV"` | `"'contact' opens a direct channel"` | Removed public mention of direct CV file download. |
| `components/world/CityBlock.tsx` (3D Billboard) | Title: `"FULL-STACK ARCHITECT & CREATIVE ENGINEER"`<br>Badges: `["TypeScript", "Next.js", "React 19", "Three.js", "Rust", "Node.js", "TailwindCSS"]`<br>Status: `"STATUS: ACTIVE // 5+ YRS PROD EXP // 99.98% RELIABILITY"` | Title: `"SENIOR QA ENGINEER \| ANTI-CHEAT & ADTECH SPECIALIST"`<br>Badges: `["Anti-Cheat", "PlayStation TRC", "Ring 0 / Kernel", "AdTech", "Charles Proxy", "JIRA", "Python", "WinDbg"]`<br>Status: `STATUS: ACTIVE // ${getYearsOfExperience()} YRS EXP // 16 AAA TITLES // 200+ TRC` | Purged fabricated claims ("Full-Stack Architect", "Rust", "5+ YRS", "99.98% RELIABILITY"). Replaced with verified career headline, skills, and metrics. |
| `components/world/BillboardOverlay.tsx` (3D Dossier Window) | Hardcoded EA-only view, `"over 6 years"` experience claim, `"PlayStation TRC / TCR"`, missing Side, Projects, Education, and Languages | Fully rebuilt into a multi-tab CRT dossier modal driven by `lib/content`: **Overview**, **Experience** (EA + Side with all 12 canonical bullets), **Projects** (NYX + Jacket), **Skills** (all 5 categories), and **Credentials** (Education, Honors, Languages). | Satisfies Task 3: complete career dossier matching classic About page from shared source. |
| `components/world/InteractionOverlay.tsx` | References to `/classic/about`, informal company names (`Side (Formerly Pole to Win)`), generic summary | Updated link targets to `/about`, updated company names to canonical forms (`Side (formerly Pole to Win)`), and synced summaries with canonical facts. | Navigation and text accuracy. |
| `components/world/ArcadeDistrict.tsx` | `company: "Side (PTW)"` on project pod | `company: "Side (formerly Pole to Win)"` | Consistency with canonical facts. |

---

## 4. Unsupported Claims Verification Checklist

- [x] **"99.98% reliability"**: Removed from `CityBlock.tsx` billboard canvas.
- [x] **"5+ yrs" / "6+ years"**: Removed from `CityBlock.tsx` and `BillboardOverlay.tsx`; replaced with dynamic `getYearsOfExperience()` (`4.2+`).
- [x] **"Rust" as a skill claim**: Removed from `CityBlock.tsx` billboard texture.
- [x] **"Creative QA & Dev Lead"**: Verified 0 occurrences across entire codebase.
- [x] **"Full-Stack Architect & Creative Engineer"**: Replaced with canonical Senior QA Engineer headline on 3D billboard.
- [x] **"TCR"**: Removed from `app/page.tsx`, `BillboardOverlay.tsx`, and `CommandPalette.tsx`. (TRC retained for PlayStation).
- [x] **Phone number (`+91 9900977527`)**: Removed from `lib/data.ts` and `public/resume.pdf` (untracked from git).
- [x] **Internal tools (`GORT`, `Penguin`)**: Removed from public exports; kept in unexported array in `lib/content/index.ts`.
- [x] **`npm run check:content`**: Automated validator script passed with 12/12 assertions.
- [x] **`npm run build`**: Production build compiled 20/20 static and dynamic routes with 0 errors.
