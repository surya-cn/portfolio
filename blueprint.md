# LGXD Portfolio — Complete Project Blueprint

> **Purpose**: This document is an exhaustive technical blueprint of the entire portfolio project. It covers every technology, every file, every component, every feature, and every design decision. Use it as a context document for any AI assistant to fully understand the project.

---

## 1. Project Identity

- **Owner**: Surya CN (alias: "The Lazy Genius XD" / "LGXD")
- **Role**: Senior QA Engineer & Anti-Cheat Validation Tester at Electronic Arts
- **Domain**: `thelazygeniusxd.com`
- **Repository**: `github.com/surya-cn/portfolio`
- **Deployment**: Vercel (auto-deploy on push to `main`), region `bom1` (Mumbai)

---

## 2. Technology Stack

### Core Framework
| Technology | Version | Purpose |
|---|---|---|
| Next.js | 14.2.35 | App Router, SSR, file-based routing |
| React | ^18 | UI library |
| TypeScript | ^5 | Type safety |
| Tailwind CSS | ^3.4.1 | Utility-first CSS |
| Framer Motion | ^12.40.0 | Animations, page transitions, layout animations |

### 3D & Graphics
| Technology | Version | Purpose |
|---|---|---|
| Three.js | ^0.165.0 | 3D rendering engine |
| @react-three/fiber | ^8.16.8 | React renderer for Three.js |
| @react-three/drei | ^9.108.3 | Three.js helpers (OrbitControls, Html, etc.) |

### Utilities
| Technology | Version | Purpose |
|---|---|---|
| @studio-freight/lenis | ^1.0.42 | Smooth scrolling |
| gsap | ^3.15.0 | Advanced animations |
| isomorphic-dompurify | ^3.18.0 | XSS sanitization for terminal input |
| lucide-react | ^1.18.0 | Icon library |
| react-icons | ^5.6.0 | Additional icons |
| clsx | ^2.1.1 | Conditional classnames |
| tailwind-merge | ^3.6.0 | Merge Tailwind classes |
| tsparticles | ^4.1.3 | Particle effects |

### Backend / Services
| Technology | Version | Purpose |
|---|---|---|
| Resend | ^6.12.4 | Transactional email API for contact form |

### Build & Dev
| Technology | Version | Purpose |
|---|---|---|
| PostCSS | ^8 | CSS processing |
| ESLint | ^8 | Linting |
| eslint-config-next | 14.2.35 | Next.js ESLint rules |

### Next.js Configuration (`next.config.js`)
```js
transpilePackages: ['three', '@react-three/fiber', '@react-three/drei']
images: { domains: [] }
compiler: { removeConsole: process.env.NODE_ENV === 'production' }
```

