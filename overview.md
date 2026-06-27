# ReflexOS: Surya CN Portfolio Overview

This file serves as a comprehensive technical and functional overview of the portfolio repository. It is designed to help AI models and developers instantly understand the architecture, aesthetic, and features of the site without needing to execute the code or browse the site manually.

## 1. High-Level Architecture
- **Framework:** Next.js 14 (App Router)
- **Core Libraries:** React 18, TypeScript
- **Styling:** Tailwind CSS, raw CSS variables for theming, CSS Modules (where applicable)
- **Animations:** Framer Motion, GSAP (for scroll/complex timelines)
- **3D & Canvas:** `@react-three/fiber`, `@react-three/drei`, HTML5 Canvas API
- **Backend/API:** Next.js Route Handlers (API), Resend (for emails)
- **Deployment Strategy:** Vercel (or standard Next.js deployment)

## 2. Aesthetic & Theme Concept
The portfolio is designed as an interactive operating system dubbed **"ReflexOS"**. 
It utilizes a **Cyberpunk / Hacker / Tech-Noir** aesthetic characterized by:
- Deep dark backgrounds (`#050508`) with neon accents (Cyan, Purple, Green, Red, Yellow).
- High-contrast **Light Mode** implemented via CSS variables that invert the background to bright white while preserving legibility and maintaining accent colors.
- Glassmorphism (blurred translucent backgrounds) for UI cards and navigation panels.
- Monospace typography (`font-mono`) mixed with bold headers to simulate terminal and code environments.
- Glitch effects, text-scrambling (decoding animations), and CRT-style scanlines/glows.

## 3. Global Features & State
- **Custom Theme Provider (`ThemeProvider.tsx`):** A completely custom Context API implementation that toggles the `.dark` class on the `<html>` root and persists the user's preference in `localStorage`. 
- **Command Palette / Terminal Emulator (`CommandPalette.tsx`):**
  - Triggered globally by pressing `Ctrl + K` or `Cmd + K`.
  - Simulates a real bash/zsh shell with an interactive input prompt.
  - Fully avoids scroll hijacking from `Lenis` smooth scroll using `data-lenis-prevent="true"`.
  - Features full command history navigation (Up/Down arrow keys) alongside Tab autocomplete.
  - Pulls live data from `lib/data.ts` to output real portfolio statistics.
  - Includes a robust command registry supporting:
    - **Navigation:** `cd <dir>` (routes to pages), `pwd`, `ls`.
    - **Content:** `about`, `skills` (ASCII interval loader), `projects`, `resume` (simulates a compilation process before natively triggering a local PDF download), `contact` (routes to page), `social`.
    - **System:** `theme` (toggles light/dark mode), `clear`, `history`.
    - **Easter Eggs:** `hack`, `cowsay`, `ping`, `neofetch`, `sudo`, `game`, `konami`.
  - Integrates `isomorphic-dompurify` to safely parse and escape HTML outputs.

## 4. Page Structure & Routing (`/app`)

### Home Page (`/`)
The main landing page is a single-page scrolling experience comprising several sections:
- **HeroSection (`HeroSection.tsx`):**
  - Features `Hero3D.tsx`: A `@react-three/fiber` canvas rendering a massive, slowly rotating neon wireframe dodecahedron floating in a starfield. The 3D model is offset to the right side of the screen via `position={[2.5, 0, 0]}` to prevent overlapping the text.
  - Contains dynamic glitched typography (`AnimatedText`, `ScrambleText`).
- **AboutSection (`AboutSection.tsx`):**
  - A bio section that features a clever profile picture implementation. Two images (`profile.jpg` for dark mode, `profile_light.jpg` for light mode) are stacked and crossfade seamlessly using Tailwind's `dark:` modifiers and `opacity-transition`, completely avoiding React state delays.
- **SkillsSection (`SkillsSection.tsx`):**
  - Features categorized skill lists and an infinite scrolling marquee (using Framer Motion) displaying tech stack logos.
- **Mario Game / Infinite Runner (`MarioGame.tsx`):**
  - A custom HTML5 Canvas infinite runner game embedded at the bottom of the home page.
  - Users press the `Spacebar` to jump over dynamically generated obstacles.
  - Includes collision detection, scoring, and a "Game Over" glitch screen.
  - Smart event handling prevents the game from stealing `Spacebar` inputs when the user is typing in the Command Palette or Contact forms.

### Products / Projects Page (`/products`)
- A grid showcase of software projects, side projects, and automated frameworks.
- Uses `CanvasBackground.tsx` for a dynamic background: an HTML5 Canvas rendering a digital matrix/node-connection visual effect with vibrant orange/red strokes for high contrast across both Light and Dark modes.
- Project cards feature hover-scale animations and glowing borders via Framer Motion.

### Contact Page (`/contact`)
- A hacker-themed communication hub.
- Uses Next.js API routes (`/api/contact/route.ts`) integrated with the **Resend API** to process form submissions.
- Includes terminal-style form inputs, glowing submit buttons, and an interactive layout.

## 5. UI Components & Utilities
- **`ScrambleText.tsx`:** An animation component that displays random alphanumeric characters before rapidly deciphering into the final target string, simulating a hacking/decryption sequence.
- **`AnimatedText.tsx`:** Cycles through a given array of strings (e.g., job titles) using Framer Motion's `AnimatePresence` to create a typewriter or fade transition.
- **`Navbar.tsx`:** A floating, pill-shaped bottom navigation bar pinned to the screen (`fixed bottom-6`). Uses glassmorphism (`backdrop-blur`) and features glowing icons that highlight the active route.

## 6. CSS Architecture (`globals.css`)
Relies on a CSS variable token system:
```css
:root { /* Light Mode Variables */
  --bg-primary: #ffffff;
  --text-primary: #111827;
  --accent-cyan: #008080; /* Darker variants for WCAG AAA compliance */
}
.dark { /* Dark Mode Variables */
  --bg-primary: #050508;
  --text-primary: #f8f9fa;
  --accent-cyan: #00ffcc;
}
```
Utility classes like `.glass-card` and `.text-gradient` are defined here and used globally across components.

## Summary
The ReflexOS Portfolio is a highly interactive, performance-optimized, and aesthetically driven web application. It combines standard React component architecture with raw Canvas manipulation, 3D webGL rendering, and clever CSS tricks to deliver an immersive "developer" experience.
