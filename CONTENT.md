# Content System & Single Source of Truth (`CONTENT.md`)

This guide explains how content works across the portfolio. All professional claims, career milestones, projects, skills, and contact details are defined **once** in the shared typed content layer (`lib/content/`) and consumed by both the **Classic Web UI** and the **3D Interactive World (`/world`)**.

Whenever you add, modify, or remove an entry in `lib/content/`, both sites update automatically with **zero component code changes**, **zero layout rewrites**, and **zero coordinate adjustments**.

---

## 1. Directory Structure: Which File Holds What

All content lives under [`lib/content/`](file:///g:/Development/Portfolio/lib/content/):

| File | Purpose | Key Exports |
| :--- | :--- | :--- |
| [`personal.ts`](file:///g:/Development/Portfolio/lib/content/personal.ts) | Personal identity, headline, summary, education, awards, languages, socials. *(Phone number is strictly excluded).* | `PERSONAL_INFO`, `EDUCATION`, `AWARD`, `LANGUAGES`, `SOCIAL_LINKS` |
| [`experience.ts`](file:///g:/Development/Portfolio/lib/content/experience.ts) | Career history, anti-cheat & platform QA milestones, metrics, and bullets. Must be ordered newest first. | `EXPERIENCES`, `getYearsOfExperience()` |
| [`projects.ts`](file:///g:/Development/Portfolio/lib/content/projects.ts) | Client productions (`PROJECTS`) and featured tools/apps (`PRODUCTS`). | `PROJECTS`, `PRODUCTS` |
| [`skills.ts`](file:///g:/Development/Portfolio/lib/content/skills.ts) | Technical skills grouped by domain with orbital ring tiers. | `SKILL_CATEGORIES` |
| [`interests.ts`](file:///g:/Development/Portfolio/lib/content/interests.ts) | Off-duty engineering hobbies, retro hardware, and creative pursuits. | `INTERESTS` |
| [`districts.ts`](file:///g:/Development/Portfolio/lib/content/districts.ts) | World district metadata: names, badges, subtitles, sign captions, wayfinding info. | `DISTRICTS` |
| [`fixtures.ts`](file:///g:/Development/Portfolio/lib/content/fixtures.ts) | Test fixtures (`canonical`, `added`, `empty`, `single`, `overflow30`) for automated layout stress testing. Gated out of production. | `FIXTURE_MAP`, `CANONICAL_SNAPSHOT`, `ADDED_FIXTURE` |
| [`index.ts`](file:///g:/Development/Portfolio/lib/content/index.ts) | Unified exports and the `useContent()` reactive hook. | `useContent()`, `getActiveContent()`, `setActiveFixture()` |

---

## 2. Copy-Paste Examples

### Example 1: Adding a Skill
Edit [`lib/content/skills.ts`](file:///g:/Development/Portfolio/lib/content/skills.ts) and add the skill string to the relevant category in `SKILL_CATEGORIES`:

```ts
// Inside lib/content/skills.ts
export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: "anti-cheat-security",
    name: "Anti-Cheat & Security Validation",
    ringLevel: 1, // Determines base orbital radius in 3D
    skills: [
      "Ring 0 Kernel Auditing",
      "Driver Integrity Validation",
      "VM Detection Behaviour",
      "PlayStation VR2", // <-- ADD YOUR NEW SKILL HERE
    ],
  },
  // ...
];
```
*How it renders:*
- **Classic Site**: Immediately appears in the skills list and filterable badges.
- **3D World**: Automatically generates a new orbiting sphere node with billboard tag in `Skills3D`. If a category exceeds 8 skills, it dynamically creates a dual sub-orbit; if it exceeds 12, it renders a `+N MORE` node.

---

### Example 2: Adding an Experience Entry
Edit [`lib/content/experience.ts`](file:///g:/Development/Portfolio/lib/content/experience.ts) and insert your new job at the **top** of the array (newest first):

```ts
// Inside lib/content/experience.ts
export const EXPERIENCES: Experience[] = [
  {
    id: "sony-sie",
    company: "Sony Interactive Entertainment",
    role: "Senior Platform Compliance Specialist",
    duration: "Jan 2026 – Present",
    location: "Tokyo / Remote",
    themeColor: "cyan",
    tags: ["PlayStation 5", "TRC Compliance", "Kernel Auditing", "Automation"],
    metrics: [
      { label: "Certification Sweeps", value: 50, suffix: "+" }
    ],
    bullets: [
      "Conducted advanced pre-certification runs on PlayStation hardware with 100% submission pass rate.",
      "Architected automated TRC compliance suites reducing verification time by 45%.",
      "Audited kernel driver interfaces and platform security sandboxes across devkits.",
      "Collaborated directly with studio leads on critical blocking bug resolutions.",
      "Authored definitive QA checklists adopted across 8 partner studios worldwide.",
      "Mentored specialized compliance squads and standardized platform release criteria."
    ],
  },
  // Existing experiences follow below...
];
```
*How it renders:*
- **Classic Site**: Creates a new interactive entry in `Timeline.tsx` with expanding bullet points and theme badge.
- **3D World**: Appears in the City Dossier (`BillboardOverlay`), Billboard dynamic texture metrics, and updates the experience counter.

---

### Example 3: Adding a Project or Product
Edit [`lib/content/projects.ts`](file:///g:/Development/Portfolio/lib/content/projects.ts):

#### A. Featured Tool / Side Project (`PRODUCTS`):
```ts
// Inside lib/content/projects.ts -> PRODUCTS array:
{
  id: "aegis-suite",
  name: "AegisSuite",
  type: "Security Tool",
  status: "Live Project",
  statusType: "released",
  colSpan: 1,
  projectType: "testing",
  iconType: "shield",
  tags: ["Security", "Automation"],
  description: "Next-gen kernel security and driver verification suite.",
  url: "https://github.com/surya-cn/aegis-suite",
},
```

#### B. Client Production Milestone (`PROJECTS`):
```ts
// Inside lib/content/projects.ts -> PROJECTS array:
{
  id: "aegis-shield",
  name: "Project 'Aegis'",
  subtitle: "Kernel Security Framework",
  duration: "Jan 2026 – Present",
  colSpan: 1,
  projectType: "testing",
  confidential: false,
  tags: ["Security", "Ring 0", "Validation"],
  description: [
    "Next-generation kernel driver validation and compliance monitoring framework.",
    "Automates driver signature and tamper detection across simulated hostile runtime environments.",
  ],
},
```
*How it renders:*
- **Classic Site**: Adds a responsive Bento card to `/products` and filterable category pills.
- **3D World**: Automatically spawns a 3D Project Pod in `ArcadeDistrict`. Pods arrange dynamically: 1 pod centers symmetrically, 2–8 pods form an inner amphitheater ring ($R = 10.8$m), 9–16 pods form a staggered dual ring ($R = 14.8$m), and $>16$ entries activate the interactive Paginated Repository Console!

---

### Example 4: Adding an Interest
Edit [`lib/content/interests.ts`](file:///g:/Development/Portfolio/lib/content/interests.ts):

```ts
// Inside lib/content/interests.ts -> INTERESTS array:
{
  id: "retro-hardware",
  name: "Retro Hardware Restoration",
  description: "Restoring and recapping 90s CRT monitors, arcade chassis, and classic gaming hardware.",
  icon: "Cpu", // Lucide icon name: Shield, Dog, Target, Gamepad2, Sparkles, Waves, Cpu
},
```
*How it renders:*
- **Classic Site**: Adds a pixel-bordered tile in `InterestsGrid.tsx` with spring hover animations.
- **3D World**: Appears in the "Interests" tab of the Dossier (`BillboardOverlay`) AND generates a procedural 3D signpost along the scenic trail in **Green Valley** (`GreenValleyDistrict.tsx`), opening a compact read-only panel with `[E]`.

---

### Example 5: Adding a Social Link
Edit [`lib/content/personal.ts`](file:///g:/Development/Portfolio/lib/content/personal.ts):

```ts
// Inside lib/content/personal.ts -> SOCIAL_LINKS array:
{
  id: "bluesky",
  name: "Bluesky",
  url: "https://bsky.app/profile/surya-cn.bsky.social",
  handle: "surya-cn.bsky.social",
  icon: "Globe",
},
```
*How it renders:*
- **Classic Site**: Updates contact footer and command palette `social` command.
- **3D World**: Adds a Direct Relay button in the City Dossier overview tab.

---

## 3. Build-Time Validation (`npm run check:content`)

To guarantee zero regressions, broken URLs, or unverified claims, all content is strictly validated by [`scripts/check-content.js`](file:///g:/Development/Portfolio/scripts/check-content.js) before every build:

```bash
npm run check:content
```

### What it checks:
1. **File Integrity**: Verifies all 8 modular files in `lib/content/` exist and export valid data.
2. **Schema & ID Uniqueness**: Asserts that every ID across experiences, projects, products, skills, and interests is globally unique.
3. **Display Constraints**: Validates that string lengths stay within legible 3D texture limits (e.g., project names $\le 48$ chars, descriptions $\le 400$ chars).
4. **Date Ranges & Chronology**: Verifies valid duration strings (e.g., `Oct 2025 – Present`) and ensures experiences are ordered strictly newest first.
5. **Privacy Safeguards**: Fails if any phone number is published, if private unexported tools (`GORT`, `Penguin`) are exported, or if `resume.pdf` is tracked in git.
6. **Zero Content Literals in 3D**: Scans `components/world/` to verify no personal facts or copy are hardcoded in components.

If any check fails, the script prints an explicit diagnostic identifying the file, entry ID, and field name, and halts the build.

---

## 4. What is NOT Data-Driven

The shared content layer drives **copy, lists, counts, badges, and layout cardinality**. The following require code changes:

1. **New 3D Districts**:
   - Creating an entirely new sector (e.g. Comms Tower, Tech Foundry) requires a React Three Fiber component with custom Rapier colliders, arrival points, building meshes, and lighting.
2. **Custom Shaders & Materials**:
   - GLSL fragment/vertex shaders (portal swirling event horizon, bloom filters, scanline CRT materials).
3. **New Application Pages & Features**:
   - Adding a new Next.js route (e.g. `/analytics`) or integrating a new backend service (e.g. Supabase, Resend email worker).
4. **Gameplay & Interaction Mechanics**:
   - Changing physics engine damping, character controller movement speeds, jump velocities, or adding new mini-games to arcade cabinets.
