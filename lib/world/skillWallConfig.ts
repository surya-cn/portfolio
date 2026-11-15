import * as THREE from "three";
import { SkillCategory } from "../content";

export interface SkillTileItem {
  index: number;
  domainId: string;
  domainName: string;
  domainIndex: number;
  skillIndexInDomain: number;
  skillName: string;
  symbol: string;
  theme: string;
  col: number;
  row: number;
  x: number;
  y: number;
  width: number;
  height: number;
  uvRect: [number, number, number, number]; // [uMin, vMin, uWidth, vHeight]
}

export interface DomainHeaderItem {
  domainId: string;
  domainName: string;
  theme: string;
  x: number;
  y: number;
  width: number;
  height: number;
  startIndex: number;
  count: number;
  uvRect: [number, number, number, number];
}

export interface DomainBlockDef {
  category: SkillCategory;
  cols: number;
  rows: number;
  width: number;
  startX: number;
  endX: number;
}

export interface SkillWallLayout {
  totalSkills: number;
  wallWidth: number;
  wallHeight: number;
  plinthWidth: number;
  plinthHeight: number;
  tileWidth: number;
  tileHeight: number;
  domains: DomainBlockDef[];
  headers: DomainHeaderItem[];
  tiles: SkillTileItem[];
}

export const SKILL_WALL_PALETTE: Record<
  string,
  { color: string; bg: string; border: string; glow: string; text: string; headerBg: string }
> = {
  testing: {
    color: "#22d3ee",
    bg: "#0c313d",
    border: "#38bdf8",
    glow: "#0891b2",
    text: "#f0fdfa",
    headerBg: "#155e75",
  },
  network: {
    color: "#38bdf8",
    bg: "#0c2b48",
    border: "#60a5fa",
    glow: "#0284c7",
    text: "#f0f9ff",
    headerBg: "#0369a1",
  },
  compliance: {
    color: "#c084fc",
    bg: "#2b1442",
    border: "#d8b4fe",
    glow: "#9333ea",
    text: "#faf5ff",
    headerBg: "#6b21a8",
  },
  code: {
    color: "#4ade80",
    bg: "#0f331f",
    border: "#86efac",
    glow: "#16a34a",
    text: "#f0fdf4",
    headerBg: "#15803d",
  },
  tools: {
    color: "#fb923c",
    bg: "#3b200b",
    border: "#fdba74",
    glow: "#ea580c",
    text: "#fff7ed",
    headerBg: "#9a3412",
  },
  default: {
    color: "#facc15",
    bg: "#362c07",
    border: "#fde047",
    glow: "#ca8a04",
    text: "#fefce8",
    headerBg: "#854d0e",
  },
};

/**
 * Deterministically generates a unique 1-3 letter periodic-table style symbol
 * for a skill name, resolving collisions safely.
 */
export function generateSkillSymbol(name: string, existingSymbols: Set<string>): string {
  const words = name.replace(/[^a-zA-Z0-9\s]/g, " ").trim().split(/\s+/).filter(Boolean);
  const candidates: string[] = [];

  if (words.length >= 2) {
    const acronym = words.slice(0, 3).map((w) => w[0].toUpperCase()).join("");
    if (acronym.length >= 2) candidates.push(acronym.slice(0, 3));
    candidates.push(words[0][0].toUpperCase() + words[1][0].toLowerCase());
    if (words[1].length >= 2) {
      candidates.push(words[0][0].toUpperCase() + words[1].slice(0, 2).toLowerCase());
    }
  }

  const firstWord = words[0] || name;
  if (firstWord.length >= 2) {
    candidates.push(firstWord[0].toUpperCase() + firstWord[1].toLowerCase());
  }
  if (firstWord.length >= 3) {
    candidates.push(firstWord[0].toUpperCase() + firstWord[2].toLowerCase());
    candidates.push(firstWord[0].toUpperCase() + firstWord.slice(1, 3).toLowerCase());
  }
  if (firstWord.length >= 1) {
    candidates.push(firstWord[0].toUpperCase());
  }

  for (const c of candidates) {
    const sym = c.slice(0, 3);
    if (!existingSymbols.has(sym)) {
      existingSymbols.add(sym);
      return sym;
    }
  }

  const clean = name.replace(/[^a-zA-Z0-9]/g, "");
  for (let i = 1; i < clean.length; i++) {
    const sym = (clean[0].toUpperCase() + clean[i].toLowerCase()).slice(0, 3);
    if (!existingSymbols.has(sym)) {
      existingSymbols.add(sym);
      return sym;
    }
  }
  for (let i = 1; i < clean.length; i++) {
    for (let j = i + 1; j < clean.length; j++) {
      const sym = (clean[0].toUpperCase() + clean[i].toLowerCase() + clean[j].toLowerCase()).slice(0, 3);
      if (!existingSymbols.has(sym)) {
        existingSymbols.add(sym);
        return sym;
      }
    }
  }

  const initial = clean[0] ? clean[0].toUpperCase() : "X";
  for (let n = 1; n < 1296; n++) {
    const sym = `${initial}${n.toString(36).padStart(2, "0").toUpperCase()}`;
    if (!existingSymbols.has(sym)) {
      existingSymbols.add(sym);
      return sym;
    }
  }

  let idx = 1;
  while (true) {
    const sym = idx.toString(36).padStart(3, "0").toUpperCase();
    if (!existingSymbols.has(sym)) {
      existingSymbols.add(sym);
      return sym;
    }
    idx++;
  }
}

