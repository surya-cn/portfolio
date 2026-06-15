# AGENT PROMPT — SURYA CN PORTFOLIO WEBSITE

## MISSION
Build a fully deployable, production-ready multi-page portfolio website for **Surya CN** — a Senior QA Engineer specializing in Anti-Cheat Security & AdTech Validation at Electronic Arts. The site must feel like a cyberpunk game-testing lab: dark, technical, immersive, with AAA-game-quality polish. Deploy-ready on **Vercel** with a custom domain.

---

## IDENTITY & RESUME DATA (use exactly as given)

```
Name:         Surya CN
Title:        Senior QA Engineer | Anti-Cheat & AdTech Validation Specialist
Subtitle:     Driving AAA Game Quality & Compliance
Email:        suryankapali9@gmail.com
Phone:        +91 9900977527
Location:     Hyderabad, India
LinkedIn:     https://www.linkedin.com/in/surya-c-n/
```

### CURRENT ROLE
**Electronic Arts Games India Pvt. Ltd.** — Hyderabad
*QA 2 – Anti-Cheat & AdTech Validation Tester* | Oct 2025 – Present
- Deep technical security analysis on proprietary anti-cheat systems, focusing on kernel-level (Ring 0) disruptions and driver integrity validation
- Bypass Verification: VM detection, compatibility with CPU-Z, HWiNFO, Process Hacker; overlay testing (Discord, Steam, NVIDIA, MSI Afterburner); enforcement validation against Procmon, Cheat Engine, WinDbg
- Launcher & Depot Integration: Validated migration of Javelin anti-cheat into native Steam Depots to replace EA App dependency
- Multi-Title Portfolio: Anti-cheat and security validation across 16 AAA titles — Battlefield (BF6, BF2042, BFV, BF1), EA Sports FC (24/25/26), Madden NFL (24/25/26), F1 (24/25), WRC, Plants vs. Zombies (GW2, BFN), Skate
- AdTech & Privacy: Intercepted iOS/Android mobile network streams via Charles Proxy & ADB; Gzip decompression for payload decryption; GDPR/CCPA/COPPA verification; GORT framework for hardware Ad ID tracking (RevSDK, GluAds, GluAnalytics, GluIAP); ironSource dashboards; Penguin tool

### PREVIOUS ROLE
**Side (Formerly Pole to Win)** — Bangalore
*Senior Test Engineer* | Aug 2022 – Sep 2025
- 200+ PlayStation TRC certification blockers filed and resolved
- Age rating certification (PMATS): ESRB, PEGI, ACB, CERO
- 95% test coverage metrics on major 3D platformer titles
- 600+ complex bugs documented in JIRA across gameplay, engine, UI
- Reusable scenario templates → 30% reduction in test-case creation overhead
- Cross-platform: multiplayer, save/load, network progression testing
- Mentored & onboarded 20+ junior engineers

### EDUCATION
**T. John Institute of Technology** — Bangalore
*B.E. Computer Science and Engineering* | Aug 2018 – Jul 2022 | CGPA: 7.0

### PROJECTS
**Project 'NYX'** — 3D Multiplayer Platformer | Nov 2024 – Sep 2025
- Primary technical POC for external clients; build triage reviews with engineering leads
- PS hardware functionality and platform compliance testing

**Project 'Jacket'** — Action-Adventure Title | Oct 2022 – Oct 2024
- Cross-platform validation: PC, Xbox, PlayStation
- 600+ unique bugs + 200+ platform-specific deployment defects isolated and logged

### SKILLS
**Testing Ecosystems:** JIRA, TestRail, Confluence, Git, GitHub, PlayStation DevKit, Xbox Manager
**AdTech & Network Debugging:** Charles Proxy, ADB Logging, Gzip Decompression, iOS/Android SDK Validation, ironSource Dashboard, GORT (Glu SDK Diagnostics), Penguin Tool, 3UTools, Wireshark
**Compliance:** PlayStation TRC, Age Rating (PMATS), GDPR/CCPA/COPPA, Telemetry & Ad ID Tracking (RevSDK/GluAnalytics), Kernel-Level (Ring 0) Integrity
**Languages:** Python, C, C# (Basic Automation)
**Tools:** VMWare Workstation Sandbox, Wireshark, WinDbg, CheatEngine, ProcMon, Process Hacker, CPU-Z, HWInfo

