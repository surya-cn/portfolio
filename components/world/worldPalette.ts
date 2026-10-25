/**
 * Single locked window palette specification for all text-bearing in-world UI panels.
 * Consistent across both day and night (no dayFactor interpolation).
 */

export interface PaletteColor {
  hex: string;
  r: number;
  g: number;
  b: number;
}

export const WORLD_PALETTE = {
  // Panel background #0b1220 at 0.96 opacity
  bg: "rgba(11, 18, 32, 0.96)",
  bgHex: "#0b1220",
  // Surface (cards, inset panels)
  surface: "#131c2e",
  // Structural borders
  border: "#263349",
  // Primary body text (>= 7:1 contrast)
  text: "#f1f5f9",
  // Secondary / small / muted text (>= 4.5:1 contrast)
  muted: "#aab6cb",
  // Cyber cyan accent (>= 4.5:1 contrast)
  accent: "#22d3ee",
  // Amber warning / status (>= 4.5:1 contrast)
  warning: "#fbbf24",
} as const;

export const CSS_PALETTE_VARIABLES = `
  --world-ui-bg: rgba(11, 18, 32, 0.96);
  --world-ui-surface: #131c2e;
  --world-ui-border: #263349;
  --world-ui-text: #f1f5f9;
  --world-ui-muted: #aab6cb;
  --world-ui-accent: #22d3ee;
  --world-ui-warning: #fbbf24;
  --world-ui-text-shadow: 0 1px 2px rgba(0, 0, 0, 0.85);
`;

/**
 * Parses a 6-digit hex color into sRGB channel components [0, 1].
 */
export function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  const num = parseInt(clean, 16);
  const r = ((num >> 16) & 255) / 255;
  const g = ((num >> 8) & 255) / 255;
  const b = (num & 255) / 255;
  return [r, g, b];
}

/**
 * Computes standard WCAG 2.1 relative luminance for an sRGB color.
 */
export function getRelativeLuminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex);
  const toLinear = (c: number) =>
    c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);

  const rLin = toLinear(r);
  const gLin = toLinear(g);
  const bLin = toLinear(b);

  return 0.2126 * rLin + 0.7152 * gLin + 0.0722 * bLin;
}

/**
 * Computes the contrast ratio between foreground and background colors according to WCAG 2.1.
 */
export function getContrastRatio(fgHex: string, bgHex: string): number {
  const l1 = getRelativeLuminance(fgHex);
  const l2 = getRelativeLuminance(bgHex);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);
  return (lighter + 0.05) / (darker + 0.05);
}

export interface ContrastAuditResult {
  passed: boolean;
  pairs: {
    fgName: string;
    fgHex: string;
    bgName: string;
    bgHex: string;
    ratio: number;
    required: number;
    passes: boolean;
  }[];
}

/**
 * Validates all foreground/background text pairs against WCAG requirements
 * (body text >= 7:1, small/muted/accent >= 4.5:1).
 */
export function validatePaletteContrasts(): ContrastAuditResult {
  const backgrounds = [
    { name: "panel background", hex: WORLD_PALETTE.bgHex },
    { name: "card surface", hex: WORLD_PALETTE.surface },
  ];

  const foregrounds = [
    { name: "primary text", hex: WORLD_PALETTE.text, required: 7.0 },
    { name: "muted text", hex: WORLD_PALETTE.muted, required: 4.5 },
    { name: "accent", hex: WORLD_PALETTE.accent, required: 4.5 },
    { name: "warning/status", hex: WORLD_PALETTE.warning, required: 4.5 },
  ];

  const pairs: ContrastAuditResult["pairs"] = [];
  let allPass = true;

  for (const bg of backgrounds) {
    for (const fg of foregrounds) {
      const ratio = getContrastRatio(fg.hex, bg.hex);
      const rounded = Math.round(ratio * 100) / 100;
      const passes = rounded >= fg.required;
      if (!passes) allPass = false;

      pairs.push({
        fgName: fg.name,
        fgHex: fg.hex,
        bgName: bg.name,
        bgHex: bg.hex,
        ratio: rounded,
        required: fg.required,
        passes,
      });
    }
  }

  return { passed: allPass, pairs };
}