/**
 * Procedurally generates the 3D layout for the Skill Wall, adapting seamlessly
 * to 0, 1, 5, 30, and 120 entries without overlaps or NaN transforms.
 */
export function computeSkillWallLayout(categories: SkillCategory[]): SkillWallLayout {
  const totalSkills = categories.reduce((sum, c) => sum + c.skills.length, 0);

  if (totalSkills === 0) {
    return {
      totalSkills: 0,
      wallWidth: 6.0,
      wallHeight: 3.6,
      plinthWidth: 6.6,
      plinthHeight: 0.6,
      tileWidth: 0.68,
      tileHeight: 0.68,
      domains: [],
      headers: [],
      tiles: [],
    };
  }

  // Derive target rows based on count
  const maxRows =
    totalSkills <= 10
      ? Math.min(3, Math.max(1, totalSkills))
      : totalSkills <= 40
      ? 4
      : totalSkills <= 80
      ? 6
      : 8;

  // Adaptive scale to prevent clipping or excessive size at 120 skills
  const scale = totalSkills <= 35 ? 1.0 : Math.max(0.65, Math.sqrt(35 / totalSkills));
  const tileW = 0.68 * scale;
  const tileH = 0.68 * scale;
  const gapX = 0.08 * scale;
  const gapY = 0.08 * scale;
  const headerH = 0.28 * scale;
  const headerGap = 0.10 * scale;
  const domainGap = 0.18 * scale;

  let currentBlockX = 0;
  const domainLayouts: DomainBlockDef[] = [];
  const tileLayouts: SkillTileItem[] = [];
  const headerLayouts: DomainHeaderItem[] = [];

  const existingSymbols = new Set<string>();
  let globalSkillIndex = 0;

  // Grid mapping for texture atlas: 8 columns x 16 rows = 128 tile slots
  const ATLAS_COLS = 8;
  const ATLAS_ROWS = 16;
  const TILE_UV_W = 1.0 / ATLAS_COLS;
  const TILE_UV_H = 1.0 / ATLAS_ROWS;

  categories.forEach((cat, dIdx) => {
    const k = cat.skills.length;
    if (k === 0) return;

    const cols = Math.max(1, Math.ceil(k / maxRows));
    const rows = Math.min(maxRows, k);

    const blockWidth = cols * tileW + (cols - 1) * gapX;

    const startIndex = globalSkillIndex;
    const headerX = currentBlockX + blockWidth / 2;

    // Header UV slot: headers mapped to top row
    const headerSlot = dIdx % ATLAS_COLS;
    const hUvMin = headerSlot * TILE_UV_W;
    const hVMin = 1.0 - TILE_UV_H;

    headerLayouts.push({
      domainId: cat.id,
      domainName: cat.name,
      theme: cat.theme || "default",
      x: headerX,
      y: 0, // Computed below
      width: blockWidth,
      height: headerH,
      startIndex,
      count: k,
      uvRect: [hUvMin, hVMin, TILE_UV_W, TILE_UV_H],
    });

    cat.skills.forEach((skillName, sIdx) => {
      const col = Math.floor(sIdx / maxRows);
      const row = sIdx % maxRows;

      const tx = currentBlockX + col * (tileW + gapX) + tileW / 2;
      const tyFromTop = headerH + headerGap + row * (tileH + gapY) + tileH / 2;

      const sym = generateSkillSymbol(skillName, existingSymbols);

      // Atlas slot for tile: start from row 1 downwards
      const slotIndex = globalSkillIndex;
      const atlasCol = slotIndex % ATLAS_COLS;
      const atlasRow = 1 + Math.floor(slotIndex / ATLAS_COLS);

      const uMin = atlasCol * TILE_UV_W;
      const vMin = 1.0 - (atlasRow + 1) * TILE_UV_H;

      tileLayouts.push({
        index: globalSkillIndex,
        domainId: cat.id,
        domainName: cat.name,
        domainIndex: dIdx,
        skillIndexInDomain: sIdx,
        skillName,
        symbol: sym,
        theme: cat.theme || "default",
        col,
        row,
        x: tx,
        y: tyFromTop, // Converted below
        width: tileW,
        height: tileH,
        uvRect: [uMin, vMin, TILE_UV_W, TILE_UV_H],
      });

      globalSkillIndex++;
    });

    domainLayouts.push({
      category: cat,
      cols,
      rows,
      width: blockWidth,
      startX: currentBlockX,
      endX: currentBlockX + blockWidth,
    });

    currentBlockX += blockWidth + domainGap;
  });

  const totalGridWidth = currentBlockX - (categories.length > 0 ? domainGap : 0);
  const maxContentHeight =
    tileLayouts.length > 0 ? Math.max(...tileLayouts.map((t) => t.y + tileH / 2)) + 0.1 : 2.5;

  // Center all X coordinates symmetrically around origin
  const offsetX = -totalGridWidth / 2;
  tileLayouts.forEach((t) => (t.x += offsetX));
  headerLayouts.forEach((h) => (h.x += offsetX));
  domainLayouts.forEach((d) => {
    d.startX += offsetX;
    d.endX += offsetX;
  });

  // Align Y relative to plinth
  const plinthH = 0.6;
  const paddingY = 0.35;
  const wallH = maxContentHeight + paddingY * 2;
  const wallW = Math.max(totalGridWidth + 0.8, 3.2);

  const topY = plinthH + wallH - paddingY;
  headerLayouts.forEach((h) => {
    h.y = topY - headerH / 2;
  });
  tileLayouts.forEach((t) => {
    t.y = topY - t.y; // Invert from top down to Three.js Y
  });

  return {
    totalSkills,
    wallWidth: wallW,
    wallHeight: wallH,
    plinthWidth: wallW + 0.5,
    plinthHeight: plinthH,
    tileWidth: tileW,
    tileHeight: tileH,
    domains: domainLayouts,
    headers: headerLayouts,
    tiles: tileLayouts,
  };
}