### AWARD
**Guardian of Honor** — Side (Pole to Win)
For exceptional client management, end-to-end studio communications, and leading triage standups that secured multiple client-appreciation awards.

### LANGUAGES
English, Kannada, Hindi

---

## TECH STACK

```
Framework:      Next.js 14 (App Router, TypeScript)
Styling:        Tailwind CSS v3 + CSS custom properties
Animation:      Framer Motion + GSAP (ScrollTrigger) + React Spring
3D:             Three.js + @react-three/fiber + @react-three/drei
Smooth Scroll:  Lenis
Icons:          Lucide React + React Icons
Particles:      tsParticles
Fonts:          Space Grotesk (headings) + JetBrains Mono (code/terminal)
Email:          Resend (Contact form)
Deployment:     Vercel (vercel.json included)
```

---

## FILE STRUCTURE

```
surya-portfolio/
├── app/
│   ├── layout.tsx              # Root layout: cursor, smooth scroll, theme
│   ├── page.tsx                # Home page
│   ├── products/
│   │   └── page.tsx            # Products/Tools page
│   ├── contact/
│   │   └── page.tsx            # Contact page
│   └── globals.css             # Global styles, CSS variables, scrollbar
├── components/
│   ├── layout/
│   │   ├── Navbar.tsx          # Floating glassmorphic nav
│   │   ├── Footer.tsx
│   │   └── PageTransition.tsx  # Liquid page transitions
│   ├── cursor/
│   │   ├── CustomCursor.tsx    # Cyberpunk crosshair cursor
│   │   └── MouseFollower.tsx   # Glowing orb follower
│   ├── effects/
│   │   ├── ParticleField.tsx   # tsParticles canvas background
│   │   ├── AuroraBackground.tsx
│   │   ├── MatrixRain.tsx      # Canvas matrix code rain
│   │   ├── NoiseTexture.tsx    # Subtle grain overlay
│   │   └── ScrollProgress.tsx  # Top progress bar
│   ├── home/
│   │   ├── HeroSection.tsx
│   │   ├── AboutSection.tsx
│   │   ├── ExperienceSection.tsx
│   │   ├── SkillsSection.tsx
│   │   ├── TimelineSection.tsx
│   │   ├── AchievementsSection.tsx
│   │   ├── MarioGame.tsx       # Full Mario game component
│   │   └── MarqueeSection.tsx
│   ├── products/
│   │   ├── ProductCard.tsx
│   │   └── ProductGrid.tsx
│   ├── contact/
│   │   ├── ContactForm.tsx
│   │   └── ContactInfo.tsx
│   └── ui/
│       ├── MagneticButton.tsx
│       ├── GlassCard.tsx
│       ├── TiltCard.tsx
│       ├── CommandPalette.tsx  # Ctrl+K
│       ├── TerminalBlock.tsx
│       ├── AnimatedText.tsx
│       ├── ScrambleText.tsx
│       ├── CountUp.tsx
│       └── SpotlightCard.tsx
├── hooks/
│   ├── useMousePosition.ts
│   ├── useScrollVelocity.ts
│   ├── useKonamiCode.ts        # ↑↑↓↓←→←→BA detection
│   └── useSmoothScroll.ts
├── lib/
│   └── utils.ts
├── public/
│   └── assets/
├── vercel.json
├── next.config.js
└── package.json
```

---

## PAGES — DETAILED SPECS

---

### PAGE 1: HOME (`/`)

#### 1A. NAVBAR (Floating, Glassmorphic)
- Fixed top, `backdrop-filter: blur(20px)`, neon border bottom on scroll
- Logo: `SCN` in JetBrains Mono with glitch animation on hover
- Nav links: Home | Products | Contact — with animated underline that slides in
- Dark/Light mode toggle with spring animation (icon morphs between sun ↔ moon)
- Scroll progress bar (neon green `#00ff88`) pinned at very top of viewport
- On mobile: hamburger → full-screen overlay menu with staggered link entrances

#### 1B. HERO SECTION
Full viewport, Three.js canvas background with a floating wireframe dodecahedron slowly rotating. Starfield particles behind it.