### Vercel Configuration (`vercel.json`)
- Region: `bom1` (Mumbai)
- Security headers: `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `X-XSS-Protection: 1; mode=block`

---

## 3. Complete File Tree

```
├── app/
│   ├── about/
│   │   ├── opengraph-image.tsx      # Dynamic OG image for /about
│   │   └── page.tsx                  # About page (AboutHero + Timeline + InterestsGrid)
│   ├── api/
│   │   └── contact/
│   │       └── route.ts              # POST endpoint: email via Resend + DNS MX validation
│   ├── contact/
│   │   ├── layout.tsx                # Contact page layout wrapper
│   │   ├── opengraph-image.tsx       # Dynamic OG image for /contact
│   │   └── page.tsx                  # Contact page (ContactForm + ContactInfo)
│   ├── fonts/
│   │   ├── GeistMonoVF.woff          # Geist Mono variable font
│   │   └── GeistVF.woff              # Geist variable font
│   ├── products/
│   │   ├── layout.tsx                # Products page layout wrapper
│   │   ├── opengraph-image.tsx       # Dynamic OG image for /products
│   │   └── page.tsx                  # Products page (ProductGrid)
│   ├── favicon.ico
│   ├── globals.css                   # CSS variables, theme colors, glitch animations, scrollbar
│   ├── layout.tsx                    # Root layout: fonts, metadata, JSON-LD, global component tree
│   ├── opengraph-image.tsx           # Dynamic OG image for /
│   ├── page.tsx                      # Home page (Hero + About + Skills + MarioGame)
│   ├── robots.ts                     # robots.txt generation
│   ├── sitemap.ts                    # sitemap.xml generation
│   └── template.tsx                  # Page transition wrapper (Framer Motion fade+blur+slide)
│
├── components/
│   ├── about/
│   │   ├── AboutHero.tsx             # About page hero with bio, aquascaping hover trigger
│   │   ├── InterestsGrid.tsx         # Bento grid of personal interests
│   │   ├── SineWaveLine.tsx          # SVG sine wave line behind timeline
│   │   └── Timeline.tsx              # Work experience timeline with metrics
│   ├── contact/
│   │   ├── ContactForm.tsx           # Email form with validation + Resend API
│   │   └── ContactInfo.tsx           # Contact details display
│   ├── cursor/
│   │   └── CustomCursor.tsx          # Pixel sword cursor (Framer Motion useMotionValue)
│   ├── effects/
│   │   ├── MatrixRain.tsx            # Green matrix character rain overlay
│   │   └── NoiseTexture.tsx          # Film grain CRT noise overlay
│   ├── home/
│   │   ├── AboutSection.tsx          # Home page about section with photo break easter egg
│   │   ├── Hero3D.tsx                # 3D hero background (Three.js)
│   │   ├── HeroSection.tsx           # Hero with name, roles typewriter, description, stats
│   │   ├── MarioGame.tsx             # Endless runner game + Konami code easter egg
│   │   ├── Skills3D.tsx              # 3D orbital skill visualization (Three.js)
│   │   └── SkillsSection.tsx         # Skills section wrapper
│   ├── layout/
│   │   ├── GlobalBackground.tsx      # Canvas: Tetris AI + Pac-Man + Space Invaders simulations
│   │   ├── LenisProvider.tsx         # Lenis smooth scroll wrapper
│   │   ├── Navbar.tsx                # Auto-collapsing bottom nav dock
│   │   ├── ThemeProvider.tsx         # Dark/light theme context + localStorage persistence
│   │   └── ThemeToggle.tsx           # Theme toggle button (Sun/Moon animation)
│   ├── products/
│   │   ├── ProductCard.tsx           # Individual product card
│   │   └── ProductGrid.tsx           # Bento grid of products
│   └── ui/
│       ├── AnimatedText.tsx           # Typewriter text effect for role titles
│       ├── AquariumOverlay.tsx        # Full-screen aquarium with fish AI + feeding
│       ├── BreakOverlay.tsx           # SVG glass fracture crack effect
│       ├── CommandPalette.tsx         # GBA-styled terminal shell (30 commands, 9 buttons)
│       ├── FloatingBadge.tsx          # Spinning LGXD logo + hint box tooltip
│       ├── MarqueeScroll.tsx          # Retro "SCROLL TO EXPLORE" pixel marquee sign
│       ├── MemeStamps.tsx             # Meme stamp rain (5 designs, 20 stamps)
│       └── ScrambleText.tsx           # Matrix-style text decrypt animation
│
├── hooks/
│   ├── useKonamiCode.ts              # Konami code detection hook
│   ├── useMousePosition.ts           # Mouse position tracking hook
│   └── useRetroAudio.ts             # Web Audio API synthesizer (8 SFX + BGM)
│
├── lib/
│   ├── data.ts                       # All content data (experiences, skills, products, interests)
│   └── types.ts                      # TypeScript interfaces (Experience, Product, SkillCategory, etc.)
│
├── public/
│   ├── assets/
│   │   ├── favicon.ico
│   │   ├── grid.svg                  # Background grid pattern
│   │   └── logo.png                  # LGXD spinning hologram logo
│   ├── bgm.mp3                       # 8-bit background music track
│   ├── cursor-sword.svg              # Custom pixel sword cursor
│   ├── profile.jpg                   # Dark mode profile photo
│   ├── profile_light.jpg             # Light mode profile photo
│   └── resume.pdf                    # Downloadable resume
│
├── package.json
├── tailwind.config.ts
├── tsconfig.json
├── next.config.js
├── vercel.json
├── postcss.config.mjs
└── .eslintrc.json
```

---

## 4. Architecture & Component Hierarchy

### Root Layout Component Tree
Every page on the site renders inside this persistent shell:

```
<html lang="en" className="dark">
  <body className={pressStart + vt323}>
    <script type="application/ld+json" />     <!-- JSON-LD structured data -->
    <ThemeProvider>                            <!-- Dark/light theme context -->
      <LenisProvider>                         <!-- Smooth scrolling -->
        <GlobalBackground />                  <!-- Canvas: Tetris/PacMan/Invaders -->
        <NoiseTexture />                      <!-- CRT film grain overlay -->
        <CustomCursor />                      <!-- Pixel sword cursor -->
        <CommandPalette />                    <!-- GBA terminal shell -->
        <Navbar />                            <!-- Auto-collapsing bottom nav dock -->
        <FloatingBadge />                     <!-- Spinning logo + hint box -->
        <AquariumOverlay />                   <!-- Fish easter egg overlay -->
        <MemeStamps />                        <!-- Meme rain overlay -->
        <Template>                            <!-- Page transition wrapper -->
          {children}                          <!-- Page content -->
        </Template>
      </LenisProvider>
    </ThemeProvider>
  </body>