/**
 * Bakes all periodic-table tiles and domain headers into ONE single 2048x2048 CanvasTexture.
 * Guarantees zero DOM/floating text and enables the wall to render in <= 3 draw calls.
 */
export function generateSkillWallAtlas(
  layout: SkillWallLayout
): { texture: THREE.CanvasTexture; canvas: HTMLCanvasElement } {
  if (typeof document === "undefined") {
    const tex = new THREE.CanvasTexture(new Image() as unknown as HTMLCanvasElement);
    return { texture: tex, canvas: null as unknown as HTMLCanvasElement };
  }

  const canvas = document.createElement("canvas");
  canvas.width = 2048;
  canvas.height = 2048;
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    const tex = new THREE.CanvasTexture(canvas);
    return { texture: tex, canvas };
  }

  // Dark slate background
  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, 2048, 2048);

  const ATLAS_COLS = 8;
  const ATLAS_ROWS = 16;
  const CELL_W = 2048 / ATLAS_COLS; // 256px
  const CELL_H = 2048 / ATLAS_ROWS; // 128px

  // 1. Bake Domain Headers (Row 0)
  layout.headers.forEach((header, idx) => {
    const palette = SKILL_WALL_PALETTE[header.theme] || SKILL_WALL_PALETTE.default;
    const col = idx % ATLAS_COLS;
    const px = col * CELL_W;
    const py = 0;

    // Header Background Pill
    ctx.save();
    ctx.fillStyle = palette.headerBg;
    ctx.beginPath();
    ctx.roundRect(px + 6, py + 6, CELL_W - 12, CELL_H - 12, 12);
    ctx.fill();

    // Border
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 4;
    ctx.stroke();

    // Domain Title Text
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(header.domainName.toUpperCase(), px + CELL_W / 2, py + CELL_H / 2 - 8, CELL_W - 24);

    // Skill count tag
    ctx.fillStyle = palette.color;
    ctx.font = "bold 15px monospace";
    ctx.fillText(`${header.count} SKILLS`, px + CELL_W / 2, py + CELL_H / 2 + 18);

    ctx.restore();
  });

  // 2. Bake Skill Tiles (Rows 1..15)
  layout.tiles.forEach((tile) => {
    const palette = SKILL_WALL_PALETTE[tile.theme] || SKILL_WALL_PALETTE.default;
    const slotIndex = tile.index;
    const col = slotIndex % ATLAS_COLS;
    const row = 1 + Math.floor(slotIndex / ATLAS_COLS);

    const px = col * CELL_W;
    const py = row * CELL_H;

    ctx.save();

    // Tile Body Background
    ctx.fillStyle = palette.bg;
    ctx.beginPath();
    ctx.roundRect(px + 6, py + 6, CELL_W - 12, CELL_H - 12, 10);
    ctx.fill();

    // Border
    ctx.strokeStyle = palette.border;
    ctx.lineWidth = 3;
    ctx.stroke();

    // Atomic Index Number in corner
    ctx.fillStyle = palette.color;
    ctx.font = "bold 16px monospace";
    ctx.textAlign = "left";
    ctx.textBaseline = "top";
    ctx.fillText(`${tile.index + 1}`.padStart(2, "0"), px + 14, py + 12);

    // Periodic Table Big Symbol
    ctx.fillStyle = "#ffffff";
    const symLen = tile.symbol.length;
    ctx.font = `bold ${symLen <= 2 ? 46 : 38}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(tile.symbol, px + CELL_W / 2, py + CELL_H * 0.44);

    // Full Skill Name
    ctx.fillStyle = palette.text;
    const nameLen = tile.skillName.length;
    ctx.font = `bold ${nameLen > 22 ? 14 : nameLen > 14 ? 16 : 18}px sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "bottom";
    ctx.fillText(tile.skillName, px + CELL_W / 2, py + CELL_H - 12, CELL_W - 20);

    ctx.restore();
  });

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;

  return { texture, canvas };
}