**Layout:**
```
[LEFT SIDE]                         [RIGHT SIDE]
Typing animation:                   3D rotating cube/dodecahedron
  "Senior QA Engineer"               (Three.js, neon wireframe)
  "Anti-Cheat Specialist"
  "AdTech Validator"
  "AAA Game Tester"

Surya CN                            [Floating stats cards]
                                      3.5+ Years Experience
Scramble text intro paragraph         16 AAA Titles Tested
                                      600+ Bugs Filed
[Magnetic CTA buttons]                200+ TRC Blockers
  "View My Work" | "Contact Me"
```

- Name "SURYA CN" in huge gradient text (cyan → purple → neon green) with shimmer sweep
- Particle system that reacts to mouse movement (particles flee cursor)
- Floating badge: `EA GAMES` neon pill, pulsing
- Scroll indicator: animated down arrow with "Scroll to explore" text

#### 1C. ABOUT SECTION
Sticky scroll section — content pins while background transitions.

- Left: large avatar placeholder with ring animation and rotating orbit of tech icons (JIRA, PlayStation, Steam, EA logo represented as neon circles)
- Right: biography text with reveal-on-scroll (line by line fade-in)
- Frosted glass card: "Currently at EA Games" with pulse green dot
- Bento grid layout: 4 cards — Location | Experience | Specialization | Education (each with hover tilt + spotlight effect)
- Parallax: background shifts at 0.3x scroll speed behind content

#### 1D. EXPERIENCE TIMELINE
Interactive vertical timeline with cinematic section reveals.

**For each role:**
```
[Year bubble] ─── [Company card: glassmorphism]
                    Company name + neon glow on hover
                    Role title (gradient text)
                    Duration
                    Bullet points (staggered slide-in on scroll)
                    Tech tags: animated border glow pills
```

- **EA Games card**: Cyberpunk red/orange accent — show "16 AAA TITLES" counter that counts up on scroll-enter
- **Side card**: Purple accent — show "600+ BUGS" and "200+ TRC BLOCKERS" count-up
- Timeline connector: SVG animated path that draws itself on scroll (stroke-dashoffset animation)
- On hover of each company card: background matrix rain effect confined to the card

#### 1E. SKILLS SECTION
Three.js orbital skills visualization — skills float as nodes in 3D orbit around a central sphere. On hover, a node expands and shows detail.

**Skill groups:**
- **Testing Ecosystems** (orbit ring 1): JIRA, TestRail, Confluence, Git, GitHub, PS DevKit
- **Security & Anti-Cheat** (orbit ring 2): Ring 0 / Kernel, WinDbg, CheatEngine, ProcMon, VMWare
- **AdTech & Network** (orbit ring 3): Charles Proxy, ADB, Wireshark, ironSource, GORT
- **Compliance** (orbit ring 4): TRC, PMATS, GDPR, CCPA, COPPA
- **Languages** (orbit ring 5): Python, C, C#

Below 3D scene: horizontal scrolling skill bars (GSAP animated on scroll-enter, fill from 0% to level).

#### 1F. ACHIEVEMENTS / STATS — MARQUEE SECTION
Full-width dark strip with scrolling marquee:
```
★ 3.5+ YEARS EXPERIENCE  ✦  16 AAA TITLES  ✦  600+ BUGS FILED  ✦  200+ TRC BLOCKERS  ✦  95% TEST COVERAGE  ✦  30% EFFICIENCY GAIN  ✦  20+ ENGINEERS MENTORED  ✦  EA GAMES  ✦  GUARDIAN OF HONOR AWARD  ✦
```
Infinite loop, bidirectional hover pause.

Second marquee (reverse direction): game/tech brand names:
```
BATTLEFIELD 6 · EA SPORTS FC 26 · MADDEN NFL 26 · F1 25 · WRC · SKATE · PVZ · STEAM · PLAYSTATION · XBOX · CHARLES PROXY · WIRESHARK
```

#### 1G. MARIO GAME SECTION (Full details below in § MARIO GAME)
Full-width section with section heading: `// PLAY_WHILE_YOU_WAIT.exe`
Cyberpunk-framed canvas game window.

#### 1H. PROJECTS SECTION
**Project 'NYX'** and **Project 'Jacket'** as 3D tilt cards:
- Glassmorphism card, hover: tilt + spotlight that follows cursor + border glow
- "CONFIDENTIAL" red stamp SVG overlay (wiggly, like a rubber stamp)
- Tags: platform chips (PS5, PC, Xbox)
- Count-up: bug count, coverage %, duration