</html>
```

### Z-Index Layering Map
```
z-[9999]  CustomCursor (pixel sword)
z-[9997]  NoiseTexture (film grain)
z-[100]   AquariumOverlay, MemeStamps
z-[60]    CommandPalette (GBA terminal), Navbar, FloatingBadge (hologram)
z-50      CommandPalette backdrop (black/60 blur)
z-40      FloatingBadge hint box (blurs behind terminal)
z-10      Page content
z-0       MatrixRain
z-[-1]    GlobalBackground (canvas)
```

---

## 5. Design System

### Fonts
| CSS Variable | Font | Usage |
|---|---|---|
| `--font-press-start` | Press Start 2P (Google Fonts) | Headings, pixel-styled text |
| `--font-vt323` | VT323 (Google Fonts) | Body, terminal, monospaced text |

Tailwind mapping: `font-heading` → Press Start 2P, `font-mono` → VT323

### Color Palette (CSS Variables)

**Dark Mode** (`:root`):
| Variable | Value | Usage |
|---|---|---|
| `--bg-primary` | `#0a0612` | Page background |
| `--bg-secondary` | `rgba(255,255,255,0.04)` | Cards, secondary surfaces |
| `--text-primary` | `#fdfbd4` | Main text (warm cream) |
| `--text-secondary` | `#a59bb5` | Muted text |
| `--accent-cyan` | `#00ffcc` | Accent highlights |
| `--accent-purple` | `#7209b7` | Primary brand color, GBA shell |
| `--accent-yellow` | `#ffd60a` | CTAs, active states, glow |
| `--border` | `rgba(255,255,255,0.1)` | Borders |
| `--border-glow` | `rgba(114,9,183,0.4)` | Neon glow borders |

**Light Mode** (`.light`):
| Variable | Value | Usage |
|---|---|---|
| `--bg-primary` | `#f2eecb` | Game Boy-inspired warm parchment |
| `--bg-secondary` | `#e3deba` | Cards |
| `--text-primary` | `#2c2836` | Dark text |
| `--accent-cyan` | `#008f7a` | Muted teal |
| `--accent-purple` | `#594a73` | Muted purple |
| `--accent-yellow` | `#c9a04a` | Muted gold |

### Custom Shadows
| Name | Value |
|---|---|
| `shadow-pixel` | `4px 4px 0px 0px var(--accent-purple)` |
| `shadow-pixel-hover` | `6px 6px 0px 0px var(--accent-purple)` |
| `shadow-pixel-yellow` | `4px 4px 0px 0px var(--accent-yellow)` |

### Custom CSS Effects
- **Glitch RGB** (`.glitch-rgb`): Dual pseudo-element glitch with red/cyan offset, clip-path animation
- **Glitch Active** (`.glitch-active`): Horizontal shatter animation on stat cards
- **Custom Scrollbar**: 10px wide, themed track/thumb, cyan hover

