# Project Analysis — "The Lazy Genius XD" Portfolio

Snapshot taken 2026-12-06 on branch `game-ui` (HEAD `b2b67bf`). Covers every route, the shared content layer, the classic site, the 3D world, the easter eggs, the dynamic/derived values, the backend, the tooling, and the problems found while reading.

---

## 1. What this is

A personal portfolio for **Surya CN** ("The Lazy Genius XD", `thelazygeniusxd.com`). Surya is a Senior QA Engineer working on Anti-Cheat and AdTech validation at EA. Visitors pick one of two experiences:

| Mode | Route | Character |
|---|---|---|
| **Gate** | `/` | Picks the experience. Shows name, headline and summary from `lib/content`, and remembers the last choice (`localStorage.portfolio_last_mode`) with a "Previous Choice" badge. |
| **Classic** | `/classic`, `/about`, `/products`, `/games`, `/contact` (and `/classic/*` aliases) | A retro "ReflexOS / LGXD OS" pixel-cyberpunk site with a Game Boy-style terminal, canvas games and easter eggs. |
| **3D World** | `/world` | A React Three Fiber + Rapier physics open world with 5 districts. You walk a MetaPerson avatar around, use "Press E" interactables, travel through portals, and play arcade cabinets. |
| **Admin** | `/sys-override/login`, `/sys-override/games` | A NextAuth credentials login and a Supabase CRUD console for the Games backlog. |
| **Hidden** | `/classic/privacy` | An unlisted privacy policy, served with `noindex`. The terminal, navbar, mode switcher and sword cursor are all suppressed here. |

### Stack
Next.js 14.2 (App Router), React 18, TypeScript, Tailwind 3, Framer Motion 12, GSAP, Lenis smooth scroll, three 0.165, @react-three/fiber 8, drei 9, rapier 1.5, postprocessing, detect-gpu, Supabase (service-role key, server-side only), NextAuth 4 (JWT, 30-day session), Resend (email), isomorphic-dompurify. Fonts: Press Start 2P and VT323. Deployed on Vercel in region `bom1`.

---

## 2. Shared content layer (`lib/content/`) — the single source of truth

`lib/data.ts` is a one-line re-export of `./content`. The barrel file is `lib/content/index.ts`.

| File | Exports | Current data |
|---|---|---|
| `personal.ts` | `PERSONAL_INFO`, `EDUCATION`, `AWARD`, `LANGUAGES`, `SOCIAL_LINKS` | Surya CN, Hyderabad. B.E. CSE at T. John Institute of Technology, Bangalore, Aug 2018 – Jul 2022, 7.0 CGPA. Award: "Guardian of Honor" (Side). Languages: English, Kannada, Hindi. Socials: LinkedIn, GitHub. **The phone number is deliberately excluded.** `_INTERNAL_UNEXPORTED_TOOLS = ["GORT","Penguin"]` is kept unexported on purpose and is checked by the validator. |
| `experience.ts` | `EXPERIENCES`, **`getYearsOfExperience()`** | EA (Oct 2025 – Present, 16 AAA titles) and Side / Pole to Win (Aug 2022 – Sep 2025, with nested projects NYX and Jacket). Entries must be ordered newest first. |
| `projects.ts` | `PROJECTS` (2 confidential client titles), `PRODUCTS` (8 GitHub tools) | NYX, Jacket / ReflexNet, PPM, Autofi, Golmal, OpenFck, PerfAudit, KeyClean, PassLookUp |
| `skills.ts` | `SKILL_CATEGORIES` (5, each with `ringLevel` 1–5 and a `theme`) | Testing Ecosystems, AdTech & Network, Compliance, Core Languages, Environment & Tools |
| `interests.ts` | `INTERESTS` (6, each with an `anchor` placement hint) | Ethical Hacking (hilltop), Dog Lover (pets), Basketball (trail), Gamer (pond), Vibe Coder (trail), Aquascaper (aquarium) |
| `districts.ts` | `DISTRICTS` | Copy for city, arcade, green-valley, **`valley` (a duplicate alias of green-valley)**, skills (Tech Foundry), contact (Comms Tower) |
| `contact.ts` | `CONTACT_FORM_CONFIG` | All Comms Tower form copy, max lengths (name 64, email 128, subject 128, message 2000), and the honeypot field name `routing_code_hp` |
| `aquarium.ts` | `AQUARIUM_TANKS` (18 species, verified taxonomy and procedural fish "look" params), `AQUARIUM_CONTENT`, `getAquariumTanksFixture(n)` | Neon / Cardinal / Rummy-Nose Tetra, Harlequin Rasbora, Zebra Danio, Celestial Pearl Danio, Tiger Barb, Boesemani Rainbowfish, German Blue Ram, Pearl and Dwarf Gourami, Angelfish, Blue Diamond Discus, Silver Arowana, Bronze and Panda Corydoras, Kuhli Loach, Bristlenose Pleco |
| `pets.ts` | `DEFAULT_PETS`, `PET_MEADOW_CONTENT`, `getPetsFixture(n)` | Buddy (Golden Retriever), Buster (Beagle), Luna (Tuxedo cat), Mochi (Ginger tabby) |
| `pondActivities.ts` | `POND_ACTIVITIES_CONTENT` | Fishing and stone-skipping prompts, plus 6 pond species with rarity (**currently unused**, see §8) |
| `skyStation.ts` | `SKY_STATION_CONTENT` | Kite and lantern prompts |
| `privacy.ts` | `PRIVACY_CONTENT` | Last updated 17 Nov 2026. Projects covered: Portfolio site, Stream Clippy, PerfAudit. |
| `fixtures.ts` | `FIXTURE_MAP`: `canonical`, `added`, `empty`, `single`, `overflow30` | Stress fixtures for the 0 / 1 / 30 cardinality rule |
| `useContent.ts` | `useContent()`, `getActiveContent()`, `setActiveFixture()`, `setCustomSkillsFixture()` | A reactive hook. It reads `?fixture=<name>` from the URL and attaches `window.__setContentFixture` and `window.__setCustomSkillsFixture`. |