#### 1I. FOOTER (on all pages)
```
SCN                              [Social links: LinkedIn, GitHub, Email]
SURYA CN — QA ENGINEER
"Breaking games so players don't have to."
© 2025 Surya CN — Built with precision.
```
Animated gradient background blob. Matrix rain fades in on hover.

---

### PAGE 2: PRODUCTS (`/products`)

This page showcases tools and scripts Surya has built. Use a cyberpunk command-center aesthetic.

**Hero:**
- Heading: `> TOOLS_AND_SOFTWARE.exe` — typing animation
- Subheading: "Precision instruments forged in the QA trenches"

**Product Cards Layout:** Bento grid (asymmetric) — cards vary in size based on featured status.

**Pre-fill these placeholder products** (Surya can replace content later):

```
PRODUCT 1: QA-SENTINEL
Type: Python CLI Tool
Description: Automated test case generator and regression tracker built to slash 
             baseline script creation overhead by 30%. Reads JIRA ticket metadata 
             and generates structured test case templates in TestRail-compatible format.
Tags: Python, JIRA API, TestRail, CLI, Automation
Status: Personal Tool | v1.0
Icon: Terminal/Shield

PRODUCT 2: ADWATCH
Type: Python + ADB Tool  
Description: Network payload interceptor and decoder for mobile AdTech validation. 
             Automates Gzip payload decompression from ADB logcat streams and parses 
             Ad SDK event chains (RevSDK, GluAds) for GDPR/CCPA compliance flags.
Tags: Python, ADB, Gzip, Privacy, AdTech
Status: Internal Tool | v0.9 Beta
Icon: Network/Radar

PRODUCT 3: CHEAT-RADAR
Type: Python Script
Description: Pre-launch anti-cheat environment validator that scans for running 
             debuggers, overlay hooks, and blacklisted processes before game sessions 
             to reduce false-positive anti-cheat reports during QA testing.
Tags: Python, WinAPI, Process Scanning, Anti-Cheat
Status: Prototype
Icon: Shield/Scan

PRODUCT 4: BUG-VAULT
Type: Web App (Python + HTML)
Description: Lightweight local bug-tracking dashboard with JIRA export. Designed 
             for rapid defect logging during live test sessions without needing JIRA 
             open — syncs on session close.
Tags: Python, Flask, HTML/CSS, JIRA API
Status: Concept / WIP
Icon: Database/Bug

PRODUCT 5: TRC-MATRIX
Type: Excel Macro + Python
Description: PlayStation TRC compliance tracking matrix with auto-flag logic 
             for certification blockers. Reduces manual certification checklist 
             review time by organizing TRC categories with pass/fail status 
             and blocker severity scoring.
Tags: Python, Excel, PlayStation, Compliance
Status: Personal Tool | v1.2
Icon: CheckList/Grid
```

**Each card features:**
- 3D tilt on hover (perspective transform)
- Spotlight cursor gradient inside card
- Neon border glow (color-coded by status: green=released, amber=beta, red=WIP)
- "View Details" → expands card with morph animation (no page nav, in-place)
- Tag pills with shimmer hover
- Status badge with pulse dot
- Frosted glass material

**Section 2: Coming Soon Teaser**
- Glassmorphic card with blurred content + "CLASSIFIED" stamp
- Hover to partially reveal with fog-lift effect

---

### PAGE 3: CONTACT (`/contact`)

**Design:** Command terminal aesthetic. Dark, green phosphor-glow text. Like opening a shell.

**Hero:**
```
> ESTABLISH_CONNECTION.sh
_ (blinking cursor)
```
Typing animation that "types" an SSH-style intro:
```
Connecting to surya@qalab.dev...
Connection established. ✓
Type your message below.
```

**Contact Form** (glassmorphism card):
- Fields: Name | Email | Subject (dropdown: Job Opportunity / Project / Collaboration / Other) | Message
- All inputs: terminal-style — dark bg, `>` prefix, monospace font, neon green focus ring
- Send button: Magnetic button with ripple click effect + neon glow
- On submit: Matrix rain animation plays, then "Message sent. ✓" terminal output appears
- Backend: Resend API (include API route at `/api/contact`)

**Right side info cards** (glassmorphism, hover spotlight):
```
📍 Location Card: Hyderabad, India
📧 Email Card: suryankapali9@gmail.com  (click to copy with ripple)
🔗 LinkedIn Card: /in/surya-c-n (animated underline)
💼 Status Card: "Open to opportunities" — green pulse dot
```