### Cursor
Global `* { cursor: none !important; }` hides the native cursor. `CustomCursor.tsx` renders a pixel sword SVG via Framer Motion `useMotionValue` at 60fps with no React re-renders.

---

## 6. Pages

### Home (`/`) — `app/page.tsx`
Renders: `HeroSection` → `AboutSection` → `SkillsSection` → `MarioGame`

- **HeroSection**: Full-viewport hero with "SURYA CN" heading, typewriter role titles cycling through 8 roles, description box (`max-w-3xl`), "SCROLL TO EXPLORE" pixel marquee, stat cards with glitch effects
- **AboutSection**: Bio text, sticky profile photo (swaps between dark/light variants), bento grid cards, **photo break easter egg** (5 rapid clicks in 2.5s)
- **SkillsSection**: Wraps `Skills3D` — a Three.js orbital system with wireframe sphere, 5 concentric rings, rotating skill nodes
- **MarioGame**: Canvas-based endless runner, Konami code listener, 15-second toast hint, 2-stage easter egg (anti-cheat violation → ReflexNet promo)

### About (`/about`) — `app/about/page.tsx`
Renders: `AboutHero` → `Timeline` → `InterestsGrid`

- **AboutHero**: Extended bio, **aquascaping hover trigger** (hover 1s → aquarium overlay), profile photos
- **Timeline**: Work experience cards from `EXPERIENCES` data, animated sine wave SVG line, metrics counters, award badges
- **InterestsGrid**: 6 interest cards from `INTERESTS` data with icons

### Products (`/products`) — `app/products/page.tsx`
Renders: `ProductGrid`

- **ProductGrid**: Bento grid of `ProductCard` components from `PRODUCTS` data (8 products: ReflexNet, PPM, Autofi, Golmal, OpenFck, PerfAudit, KeyClean, PassLookUp)

### Contact (`/contact`) — `app/contact/page.tsx`
Renders: `ContactForm` + `ContactInfo`

- **ContactForm**: Name, email, subject, message fields → POST to `/api/contact` → Resend email API
- **ContactInfo**: Phone, email, location, LinkedIn
- **API Route** (`app/api/contact/route.ts`): Validates fields, checks DNS MX records, blocks fake domains, sends email via Resend from `portfolio@thelazygeniusxd.com` to `contact@thelazygeniusxd.com`

---

## 7. The GBA Terminal (`CommandPalette.tsx`)

The centerpiece interactive feature. A fully functional retro terminal inside a **Game Boy Advance-styled horizontal shell**.

### Shell Design
- **Layout**: `flex-row` — Left Wing (D-pad + Start/Select), Center (Screen Bezel), Right Wing (A/B + Speaker + Sound toggle)
- **Chassis**: Purple (`--accent-purple`), rounded corners (`rounded-t-[4rem] rounded-b-[8rem]`), pixel shadow border
- **Screen**: Green terminal (`bg-[#0d1b0e]`) inside a black bezel (`#151515`) with rounded lens
- **Centering**: Full-viewport flex centering wrapper (`fixed inset-0 flex items-center justify-center`) to avoid Framer Motion transform conflicts
- **Max Size**: `max-w-5xl w-[95%] max-h-[95vh] overflow-y-auto`
- **Open/Close**: `Ctrl+K` toggle, `ESC`, click backdrop, or hologram badge click

### Boot Sequence
On open or reboot: animated progress bar (0→25→100% over 2.5s) with 4-note ascending chime SFX.

### 30 Terminal Commands
**Core (7)**: `help`, `clear`, `history`, `theme`, `date`, `echo`, `whoami`
**Filesystem (6)**: `cd`, `ls`, `pwd`, `cat`, `vim`, `nano`
**Content (7 + 3 aliases)**: `about`/`bio`, `skills`, `projects`, `resume`/`cv`, `social`/`links`, `contact`
**Fun (10)**: `neofetch`, `sudo`, `cowsay`, `ping`, `hack`, `konami`, `game`/`mario`, `easter`, `break`, `meme`

### 9 Hardware Buttons
| Button | Action |
|---|---|
| A | Submit command (always plays blip SFX) |
| B | Backspace |
| D-Pad Up/Down | Command history |
| D-Pad Left/Right | Cursor movement |
| START | Reboot terminal |
| SELECT (ESC) | Close terminal |
| SOUND toggle | Mute/unmute BGM (green=on, red=off) |

