import * as THREE from "three";
import { FishLookDescriptor } from "@/lib/types";

// =========================================================================
// PARAMETRIC LOW-POLY FISH GEOMETRY GENERATOR
// Merges lofted body, eyes, mouth, double-sided fins, barbels, and feelers
// into a single optimized BufferGeometry with rich vertex colors.
// No textures, no alpha sorting, 100% data-driven and visually distinct at 1.5m.
// =========================================================================

interface VertexData {
  positions: number[];
  normals: number[];
  colors: number[];
  indices: number[];
}

function parseColorString(str?: string): { rgb: [number, number, number]; alpha: number } {
  if (!str) return { rgb: [1, 1, 1], alpha: 1 };
  if (str.startsWith("rgba")) {
    const m = str.match(/rgba\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([\d.]+)\s*)?\)/);
    if (m) {
      return {
        rgb: [Number(m[1]) / 255, Number(m[2]) / 255, Number(m[3]) / 255],
        alpha: m[4] !== undefined ? parseFloat(m[4]) : 1,
      };
    }
  }
  const c = new THREE.Color(str);
  return { rgb: [c.r, c.g, c.b], alpha: 1 };
}

function hexToRgb(hex: string): [number, number, number] {
  return parseColorString(hex).rgb;
}

function lerpRgb(
  c1: [number, number, number],
  c2: [number, number, number],
  t: number
): [number, number, number] {
  const clamped = Math.max(0, Math.min(1, t));
  return [
    c1[0] + (c2[0] - c1[0]) * clamped,
    c1[1] + (c2[1] - c1[1]) * clamped,
    c1[2] + (c2[2] - c1[2]) * clamped,
  ];
}