**Easter egg footer:** "Press Ctrl+K to open command palette anywhere on the site."

---

## COMMAND PALETTE (Global — Ctrl+K)

Triggered on any page by Ctrl+K. Animated spring open (scale + fade).
Glass overlay, search input, fuzzy search across:

```
Navigation:
  go home              → /
  go products          → /products
  go contact           → /contact

Actions:
  toggle dark mode     → switches theme
  toggle light mode    → switches theme
  open terminal        → activates terminal overlay

Info:
  show skills          → scrolls to skills section on home
  view resume          → opens PDF download (if added to /public)
  email surya          → mailto: link
  open linkedin        → linkedin URL

Easter:
  play mario           → scrolls to Mario game section
  konami               → hints: "try ↑↑↓↓←→←→BA"
```

---

## MARIO GAME — FULL SPECIFICATION

### Architecture
Pure HTML5 Canvas game. Render in a `<canvas>` element inside a Next.js component. Use a `useEffect` game loop with `requestAnimationFrame`. No external game libraries — raw Canvas 2D API only.

### Visual Style
Pixel-art retro aesthetic inside a cyberpunk neon frame:
- **Game frame**: dark glassmorphic panel with neon green/cyan border glow
- **Title bar**: `// MARIO_QA_TEST_v1.0.exe [LEVEL {n}/5]`
- Background: scrolling pixel landscape (mountains, clouds, ground)
- UI overlay: Score | Lives | Coins | Timer | Level — HUD bar at top of canvas

### Core Game Mechanics (replicate original Super Mario Bros behavior)

**Player (Mario / Surya character):**
- 2 sizes: Normal and Super (after mushroom)
- 3 lives starting; lose life on enemy collision or falling off screen
- Jump: variable height (hold for higher jump)
- Run: hold Shift/A for faster run
- Sprite: pixel rectangle with helmet (QA tester aesthetic) — optional fun re-skin

**Controls:**
```
Arrow Left/Right or A/D  →  Move
Arrow Up, W, or Space    →  Jump (hold for height)
Shift                    →  Run
```

**Physics:**
- Gravity constant pulling player down
- Platform collision (top only — stand on top, bump head on bottom)
- Momentum: acceleration and friction
- Terminal velocity

**Items:**
- **Mushroom**: spawns from ? block when hit from below → player grows to Super Mario size
  - Small Mario: dies on enemy contact → lose life
  - Super Mario: shrinks back to small on enemy contact (one hit protection)
- **Coins**: collect by walking through → +100 score, +1 coin counter
- **Star** (Level 3+): brief invincibility, player flashes, kills enemies on contact

**Blocks:**
- **? Block**: hit from below → spawns coin (+100) OR mushroom (if Mario is small)
- **Brick block**: Super Mario can break by hitting from below → +50 score
- **Ground blocks**: solid, non-breakable
- **Pipe**: decorative obstacle, solid collision on all sides

**Enemies:**
- **Goomba**: walks left, reverses on edge. Stomp to kill (+200). Touch = damage.
- **Koopa (Shell)**: stomp → shell slides. Touch = damage.
- **Flying Koopa** (Level 3+): moves in sine wave pattern
- Enemy respawn: enemies only exist within camera viewport + buffer zone

**Camera:** Side-scrolling. World is wider than canvas. Camera follows player with right-bias (player stays at ~30% from left).

**Score System:**
```
Coin collected:     +100
Goomba stomped:     +200
Koopa stomped:      +300 (shell slide: +500 chain)
Brick broken:       +50
Mushroom collected: +1000
Star collected:     +1000
Level complete:     +5000 + (time_remaining × 50)
```

**Lives:** Start = 3. Displayed as `♥ ♥ ♥`. Game Over screen on 0 lives.

**Timer:** 120 seconds (2 minutes) per level. Counts down. Warning flash at 30s. Auto-fail at 0.

### LEVEL DESIGN (5 Levels)

**LEVEL 1 — "SMOKE TEST"**
- Theme: Green plains (classic day sky, white clouds, green hills)
- Difficulty: Tutorial — gentle, few enemies, many ? blocks
- Enemies: 4 Goombas spread across level
- Features: Basic coins, 2 mushrooms, pipe exit
- Width: ~3000px canvas world
- End: Flag pole (player touches → level complete)