### Tab Autocomplete
Tab key autocompletes commands and `cd` directory names from the `DIRS` array.

---

## 8. Audio System (`useRetroAudio.ts`)

All synthesized via **Web Audio API** (no audio files for SFX):

| Function | Sound | Details |
|---|---|---|
| `playBoot()` | 4-note ascending chime | C4→E4→G4→C5, square wave, 150ms warm-up |
| `playShutdown()` | 4-note descending chime | C5→G4→E4→C4, square wave |
| `playBlip(pitch)` | Short blip | Variable-pitch square wave |
| `playTick()` | Keystroke tick | 20ms triangle wave at 1200Hz |
| `playConfirm()` | Success chime | C5→E5 ascending |
| `playError()` | Error buzz | Dual sawtooth 150Hz + 165Hz (dissonant) |
| `playBubble()` | Bubble pop | Sine wave pitch-drop 800-1200Hz with exponential decay |
| `playBGM()` / `stopBGM()` | Background music | Loops `/bgm.mp3` at 30% volume |
| `toggleMute()` | Mute toggle | Persists to `localStorage("lgxd_bgm_muted")` |

---

## 9. Easter Eggs & Hidden Features

### Aquarium Overlay (`AquariumOverlay.tsx`)
- **Trigger**: Hover "aquascape" text on About page for 1 second
- **Effect**: Full-screen canvas overlay with 15 school fish + 3 centerpiece fish, swaying plants, shimmer, bubbles
- **Feeding**: Click anywhere to drop food; fish detect within 800px and sprint toward it
- **Duration**: 6s auto-dismiss, reset on each click

### Screen Break (`BreakOverlay.tsx`)
- **Triggers**: `break` command in terminal OR 5 rapid clicks on profile photo (2.5s window)
- **Effect**: SVG radiating crack pattern with branching secondary cracks, white flash, error SFX, 3s recovery

### Meme Stamp Rain (`MemeStamps.tsx`)
- **Trigger**: `meme` command → dispatches `CustomEvent("trigger-meme")`
- **Effect**: 20 retro pixel-art stamps (5 designs: Doge, Grumpy Cat, Thumbs Up, Fire, 💯) rain over 10s with spring animation

### Konami Code (`MarioGame.tsx`)
- **Sequence**: ↑↑↓↓←→←→ anywhere on page
- **Stage 1** (3s): Red flash "ANTI-CHEAT VIOLATION" + error code `0x0000EA04`
- **Stage 2**: Easter egg modal promoting ReflexNet project

### Mario Runner Game (`MarioGame.tsx`)
- **Trigger**: Scroll to `#game` section or `game`/`mario` command
- **Gameplay**: Canvas endless runner, spacebar/click to jump over bug obstacles
- **15s Toast**: Playing 15s continuously shows "SYSTEM OVERRIDE HINT: ↑↑↓↓←→←→"

### Photo Break (`AboutSection.tsx`)
- **Trigger**: Click profile photo 5× within 2.5 seconds
- **Effect**: Same SVG crack overlay + error SFX → 3s auto-recovery

---

## 10. Background Simulations (`GlobalBackground.tsx`)

A fixed canvas (`z-[-1]`) running three concurrent retro game simulations:

### Tetris AI
- 10×20 grid, 7 standard piece shapes (I, O, T, J, L, S, Z), 16px tile size
- AI picks random target column, moves 1 column/frame toward it
- Random rotations during descent
- Full line-clearing logic, game-over detection + reset

### Pac-Man
- Dot grid, animated Pac-Man sprite eating dots along grid paths
- Ghost sprite follows behind
- Dots regenerate on full consumption

### Space Invaders
- 3 rows × 5 invaders moving left-right with step-down
- Player ship fires laser bullets with AABB collision detection
- Fleet resets on wipeout or reaching bottom

### Layout
- Clusters created every 800px vertically (based on `document.scrollHeight`)
- Even clusters: Pac-Man/Invaders left, Tetris right
- Odd clusters: swapped
- Horizontal positioning: 25% viewport margin