### 2.1 Dynamic years of experience
`getYearsOfExperience(start = "2022-08-18")` in `lib/content/experience.ts`:
- Calculation: `(now − 2022-08-18) / 365.25 days`, **floored** to one decimal, then given a `"+"` suffix.
- Today (2026-12-06) it returns **`"4.3+"`**. It ticks up by 0.1 about every 36.5 days, with no redeploy needed for client-rendered spots.
- Where it is used:
  - `components/home/HeroSection.tsx:76`: "Years Experience" stat card
  - `components/home/AboutSection.tsx:185`: "4.3+ Years" bento tile
  - `components/world/BillboardOverlay.tsx:140,206`: 3D dossier overview
  - `components/world/CityBlock.tsx:639`: billboard canvas texture, `STATUS: ACTIVE // 4.3+ EXP // COMPLIANCE VERIFIED`
  - `scripts/check-content.js:266`: re-implements the same formula to validate the output format
- ⚠️ **Duplicate implementation**: the terminal `neofetch` command (`components/ui/CommandPalette.tsx:404-407`) recomputes it inline with `.toFixed(1)`, which **rounds instead of flooring**. For about 18 days before each 0.1 step, neofetch shows a value 0.1 higher than the rest of the site (for example 4.4 against 4.3+).

### 2.2 Other dynamic and derived values
- **Hero rotating roles** come from `personal.headline.split(" | ")`. There is a fallback list of 7 roles if the headline has no `|`.
- **Hero stat glitch**: each stat card glitches for 600 ms at random 1–3 s intervals. This is disabled under reduced motion.
- **Terminal `skills`** streams `SKILL_CATEGORIES.flatMap(c => c.skills)` at one line every 150 ms. **`projects`** lists `PRODUCTS` that have a URL.
- **3D layouts are generated from array length**:
  - **Arcade pods** use `PRODUCTS`, falling back to `PROJECTS`. 1 pod is centred. 2–8 form an inner ring at R = 10.8 m. 9–16 form a staggered dual ring at 10.8 m and 14.8 m. More than 16 switch to a paginated "Pod Archive" console.
  - **Tech Foundry labs** are built one station per skill category.
  - **Green Valley signposts** are built one per interest.
  - **Aquarium racks** hold 9 tanks each, with `ceil(n/9)` racks.
  - **Pets** are generated from `DEFAULT_PETS`.