**LEVEL 2 — "REGRESSION RUN"**
- Theme: Underground (dark bg, brick walls, bright mushrooms)
- Difficulty: Medium — tighter corridors, more enemies
- Enemies: 6 Goombas + 2 Koopas
- Features: Multiple platforms, moving platforms (horizontal), coin stacks
- Special: Brick ceiling sections — must duck or destroy
- Width: ~4000px

**LEVEL 3 — "STRESS TEST"**
- Theme: Night sky + neon cityscape pixel art bg
- Difficulty: Hard — flying enemies, gaps
- Enemies: 4 Goombas + 3 Flying Koopas + 2 Koopas
- Features: Star power-up appears, moving platforms (vertical), long gaps
- Cyberpunk flair: neon building silhouettes in background
- Width: ~4500px

**LEVEL 4 — "KERNEL PANIC"** (nod to anti-cheat Ring 0 work)
- Theme: Black void with red "system error" accents — cyberpunk terminal level
- Difficulty: Very Hard
- Enemies: 8 Goombas (some fast), 4 Koopas, 3 Flying Koopas
- Features: Disappearing platforms (blink on/off on timer), lava pits (instant death)
- Background: Scrolling hex code / matrix rain
- HUD color turns red
- Width: ~5000px

**LEVEL 5 — "FINAL BUILD"**
- Theme: Castle interior (dark stone, lava below)
- Difficulty: Boss Level
- Enemies: Max density, mix of all enemy types
- Boss: Giant "Bowser" block (large bouncing block that shoots fireballs on timer)
  - Fireballs: bounce along ground, player must jump over
  - Defeat: 3 hits under Boss OR reach axe at end to destroy bridge
- End: "LEVEL CLEARED — BUILD APPROVED" victory screen
- Width: ~6000px

### EASTER EGG — KONAMI CODE

Listen globally (on window) for: `↑ ↑ ↓ ↓ ← → ← → B A`

**On activation:**
1. Game freezes (or pause if in menu)
2. FULL screen overlay fades in with a cool animation: scan-line effect + white flash
3. Display: **"ANTI-CHEAT VIOLATION DETECTED"** screen

```
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║    ⚠️  EA ANTI-CHEAT — JAVELIN ENFORCEMENT ⚠️          ║
║                                                       ║
║    PLAYER:  SURYA_CN                                  ║
║    VIOLATION: UNAUTHORIZED INPUT SEQUENCE             ║
║    SEQUENCE: ↑↑↓↓←→←→BA [KONAMI CODE]               ║
║    PROCESS:  mario_qa_test.exe                        ║
║    RING LEVEL: 0 (KERNEL)                             ║
║                                                       ║
║    [████████████░░░░░░░░░░] ANALYZING...              ║
║                                                       ║
║    STATUS: CHEAT DETECTED ❌                           ║
║                                                       ║
║    ... JUST KIDDING! 🎮                               ║
║                                                       ║
║    You found the Easter Egg!                          ║
║    Guess those anti-cheat skills paid off, huh?       ║
║                                                       ║
║    [ A QA engineer who found a cheat in their own     ║
║      portfolio. Peak. Absolutely peak. ]              ║
║                                                       ║
║    ★ HIDDEN ACHIEVEMENT UNLOCKED ★                    ║
║      "The Bypass Verifier"                            ║
║      — Only the true testers find this. —             ║
║                                                       ║
║         [ PRESS ENTER OR CLICK TO RESUME ]            ║
╚═══════════════════════════════════════════════════════╝
```

Visual treatment:
- CRT scan-line texture overlay on the panel
- Text types out character by character (fast)
- Progress bar animates the "ANALYZING" bar
- Glitch distortion on the panel every 2 seconds
- Background: alternating red/black flash during "violation" phase, then calms
- Achievement badge drops in with bounce animation
- "PRESS ENTER TO RESUME" pulses

On dismiss (Enter / click): smooth wipe transition back to game state.

---

## VISUAL EFFECTS — CURATED & APPLIED

### ✅ APPLIED EFFECTS (selected for gaming/security/tech identity)

