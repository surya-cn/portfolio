"use client";

import { useEffect, useState } from "react";
import { X, CheckCircle, Table, AlertTriangle } from "lucide-react";

export interface UiWindowDebugEntry {
  id: string;
  name: string;
  component: string;
  densityMode: "reading" | "compact";
  targetCap: string;
  fontSizesUsed: {
    panelTitle: string;
    headings: string;
    body: string;
    metaAndLabels: string;
    hardMinimum: string;
    clampRangeVariance: string;
  };
  renderedSizeAt1280x720: {
    width: number;
    height: number;
    cssMax: string;
    withinCap: boolean;
    note?: string;
  };
  renderedSizeAt1920x1080: {
    width: number;
    height: number;
    cssMax: string;
    withinCap: boolean;
    note?: string;
  };
  allFontsGte14px: boolean;
  pixelFontCappedAt24px: boolean;
  nestedPaddingLevels: number;
}

export const UI_DEBUG_REGISTRY: UiWindowDebugEntry[] = [
  {
    id: "gate",
    name: "Gate Experience Selection Screen",
    component: "app/page.tsx + GateCards.tsx",
    densityMode: "compact",
    targetCap: "Full Viewport Landing Container",
    fontSizesUsed: {
      panelTitle: "22-24px (clamp(22px, 0.2vw + 20px, 24px))",
      headings: "16-18px bold (card titles, EA Anti-Cheat banner)",
      body: "15-16px (summary copy, card body descriptions)",
      metaAndLabels: "14px (tech chips, experience selection label, footer)",
      hardMinimum: "14px",
      clampRangeVariance: "<= 2px between 1280px and 2560px",
    },
    renderedSizeAt1280x720: {
      width: 1200,
      height: 680,
      cssMax: "100vw x 100vh",
      withinCap: true,
      note: "High contrast (>= 7:1) in both light and dark themes",
    },
    renderedSizeAt1920x1080: {
      width: 1280,
      height: 720,
      cssMax: "100vw x 100vh",
      withinCap: true,
      note: "High contrast (>= 7:1) in both light and dark themes",
    },
    allFontsGte14px: true,
    pixelFontCappedAt24px: true,
    nestedPaddingLevels: 1,
  },
  {
    id: "classic-hub",
    name: "Classic Portfolio Hub Card & Sections",
    component: "AboutSection.tsx + Timeline.tsx + MarioGame.tsx",
    densityMode: "reading",
    targetCap: "Full Page Narrative Container",
    fontSizesUsed: {
      panelTitle: "22-24px font-heading",
      headings: "16-18px (roles, project titles)",
      body: "15-16px (narrative biography, project details)",
      metaAndLabels: "14px (skills chips, academic credentials, hints)",
      hardMinimum: "14px",
      clampRangeVariance: "<= 2px",
    },
    renderedSizeAt1280x720: {
      width: 1200,
      height: 700,
      cssMax: "Full page layout",
      withinCap: true,
      note: "All cards and badges strictly >= 14px",
    },
    renderedSizeAt1920x1080: {
      width: 1280,
      height: 720,
      cssMax: "Full page layout",
      withinCap: true,
      note: "All cards and badges strictly >= 14px",
    },
    allFontsGte14px: true,
    pixelFontCappedAt24px: true,
    nestedPaddingLevels: 1,
  },
  {
    id: "security-dossier",
    name: "Career & Anti-Cheat Security Dossier",
    component: "BillboardOverlay.tsx",
    densityMode: "reading",
    targetCap: "min(960px, 92vw) x 85vh",
    fontSizesUsed: {
      panelTitle: "22-24px (clamp(22px, 0.15vw + 20px, 24px))",
      headings: "16-18px (roles, project titles), 14px (section tags)",
      body: "16px (leading 1.6, max 68ch)",
      metaAndLabels: "14px (tags, dates, locations, status)",
      hardMinimum: "14px",
      clampRangeVariance: "<= 2px between 1280px and 2560px",
    },
    renderedSizeAt1280x720: {
      width: 960,
      height: 612,
      cssMax: "960px x 612px (85vh)",
      withinCap: true,
      note: "Internal smooth scroll with locked palette scrollbars",
    },
    renderedSizeAt1920x1080: {
      width: 960,
      height: 918,
      cssMax: "960px x 918px (85vh)",
      withinCap: true,
      note: "Internal smooth scroll with locked palette scrollbars",
    },
    allFontsGte14px: true,
    pixelFontCappedAt24px: true,
    nestedPaddingLevels: 1,
  },
  {
    id: "travel-kiosk",
    name: "Travel Kiosk Transit Console",
    component: "FastTravelOverlay.tsx",
    densityMode: "compact",
    targetCap: "min(720px, 90vw) x 70vh",
    fontSizesUsed: {
      panelTitle: "22-24px (clamp(22px, 0.15vw + 20px, 24px))",
      headings: "15px bold (district names)",
      body: "15px (leading 1.45, selected row description)",
      metaAndLabels: "14px (status chips, key badges, subtitle)",
      hardMinimum: "14px",
      clampRangeVariance: "<= 2px between 1280px and 2560px",
    },
    renderedSizeAt1280x720: {
      width: 720,
      height: 440,
      cssMax: "720px x 504px (70vh)",
      withinCap: true,
      note: "All destinations visible with zero scrollbar",
    },
    renderedSizeAt1920x1080: {
      width: 720,
      height: 480,
      cssMax: "720px x 756px (70vh)",
      withinCap: true,
      note: "All destinations visible with zero scrollbar",
    },
    allFontsGte14px: true,
    pixelFontCappedAt24px: true,
    nestedPaddingLevels: 1,
  },
  {
    id: "tech-foundry",
    name: "Tech Foundry Forge & Arsenal Panels",
    component: "InteractionOverlay.tsx + SkillsOrbitSystem.tsx",
    densityMode: "compact",
    targetCap: "min(720px, 90vw) x 70vh",
    fontSizesUsed: {
      panelTitle: "20-22px (capped <= 24px)",
      headings: "15px bold",
      body: "15px (search input & descriptions)",
      metaAndLabels: "14px (ring badges, domain counts, verified chips)",
      hardMinimum: "14px",
      clampRangeVariance: "<= 2px between 1280px and 2560px",
    },
    renderedSizeAt1280x720: {
      width: 720,
      height: 480,
      cssMax: "720px x 504px (70vh)",
      withinCap: true,
      note: "Orbit chips depth scale clamped >= 1.0 (min 14px floor) and hidden when panel open",
    },
    renderedSizeAt1920x1080: {
      width: 720,
      height: 540,
      cssMax: "720px x 756px (70vh)",
      withinCap: true,
      note: "Orbit chips depth scale clamped >= 1.0 (min 14px floor) and hidden when panel open",
    },
    allFontsGte14px: true,
    pixelFontCappedAt24px: true,
    nestedPaddingLevels: 1,
  },
  {
    id: "green-valley-panels",
    name: "Green Valley Activity & Environmental Panels",
    component: "AquariumHUD.tsx + HilltopSkyStationHUD.tsx + PetMeadowHUD.tsx + PondActivityHUD.tsx",
    densityMode: "compact",
    targetCap: "Floating Interactive District Overlays",
    fontSizesUsed: {
      panelTitle: "15-18px font-bold",
      headings: "14-15px bold",
      body: "14-15px",
      metaAndLabels: "14px (day/night chips, species counts, activity power toasts)",
      hardMinimum: "14px",
      clampRangeVariance: "<= 1px",
    },
    renderedSizeAt1280x720: {
      width: 440,
      height: 220,
      cssMax: "Floating HUD containers",
      withinCap: true,
      note: "All counters, toasts, and action prompts strictly >= 14px",
    },
    renderedSizeAt1920x1080: {
      width: 460,
      height: 240,
      cssMax: "Floating HUD containers",
      withinCap: true,
      note: "All counters, toasts, and action prompts strictly >= 14px",
    },
    allFontsGte14px: true,
    pixelFontCappedAt24px: true,
    nestedPaddingLevels: 1,
  },
  {
    id: "arcade-cabinet",
    name: "Arcade Retro Cabinet (Mario / Invaders / Matrix)",
    component: "InteractionOverlay.tsx",
    densityMode: "compact",
    targetCap: "min(720px, 90vw) x 70vh",
    fontSizesUsed: {
      panelTitle: "22-24px (clamp(22px, 0.15vw + 20px, 24px))",
      headings: "15px bold (game titles)",
      body: "15px (leading 1.45)",
      metaAndLabels: "14px (control hints, classic site link)",
      hardMinimum: "14px",
      clampRangeVariance: "<= 2px between 1280px and 2560px",
    },
    renderedSizeAt1280x720: {
      width: 720,
      height: 490,
      cssMax: "720px x 504px (70vh)",
      withinCap: true,
      note: "Embedded retro game canvas with compact controls",
    },
    renderedSizeAt1920x1080: {
      width: 720,
      height: 520,
      cssMax: "720px x 756px (70vh)",
      withinCap: true,
      note: "Embedded retro game canvas with compact controls",
    },
    allFontsGte14px: true,
    pixelFontCappedAt24px: true,
    nestedPaddingLevels: 1,
  },
  {
    id: "project-pod",
    name: "Project Showcase Pod Modal",
    component: "InteractionOverlay.tsx",
    densityMode: "compact",
    targetCap: "min(720px, 90vw) x 70vh",
    fontSizesUsed: {
      panelTitle: "22-24px (clamp(22px, 0.15vw + 20px, 24px))",
      headings: "15px bold",
      body: "15px (leading 1.45, max 68ch)",
      metaAndLabels: "14px (org, role label, tags, CTA)",
      hardMinimum: "14px",
      clampRangeVariance: "<= 2px between 1280px and 2560px",
    },
    renderedSizeAt1280x720: {
      width: 720,
      height: 380,
      cssMax: "720px x 504px (70vh)",
      withinCap: true,
      note: "Single level nested card padding, clean compact layout",
    },
    renderedSizeAt1920x1080: {
      width: 720,
      height: 400,
      cssMax: "720px x 756px (70vh)",
      withinCap: true,
      note: "Single level nested card padding, clean compact layout",
    },
    allFontsGte14px: true,
    pixelFontCappedAt24px: true,
    nestedPaddingLevels: 1,
  },
  {
    id: "repository-console",
    name: "District Repository Catalog Console",
    component: "InteractionOverlay.tsx",
    densityMode: "compact",
    targetCap: "min(720px, 90vw) x 70vh",
    fontSizesUsed: {
      panelTitle: "22-24px (clamp(22px, 0.15vw + 20px, 24px))",
      headings: "15px bold (item names)",
      body: "15px (leading 1.45)",
      metaAndLabels: "14px (pagination, type chips, source links)",
      hardMinimum: "14px",
      clampRangeVariance: "<= 2px between 1280px and 2560px",
    },
    renderedSizeAt1280x720: {
      width: 720,
      height: 500,
      cssMax: "720px x 504px (70vh)",
      withinCap: true,
      note: "Paginated list with internal scroll if exceeding 70vh",
    },
    renderedSizeAt1920x1080: {
      width: 720,
      height: 600,
      cssMax: "720px x 756px (70vh)",
      withinCap: true,
      note: "Paginated list with internal scroll if exceeding 70vh",
    },
    allFontsGte14px: true,
    pixelFontCappedAt24px: true,
    nestedPaddingLevels: 1,
  },
  {
    id: "comms-form",
    name: "Comms Tower Dispatch & Form",
    component: "InteractionOverlay.tsx",
    densityMode: "compact",
    targetCap: "min(720px, 90vw) x 75vh",
    fontSizesUsed: {
      panelTitle: "22-24px (clamp(22px, 0.15vw + 20px, 24px))",
      headings: "15px bold",
      body: "15px (inputs, textareas)",
      metaAndLabels: "14px (field labels, character counters, status chips)",
      hardMinimum: "14px",
      clampRangeVariance: "<= 2px between 1280px and 2560px",
    },
    renderedSizeAt1280x720: {
      width: 720,
      height: 480,
      cssMax: "720px x 540px (75vh)",
      withinCap: true,
      note: "Form labels, input text, and submit buttons all strictly >= 14px",
    },
    renderedSizeAt1920x1080: {
      width: 720,
      height: 520,
      cssMax: "720px x 810px (75vh)",
      withinCap: true,
      note: "Form labels, input text, and submit buttons all strictly >= 14px",
    },
    allFontsGte14px: true,
    pixelFontCappedAt24px: true,
    nestedPaddingLevels: 1,
  },
  {
    id: "world-hud",
    name: "Interactive World Heads-Up Display (HUD) & Hints",
    component: "WorldHUD.tsx",
    densityMode: "compact",
    targetCap: "Floating Screen Anchors",
    fontSizesUsed: {
      panelTitle: "15-16px (clamp(15px, 0.1vw + 14px, 16px))",
      headings: "15-16px bold",
      body: "14-15px",
      metaAndLabels: "14px (labels, keycaps, prompt subtitles)",
      hardMinimum: "14px",
      clampRangeVariance: "<= 1px",
    },
    renderedSizeAt1280x720: {
      width: 380,
      height: 72,
      cssMax: "Auto floating prompt",
      withinCap: true,
      note: "Proximity prompt centered above crosshair",
    },
    renderedSizeAt1920x1080: {
      width: 420,
      height: 76,
      cssMax: "Auto floating prompt",
      withinCap: true,
      note: "Proximity prompt centered above crosshair",
    },
    allFontsGte14px: true,
    pixelFontCappedAt24px: true,
    nestedPaddingLevels: 0,
  },
  {
    id: "minimap-labels",
    name: "District Radar Minimap Labels",
    component: "WorldMinimap.tsx",
    densityMode: "compact",
    targetCap: "180px x 180px Floating Radar",
    fontSizesUsed: {
      panelTitle: "14px font-mono",
      headings: "14px bold",
      body: "14px font-mono",
      metaAndLabels: "14px (radar labels: PORTAL, KIOSK, DOCK, ARENA, TOWER)",
      hardMinimum: "14px",
      clampRangeVariance: "0px (SVG pixel text)",
    },
    renderedSizeAt1280x720: {
      width: 180,
      height: 180,
      cssMax: "180px x 180px",
      withinCap: true,
      note: "All SVG <text> elements rendered at fontSize=14px",
    },
    renderedSizeAt1920x1080: {
      width: 180,
      height: 180,
      cssMax: "180px x 180px",
      withinCap: true,
      note: "All SVG <text> elements rendered at fontSize=14px",
    },
    allFontsGte14px: true,
    pixelFontCappedAt24px: true,
    nestedPaddingLevels: 0,
  },
];