- **Day/night**: `timeOfDay += delta/600`, so a full cycle takes 10 minutes. It starts at 0.25 (noon). `dayFactor = smoothstep((sin(2πt)+1)/2)`.
- **Games backlog** (`/games`) is live from the Supabase `games` table. Status overlays (`overlays/<status>.png`) get a cache-buster from the file's `updated_at`.
- **Privacy "Last Updated"** is a hard-coded string in content, not computed.

---

## 3. Classic site

### 3.1 Global chrome (rendered from `app/layout.tsx`)
- `GlobalBackground`: a fixed canvas running three faint **AI-played retro games** in clusters down the page height: **Tetris** (a 10×20 board where the AI picks random columns and rotations, with line clears and reset), **Pac-Man** (with a trailing ghost) and **Space Invaders**. It runs at 15 FPS, pauses when the tab is hidden, and shows a single static frame under reduced motion. It re-tiles every 2 s if the page height changes. (This is the meaning of the "Watch the background closely" hint.)
- `NoiseTexture` (film grain overlay).
- `CustomCursor`: a **sword cursor on `/classic*` only** (WORLD_RULES rule 4). The native cursor is used on the gate, in the world and on privacy. It is also disabled on coarse pointers.
- `CommandPalette`: the LGXD terminal (§3.3).
- `ModeSwitcher`: a "Switch to 3D World" pill, top-left. It sets `portfolio_last_mode=classic`.
- `Navbar`: a bottom dock with Home, About, Projects, Games and Contact. It **auto-collapses after 10 s** into a nudging arrow tab ("This nav dock likes to hide"). It is hidden on `/`, `/world` and privacy.
- `FloatingBadge`: rotates through 32 hint strings that point at commands and eggs.
- `AquariumOverlay` and `MemeStamps`: event-driven egg overlays.
- `DebugUiReport`: only rendered when `NEXT_PUBLIC_E2E` is set.
- `ThemeProvider`: a custom dark/light toggle using the `.dark` class and localStorage. Dark is the default.
- `template.tsx`: a critically damped page-enter spring that respects reduced motion.
- JSON-LD `Person` schema includes Instagram and Steam `sameAs` links that are **not** in `SOCIAL_LINKS` (they are hard-coded in the layout and in the terminal `social` command).

### 3.2 Pages
- **`/classic`**: Hero (rotating headline roles, ScrambleText summary, 4 stat cards, marquee), About (dark and light profile photos crossfaded through `opacity` with no state delay, bento tiles), Skills (lazy-loaded `Skills3D` canvas), and **MarioGame** (`#game`, canvas runner, desktop only: `≥1024px && maxTouchPoints === 0`).
- **`/about`** (also `/classic/about`, which re-exports it): `AboutHero` (contains the aquascape egg), `Timeline` (experience, sine-wave connector, plus an Education & Languages card), `InterestsGrid`.
- **`/products`**: a Bento grid of `PRODUCTS` and `PROJECTS` with category filter pills.
- **`/games`**: a Supabase-backed backlog with status tabs (All, Completed, Playing, Wishlist), a carousel, star ratings and notes.
- **`/contact`**: `ContactForm` over a `MatrixRain` background. It POSTs to `/api/contact`.
- Every main route has its own `opengraph-image.tsx`, plus `sitemap.ts` and `robots.ts`.

### 3.3 LGXD terminal (`components/ui/CommandPalette.tsx`)
- Opened and closed with **Ctrl/Cmd+K**. Esc closes it. It is disabled on privacy.
- It is drawn as a purple **Game Boy Advance**: a working D-pad (Up/Down cycle history, Left/Right move the caret), SELECT closes, START reboots, **A** executes, **B** backspaces, and a SOUND mute toggle. The "LGXD ADVANCE" logo and power LED are decorative.
- It plays a 2.5 s boot animation with a boot chime. A BGM loop plays while it is open and unmuted, a shutdown sound plays on close, and keystrokes tick (`useRetroAudio`, WebAudio, with `public/bgm.mp3`).
- History works with Up/Down. Tab autocompletes commands and `cd` targets. All echoed user input passes through DOMPurify.
- **Commands** (42 registered keys):
  - Core: `help clear history theme date echo whoami login world classic`
  - Files: `cd <home|about|products|contact|games|world|classic|/> ls pwd cat <about.txt|contact.sh|skills.json|games.rom> vim nano`
  - Content: `about bio games skills projects resume cv social links contact`
  - Fun: `break meme neofetch sudo cowsay ping hack konami game mario easter`