export function createFishSpeciesGeometry(
  desc: FishLookDescriptor,
  speciesId = "",
  meshScale = 0.22
): THREE.BufferGeometry {
  const specId = desc.id || speciesId;
  const data: VertexData = {
    positions: [],
    normals: [],
    colors: [],
    indices: [],
  };

  const baseCol = hexToRgb(desc.colors.base);
  const bellyCol = hexToRgb(desc.colors.belly);
  const secCol = hexToRgb(desc.colors.secondary);

  const finParsed = parseColorString(desc.colors.finColor || desc.colors.base);
  const finAlpha = desc.colors.finOpacity ?? finParsed.alpha;
  const waterAmbient: [number, number, number] = [0.01, 0.52, 0.78];
  const finCol = lerpRgb(waterAmbient, finParsed.rgb, Math.max(0.35, finAlpha));

  const L = desc.bodyRatios.length * meshScale;
  const H = desc.bodyRatios.height * meshScale;
  const W = desc.bodyRatios.width * meshScale;

  // -------------------------------------------------------------------------
  // 1. LOFTED BODY GENERATION (9 Stations along Z from snout to caudal base)
  // -------------------------------------------------------------------------
  const numStations = 9;
  const radialSegments = 8;
  const stationStartIndex: number[] = [];

  for (let s = 0; s < numStations; s++) {
    const u = s / (numStations - 1); // 0 at snout, 1 at caudal peduncle
    const z = -u * L;

    // Station height profile factor (snout 0 -> peak at 0.35 -> peduncle 0.2)
    let profileH = 0;
    let profileW = 0;

    if (u === 0) {
      profileH = 0.05;
      profileW = 0.05;
    } else if (u < 0.35) {
      const t = u / 0.35;
      profileH = Math.sin((t * Math.PI) / 2);
      profileW = Math.sin((t * Math.PI) / 2);
    } else {
      const t = (u - 0.35) / 0.65;
      profileH = 1.0 - t * 0.76;
      profileW = 1.0 - t * 0.78;
    }

    const curH = H * profileH;
    const curW = W * profileW;

    // Centerline Y offset (arch vs belly drop)
    let centerY = 0;
    if (desc.mouthType === "upturned") {
      // Flat dorsal topline for Arowana, belly dips down
      centerY = -curH * (1.0 - desc.bodyRatios.backArch) * 0.5;
    } else if (desc.bodyRatios.bellyDrop < 0.25) {
      // Flat belly for bottom dwellers (Corydoras, Pleco)
      centerY = curH * 0.35;
    } else {
      centerY = curH * (desc.bodyRatios.backArch - desc.bodyRatios.bellyDrop) * 0.25;
    }

    stationStartIndex.push(data.positions.length / 3);

    for (let r = 0; r < radialSegments; r++) {
      const theta = (r / radialSegments) * Math.PI * 2;
      const cosT = Math.cos(theta);
      let sinT = Math.sin(theta);

      // Flatten belly for bottom dwellers
      if (desc.bodyRatios.bellyDrop < 0.25 && sinT < -0.1) {
        sinT = -0.15 + sinT * 0.2;
      }

      const x = cosT * (curW * 0.5);
      const y = centerY + sinT * (curH * 0.5);

      // Vertex Coloring according to anatomy & pattern
      let rgb: [number, number, number] = [...baseCol];

      // Vertical belly gradient: lower half blends to belly color
      const yNorm = (sinT + 1) * 0.5; // 0 at bottom, 1 at top
      if (yNorm < 0.45) {
        rgb = lerpRgb(bellyCol, rgb, yNorm / 0.45);
      }

      // Pattern Evaluation
      const normZ = u;
      if (desc.pattern === "stripe") {
        // Horizontal stripes (Zebra Danio, Neon/Cardinal Tetra, Dwarf Gourami)
        if (specId === "zebra-danio" || desc.patternParam === 5) {
          const stripeIdx = Math.floor(yNorm * 6);
          if (stripeIdx % 2 === 1) rgb = [...secCol];
        } else if (specId === "neon-tetra" || specId === "cardinal-tetra") {
          if (yNorm > 0.48 && yNorm < 0.72) {
            rgb = [...baseCol]; // Upper electric cyan/blue stripe
          } else if (yNorm <= 0.48 && (normZ > 0.35 || specId === "cardinal-tetra")) {
            rgb = [...secCol]; // Lower scarlet/crimson flank
          }
        } else {
          const sPhase = Math.sin(yNorm * Math.PI * (desc.patternParam || 4) + normZ * 3.0);
          if (sPhase > 0.1) rgb = [...secCol];
        }
      } else if (desc.pattern === "band") {
        // Vertical tiger/angel/loach bars
        const numBars = desc.patternParam || 4;
        const barPhase = Math.sin(normZ * Math.PI * numBars);
        if (barPhase > 0.25 && normZ > 0.15 && normZ < 0.9) {
          rgb = [...secCol];
        }
      } else if (desc.pattern === "pearl-dots") {
        // Shimmering pearl mosaic dots (Pearl Gourami, Celestial Pearl Danio)
        const dotHash = Math.sin(x * 120.0 + y * 90.0 + z * 80.0);
        if (dotHash > 0.38) {
          rgb = [...secCol]; // Pearl white spangle
        }
        // Orange throat for Pearl Gourami
        if (desc.colors.accent && normZ < 0.35 && yNorm < 0.4) {
          rgb = hexToRgb(desc.colors.accent);
        }
      } else if (desc.pattern === "scales") {
        // Large scale margins (Arowana, Bronze Corydoras)
        const scaleHash = Math.abs(Math.sin(normZ * 28.0 + yNorm * 18.0));
        if (scaleHash > 0.7) {
          rgb = lerpRgb(rgb, secCol, 0.65);
        }
      } else if (desc.pattern === "gradient") {
        // Bi-color split (Boesemani Rainbowfish: blue front, amber rear)
        const splitT = Math.max(0, Math.min(1, (normZ - 0.38) / 0.24));
        rgb = lerpRgb(baseCol, secCol, splitT);
        if (yNorm < 0.3) rgb = lerpRgb(bellyCol, rgb, yNorm / 0.3);
      } else if (desc.pattern === "blotch") {
        // Distinctive markings: Harlequin pork-chop, Ram lateral blotch, Panda mask
        if (specId === "harlequin-rasbora") {
          if (normZ > 0.42 && normZ < 0.88 && yNorm < 0.75) {
            rgb = [...secCol]; // Jet black pork-chop triangle
          }
        } else if (specId === "panda-corydoras") {
          if (normZ > 0.82) {
            rgb = [...secCol]; // Caudal peduncle spot
          } else if (normZ < 0.28 && Math.abs(cosT) > 0.4) {
            rgb = [...secCol]; // Eye mask patch
          }
        } else if (specId === "german-blue-ram") {
          if (normZ > 0.35 && normZ < 0.55 && Math.abs(cosT) > 0.5) {
            rgb = [...secCol]; // Black flank blotch
          }
        } else if (specId === "rummy-nose-tetra") {
          if (normZ < 0.25) {
            rgb = [...secCol]; // Brilliant red snout & face
          }
        }
      }

      data.positions.push(x, y, z);
      data.normals.push(cosT, sinT, 0);
      data.colors.push(rgb[0], rgb[1], rgb[2]);
    }
  }

  // Connect station rings with quads (2 triangles per quad)
  for (let s = 0; s < numStations - 1; s++) {
    const r0 = stationStartIndex[s];
    const r1 = stationStartIndex[s + 1];
    for (let i = 0; i < radialSegments; i++) {
      const nextI = (i + 1) % radialSegments;
      data.indices.push(r0 + i, r1 + i, r1 + nextI);
      data.indices.push(r0 + i, r1 + nextI, r0 + nextI);
    }
  }

  // Snout cap (station 0)
  const snoutCenterIdx = data.positions.length / 3;
  data.positions.push(0, 0, 0);
  data.normals.push(0, 0, 1);
  data.colors.push(baseCol[0], baseCol[1], baseCol[2]);
  for (let i = 0; i < radialSegments; i++) {
    const nextI = (i + 1) % radialSegments;
    data.indices.push(snoutCenterIdx, stationStartIndex[0] + nextI, stationStartIndex[0] + i);
  }

  // Tail cap (station numStations - 1)
  const tailCenterIdx = data.positions.length / 3;
  data.positions.push(0, 0, -L);
  data.normals.push(0, 0, -1);
  data.colors.push(baseCol[0], baseCol[1], baseCol[2]);
  const lastRing = stationStartIndex[numStations - 1];
  for (let i = 0; i < radialSegments; i++) {
    const nextI = (i + 1) % radialSegments;
    data.indices.push(tailCenterIdx, lastRing + i, lastRing + nextI);
  }

  // -------------------------------------------------------------------------
  // 2. EYES (Bilateral colored spheres/discs at head station)
  // -------------------------------------------------------------------------
  const eyeZ = -0.18 * L;
  const eyeX = (W * 0.42) * 0.85;
  const eyeY = H * 0.12;
  const eyeR = desc.eyeSize * meshScale * 1.8;
  const eyeIrisCol = hexToRgb(desc.eyeColor || "#ffffff");

  [-1, 1].forEach((side) => {
    const eCenter = data.positions.length / 3;
    const ex = side * (eyeX + eyeR * 0.5);
    data.positions.push(ex, eyeY, eyeZ);
    data.normals.push(side, 0, 0);
    data.colors.push(0.05, 0.05, 0.05); // Black pupil

    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2;
      data.positions.push(
        side * eyeX,
        eyeY + Math.sin(a) * eyeR,
        eyeZ + Math.cos(a) * eyeR
      );
      data.normals.push(side * 0.8, Math.sin(a) * 0.4, Math.cos(a) * 0.4);
      data.colors.push(eyeIrisCol[0], eyeIrisCol[1], eyeIrisCol[2]);
    }

    for (let k = 0; k < 6; k++) {
      const nextK = (k + 1) % 6;
      if (side > 0) {
        data.indices.push(eCenter, eCenter + 1 + k, eCenter + 1 + nextK);
      } else {
        data.indices.push(eCenter, eCenter + 1 + nextK, eCenter + 1 + k);
      }
    }
  });

  // -------------------------------------------------------------------------
  // 3. BARBELS & FEELERS
  // -------------------------------------------------------------------------
  if (desc.hasBarbels) {
    const barbelLen = (desc.barbelLength || 0.06) * meshScale * 2.5;
    const barbelCol = lerpRgb(baseCol, bellyCol, 0.5);

    if (desc.mouthType === "upturned") {
      // Silver Arowana: Chin barbels pointing forward & upward from lower jaw!
      [-1, 1].forEach((side) => {
        const bIdx = data.positions.length / 3;
        data.positions.push(side * 0.015 * meshScale, -0.01 * meshScale, 0.005 * meshScale);
        data.positions.push(side * 0.02 * meshScale, 0.025 * meshScale, barbelLen);
        data.positions.push(side * 0.018 * meshScale, -0.012 * meshScale, 0.002 * meshScale);

        data.normals.push(side, 0.5, 0.5);
        data.normals.push(side, 0.5, 0.5);
        data.normals.push(side, 0.5, 0.5);

        data.colors.push(...barbelCol, ...barbelCol, ...barbelCol);
        data.indices.push(bIdx, bIdx + 1, bIdx + 2);
        data.indices.push(bIdx, bIdx + 2, bIdx + 1); // Double-sided
      });
    } else {
      // Corydoras / Pleco / Loach: Rictus / rostral barbels pointing downward
      const count = desc.barbelCount || 2;
      for (let b = 0; b < count; b++) {
        const side = b % 2 === 0 ? 1 : -1;
        const bOffset = Math.floor(b / 2) * 0.01 * meshScale;
        const bIdx = data.positions.length / 3;

        data.positions.push(side * 0.02 * meshScale, -curH_for_mouth() * 0.2, -0.02 * meshScale - bOffset);
        data.positions.push(side * 0.035 * meshScale, -barbelLen, -0.01 * meshScale - bOffset);
        data.positions.push(side * 0.018 * meshScale, -curH_for_mouth() * 0.2, -0.025 * meshScale - bOffset);

        data.normals.push(side, -1, 0);
        data.normals.push(side, -1, 0);
        data.normals.push(side, -1, 0);

        data.colors.push(...barbelCol, ...barbelCol, ...barbelCol);
        data.indices.push(bIdx, bIdx + 1, bIdx + 2);
        data.indices.push(bIdx, bIdx + 2, bIdx + 1);
      }
    }
  }

  function curH_for_mouth(): number {
    return H * 0.5;
  }

  // -------------------------------------------------------------------------
  // 4. FINS AS THIN DOUBLE-SIDED PLANAR MESHES
  // -------------------------------------------------------------------------
  function addDoubleSidedFin(
    vertices: [number, number, number][],
    normals: [number, number, number][],
    colors: [number, number, number][],
    indices: [number, number, number][]
  ) {
    const baseIdx = data.positions.length / 3;
    for (let i = 0; i < vertices.length; i++) {
      data.positions.push(...vertices[i]);
      data.normals.push(...normals[i]);
      data.colors.push(...colors[i]);
    }
    for (let i = 0; i < indices.length; i++) {
      const [i0, i1, i2] = indices[i];
      // Front face
      data.indices.push(baseIdx + i0, baseIdx + i1, baseIdx + i2);
      // Back face (reversed winding)
      data.indices.push(baseIdx + i0, baseIdx + i2, baseIdx + i1);
    }
  }

  // A. DORSAL FIN (Along top ridge)
  const dDef = desc.fins.dorsal;
  if (dDef) {
    const dZStart = dDef.positionZ * L;
    const dLen = (dDef.length || dDef.size) * L * 0.85;
    const dH = (dDef.height || dDef.size) * H * 1.5;
    const dZEnd = dZStart - dLen;

    const vDorsal: [number, number, number][] = [
      [0, H * 0.45, dZStart],
      [0, H * 0.45 + dH, dZStart - dLen * 0.35],
      [0, H * 0.45 + dH * 0.85, dZEnd + dLen * 0.2],
      [0, H * 0.35, dZEnd],
    ];

    const cDorsal = [finCol, finCol, finCol, finCol];
    if (specId === "tiger-barb") {
      cDorsal[1] = [0.95, 0.15, 0.1]; // Scarlet dorsal tip
    } else if (specId === "german-blue-ram") {
      cDorsal[1] = [0.05, 0.05, 0.05]; // Black elongated anterior rays
    }

    addDoubleSidedFin(
      vDorsal,
      [[0, 1, 0], [0, 1, 0], [0, 1, 0], [0, 1, 0]],
      cDorsal,
      [[0, 1, 2], [0, 2, 3]]
    );
  }

  // B. ANAL FIN (Along bottom keel)
  const aDef = desc.fins.anal;
  if (aDef) {
    const aZStart = aDef.positionZ * L;
    const aLen = (aDef.length || aDef.size) * L * 0.85;
    const aH = (aDef.height || aDef.size) * H * 1.3;
    const aZEnd = aZStart - aLen;

    const vAnal: [number, number, number][] = [
      [0, -H * 0.42, aZStart],
      [0, -H * 0.42 - aH * 0.9, aZStart - aLen * 0.3],
      [0, -H * 0.42 - aH, aZEnd + aLen * 0.25],
      [0, -H * 0.30, aZEnd],
    ];

    addDoubleSidedFin(
      vAnal,
      [[0, -1, 0], [0, -1, 0], [0, -1, 0], [0, -1, 0]],
      [finCol, finCol, finCol, finCol],
      [[0, 1, 2], [0, 2, 3]]
    );
  }

  // C. CAUDAL FIN (Tail at z = -L)
  const cDef = desc.fins.caudal;
  if (cDef) {
    const cSize = cDef.size * L * 0.9;
    const cSpread = H * 0.95;
    const cTailBase = -L;

    if (cDef.shape === "forked") {
      // Forked tail with upper and lower lobes and deep notch
      const vCaudal: [number, number, number][] = [
        [0, 0, cTailBase],
        [0, cSpread * 0.95, cTailBase - cSize], // Upper lobe tip
        [0, 0, cTailBase - cSize * 0.45],       // Fork notch
        [0, -cSpread * 0.95, cTailBase - cSize],// Lower lobe tip
      ];

      const cCaudal = [finCol, finCol, finCol, finCol];
      if (specId === "rummy-nose-tetra") {
        // Horizontal black/white checkerboard stripes!
        cCaudal[1] = [0.05, 0.05, 0.05];
        cCaudal[2] = [0.95, 0.95, 0.95];
        cCaudal[3] = [0.05, 0.05, 0.05];
      }

      addDoubleSidedFin(
        vCaudal,
        [[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]],
        cCaudal,
        [[0, 1, 2], [0, 2, 3]]
      );
    } else {
      // Rounded or fan tail (Arowana, Pearl Gourami, Discus, Pleco, Loach)
      const vCaudal: [number, number, number][] = [
        [0, 0, cTailBase],
        [0, cSpread * 0.75, cTailBase - cSize * 0.65],
        [0, cSpread * 0.85, cTailBase - cSize * 0.95],
        [0, 0, cTailBase - cSize],
        [0, -cSpread * 0.85, cTailBase - cSize * 0.95],
        [0, -cSpread * 0.75, cTailBase - cSize * 0.65],
      ];

      addDoubleSidedFin(
        vCaudal,
        [[0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1], [0, 0, -1]],
        [finCol, finCol, finCol, finCol, finCol, finCol],
        [[0, 1, 2], [0, 2, 3], [0, 3, 4], [0, 4, 5]]
      );
    }
  }

  // D. PELVIC FEELERS (Pearl Gourami, Dwarf Gourami, Angelfish)
  if (desc.hasPelvicFeelers) {
    const fLen = (desc.pelvicFeelerLength || 0.8) * L;
    const feelerCol = hexToRgb(desc.colors.accent || desc.colors.base);

    [-1, 1].forEach((side) => {
      const vFeeler: [number, number, number][] = [
        [side * W * 0.25, -H * 0.45, -0.32 * L],
        [side * W * 0.28, -H * 0.45 - fLen * 0.5, -0.32 * L - fLen * 0.45],
        [side * W * 0.20, -H * 0.45 - fLen, -0.32 * L - fLen * 0.85],
        [side * W * 0.22, -H * 0.45, -0.33 * L],
      ];

      addDoubleSidedFin(
        vFeeler,
        [[side, -1, 0], [side, -1, 0], [side, -1, 0], [side, -1, 0]],
        [feelerCol, feelerCol, feelerCol, feelerCol],
        [[0, 1, 2], [0, 2, 3]]
      );
    });
  }

  // E. PECTORAL FINS (Bilateral swimming paddles)
  [-1, 1].forEach((side) => {
    const pZ = -0.24 * L;
    const pLen = W * 1.6;
    const vPectoral: [number, number, number][] = [
      [side * W * 0.48, -H * 0.05, pZ],
      [side * (W * 0.48 + pLen), -H * 0.15, pZ - pLen * 0.6],
      [side * (W * 0.48 + pLen * 0.8), -H * 0.28, pZ - pLen * 0.9],
      [side * W * 0.46, -H * 0.22, pZ - pLen * 0.3],
    ];

    addDoubleSidedFin(
      vPectoral,
      [[side, 0, 0], [side, 0, 0], [side, 0, 0], [side, 0, 0]],
      [finCol, finCol, finCol, finCol],
      [[0, 1, 2], [0, 2, 3]]
    );
  });

  // Construct Final BufferGeometry
  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(data.positions, 3));
  geom.setAttribute("normal", new THREE.Float32BufferAttribute(data.normals, 3));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(data.colors, 3));
  geom.setIndex(data.indices);

  geom.computeVertexNormals();
  geom.computeBoundingBox();
  geom.computeBoundingSphere();

  return geom;
}