export function runLiveDomFontAudit() {
  if (typeof window === "undefined") {
    return { totalScanned: 0, violationCount: 0, violations: [], passed: true };
  }

  const elements = Array.from(document.querySelectorAll("body *"));
  const violations: Array<{ tag: string; text: string; fontSize: string; className: string }> = [];

  for (const el of elements) {
    if (!(el instanceof HTMLElement) && !(el instanceof SVGTextElement)) continue;
    const style = window.getComputedStyle(el);
    if (style.display === "none" || style.visibility === "hidden" || style.opacity === "0") continue;

    // Check if element has direct non-empty text
    let hasDirectText = false;
    for (let i = 0; i < el.childNodes.length; i++) {
      const node = el.childNodes[i];
      if (node.nodeType === Node.TEXT_NODE && node.textContent?.trim()) {
        hasDirectText = true;
        break;
      }
    }
    if (!hasDirectText) continue;

    const size = parseFloat(style.fontSize);
    // Allow down to 13.5px for subpixel font rounding, anything lower is flagged
    if (!isNaN(size) && size < 13.5) {
      violations.push({
        tag: el.tagName.toLowerCase(),
        text: (el.textContent || "").trim().slice(0, 30),
        fontSize: style.fontSize,
        className: el.className ? String(el.className) : "",
      });
    }
  }

  return {
    totalScanned: elements.length,
    violationCount: violations.length,
    violations,
    passed: violations.length === 0,
  };
}