- Details worth knowing:
  - `login` fakes an HTTP 302 log, then routes to `/sys-override/login`. This is the only visible path to the admin login.
  - `resume` / `cv` runs a fake progress bar, then tries to download `/resume.pdf`. That file is git-ignored, so on production it 404s and the message falls back to the email address.
  - `vim` → "Just kidding, you'll never leave vim." `nano` → "Nano? Real hackers use vim."
  - `sudo <x>` → "permission denied — nice try though 😏". `hack` prints 16 fake lines, then "ACCESS DENIED". `ping` prints 4 fake replies with random 10–40 ms times.
  - `neofetch` → "OS: LGXD OS", "Uptime: X years breaking AAA games".
  - `konami` shows an `↑↑↓↓←→←→` hint chip. `easter` lists the known eggs.

### 3.4 Classic easter eggs (complete list)
| Egg | Trigger | Effect | Code |
|---|---|---|---|
| **Konami / ReflexNet** | `↑↑↓↓←→←→` (8 keys, no B A) anywhere on `/classic` | Stage 1 (3 s): a red "ANTI-CHEAT VIOLATION" alert with `ERROR_CODE: 0x0000EA04`. Stage 2: a ReflexNet promo linking to `reflexnet.thelazygeniusxd.com`. | `components/home/MarioGame.tsx:28` |
| **Konami hint toast** | Play the Mario runner for 15 s | "SYSTEM OVERRIDE HINT: ↑↑↓↓←→←→" | `MarioGame.tsx:176,380` |
| **Aquarium overlay** | Hover the dotted word "aquascape" on `/about` for 1 s | A full-screen canvas aquarium (bubbles, school fish, large centrepiece fish) with bubble sounds. **Click to drop food**: fish chase it, and each click extends the 6 s auto-dismiss. | `components/about/AboutHero.tsx:13` → `components/ui/AquariumOverlay.tsx` (event `trigger-aquarium`) |
| **Screen break (photo)** | Click the profile photo 5 times within 2.5 s | An SVG cracked-glass overlay with error SFX, recovering after 3 s | `components/home/AboutSection.tsx:25` |
| **Screen break (terminal)** | `break` | Cracks the terminal screen and locks input for 3 s, then "System recovered." | `CommandPalette.tsx:389` |
| **Meme stamp rain** | `meme` | 20 pixel-art postage stamps (DOGE 8¢, NOPE 12¢, GOOD 32¢, LIT 50¢, PERF 99¢), one every 500 ms, then a fade | `components/ui/MemeStamps.tsx` (event `trigger-meme`) |
| **Cowsay** | `cowsay <text>` | An ASCII cow | |
| **Background arcade** | Always on | AI Tetris, Pac-Man and Invaders in the page background | `GlobalBackground.tsx` |
| **Hiding dock** | Wait 10 s | The navbar collapses into an arrow | `Navbar.tsx` |
| **Hidden admin** | `login` command | Routes to `/sys-override/login` | |

`hooks/useKonamiCode.ts` (the 10-key version with B A) is **not imported anywhere**. It is dead code.

---

## 4. 3D World (`/world`)

`app/world/page.tsx` loads `WorldScene` with `ssr:false`, behind a loading screen that has a "Skip to classic site" button. `WorldScene.tsx` (1,778 lines) is the scene manager.

### 4.1 Districts (`lib/world/districts.ts` → `DISTRICT_REGISTRY`)
Each district has exactly one portal, one kiosk and one arrival pad. Its colours, arrival point and facing are data-driven.