---

## 11. Global Overlay Effects

| Component | Z-Index | Effect |
|---|---|---|
| `MatrixRain.tsx` | z-0 | Green character rain, `mix-blend-screen`, 30% opacity |
| `NoiseTexture.tsx` | z-[9997] | Film grain CRT texture, `mix-blend-overlay`, 3% opacity |
| `CustomCursor.tsx` | z-[9999] | Pixel sword following mouse at 60fps |

---

## 12. Navigation (`Navbar.tsx`)

- **Expanded**: Bottom-center dock with 4 links (Home, About, Projects, Contact), `z-[60]`, pixel borders
- **Collapsed**: Auto-collapses to pixel arrow (bottom-left) after 10s idle
- **Expand**: Click arrow → re-expands, resets 10s timer
- **Animation**: Framer Motion `layoutId="nav-container"` for seamless morphing
- **Tooltips**: Pixel-styled hover labels, yellow glow bar on active page

---

## 13. Floating Badge & Hint System (`FloatingBadge.tsx`)

### Hologram Badge
- Spinning LGXD logo, `fixed bottom-6 right-6 z-[60]`
- Click → expansion animation: scales 1→10→12, slides to (-45vw, -40vh), dissolves, opens terminal

### Hint Box
- `fixed top-6 right-6 z-40` (blurs behind terminal when open)
- 32 tips rotating every 3s with `<` `>` navigation
- Tips breadcrumb users toward hidden features (Konami code, aquarium, photo break, meme, etc.)

---

## 14. 3D Visualizations

### Skills3D (`Skills3D.tsx`)
- Three.js via `@react-three/fiber`
- Central wireframe sphere core
- 5 concentric orbit rings tilted at z=0.2
- Skill nodes rotate along rings with vertical sine-wave bobbing
- HTML overlay labels via `@react-three/drei` `Html` component
- `OrbitControls` for drag rotation

---

## 15. Data Layer (`lib/data.ts` + `lib/types.ts`)

### TypeScript Interfaces
- `Experience`: id, company, role, duration, location, bullets, tags, themeColor, metrics, projects, awards
- `SkillCategory`: id, name, skills[], ringLevel (for 3D orbital)
- `Product`: id, name, type, description, tags, status, statusType, iconType, colSpan, projectType, url
- `Project`: id, name, subtitle, duration, description[], tags, colSpan, projectType, metrics, confidential
- `Interest`: id, name, description, icon
- `PersonalInfo`: name, title, subtitle, email, phone, location, linkedin

### Content Data
- **2 Experiences**: EA Games (current) + Side/Pole to Win (previous)
- **5 Skill Categories**: Testing Ecosystems, Security & Anti-Cheat, AdTech & Network, Compliance, Languages
- **8 Products**: ReflexNet, PPM, Autofi, Golmal, OpenFck, PerfAudit, KeyClean, PassLookUp
- **6 Interests**: Ethical Hacking, Dog Lover, Basketball, Gamer, Vibe Coder, Aquascaper

---

## 16. SEO & Metadata

### Structured Data (JSON-LD)
- Root layout: `Person` schema (name, alternateName, jobTitle, worksFor: EA, sameAs links)
- About page: `BreadcrumbList` + `ProfilePage` schemas

### Per-Page Metadata
Each page exports `Metadata` with: title, description, canonical URL, OpenGraph, Twitter cards

### Dynamic OG Images
Each page directory has an `opengraph-image.tsx` that generates dynamic OG images at build time

### robots.ts / sitemap.ts
- `robots.ts`: Allows all crawlers, links to sitemap
- `sitemap.ts`: Generates sitemap with all 4 pages + lastModified dates

---

## 17. Page Transitions (`template.tsx`)

```tsx
<motion.div
  initial={{ opacity: 0, y: 20, filter: "blur(4px)" }}
  animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
  exit={{ opacity: 0, y: -20, filter: "blur(4px)" }}
  transition={{ duration: 0.5, ease: "easeInOut" }}
>
```

Every page route change triggers a fade + vertical slide + blur transition.

---

## 18. Theme System (`ThemeProvider.tsx`)