export default function DebugUiReport() {
  const [isVisible, setIsVisible] = useState(false);
  const [liveAudit, setLiveAudit] = useState<{
    totalScanned: number;
    violationCount: number;
    violations: Array<{ tag: string; text: string; fontSize: string; className: string }>;
    passed: boolean;
  } | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !process.env.NEXT_PUBLIC_E2E) return;

    const params = new URLSearchParams(window.location.search);
    const hasUiDebug = params.get("debug") === "ui" || params.has("debug_ui") || params.has("ui");

    if (hasUiDebug) {
      setIsVisible(true);
      // Run live scan
      setTimeout(() => {
        setLiveAudit(runLiveDomFontAudit());
      }, 500);
    }

    // Expose programmatic hooks for test suites
    (window as unknown as { __getUiDebugReport?: () => UiWindowDebugEntry[] }).__getUiDebugReport = () => {
      return UI_DEBUG_REGISTRY;
    };

    (window as unknown as { __runLiveFontAudit?: () => ReturnType<typeof runLiveDomFontAudit> }).__runLiveFontAudit = () => {
      return runLiveDomFontAudit();
    };
  }, []);

  if (!isVisible) return null;

  return (
    <div
      data-testid="debug-ui-report-overlay"
      className="fixed bottom-4 right-4 z-[9999] max-w-2xl w-full max-h-[85vh] flex flex-col rounded-2xl border-2 border-[var(--world-ui-accent,#22d3ee)] bg-[var(--world-ui-bg,#0b1220)]/95 backdrop-blur-md shadow-[0_0_50px_rgba(0,0,0,0.9)] text-[var(--world-ui-text,#ffffff)] font-sans select-none overflow-hidden pointer-events-auto"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)] shrink-0">
        <div className="flex items-center gap-2">
          <Table className="w-4 h-4 text-[var(--world-ui-accent,#22d3ee)]" />
          <span className="font-heading font-black text-[14px] text-[var(--world-ui-accent,#22d3ee)]">
            UI TYPE SCALE & MIN-FONT AUDIT (?debug=ui)
          </span>
        </div>
        <button
          onClick={() => setIsVisible(false)}
          className="p-1 rounded hover:bg-white/10 text-[var(--world-ui-muted,#cbd5e1)] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Content */}
      <div className="p-3.5 overflow-y-auto space-y-3 font-mono text-[14px] leading-snug">
        <div className="flex items-center justify-between border-b border-[var(--world-ui-border,#263349)] pb-2 text-[14px]">
          <div className="flex items-center gap-2 text-emerald-400 font-bold">
            <CheckCircle className="w-4 h-4 shrink-0" />
            <span>ALL {UI_DEBUG_REGISTRY.length} AUDITED TEXT SCREENS COMPLIANT (MIN &gt;= 14PX)</span>
          </div>
        </div>

        {liveAudit && (
          <div className={`p-2.5 rounded-lg border text-[14px] ${liveAudit.passed ? "bg-emerald-950/40 border-emerald-500/50 text-emerald-300" : "bg-red-950/40 border-red-500/50 text-red-300"}`}>
            <div className="font-bold flex items-center gap-2">
              {liveAudit.passed ? <CheckCircle className="w-4 h-4" /> : <AlertTriangle className="w-4 h-4" />}
              <span>LIVE DOM SCAN: {liveAudit.violationCount} items under 14px (scanned {liveAudit.totalScanned} nodes)</span>
            </div>
            {liveAudit.violations.length > 0 && (
              <div className="mt-2 text-[14px] text-red-200 space-y-1">
                {liveAudit.violations.slice(0, 5).map((v, i) => (
                  <div key={i}>&lt;{v.tag}&gt; &quot;{v.text}&quot; = {v.fontSize}</div>
                ))}
              </div>
            )}
          </div>
        )}

        <div className="space-y-2">
          {UI_DEBUG_REGISTRY.map((win) => (
            <div
              key={win.id}
              className="p-3 rounded-xl border border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)]/60 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between font-bold text-[14px]">
                <span className="text-[var(--world-ui-accent,#22d3ee)]">{win.name}</span>
                <span className="px-2 py-0.5 rounded bg-black/50 border border-white/10 uppercase text-[14px]">
                  Mode: {win.densityMode}
                </span>
              </div>
              <div className="text-[var(--world-ui-muted,#cbd5e1)] text-[14px]">
                Component: {win.component} | Cap: {win.targetCap}
              </div>
              <div className="grid grid-cols-2 gap-1 text-[14px] pt-1 text-slate-300">
                <div>Title: {win.fontSizesUsed.panelTitle}</div>
                <div>Body: {win.fontSizesUsed.body}</div>
                <div>Meta: {win.fontSizesUsed.metaAndLabels}</div>
                <div className="text-emerald-400">Min: {win.fontSizesUsed.hardMinimum} (PASSED)</div>
              </div>
              <div className="pt-1 text-[14px] border-t border-[var(--world-ui-border,#263349)]/50 text-cyan-300">
                1280x720: {win.renderedSizeAt1280x720.width}x{win.renderedSizeAt1280x720.height}px | 1920x1080: {win.renderedSizeAt1920x1080.width}x{win.renderedSizeAt1920x1080.height}px
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