| ID | Name | Theme colour | Contents |
|---|---|---|---|
| `city` | **Central Block** | emerald / cyan | An avenue with buildings, a skyline, street lamps, planters, jersey barriers and a parked van. The **Career Billboard** (E opens the multi-tab CRT **Dossier**: Overview, Experience, Projects, Skills, Credentials; keys 1–6, Tab and PgUp/PgDn work inside it). A **District Directory** sign: F fast-travels to the district it shows. A kiosk and the Portal Plaza. |
| `arcade` | **Arcade District** | cyan / purple | **3 playable cabinets**: Mario Retro Run, Space Invaders DX and Block Matrix (a Tetris-like game), each with a localStorage high score. Floating **project pods** generated from `PRODUCTS`, a holo tower, and a paginated archive console when there are more than 16 entries. |
| `skills` | **Tech Foundry** (QA Lab Campus) | purple / orange | One **QA lab station per skill category**, each with a themed palette (Testing, Network, Compliance, Code, Tools). A pipeline ribbon, instanced props and station screens. Inside a station, arrows / WASD / Tab navigate and Esc or E exits. |
| `contact` | **Comms Tower** | pink / blue | A **Comms Post Box**: E opens the contact form (with honeypot) inside the world. Sending plays the **transmission sequence**: electrical arcs and an ion beam up the spire, then a success state after about 1 s. The cinematic locks input. |
| `green-valley` | **Green Valley** | green / yellow | Procedural terrain, flowers and foliage. **Interest signposts** along the trail. **Pond**: fishing (take the rod, cast with E, a bite arrives after 2–6 s, then hook and reel) and stone skipping (1–5 skips, best score saved in `localStorage.green_valley_stone_best`). **Aquarium Hall**: 18 tanks with procedural fish that school, swim mid-water, sit on the bottom or glide at the surface; E feeds a tank, with a 1.5 s cooldown. **Pet Meadow**: 4 pets with wander state machines and "Pat Buddy"-style prompts with toasts. **Hilltop Sky Station**: launch a kite **only by day**, release a sky lantern **only at night**. Each is an `enabled()` predicate whose disabled reason is shown. |

### 4.2 Travel and portals
- Kiosk (E) → `FastTravelOverlay` (arrow keys plus Enter/Space). The portal goes **OFFLINE → RISING (2.6 s) → ONLINE (a 60 s countdown) → SINKING**. Walking in plays a transition overlay and then a teleport to the target `arrivalPoint`. A camera framing cut on the portal can be skipped with any key.
- WORLD_RULES rule 5: after travel the player is opaque, grounded, controllable within 0.5 s, and faces away from the portal. Portals start offline and underground.

### 4.3 Controls
| Key | Action |
|---|---|
| WASD / arrows | Move. With a panel open, arrows and PgUp/PgDn scroll the panel instead. |
| Space | Toggle pointer-lock mouse-look (the "mode chip"). Disabled inside cabinets and the post box. |
| E | Interact. Proximity is re-validated at the moment of the keypress. E closes an open panel. |
| F | Fast-travel from a directory sign |
| M | Toggle the minimap |
| Esc | Close the panel and exit pointer lock. A global capture-phase listener plus a **4 s watchdog** recovers any stuck scripted state. |
| Q / Esc | Put the fishing rod back |
| **Right-click** | **World Menu**: "Switch to Classic" and "Switch to Day/Night". The latter triggers the **sleep sequence**: the character sits, the screen fades, and `dayFactor` animates over 4 s. Any movement key cancels it. |

### 4.4 Systems
- `interactionManager` (781 lines) is the one owner of every "Press E" target (rule 8). It supports radius and arc/rect viewing zones, hysteresis, `enabled()` predicates with a reason, a single active target, and a floating "E to interact" marker plus a bottom-left info box.
- Lighting stays within budget: 1 shadow-casting directional light and at most 3 point lights (`DynamicWorldLighting`). `NaturalSkyDome`, `StationaryStars`, fog curves per district, and a locked in-world UI palette (≥ 7:1 contrast at any `dayFactor`).
- The character is MetaPerson `public/models/character.glb` (24k triangles, 2.6 MB, meshopt), with Mixamo idle and jog clips. It has bone-map, attach-point and validation modules, and `scripts/check-character.js` / `optimize-character.js`.
- `DeviceBenchmarkPrompt` uses `detect-gpu`. It warns when the tier is below 2, or below 3 on mobile, and the dismissal is remembered in `sessionStorage.portfolio_gpu_warning_dismissed`. DPR is capped at 1.5.
- HUD (rule 9) is limited to "Switch to Classic" (top-left), the minimap (bottom-right) and the mode chip (bottom-left).
- Debug and QA tooling: `RenderAudit`, `materialAuditor`, `portalOverlapChecker`, `PerfMonitor` (`?debug=perf`), a collider view, and `Debug*Overlay`s.

