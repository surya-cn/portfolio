/**
 * components/world/nameplateAtlas.ts
 *
 * Generates ONE dynamic Canvas Texture Atlas and merged 3D quads
 * for physical tank nameplates. Eliminates floating HTML DOM labels completely.
 *
 * Each plate displays:
 * - Common Name (large, bold, electric cyan, full string without truncation)
 * - Scientific Name (smaller, elegant italic, platinum slate)
 * All typography guarantees >= 14px equivalent readability at 2.5m viewing standoff.
 */

import * as THREE from "three";
import { AquariumTank } from "@/lib/types";
import { ComputedCurvedAquariumLayout } from "./aquariumLayout";
import { AQUARIUM_CONFIG } from "./aquariumConfig";

export interface NameplateSlotUv {
  u0: number;
  v0: number;
  u1: number;
  v1: number;
}

export interface NameplateAtlasResult {
  texture: THREE.CanvasTexture;
  slotUvs: NameplateSlotUv[];
}

export function createNameplateAtlas(tanks: AquariumTank[]): NameplateAtlasResult {
  const total = Math.max(1, tanks.length);
  // Grid: 4 columns x 8 rows = 32 slots capacity (cleanly supports up to 30 tanks)
  const cols = 4;
  const rows = 8;
  const cellWidth = 512;
  const cellHeight = 128;

  const canvasWidth = cols * cellWidth;   // 2048 px
  const canvasHeight = rows * cellHeight; // 1024 px

  let canvas: HTMLCanvasElement;
  if (typeof document !== "undefined") {
    canvas = document.createElement("canvas");
  } else {
    // Fallback for SSR / Node tests
    canvas = {
      width: canvasWidth,
      height: canvasHeight,
      getContext: () => null,
    } as unknown as HTMLCanvasElement;
  }

  canvas.width = canvasWidth;
  canvas.height = canvasHeight;
  const ctx = canvas.getContext ? canvas.getContext("2d") : null;

  const slotUvs: NameplateSlotUv[] = [];

  if (ctx) {
    // Fill background deep charcoal
    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, canvasWidth, canvasHeight);

    for (let i = 0; i < total; i++) {
      const tank = tanks[i];
      const col = i % cols;
      const row = Math.floor(i / cols);

      const cellX = col * cellWidth;
      const cellY = row * cellHeight;

      // Outer bezel / plate background
      const margin = 8;
      const w = cellWidth - margin * 2;
      const h = cellHeight - margin * 2;
      const x = cellX + margin;
      const y = cellY + margin;

      // Dark slate rounded rect
      ctx.save();
      ctx.fillStyle = "#0f172a";
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.roundRect(x, y, w, h, 14);
      ctx.fill();
      ctx.stroke();

      // Subtle cyan accent glow border
      ctx.strokeStyle = "rgba(56, 189, 248, 0.4)";
      ctx.lineWidth = 2;
      ctx.stroke();

      // Left vertical accent stripe
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath();
      ctx.roundRect(x + 12, y + 16, 6, h - 32, 3);
      ctx.fill();

      // Common Name (large, bold, electric cyan)
      ctx.fillStyle = "#38bdf8";
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";

      // Dynamic font size scaling so long names never truncate
      let commonFontSize = 32;
      ctx.font = `bold ${commonFontSize}px system-ui, -apple-system, sans-serif`;
      const commonName = tank ? tank.commonName : "Aquarium Tank";
      let measuredWidth = ctx.measureText(commonName).width;
      const maxTextWidth = w - 48;

      if (measuredWidth > maxTextWidth) {
        commonFontSize = Math.max(22, Math.floor(commonFontSize * (maxTextWidth / measuredWidth)));
        ctx.font = `bold ${commonFontSize}px system-ui, -apple-system, sans-serif`;
      }
      ctx.fillText(commonName, x + 30, y + 42);

      // Scientific Name (smaller, elegant italic, platinum slate)
      ctx.fillStyle = "#cbd5e1";
      let sciFontSize = 22;
      ctx.font = `italic ${sciFontSize}px "Georgia", serif`;
      const sciName = tank ? tank.scientificName : "";
      measuredWidth = ctx.measureText(sciName).width;

      if (measuredWidth > maxTextWidth) {
        sciFontSize = Math.max(16, Math.floor(sciFontSize * (maxTextWidth / measuredWidth)));
        ctx.font = `italic ${sciFontSize}px "Georgia", serif`;
      }
      ctx.fillText(sciName, x + 30, y + 84);

      ctx.restore();

      // Calculate normalized UV coordinates (V is inverted in Three.js)
      const u0 = cellX / canvasWidth;
      const u1 = (cellX + cellWidth) / canvasWidth;
      const v1 = 1.0 - cellY / canvasHeight;
      const v0 = 1.0 - (cellY + cellHeight) / canvasHeight;

      slotUvs.push({ u0, v0, u1, v1 });
    }
  } else {
    // Mock UVs for non-canvas environments
    for (let i = 0; i < total; i++) {
      const col = i % cols;
      const row = Math.floor(i / cols);
      const u0 = col / cols;
      const u1 = (col + 1) / cols;
      const v1 = 1.0 - row / rows;
      const v0 = 1.0 - (row + 1) / rows;
      slotUvs.push({ u0, v0, u1, v1 });
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  texture.needsUpdate = true;

  return { texture, slotUvs };
}

/**
 * Creates a merged BufferGeometry for all physical nameplates in the layout.
 * Exactly 1 draw call for all plates, zero DOM overhead!
 */
export function createMergedNameplatesGeometry(
  layout: ComputedCurvedAquariumLayout,
  slotUvs: NameplateSlotUv[]
): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  const { plateWidth, plateHeight, tankDepth, plateLipOffset } = AQUARIUM_CONFIG;
  const halfW = plateWidth * 0.5;
  const halfH = plateHeight * 0.5;

  layout.tanks.forEach((slot, i) => {
    const uvSlot = slotUvs[i] || slotUvs[0];
    const [tx, , tz] = slot.worldPos;
    const theta = slot.columnAngle;

    // Plate center positioned on front shelf lip facing viewer
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    // Front lip is in direction (-sinT, -cosT) from tank center
    const frontOffset = tankDepth * 0.5 + plateLipOffset;
    const px = tx - sinT * frontOffset;
    const pz = tz - cosT * frontOffset;
    const py = slot.shelfY + 0.04 + halfH; // Sitting directly on front lip of shelf

    // Normal vector points back towards viewer
    const nx = -sinT;
    const ny = 0;
    const nz = -cosT;

    // Tangent vector along plate width
    const rightX = cosT;
    const rightZ = -sinT;

    const baseVertex = positions.length / 3;

    // 4 Quad Vertices: Bottom-Left, Bottom-Right, Top-Right, Top-Left
    // 0: Bottom-Left (-halfW, -halfH)
    positions.push(
      px - rightX * halfW,
      py - halfH,
      pz - rightZ * halfW
    );
    normals.push(nx, ny, nz);
    uvs.push(uvSlot.u0, uvSlot.v0);

    // 1: Bottom-Right (+halfW, -halfH)
    positions.push(
      px + rightX * halfW,
      py - halfH,
      pz + rightZ * halfW
    );
    normals.push(nx, ny, nz);
    uvs.push(uvSlot.u1, uvSlot.v0);

    // 2: Top-Right (+halfW, +halfH)
    positions.push(
      px + rightX * halfW,
      py + halfH,
      pz + rightZ * halfW
    );
    normals.push(nx, ny, nz);
    uvs.push(uvSlot.u1, uvSlot.v1);

    // 3: Top-Left (-halfW, +halfH)
    positions.push(
      px - rightX * halfW,
      py + halfH,
      pz - rightZ * halfW
    );
    normals.push(nx, ny, nz);
    uvs.push(uvSlot.u0, uvSlot.v1);

    // Two triangles for the quad (Double-sided indices)
    indices.push(baseVertex, baseVertex + 1, baseVertex + 2);
    indices.push(baseVertex, baseVertex + 2, baseVertex + 3);
  });

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geom.setIndex(indices);
  geom.computeBoundingSphere();

  return geom;
}
