/**
 * UNIFIED IN-WORLD UI TYPE SCALE
 *
 * Defines two strict density modes with hard minimum font size 14px:
 * - "reading": Long-form dossier body text, career bullets, deep narratives.
 *   Body 16px, line-height 1.6, max ~68ch, headings up to 26px.
 * - "compact": High-density UI (Travel Kiosk, lists, cabinet/pod panels, HUD, prompts).
 *   Title 20-22px, body 15px, meta/labels 14px, line-height 1.45.
 *   Pixel font (Press Start 2P) ONLY for the panel title and strictly capped at 24px (never 40px).
 *
 * Clamp ranges: All clamp expressions vary by AT MOST ~2px between 1280px and 2560px screen width.
 */

export const TYPE_SCALE = {
  // ---------------------------------------------------------------------------
  // 1. READING MODE (Dossier body, long-form narratives, career history)
  // ---------------------------------------------------------------------------
  reading: {
    panelTitle: "font-heading text-[clamp(22px,0.15vw+20px,24px)] leading-[1.25] tracking-wide font-black",
    heading: "font-sans font-bold text-[clamp(24px,0.15vw+22px,26px)] leading-[1.3] tracking-tight",
    subheading: "font-sans font-bold text-[clamp(18px,0.15vw+16px,20px)] leading-[1.35] tracking-tight",
    body: "font-sans text-[16px] leading-[1.6] max-w-[68ch]",
    bodyLarge: "font-sans text-[clamp(16px,0.1vw+15px,17px)] leading-[1.6] max-w-[68ch]",
    meta: "font-sans font-medium text-[14px] leading-[1.5]",
    tabButton: "font-sans font-bold text-[clamp(14px,0.1vw+13px,15px)] h-[40px] min-h-[40px] px-3.5 flex items-center justify-center transition-all",
    tagChip: "font-sans font-medium text-[14px] px-2.5 py-0.5 rounded leading-normal",
    statusBadge: "font-sans font-bold text-[14px] px-2.5 py-0.5 rounded-full uppercase tracking-wider leading-none flex items-center gap-1.5",
  },

  // ---------------------------------------------------------------------------
  // 2. COMPACT MODE (Kiosks, lists, cabinet/pod modals, HUD, prompts)
  // ---------------------------------------------------------------------------
  compact: {
    panelTitle: "font-heading text-[clamp(22px,0.15vw+20px,24px)] leading-[1.25] tracking-wide font-black",
    title: "font-sans font-bold text-[clamp(20px,0.15vw+18px,22px)] leading-[1.3] tracking-wide",
    sectionTitle: "font-sans font-bold text-[clamp(16px,0.1vw+15px,17px)] leading-[1.35] tracking-wide",
    itemTitle: "font-sans font-bold text-[15px] leading-[1.4]",
    body: "font-sans text-[15px] leading-[1.45]",
    meta: "font-sans font-medium text-[14px] leading-[1.45]",
    tagChip: "font-sans font-medium text-[14px] px-2 py-0.5 rounded leading-normal",
    statusBadge: "font-sans font-bold text-[14px] px-2.5 py-0.5 rounded-full uppercase tracking-wider leading-none flex items-center gap-1.5",
    hudPrompt: "font-sans font-bold text-[clamp(15px,0.1vw+14px,16px)] leading-[1.45] tracking-wide",
    hudLabel: "font-sans font-medium text-[14px] leading-[1.45]",
    hudKeycap: "font-heading font-black text-[14px] flex items-center justify-center",
    monoNumber: "font-mono font-bold text-[14px] tracking-tight",
  },

  // Backwards compatibility legacy flat mapping mapped strictly to compact mode
  heading: "font-heading text-[clamp(22px,0.15vw+20px,24px)] leading-[1.25] tracking-wide font-black",
  subheading: "font-sans font-bold text-[clamp(18px,0.15vw+16px,20px)] leading-[1.35] tracking-wide",
  body: "font-sans text-[16px] leading-[1.6] max-w-[68ch]",
  bodyLarge: "font-sans text-[clamp(16px,0.1vw+15px,17px)] leading-[1.6] max-w-[68ch]",
  secondary: "font-sans text-[15px] leading-[1.45]",
  meta: "font-sans font-medium text-[14px] leading-[1.45]",
  tabButton: "font-sans font-bold text-[clamp(14px,0.1vw+13px,15px)] h-[40px] min-h-[40px] px-3.5 flex items-center justify-center transition-all",
  tagChip: "font-sans font-medium text-[14px] px-2.5 py-0.5 rounded leading-normal",
  statusBadge: "font-sans font-bold text-[14px] px-2.5 py-0.5 rounded-full uppercase tracking-wider leading-none flex items-center gap-1.5",
  hudLabel: "font-sans font-medium text-[14px] leading-[1.45]",
  hudAction: "font-sans font-bold text-[clamp(15px,0.1vw+14px,16px)] leading-[1.45]",
  hudKeycap: "font-heading font-black text-[14px] flex items-center justify-center",
  monoNumber: "font-mono font-bold text-[14px] tracking-tight",
} as const;

export const IN_WORLD_CONTAINER = {
  // Dossier width constraint: max min(960px, 92vw) by 85vh
  dossier: "w-[min(960px,92vw)] max-h-[85vh] rounded-2xl border-2 flex flex-col overflow-hidden text-left",

  // Compact / Kiosk panel width constraint: max min(720px, 90vw) by 70vh at 1080p, padding 16-20px, gaps 8-12px
  compact: "w-[min(720px,90vw)] max-h-[70vh] rounded-2xl border-2 p-4 sm:p-5 flex flex-col gap-2 sm:gap-3 overflow-hidden text-left",

  // Standard in-world panel fallback
  panel: "w-[min(720px,90vw)] max-h-[70vh] rounded-2xl border-2 p-4 sm:p-5 flex flex-col gap-2 sm:gap-3 overflow-hidden text-left",

  // Internal Scrollable Section
  scrollableCompact: "overflow-y-auto max-h-[calc(70vh-140px)] pr-1",
  scrollableDossier: "overflow-y-auto max-h-[calc(85vh-150px)] pr-1",
  scrollableBody: "overflow-y-auto max-h-[calc(70vh-140px)] pr-1",
} as const;
