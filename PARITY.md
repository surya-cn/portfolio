# PARITY AUDIT: Classic Site vs. 3D World

> **Comprehensive feature inventory, 3D world mapping, shared module architecture, and phased implementation roadmap.**

---

## 1. Complete Inventory of the Classic Site

### 1.1 Routes & Pages

#### 1. `/` — Gate Page (Experience Selection)
- **Purpose**: Directs visitors to either the Classic 2D Portfolio or the immersive 3D World.
- **Content & Data Sources**: [`app/page.tsx`](file:///g:/Development/Portfolio/app/page.tsx), [`components/gate/GateCards.tsx`](file:///g:/Development/Portfolio/components/gate/GateCards.tsx). Hardcoded moniker ("Electronic Arts • Anti-Cheat Validation"), personal title, and direct SEO index navigation links.
- **Interactions**: Interactive 3D tilt cards selecting between `/classic` and `/world`; direct SEO footer links.
- **Hidden Features & Easter Eggs**: Footer keyboard hint showing `Ctrl+K` or `~` to trigger the interactive shell.
- **Keyboard Shortcuts**: `Ctrl+K` or `~` (opens terminal shell).
- **Animations**: Card tilt physics (Framer Motion / 3D transform), hover glow rings.
- **External Links**: None on card actions; direct internal navigation only.
- **Forms & API / DB Calls**: None.
- **Theme Handling**: Fixed dark theme (`bg-zinc-800/80`, `text-zinc-100`).

#### 2. `/classic` — Classic Home Page
- **Purpose**: Single-page portfolio overview showcasing Hero, Career Summary, Technical Skills, and the retro Mario runner.
- **Content & Data Sources**: [`app/classic/page.tsx`](file:///g:/Development/Portfolio/app/classic/page.tsx), [`components/home/HeroSection.tsx`](file:///g:/Development/Portfolio/components/home/HeroSection.tsx), [`components/home/AboutSection.tsx`](file:///g:/Development/Portfolio/components/home/AboutSection.tsx), [`components/home/SkillsSection.tsx`](file:///g:/Development/Portfolio/components/home/SkillsSection.tsx), [`components/home/Hero3D.tsx`](file:///g:/Development/Portfolio/components/home/Hero3D.tsx), [`components/home/Skills3D.tsx`](file:///g:/Development/Portfolio/components/home/Skills3D.tsx), [`components/home/MarioGame.tsx`](file:///g:/Development/Portfolio/components/home/MarioGame.tsx), [`lib/data.ts`](file:///g:/Development/Portfolio/lib/data.ts).
- **Interactions**:
  - Rotating role title typewriter (`AnimatedText`).
  - Glitching metric stat cards with hover borders (`StatCard`).
  - Resume PDF download trigger.
  - OrbitControls on 3D skill planetary sphere (`Skills3D`).
  - Playable canvas Mario runner at `#game`.
- **Hidden Features & Easter Eggs**:
  - Konami code sequence `↑↑↓↓←→←→` inside Mario game triggers ReflexNet easter egg (Anti-Cheat violation alert $\rightarrow$ promo modal).
  - Toast notification fires after 15 seconds of playing Mario runner: `SYSTEM OVERRIDE HINT: ↑↑↓↓←→←→`.
  - Stat cards trigger randomized glitch animations.
- **Keyboard Shortcuts**: `Space` / `↑` (jump in Mario), `↑↑↓↓←→←→` (Konami override).
- **Animations**: WebGL wireframe dodecahedron (`Hero3D`), 3D orbiting concentric skill rings (`Skills3D`), text scramble, marquee banner, scroll-triggered reveals.
- **External Links**: Social profiles (LinkedIn, GitHub, Steam, Instagram), ReflexNet project link (`https://reflexnet.thelazygeniusxd.com/`).
- **Forms & API / DB Calls**: None.
- **Theme Handling**: Dynamic theme switching via `next-themes` and CSS variables (`var(--bg-primary)`, `var(--text-primary)`).

#### 3. `/about` & `/classic/about` — About & Career Dossier
- **Purpose**: Deep technical background, enterprise employment history at EA and Side (PTW), platform compliance experience, client projects, and off-duty hobbies.
- **Content & Data Sources**: [`app/about/page.tsx`](file:///g:/Development/Portfolio/app/about/page.tsx), [`app/classic/about/page.tsx`](file:///g:/Development/Portfolio/app/classic/about/page.tsx), [`components/about/AboutHero.tsx`](file:///g:/Development/Portfolio/components/about/AboutHero.tsx), [`components/about/Timeline.tsx`](file:///g:/Development/Portfolio/components/about/Timeline.tsx), [`components/about/InterestsGrid.tsx`](file:///g:/Development/Portfolio/components/about/InterestsGrid.tsx), [`components/about/SineWaveLine.tsx`](file:///g:/Development/Portfolio/components/about/SineWaveLine.tsx), [`lib/data.ts`](file:///g:/Development/Portfolio/lib/data.ts) (`PERSONAL_INFO`, `EXPERIENCES`, `INTERESTS`).
- **Interactions**:
  - Decrypt scroll cue button with bounce animation.
  - Interactive career timeline connecting employment nodes.
  - Collapsible nested client project dossiers (Project NYX, Project Jacket).
  - Awards display ("Guardian of Honor").
  - Hoverable 6-card off-duty passions grid with micro-interactions.
- **Hidden Features & Easter Eggs**:
  - Hovering over the word `"aquascape"` in the intro paragraph for 1000ms triggers the full-screen interactive pixel aquarium overlay (`AquariumOverlay.tsx`) with swimming fish, clicking drops food pellets, and bubble audio plays.
- **Keyboard Shortcuts**: None page-specific.
- **Animations**: Dynamic SVG sine wave drawing between timeline milestones on scroll, staggered Framer Motion entrances, card lift on hover.
- **External Links**: None in body.
- **Forms & API / DB Calls**: None.
- **Theme Handling**: Fully responsive to dark/light theme switching.

#### 4. `/products` & `/classic/products` — Featured Engineering Projects
- **Purpose**: Interactive catalog of technical tools, Windows applications, security scripts, and utilities.
- **Content & Data Sources**: [`app/products/page.tsx`](file:///g:/Development/Portfolio/app/products/page.tsx), [`app/classic/products/page.tsx`](file:///g:/Development/Portfolio/app/classic/products/page.tsx), [`components/products/ProductGrid.tsx`](file:///g:/Development/Portfolio/components/products/ProductGrid.tsx), [`components/products/ProductCard.tsx`](file:///g:/Development/Portfolio/components/products/ProductCard.tsx), [`lib/data.ts`](file:///g:/Development/Portfolio/lib/data.ts) (`PRODUCTS`).
- **Catalog Items (8 Projects)**:
  1. **ReflexNet**: AI Aim Trainer & Sensitivity Calibrator (TypeScript / AI) $\rightarrow$ `https://github.com/surya-cn/ReflexNet`
  2. **PPM**: Windows Power Plan Manager (.NET 8 / C#) $\rightarrow$ `https://github.com/surya-cn/PPM`
  3. **Autofi**: Automated Wireless Cracking CLI (Shell) $\rightarrow$ `https://github.com/surya-cn/autofi`
  4. **Golmal**: Phishing & Security Testing Tool (Python) $\rightarrow$ `https://github.com/surya-cn/golmal`
  5. **OpenFck**: Updated Exploitation Tool (C) $\rightarrow$ `https://github.com/surya-cn/OpenFck`
  6. **PerfAudit**: Active Process Performance Monitor & Log Exporter (C# WinForms) $\rightarrow$ `https://github.com/surya-cn/PerfAudit`
  7. **KeyClean**: Keyboard Lock & Input Cleaner Utility (C# WinForms) $\rightarrow$ `https://github.com/surya-cn/KeyClean`
  8. **PassLookUp**: Network Credential Batch Extractor (Batchfile) $\rightarrow$ `https://github.com/surya-cn/PassLookUp`
- **Interactions**: Category filter pills (`all`, `automation`, `testing`, `game-dev`), external GitHub repository card links.
- **Hidden Features & Easter Eggs**: Randomized glitch timers on product card status badges.
- **Keyboard Shortcuts**: None page-specific.
- **Animations**: Framer Motion layout transitions during category filtering, card lift and pixel-shadow expansion on hover.
- **External Links**: 8 external GitHub repository URLs.
- **Forms & API / DB Calls**: None.
- **Theme Handling**: Fully responsive to dark/light theme switching.

#### 5. `/games` & `/classic/games` — Games Backlog & Player Records
- **Purpose**: Live personal gaming backlog displaying completed titles, currently playing games, and wishlisted titles with personal ratings and reviews.
- **Content & Data Sources**: [`app/games/page.tsx`](file:///g:/Development/Portfolio/app/games/page.tsx), [`app/classic/games/page.tsx`](file:///g:/Development/Portfolio/app/classic/games/page.tsx), [`app/games/GamesClient.tsx`](file:///g:/Development/Portfolio/app/games/GamesClient.tsx), [`app/games/GamesCarousel.tsx`](file:///g:/Development/Portfolio/app/games/GamesCarousel.tsx), [`app/actions/games.ts`](file:///g:/Development/Portfolio/app/actions/games.ts), Supabase Database (`games` table), Supabase Storage (`game-covers`, `overlay-assets`).
- **Interactions**: Status tab filter (`All Status`, `Playing`, `Completed`, `Wishlist`), 3D CoverFlow carousel slider, interactive star rating reviews, dynamic empty state messaging.
- **Hidden Features & Easter Eggs**: Custom retro cover overlay frames (gold completion badge, active playing indicator, wishlist tag).
- **Keyboard Shortcuts**: Left/Right arrow navigation in CoverFlow carousel.
- **Animations**: 3D perspective card transforms, pulsing purple gradient scanline background.
- **External Links**: Game box art assets served from Supabase storage CDN.
- **Forms & API / DB Calls**: Server-side data fetching via `getGames()` and `getOverlayUrls()` in `app/actions/games.ts`.
- **Theme Handling**: Custom dark arcade theme.

#### 6. `/contact` & `/classic/contact` — Secure Transmission & Contact Page
- **Purpose**: Direct messaging communication channel to reach Surya directly.
- **Content & Data Sources**: [`app/contact/page.tsx`](file:///g:/Development/Portfolio/app/contact/page.tsx), [`app/classic/contact/page.tsx`](file:///g:/Development/Portfolio/app/classic/contact/page.tsx), [`components/contact/ContactForm.tsx`](file:///g:/Development/Portfolio/components/contact/ContactForm.tsx), [`components/contact/ContactInfo.tsx`](file:///g:/Development/Portfolio/components/contact/ContactInfo.tsx), [`app/api/contact/route.ts`](file:///g:/Development/Portfolio/app/api/contact/route.ts), [`lib/data.ts`](file:///g:/Development/Portfolio/lib/data.ts) (`PERSONAL_INFO`).
- **Interactions**: Contact form (Name, Email, Subject, Message), direct mailto link, phone link, location, social links.
- **Hidden Features & Easter Eggs**:
  - Submitting the contact form successfully triggers the full-screen green digital **Matrix Rain** (`MatrixRain.tsx`) across the viewport!
- **Keyboard Shortcuts**: Standard form tab index.
- **Animations**: Matrix digital rain canvas, form submission state transitions, error shaking.
- **External Links**: LinkedIn, GitHub, Instagram, Steam.
- **Forms & API / DB Calls**:
  - `POST /api/contact`: Form payload sent to Resend API (`portfolio@thelazygeniusxd.com` $\rightarrow$ `contact@thelazygeniusxd.com`).
  - Validation: Email regex check, disposable domain blocklist, live DNS MX lookup verification via `dns.resolveMx()`.
- **Theme Handling**: Fully responsive to dark/light theme switching.

#### 7. `/sys-override/login` — Administrative Gateway (Hidden/Protected)
- **Purpose**: Secure administrative authentication gateway for managing the portfolio and game records.
- **Content & Data Sources**: [`app/sys-override/login/page.tsx`](file:///g:/Development/Portfolio/app/sys-override/login/page.tsx), [`lib/auth.ts`](file:///g:/Development/Portfolio/lib/auth.ts), [`app/api/auth/[...nextauth]/route.ts`](file:///g:/Development/Portfolio/app/api/auth/[...nextauth]/route.ts).
- **Interactions**: Email & Passphrase credentials form, error handling, redirect to admin console.
- **Hidden Features & Easter Eggs**: Cyberpunk security styling (`SECURE_LOGIN.exe`).
- **Keyboard Shortcuts**: Standard form.
- **Animations**: Framer motion entrance card.
- **Forms & API / DB Calls**: NextAuth credentials authentication (`signIn("credentials")`) validated against `ADMIN_EMAIL` and `ADMIN_PASSWORD` environment variables. JWT session with 30-day maxAge.
- **Theme Handling**: Fixed dark cyber aesthetic.

#### 8. `/sys-override/games` — Administrative Games Console (Hidden/Protected)
- **Purpose**: Protected admin portal for real-time CRUD operations on game backlog records and overlay badges.
- **Content & Data Sources**: [`app/sys-override/games/page.tsx`](file:///g:/Development/Portfolio/app/sys-override/games/page.tsx), [`AddGameForm.tsx`](file:///g:/Development/Portfolio/app/sys-override/games/AddGameForm.tsx), [`AdminGamesList.tsx`](file:///g:/Development/Portfolio/app/sys-override/games/AdminGamesList.tsx), [`GameAdminCard.tsx`](file:///g:/Development/Portfolio/app/sys-override/games/GameAdminCard.tsx), [`OverlayManagerForm.tsx`](file:///g:/Development/Portfolio/app/sys-override/games/OverlayManagerForm.tsx), [`LogoutButton.tsx`](file:///g:/Development/Portfolio/app/sys-override/games/LogoutButton.tsx), [`app/actions/games.ts`](file:///g:/Development/Portfolio/app/actions/games.ts).
- **Interactions**:
  - Add new game: upload cover image file, enter title, select status (`completed`, `playing`, `wishlist`), enter star rating (1–5), notes.
  - Update status of existing game entries.
  - Delete game from database and storage bucket.
  - Upload custom overlay badge assets (`completed.png`, `playing_currently.png`, `in_wishlist.png`).
  - Session sign-out.
- **Forms & API / DB Calls**: Server actions: `addGame()`, `updateGameStatus()`, `deleteGame()`, `uploadOverlay()`, `getGames()`. Server session protection via `ensureAdmin()`.
- **Theme Handling**: Fixed dark cyber admin layout.

#### 9. Cron Endpoint: `/api/cron/keep-alive` (Automated Infrastructure)
- **Purpose**: Scheduled cron job that pings Supabase to prevent the free-tier database from pausing due to inactivity.
- **Content & Data Sources**: [`app/api/cron/keep-alive/route.ts`](file:///g:/Development/Portfolio/app/api/cron/keep-alive/route.ts), [`lib/supabase.ts`](file:///g:/Development/Portfolio/lib/supabase.ts).
- **Interactions**: Automated GET/POST requests. Authenticated via `CRON_SECRET` bearer token or query parameter.

---

### 1.2 Global Elements

1. **Navigation Dock ([`components/layout/Navbar.tsx`](file:///g:/Development/Portfolio/components/layout/Navbar.tsx))**:
   - Floating bottom dock with links to Home, About, Projects, Games, Contact.
   - Auto-collapses to a pixel arrow trigger on the left margin after 10 seconds of inactivity.
   - Tooltips expand smoothly on icon hover. Active link indicators with gold bar glow.
   - Excluded on `/` (Gate) and `/world`.

2. **Theme Switcher ([`components/layout/ThemeToggle.tsx`](file:///g:/Development/Portfolio/components/layout/ThemeToggle.tsx))**:
   - Spring-animated Moon/Sun button toggling dark/light mode across CSS variables.
   - Preserves state across navigation.

3. **Mode Switcher ([`components/ui/ModeSwitcher.tsx`](file:///g:/Development/Portfolio/components/ui/ModeSwitcher.tsx))**:
   - Fixed top-left floating pill button linking directly to `/world`.
   - Displays live pulsing emerald ping dot. Excluded on `/` and `/world`.

4. **Floating Badge & Hint Launcher ([`components/ui/FloatingBadge.tsx`](file:///g:/Development/Portfolio/components/ui/FloatingBadge.tsx))**:
   - Bottom-right spinning astronaut logo with auto-rotating hint balloon (cycles 30+ terminal/easter egg tips).
   - Clicking triggers a dramatic rocket launch animation that expands and launches the Command Palette terminal shell.

5. **Custom Cursor ([`components/cursor/CustomCursor.tsx`](file:///g:/Development/Portfolio/components/cursor/CustomCursor.tsx))**:
   - Pixel sword cursor (`/cursor-sword.svg`) with hover glow and scale transitions on interactive elements.
   - Automatically unmounts on touch/coarse devices and when pointer lock is active in the 3D scene.

6. **Animated Global Background ([`components/layout/GlobalBackground.tsx`](file:///g:/Development/Portfolio/components/layout/GlobalBackground.tsx))**:
   - Fullscreen animated HTML5 canvas background rendering retro pixel sprites (Pac-Man, Ghost, Space Invader, Ship, Contra spread bullets, Tetris polyominoes) running across grid scanlines.
   - Pauses when tab is hidden or under `prefers-reduced-motion`.

7. **Noise Texture ([`components/effects/NoiseTexture.tsx`](file:///g:/Development/Portfolio/components/effects/NoiseTexture.tsx))**:
   - Subtle SVG film grain / CRT noise overlay across the viewport.

8. **Smooth Momentum Scrolling ([`components/layout/LenisProvider.tsx`](file:///g:/Development/Portfolio/components/layout/LenisProvider.tsx))**:
   - Inertial smooth scrolling across all classic DOM routes.

---

### 1.3 Command Palette Terminal & Audio Engine

- **Component**: [`components/ui/CommandPalette.tsx`](file:///g:/Development/Portfolio/components/ui/CommandPalette.tsx)
- **Audio Synthesis**: [`hooks/useRetroAudio.ts`](file:///g:/Development/Portfolio/hooks/useRetroAudio.ts) (Web Audio API oscillator synthesis for boot chime, key blips, command confirm, errors, shutdown, and 8-bit background music `/bgm.mp3`).
- **Complete Command Registry (33 Commands)**:
  - **Core & Navigation**:
    1. `help`: Prints categorized command list and hints.
    2. `clear`: Clears command output log and active timers.
    3. `history`: Displays numbered command history.
    4. `theme`: Toggles dark/light theme.
    5. `date`: Prints current system timestamp.
    6. `echo <args>`: Echoes sanitized input text.
    7. `whoami`: Prints "surya-cn - QA Validator & Automation Engineer".
    8. `world`: Initiates WebGL engine and redirects to `/world`.
    9. `classic`: Redirects to `/classic`.
    10. `login`: Simulates HTTP 302 redirect to `/sys-override/login`.
  - **Filesystem**:
    11. `cd <dir>`: Simulates directory traversal (`home`, `about`, `products`, `contact`, `games`, `world`, `classic`).
    12. `ls`: Lists simulated virtual files (`projects/`, `about.txt`, `contact.sh`, `skills.json`, `games.rom`).
    13. `pwd`: Prints `/home/surya/portfolio`.
    14. `cat <file>`: Reads simulated virtual files into corresponding content commands.
    15. `vim`: Prints "Just kidding, you'll never leave vim."
    16. `nano`: Prints "Nano? Real hackers use vim."
  - **Content**:
    17. `about` / `bio`: Prints professional summary.
    18. `games`: Prints backlog intro and navigation prompt.
    19. `skills`: Sequentially animates 23 technical skills with 100% progress bars.
    20. `projects`: Prints 6 clickable GitHub side project links.
    21. `resume` / `cv`: Simulates compilation progress and initiates automatic download of `/resume.pdf`.
    22. `social` / `links`: Prints links to GitHub, LinkedIn, Instagram, and Steam.
    23. `contact`: Redirects to `/contact`.
  - **Fun & Easter Eggs**:
    24. `break`: Compromises screen integrity, plays error alarm, activates `BreakOverlay.tsx`.
    25. `meme`: Dispatches `trigger-meme` custom event to stamp 8 pixel memes on screen.
    26. `neofetch`: Prints ASCII logo, system specifications, and live uptime since Aug 18, 2022.
    27. `sudo <cmd>`: Prints "permission denied — nice try though 😏".
    28. `cowsay <text>`: Prints ASCII cow speaking input text.
    29. `ping <host>`: Simulates 4 ICMP packet pings with simulated network latency.
    30. `hack`: Rapidly scrolls firewall bypass hashes before returning "ACCESS DENIED".
    31. `konami`: Engages easter egg protocol hint.
    32. `game` / `mario`: Redirects and scrolls to `#game`.
    33. `easter`: Summarizes all discoverable secrets.

---

### 1.4 Interactive Games Inventory

1. **Mario Retro Run** ([`components/home/MarioGame.tsx`](file:///g:/Development/Portfolio/components/home/MarioGame.tsx)):
   - Jump-and-run runner on classic home page. Real physics, jump, spikes, toast hints, high score in `localStorage`.
2. **ReflexNet Konami Code Easter Egg**:
   - Sequence: `['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight']`.
   - Stage 1: Anti-Cheat Violation glitch alert (`ERROR_CODE: 0x0000EA04`) for 3000ms.
   - Stage 2: ReflexNet promo window with external link `https://reflexnet.thelazygeniusxd.com/`.

---

## 2. Mapping to the 3D World

| Classic Feature | 3D World Location | Mechanism | Status | What is Needed |
| :--- | :--- | :--- | :---: | :--- |
| **Gate Selection (`/`)** | Central Block Spawn Point `[0, 1.2, 0]` | Landing gateway (`GateCards.tsx`). Once inside 3D world, wayfinding signs and welcome billboard greet the player. | **Done** | Existing gate cleanly routes to `/world` or `/classic`. |
| **Career Dossier / Work History** | Central Block Boulevard `[0, 0, -9]` | Interactive 3D Billboard (`BillboardOverlay.tsx`). Approaching and pressing `E` opens the career dossier modal. | **Partial** | Currently displays EA anti-cheat summary. Expand dossier tabs to include Side (PTW) timeline, Project NYX, Project Jacket, and Guardian of Honor award from `lib/data.ts`. |
| **Project NYX & Jacket Pods** | Arcade District `[10.5, 0, 7.5]` & `[13.5, 0, 0]` | Project Pods (`PROJECT_PODS` in `ArcadeDistrict.tsx`). Approaching and pressing `E` opens dossier in `InteractionOverlay.tsx`. | **Done** | Renders EA Javelin, PlayStation TRC Suite, and AdTech telemetry with real data from `lib/data.ts`. |
| **Off-Duty Interests (Ethics, Dogs, Basketball, Aquascaping)** | Green Valley District | Procedural natural landscape (`GreenValleyDistrict.tsx`) with heightfield terrain, animated zen pond, gentle hilltop (<25° slope), trail network, and data-driven signposts dynamically generated from `lib/content/interests.ts`. | **Done** | Complete with single rising portal, kiosk, arrival light beam, radar minimap, and compact read-only modal. |
| **Skills Planetary Orbit (`Skills3D`)** | Tech Foundry District (Portal `[-12.01, 0, -60.97]`) | Tech Foundry district. Currently dormant portal in plaza. | **Stub** | Activate Foundry portal, build tech foundry laboratory chamber with full 3D orbiting skill rings (`Skills3D.tsx` / Three.js node matrix) and interactive shader forge. |
| **Mario Retro Run** | Arcade District Cabinet 1 `[-10.5, 0, 7.5]` | In-world CRT cabinet window running `MarioRunner.tsx` with high scores in `localStorage`, pause (`P`), and Konami code. | **Done** | Complete with 45 FPS, score persistence, pause, and Konami hook. |
| **Space Invaders DX** | Arcade District Cabinet 2 `[-13.5, 0, 0.0]` | In-world CRT cabinet window running `SpaceInvadersDX.tsx` with alien armada cadence, 3 lives, bombs, high score. | **Done** | Complete with 42 FPS, score persistence, and Konami hook. |
| **Block Matrix (Tetris)** | Arcade District Cabinet 3 `[-10.5, 0, -7.5]` | In-world CRT cabinet window running `BlockMatrix.tsx` with 10×20 grid, 7 tetrominoes, wall kicks, ghost piece, lines, level speedup. | **Done** | Complete with 45 FPS, score persistence, and Konami hook. |
| **ReflexNet Konami Easter Egg** | Inside all 3 Arcade Cabinets | Hook `useKonami.ts` listening to `↑↑↓↓←→←→`, pauses game, opens `ReflexNetModal.tsx` (`rel="noopener noreferrer"`). | **Done** | Fully ported, tested with 2s inactivity buffer reset and inner modal Escape isolation. |
| **Featured Products (8 Projects)** | Arcade District Holo-Tower / Terminal | Currently projects live partly in pods. The remaining 6 projects (PPM, Autofi, Golmal, OpenFck, PerfAudit, KeyClean, PassLookUp) need in-world presentation. | **Partial** | Wire central Holo-Tower console or kiosk in Arcade to open a filtered Project Matrix CRT window reading `PRODUCTS` from `lib/data.ts`. |
| **Games Backlog & Player Records** | Arcade District Kiosk / Cyber Display | Supabase `getGames()` and carousel (`GamesCarousel.tsx`). | **Stub** | Add a "Player Backlog Archive" terminal or holographic display in Arcade that queries `getGames()` from Supabase and renders a fixed-palette cover gallery. |
| **Contact Form (`/contact`)** | Comms Tower District (Portal `[4.97, 0, -68.01]`) | High-altitude transmission spire with rooftop deck, street postbox at `[0, 0, -4.0]`, interactive dispatch card with real keyboard typing, caret stylus tracking, accessible Simple Form fallback, envelope folding into slot, MatrixRain effect on success, submitting to `/api/contact`. | **Done** | Complete with mock mail transport testing, error banner validation, day/night lighting, and 42 FPS. |
| **Terminal (Command Shell)** | Excluded | Intentionally not ported to 3D: its content is available through the kiosks. The classic commands "world" and "classic" remain in classic. | **Excluded** | Terminal is exclusive to the classic site; all portfolio dossier data, projects, and district navigation are accessed spatially through in-world kiosks, signs, and project pods. |
| **Theme Toggle (Day/Night)** | World Lighting & Right-click Menu | Dynamic real-time day/dusk/night cycle (`DynamicWorldLighting.tsx`, time slider `[T]`, context menu toggle). Fixed palette windows ensure readability across all lighting. | **Done** | 3D world uses continuous diurnal sunlight/skybox rather than binary CSS classes. |
| **Navigation Dock / Wayfinding** | World HUD, Minimap, Compass, Signposts | `WorldHUD.tsx`, `WorldCompass.tsx`, `WorldMinimap.tsx`, `WorldSignposts.tsx`, `TravelKiosk.tsx` fast-travel overlay. | **Done** | Complete spatial navigation replacing 2D bottom dock. |
| **Custom Cursor (Pixel Sword)** | Viewport pointer | `CustomCursor.tsx` automatically detects pointer lock (`document.pointerLockElement`) and unmounts, restoring canvas mouse capture. When pointer is unlocked, pixel sword appears. | **Done** | Integrated and working seamlessly. |
| **Aquarium Easter Egg** | Green Valley / Off-Duty District or Secret Object | Floating aquarium tank or koi pond in Green Valley. | **Stub** | Render a live 3D koi/aquascaping aquarium pond in Green Valley that reacts to player proximity and feeding clicks. |
| **Meme Stamps Easter Egg** | Classic Terminal `meme` / Arcade Secret | Classic terminal command `meme` dispatches `trigger-meme`. In 3D world, can be triggered via secret arcade cabinet interaction. | **Partial** | Classic command works in classic terminal; 3D arcade trigger can be hooked up. |
| **Admin Login & Management (`/sys-override`)** | Secret terminal command `login` / Admin doorway | Terminal command `login` warns and redirects to `/sys-override/login`. | **Done** | Administrative CRUD should remain outside 3D world for security and productivity. |

---

## 3. Shared Code Architecture

To prevent content duplication between the classic site and the 3D world, the following data and component structures should move into unified shared modules:

| Current File Path | Proposed File Path | Purpose / Description |
| :--- | :--- | :--- |
| `components/world/InteractionOverlay.tsx` (`POD_DETAILS`) | [`lib/data.ts`](file:///g:/Development/Portfolio/lib/data.ts) | Unify `POD_DETAILS` directly into `EXPERIENCES` and `PROJECTS` in `lib/data.ts` so career metrics are defined in one place. |
| `components/games/arcadeConfig.ts` | [`components/games/arcadeConfig.ts`](file:///g:/Development/Portfolio/components/games/arcadeConfig.ts) | Central source for cabinet titles, subtitles, and localStorage keys. Both classic and 3D world read from here. *(Already implemented)* |
| `components/home/MarioGame.tsx` | [`components/games/MarioRunner.tsx`](file:///g:/Development/Portfolio/components/games/MarioRunner.tsx) | Retrofit classic site `#game` section to reuse `components/games/MarioRunner.tsx`, retiring duplicated canvas physics. |
| `components/home/MarioGame.tsx` (Konami logic) | [`components/games/useKonami.ts`](file:///g:/Development/Portfolio/components/games/useKonami.ts) | Classic site imports the shared `useKonami` hook and `ReflexNetModal.tsx`, guaranteeing identical timing and sequence handling. |
| `components/ui/CommandPalette.tsx` | [`components/ui/CommandPalette.tsx`](file:///g:/Development/Portfolio/components/ui/CommandPalette.tsx) | Classic site's terminal shell and Command Palette remain untouched; commands like `world` and `classic` remain active in classic. |
| `app/actions/games.ts` | [`app/actions/games.ts`](file:///g:/Development/Portfolio/app/actions/games.ts) | Keep `getGames()` and `getOverlayUrls()` as shared server actions callable by both classic `/games` and the 3D Arcade backlog terminal. |
| `components/effects/MatrixRain.tsx` | [`components/effects/MatrixRain.tsx`](file:///g:/Development/Portfolio/components/effects/MatrixRain.tsx) | Shared canvas matrix rain effect reused in classic `/contact` and in the 3D Comms Tower transmission terminal. |

---

## 4. Non-Ported Items & Rationale

1. **Administrative CRUD Management (`/sys-override/login` & `/sys-override/games`)**:
   - *Rationale*: Uploading game cover files, managing Supabase database records, and editing status overlays requires standard native browser form controls, file pickers, and secure session management. Embedding administrative CRUD into 3D world meshes causes severe UX degradation and input friction. The terminal `login` command cleanly directs administrators to the standard interface.
2. **Crawlable Semantic SEO Meta & Structured Data (`sitemap.ts`, `robots.ts`, JSON-LD schemas, breadcrumbs)**:
   - *Rationale*: Search engine crawlers (Googlebot, Bingbot) do not execute 3D WebGL physics or traverse canvas scenes to index content. The classic pages (`/about`, `/products`, `/contact`, `/games`) and the Gate page (`/`) provide server-rendered semantic HTML and JSON-LD schemas for full search engine indexing.
3. **Smooth Scroll Lenis Provider (`LenisProvider.tsx`)**:
   - *Rationale*: Lenis is designed for DOM document scrolling on classic pages; 3D world camera locomotion is managed via Rapier physics and `CharacterController.tsx`.
4. **Binary Dark/Light Theme Switching (`ThemeProvider.tsx`)**:
   - *Rationale*: The 3D world possesses a physical real-time day/night simulation (`DynamicWorldLighting.tsx`) with moving celestial sun/moon, ambient light bounce, street lamps, and window illumination. A binary 2D theme toggle would contradict the continuous lighting simulation. In-world windows use locked palettes to guarantee high contrast at both noon and midnight.
5. **Terminal / Command Palette (`CommandPalette.tsx`)**:
   - *Rationale*: Intentionally not ported to 3D: its content is available through the kiosks, project pods, signs, and context menu. The classic site's terminal shell and Command Palette stay untouched, and classic commands `world` and `classic` remain in classic.
6. **Hidden Privacy Policy Page (`/classic/privacy`)**:
   - *Rationale*: A legal disclosure document is strictly a 2D text-reading document. It is intentionally unlisted, accessible only by direct URL entry (`/classic/privacy`), non-indexable (`X-Robots-Tag: noindex, nofollow, noarchive`), and completely omitted from the 3D world (no in-world kiosk, signage, panel, or minimap entry). This legal page is an intentional, permanent classic-only exception to the "every classic content type needs a 3D consumer" rule.

---

## 5. Phased Implementation Roadmap

### Phase 1: Shared Data Refactoring & Classic Mario Retrofit
- **Goal**: Consolidate career/project data sources and eliminate duplicate game logic.
- **Tasks**:
  1. Refactor `InteractionOverlay.tsx` (`POD_DETAILS`) to pull directly from `lib/data.ts`.
  2. Retrofit classic site's `components/home/MarioGame.tsx` to use `components/games/useKonami.ts` and `components/games/ReflexNetModal.tsx`.
- **Test Criteria**: Both classic Mario and in-world cabinets trigger the exact same ReflexNet modal. 0 duplicate definitions in `InteractionOverlay.tsx`.

### Phase 2: Arcade District Full Content Parity (Products & Backlog)
- **Goal**: Complete project and backlog presentation in the Arcade district.
- **Tasks**:
  1. Add an interactive console at the central Holo-Tower in Arcade district displaying the 8 featured products from `lib/data.ts` with category filters and external GitHub links.
  2. Add a "Player Backlog Archive" kiosk in Arcade district that queries `getGames()` from Supabase and displays the live game collection with status tags and ratings in a fixed-palette CRT modal.
- **Test Criteria**: Automated Puppeteer test confirming all 8 projects and live Supabase backlog records render and interact cleanly in the Arcade district.

### Phase 3: Comms Tower District & In-World Transmission Terminal (COMPLETED)
- **Goal**: Activate the fourth portal and bring direct contact capabilities into the 3D world.
- **Completed Deliverables**:
  1. Activated Comms Tower portal (`contact`) in the City Portal Gateway Plaza (removed dormant shutter).
  2. Constructed the Comms Tower district (`CommsTowerDistrict.tsx`): 54m rooftop deck, 38m transmission spire landmark, perimeter railings, colliders, telemetry racks, satellite dishes, skyline buildings, arrival light beam, travel kiosk, return portal (`[0, 0, 24]`).
  3. Built street postbox at tower base (`[0, 0, -4.0]`) with `[E]` interaction framing.
  4. Built interactive dispatch card (`ContactPostboxCard.tsx`): canvas texture, caret tracking 3D stylus, real keyboard typing, input validation, accessible Simple Form fallback modal, submission to `POST /api/contact`, MatrixRain effect (`MatrixRain.tsx`), and envelope folding into postbox slot.
  5. Strict light budget compliance: 1 shadow directional light + at most 3 point lights.
  6. Verified via automated Puppeteer test with mock mail transport (0 real emails sent): real key inputs, validation error triggers, Esc safety at every step, day and night modes, and 42 FPS.

### Phase 4: Tech Foundry & Green Valley Districts
- **Goal**: Activate the remaining two portal districts for full visual and experiential parity.
- **Tasks**:
  1. Activate Tech Foundry portal (`skills`): construct tech laboratory housing the 3D orbiting skill rings (`Skills3D`) and interactive shader displays.
  2. Activate Green Valley portal (`valley`): construct natural zen landscape with procedural foliage, ambient audio, and interactive 3D koi pond (aquascaping easter egg).
- **Test Criteria**: All 5 portals in Gateway Plaza fully active with clearance checks, light beam arrivals, and return loops.