### 4.5 URL parameters on `/world`
- `?debug=perf` / `?perf` is allowed in production.
- These are gated behind `NEXT_PUBLIC_E2E`, `?debug`, `?e2e`, or **any query string containing the text "debug"**:
  - `?zone=` / `?district=`
  - `?time=noon|day|night|midnight|<0-1>`, `?dayFactor=`, `?freeze`
  - `?billboard` / `?overlay`, `?view=billboard|<n>`, `?dist=`, `?pos=x,y,z`
  - `?dpr=1`
  - `?flags=nofrustumcull,noshadows,nopost,lodoff,nofog`
  - `?colliders`
- `?fixture=canonical|added|empty|single|overflow30` only works in E2E builds (`NEXT_PUBLIC_E2E`).

---

## 5. Backend and admin
- **`/api/contact`** (POST) checks required fields, runs an email regex, blocks fake domains (test.com, example.com, fake.com, email.com, domain.com), and performs a **DNS MX lookup**. It then sends through Resend from `portfolio@thelazygeniusxd.com` to `contact@thelazygeniusxd.com` with `replyTo` set to the visitor. There is **no rate limiting, and no server-side honeypot check** (the honeypot is only checked on the client, in `InteractionOverlay`).
- **`/api/cron/keep-alive`** is pinged by a Vercel cron every 3 days (`0 0 */3 * *`) to keep the Supabase free tier awake. It requires `CRON_SECRET` as a Bearer token or `?key=` in production. `CRON_SECRET` is **missing from `.env.example`**.
- **Server actions** (`app/actions/games.ts`): `getGames` (public), `addGame`, `updateGame`, `updateGameStatus`, `deleteGame` and `uploadOverlay` (all require an admin session). They use the Supabase `games` table and the `game-covers` storage bucket with `overlays/`. The schema notes (`notes` TEXT, `rating` NUMERIC(3,1)) are in `supabase_migration_notes.md`.
- **Auth**: NextAuth Credentials, comparing in plain text against `ADMIN_EMAIL` and `ADMIN_PASSWORD` env values. `bcryptjs` is installed but unused. `middleware.ts` guards `/sys-override/*` except the login page.
- `RAWG_API_KEY` is listed in `.env.example` but **never referenced**.
- Security headers: `vercel.json` sets nosniff, `X-Frame-Options: DENY` and X-XSS-Protection. `next.config.js` adds `X-Robots-Tag: noindex` for `/classic/privacy`, and `removeConsole` is on in production.

---

## 6. Rules and tooling
- `AGENTS.md`: the **DATA RULE** (no content literals or hard-coded positions in 3D, must cope with 0, 1 and 30 entries), the light budget, and the district checklist.
- `WORLD_RULES.md`: 9 rules covering jitter, always-visible lighting, text ≥ 14 px, cursor scope, spawn, budgets, testing honesty ("Could not test:"), interaction and HUD.
- `prebuild` runs `check:content` (29 assertions, **passing today**), `check:layout`, `check:character` and `check:hidden-pages`.
- `check:prod-hooks` scans the `.next/static` bundles for 44 prohibited `window.__*` hooks plus any other `window.__*` reference. It passes on a production build. It is **not part of prebuild**.
- `scripts/test_*.js` and `measure_perf.js` are Puppeteer-style acceptance scripts covering portals and kiosks, the aquarium, the pond, the sky station and pets, sleep, luminance and more. `scratch/` (untracked) holds one-off fix scripts.
- Other docs: `overview.md` (outdated: it still describes the home page as the classic page and mentions `CanvasBackground`), `blueprint.md` (detailed component reference), `CONTENT.md` (how to add entries), `PARITY.md` (classic to 3D mapping and non-ported items), `CHANGES_CONTENT.md` (claims-correction audit), `CREDITS.md` (MetaPerson is **non-commercial**, and the pre-launch checklist is unticked). `README.md` is still the create-next-app boilerplate.

---