**Global / Layout:**
- Custom cursor: cyberpunk crosshair (replaces default on desktop). Changes: default (crosshair), hover-link (expand + neon ring), click (compress + flash)
- Mouse follower: soft glowing orb, ~80ms lag, reduces opacity on fast movement
- Scroll progress indicator: neon green bar at top of viewport
- Floating navigation bar: glassmorphic, backdrop blur, border glow on scroll
- Smooth scrolling: Lenis (0.08 lerp) — buttery scroll on all pages
- Dark mode default (cyberpunk identity); light mode available via toggle
- Light/dark mode: spring animation on toggle — background color morphs, icons spin
- Noise texture overlay: 3–5% opacity grain on all sections (adds depth)
- Ripple click effect: on all interactive elements
- Backdrop blur effects: nav, cards, modals

**Hero / Above Fold:**
- Typing animations: role titles cycle with cursor blink
- Text scramble effect: name reveals with random char scramble → settles
- Gradient text animations: name sweeps cyan → purple → neon green shimmer
- Shimmer effects: on CTA buttons and skill tags
- Particle systems: tsParticles starfield, mouse-reactive
- Aurora background: subtle color shift behind hero (deep purple → teal)
- Three.js scene: rotating wireframe 3D shape (hero section)
- Ambient motion effects: blobs drift slowly behind hero
- Starfield background: depth parallax on scroll

**Scroll & Reveal:**
- Scroll-triggered animations: every section has entry animation
- Reveal-on-scroll effects: staggered fade-in for list items, skill bars
- Staggered entrance animations: timeline items, product cards
- Fade-in effects: all section headings
- Slide-in transitions: about bullets, experience bullets
- Scroll-based opacity changes: hero fades on scroll-out
- Scroll-based scaling: hero title slightly scales down on scroll
- Cinematic section reveals: widescreen letterbox bars that split open on entry
- Scroll progress indicator: tracks page depth per section
- Section snapping: optional (soft snap between major sections)

**Cards & Interactions:**
- Glassmorphism: all card components — semi-transparent, frosted, blur
- 3D card interactions / Hover tilt effects: products grid, project cards
- Spotlight hover effects: cursor spotlight follows inside card bounds
- Border glow effects: cards glow on hover (color varies by content type)
- Neon glow effects: headings, CTA buttons, timeline bullets
- Magnetic buttons: CTAs "pull" cursor slightly on approach
- Frosted glass cards: contact info, bento grid items
- Dynamic shadows: cards drop shadow shifts with tilt angle
- Animated borders: gradient border rotates on hover
- Scale animations: buttons, cards scale up subtly on hover
- Bounce interactions: achievement badges, notification pops

**Text Effects:**
- Typing animations: hero roles, contact terminal intro
- Text scramble effects: section headings scramble-decode on entry
- Number count-up animations: stats (600 bugs, 16 titles, 95% coverage, etc.)
- Gradient text animations: headings with animated color sweep
- Animated underlines: nav links, inline links grow from left
- Terminal mode interface: contact page, command palette design language

**Background & Atmosphere:**
- Animated mesh gradients: hero background
- Floating blobs: slow morphing background shapes
- Blob animations: CSS keyframe morphing border-radius
- Floating particles: persistent ambient particles
- Matrix rain: confined Easter egg, card hover on experience section
- Animated backgrounds: section bg changes with scroll (subtle color temperature shift)
- Radial gradients: spotlight effect follows cursor globally (subtle)
- Pulse effects: status dots (green = "open to work"), EA badge
- Dynamic spotlight lighting: global cursor-following spotlight at 5% opacity

**Navigation & UX:**
- Smooth page transitions: Framer Motion layout animations, slide/fade between pages
- Command palette (Ctrl+K): full fuzzy-search command menu
- Interactive timeline: experience section, click to expand role details
- Animated skill charts: horizontal bars animate in on scroll
- Marquee scrolling sections: stats strip, tech brand strip
- Infinite carousels / logo sliders: companies / tools section

**3D & Advanced:**
- Three.js scenes: hero rotating shape + skills orbit
- Perspective transformations: cards tilt in 3D space
- Floating icons: tech tool icons orbit in 3D skills section
- Orbit animations: skills orbit rings around central sphere
- Rotating rings: decorative rings on hero section
- Perspective hover effects: section headers have subtle 3D parallax on mouse

**Easter Eggs:**
- Konami Code: full "Anti-Cheat Violation" overlay (detailed above)
- Command palette hint: `konami` command hints at the code
- Hidden terminal: Ctrl+~ opens a fake terminal that accepts commands like `ls`, `whoami`, `clear`, `./run_mario.sh`