- Context: `{ theme: "dark" | "light", toggleTheme() }`
- Persistence: `localStorage.getItem("theme")`
- Mechanism: Toggles `.light` class on `<html>` element
- Adaptations: Background canvas opacity, profile photo swap, terminal neofetch output, scrollbar colors

---

## 19. Smooth Scrolling (`LenisProvider.tsx`)

- Uses `@studio-freight/lenis` for inertial smooth scrolling
- Custom CSS classes for Lenis states (`.lenis-smooth`, `.lenis-stopped`, `.lenis-scrolling`)
- Terminal content uses `data-lenis-prevent` to allow independent scrolling within the GBA screen

### Exact Lenis Settings
```ts
new Lenis({
  duration: 1.2,
  easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)), // exponential decel
  smoothWheel: true,
  wheelMultiplier: 1,
  touchMultiplier: 2,
});
```
Route changes reset scroll to top via `lenis.scrollTo(0, { immediate: true })`.

---

## 20. Visual Effects Implementation

### MatrixRain (`components/effects/MatrixRain.tsx`)
- **Props**: `{ active: boolean }` — only renders when active
- **Canvas**: `fixed inset-0 z-0 pointer-events-none mix-blend-screen opacity-30`
- **Characters**: `"ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789@#$%^&*"`
- **Color**: `#00ffcc` (accent-cyan), 14px JetBrains Mono
- **Trail**: `rgba(5, 5, 8, 0.05)` fill per frame (slow fade)
- **Usage**: Activated on contact form success (`<MatrixRain active={status === "success"} />`)

### NoiseTexture (`components/effects/NoiseTexture.tsx`)
- Pure SVG `feTurbulence` filter: `baseFrequency="0.8"`, `numOctaves="3"`, `stitchTiles="stitch"`
- `fixed inset-0 z-[9997] pointer-events-none opacity-[0.03] mix-blend-overlay`
- Always visible, creates CRT film grain effect

---

## 21. Konami Code Hook (`hooks/useKonamiCode.ts`)
- Full sequence: `ArrowUp, ArrowUp, ArrowDown, ArrowDown, ArrowLeft, ArrowRight, ArrowLeft, ArrowRight, b, a`
- Returns `{ isKonamiActive, setIsKonamiActive }`
- Note: `MarioGame.tsx` has its OWN inline Konami listener (8-key version without B/A) that triggers the anti-cheat violation easter egg directly

---

## 22. Custom Events Bus

| Event Name | Dispatcher | Listener | Effect |
|---|---|---|---|
| `trigger-meme` | CommandPalette (`meme` cmd) | MemeStamps | Triggers 20-stamp meme rain |
| `trigger-aquarium` | AboutHero (hover 1s) | AquariumOverlay | Activates fish overlay |
| `keydown` (Ctrl+K) | Global | CommandPalette | Toggles terminal |
| `keydown` (Konami) | Global | MarioGame | Triggers anti-cheat easter egg |

---

## 23. localStorage Keys

| Key | Component | Value |
|---|---|---|
| `theme` | ThemeProvider | `"dark"` or `"light"` |
| `lgxd_bgm_muted` | useRetroAudio | `"true"` or `"false"` |

---

## 24. Environment Variables

| Variable | Usage |
|---|---|
| `RESEND_API_KEY` | Resend API key for contact form emails |
| `NEXT_PUBLIC_SITE_URL` | Base URL for metadata/canonical links |

---

## 25. Responsive Design

- **Mobile**: Stacked layouts, GBA terminal becomes vertical column, nav dock stays bottom-center
- **Breakpoints**: Tailwind defaults — `sm:` 640px, `md:` 768px, `lg:` 1024px
- **Terminal centering**: Flex-based (`fixed inset-0 flex items-center justify-center`) — verified pixel-perfect at 375×812, 1366×768, 1920×1080, 2560×1440, 3440×1440, 3840×2160
- **Content containers**: `max-w-7xl mx-auto` (1280px cap) for all page content
- **Background canvas**: Dynamically sized to `window.innerWidth/Height` with resize listener

---

*This blueprint contains every technology, file, component, feature, design decision, and architectural detail needed to fully understand the LGXD Portfolio project.*