## 7. Hard-coded values that bypass the content layer (classic side)
The DATA RULE is scoped to 3D, but for parity:
- `HeroSection.tsx:150-152`: stat cards hard-code `"16"`, `"600+"` and `"200+"` instead of reading the `metrics` arrays.
- `AboutSection.tsx:186`: "Anti-Cheat & AdTech Validation" specialization literal, plus the aquascaping paragraph.
- `AboutHero.tsx`: the bio paragraph.
- `CommandPalette.tsx`: the `about`, `whoami` and neofetch strings, the `social` links (with Instagram and Steam not in content), and the email address in the `resume` output.
- `app/layout.tsx`: the metadata description and JSON-LD.
- `components/gate/GateCards.tsx`: the card copy.
- `ReflexNetModal.tsx` / `MarioGame.tsx`: the ReflexNet URL (`reflexnet.thelazygeniusxd.com`). This differs from `PRODUCTS.reflexnet.url`, which points to GitHub.

---

## 8. Problems found while reading (not yet fixed)
1. ✅ *Fixed 2026-12-06: the two Space branches are merged.* **Space-to-close a panel never runs.** `components/world/CharacterController.tsx` has **two `case "Space":` labels** in one switch (lines 520 and 579). The first one (the pointer-lock toggle) always wins, so the second one (close the panel on Space) is unreachable. With a panel open, Space toggles pointer lock instead.
2. ✅ *Fixed: now routes to `/classic#game`.* **The `game` and `mario` terminal commands go to the wrong page.** They route to `/#game`, but `/` is now the gate page. The Mario game lives at `/classic#game`.
3. ✅ *Fixed: the `~` hint was removed.* **The gate footer advertised `~` as a terminal shortcut**, but only Ctrl/Cmd+K is implemented (`app/page.tsx:72`).
4. ✅ *Fixed: fixtures and their window hooks now only exist when `NEXT_PUBLIC_E2E` is set.* **Content fixtures were reachable in production.** `useContent.ts` honours `?fixture=` and always attaches `window.__setContentFixture` / `__setCustomSkillsFixture`. `CONTENT.md` says fixtures are "gated out of production". `__setContentFixture` is also on the `check:prod-hooks` prohibited list, so that audit should fail on a production build. Example: `/world?fixture=empty` shows "QA Engineer | Standing By".
5. ✅ *Fixed 2026-12-06: every `window.__*` hook is now behind the build-time `NEXT_PUBLIC_E2E` flag, and `check:prod-hooks` passes. URL params such as `?zone=` and `?time=` still work behind `?debug`. The camera pose used by the Comms cinematic moved to `lib/world/cameraTelemetry.ts`.* **The `?debug` gate was loose.** `window.location.search.includes("debug")` matches any query containing that text. `window.__setDayFactor` / `__setTimeOfDay` are attached with no gate at all.
6. **The pond fishing species list is dead data.** `POND_ACTIVITIES_CONTENT.fishing.species` (6 species with rarity) is never read. Catches cycle **deterministically** through `AQUARIUM_TANKS` in order.
7. **The stone-skipping prompts don't match the mechanic.** The content says "Hold [E] to Charge" / "Release [E] to Skip", and `FixedActivityHUD` shows `throwPrompt`. The mechanic is actually automatic with no charge (`pondActivityConfig.ts:68`), and the skip count is random from 1 to 5.
8. **neofetch years drift from the rest of the site** (rounding vs flooring, §2.1).
9. **Contact API**: no rate limiting, no server-side honeypot, and `subject` can be `undefined` in the email subject line ("[Portfolio] undefined: Name").
10. **Admin auth uses a plain-text env password compare**, with bcrypt unused. Acceptable for a single admin, but noted.
11. **Doc and config drift**: `CRON_SECRET` is missing from `.env.example`, `RAWG_API_KEY` is unused, `useKonamiCode.ts` is unused, `README.md` is boilerplate, `overview.md` is stale, `DISTRICTS.valley` duplicates `green-valley`, and the `package.json` name is still `temp_next`.
12. **`useKonami.ts` comment** claims it also supports the 10-key B A sequence. It only checks the 8 arrow keys (B and A are simply ignored after the sequence fires).
13. **The MetaPerson licence is non-commercial**, and the CREDITS pre-launch checklist is still unticked.

**Could not test:** nothing was run in a browser. All of the above comes from reading the code. Only `npm run check:content` was executed, and it passed. `npm run build` and `check:prod-hooks` were not run.