---

## GLOBAL STYLES & THEME

```css
/* Dark mode (default) */
--bg-primary: #050508
--bg-secondary: #0a0a12
--bg-card: rgba(255,255,255,0.04)
--text-primary: #e8e8f0
--text-secondary: #888899
--accent-cyan: #00ffcc
--accent-purple: #8b5cf6
--accent-green: #00ff88  /* neon green — EA / gaming */
--accent-red: #ff3366    /* anti-cheat / danger */
--accent-amber: #ffaa00  /* warning / caution */
--border: rgba(255,255,255,0.08)
--border-glow: rgba(0,255,204,0.3)
--font-heading: 'Space Grotesk', sans-serif
--font-mono: 'JetBrains Mono', monospace
```

---

## VERCEL DEPLOYMENT

### `vercel.json`
```json
{
  "framework": "nextjs",
  "buildCommand": "npm run build",
  "outputDirectory": ".next",
  "devCommand": "npm run dev",
  "installCommand": "npm install",
  "regions": ["bom1"],
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-XSS-Protection", "value": "1; mode=block" }
      ]
    }
  ]
}
```

### `next.config.js`
```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  experimental: { appDir: true },
  images: { domains: [] },
  compiler: { removeConsole: process.env.NODE_ENV === 'production' }
}
module.exports = nextConfig
```

### `package.json` scripts
```json
{
  "scripts": {
    "dev": "next dev",
    "build": "next build",
    "start": "next start",
    "lint": "next lint"
  }
}
```

### `.env.local` (user fills in)
```
RESEND_API_KEY=re_xxxxxxxxxxxx
```

### Custom domain setup (user does in Vercel dashboard)
1. Vercel Dashboard → Project → Settings → Domains
2. Add your custom domain
3. Update DNS: CNAME `www` → `cname.vercel-dns.com` | A record `@` → `76.76.21.21`

---

## IMPLEMENTATION NOTES FOR AGENT

1. **Start with layout root** (`app/layout.tsx`): set up Lenis smooth scroll, custom cursor, noise texture overlay, page transition wrapper, global command palette listener (Ctrl+K), Konami code listener (window-level).

2. **Mario game**: Build as a fully self-contained component. All game state in `useRef` to avoid re-renders. Use `useEffect` for the game loop. Canvas resizes responsively. Game loop: `requestAnimationFrame` → update physics → check collisions → render. Pause when tab hidden (`visibilitychange`). Mobile: show on-screen D-pad buttons for touch controls.

3. **Performance**: Lazy-load Three.js scenes and Mario game canvas with `next/dynamic` + `ssr: false`. Use `will-change: transform` on animated elements. Debounce mouse events. Use `IntersectionObserver` for scroll triggers (not GSAP ScrollTrigger for every element — only for complex path animations).

4. **Accessibility**: All animations respect `prefers-reduced-motion`. Keyboard navigation works on all interactive elements. Semantic HTML throughout. Alt text on all images.

5. **Mobile responsiveness**: Full mobile support. Cursor effects disabled on touch. Mario game shows touch controls. Marquee speeds adjusted. 3D effects simplified on low-power devices (check `navigator.hardwareConcurrency < 4`).

6. **TypeScript**: Strict mode. All components typed. Game entities typed as interfaces.

7. **SEO**: `metadata` object in each page. OpenGraph tags. sitemap.xml generated.

8. **Animations order of implementation**:
   - Phase 1: Layout, nav, routing, theme toggle
   - Phase 2: Hero section (typing, scramble, particles, Three.js)
   - Phase 3: Scroll sections (timeline, skills, about)
   - Phase 4: Mario game (full implementation)
   - Phase 5: Products and Contact pages
   - Phase 6: Command palette, Konami easter egg
   - Phase 7: Polish — cursor, magnetic buttons, micro-interactions, mobile

---

## FINAL OUTPUT REQUIREMENTS

- All 3 pages fully implemented and navigable
- Mario game: 5 complete playable levels
- Konami code easter egg: full "Anti-Cheat Violation" screen
- Command palette (Ctrl+K) working
- Contact form wired to Resend API
- Dark mode default, light mode toggle functional
- Vercel config files included
- `README.md` with: local setup, env vars, deployment steps, custom domain guide
- Zero placeholder lorem ipsum — all content from resume above
- Production build passes `npm run build` with no errors
```
