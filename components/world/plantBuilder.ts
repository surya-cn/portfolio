import * as THREE from "three";
import { AquariumPlantType } from "@/lib/types";

// =========================================================================
// REAL LOW-POLY AQUARIUM PLANTS & HARDSCAPE GENERATOR
// Zero alpha cards: solid double-sided leaf geometry with vertex colors.
// Fluid underwater sway via vertex shader.
// =========================================================================

function hexToRgb(hex: string): [number, number, number] {
  const c = new THREE.Color(hex);
  return [c.r, c.g, c.b];
}

/**
 * 1. Vallisneria spiralis (Ribbon Grass)
 * Cluster of 4-5 tall, slender ribbon blades curving gently towards the surface.
 */
export function createVallisneriaGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const colBase = hexToRgb("#15803d");
  const colTip = hexToRgb("#4ade80");

  const numBlades = 5;
  for (let b = 0; b < numBlades; b++) {
    const angle = (b / numBlades) * Math.PI * 2 + (b * 0.4);
    const radDist = 0.015 + (b % 2) * 0.01;
    const rootX = Math.cos(angle) * radDist;
    const rootZ = Math.sin(angle) * radDist;

    const bladeH = 0.38 + ((b * 7) % 5) * 0.035; // 0.38m to 0.52m
    const bladeW = 0.022;
    const segments = 6;
    const curveDirX = Math.cos(angle + 0.3) * 0.06;
    const curveDirZ = Math.sin(angle + 0.3) * 0.06;

    const baseVIdx = positions.length / 3;

    for (let s = 0; s <= segments; s++) {
      const t = s / segments;
      const y = t * bladeH;
      // Gentle natural bow
      const curve = Math.sin(t * Math.PI * 0.75);
      const cx = rootX + curveDirX * curve;
      const cz = rootZ + curveDirZ * curve;
      const w = bladeW * (1.0 - t * 0.45);

      const rgb = [
        colBase[0] + (colTip[0] - colBase[0]) * t,
        colBase[1] + (colTip[1] - colBase[1]) * t,
        colBase[2] + (colTip[2] - colBase[2]) * t,
      ];

      // Tangent normal perpendicular to curve
      const nx = -Math.sin(angle);
      const nz = Math.cos(angle);

      // Left vertex
      positions.push(cx - nx * w * 0.5, y, cz - nz * w * 0.5);
      normals.push(0, 0, 1);
      colors.push(...rgb);

      // Right vertex
      positions.push(cx + nx * w * 0.5, y, cz + nz * w * 0.5);
      normals.push(0, 0, 1);
      colors.push(...rgb);
    }

    for (let s = 0; s < segments; s++) {
      const i0 = baseVIdx + s * 2;
      const i1 = baseVIdx + s * 2 + 1;
      const i2 = baseVIdx + (s + 1) * 2;
      const i3 = baseVIdx + (s + 1) * 2 + 1;

      // Front face
      indices.push(i0, i1, i2);
      indices.push(i1, i3, i2);
      // Back face (Double sided solid mesh)
      indices.push(i0, i2, i1);
      indices.push(i1, i2, i3);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

/**
 * 2. Amazon Sword (Echinodorus grisebachii)
 * Rosette of 7 broad lanceolate leaves arching outward from center.
 */
export function createAmazonSwordGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const colBase = hexToRgb("#14532d");
  const colMid = hexToRgb("#16a34a");
  const colTip = hexToRgb("#22c55e");

  const numLeaves = 7;
  for (let l = 0; l < numLeaves; l++) {
    const angle = (l / numLeaves) * Math.PI * 2;
    const leafH = 0.28 + (l % 3) * 0.04;
    const maxW = 0.042;
    const segments = 5;

    const baseVIdx = positions.length / 3;
    const archDist = 0.08 + (l % 2) * 0.03;

    for (let s = 0; s <= segments; s++) {
      const t = s / segments;
      // Arching curve: rises and bends outwards
      const y = Math.sin((t * Math.PI) / 2) * leafH;
      const r = Math.pow(t, 1.4) * archDist;
      const cx = Math.cos(angle) * r;
      const cz = Math.sin(angle) * r;

      // Lanceolate width: narrow base, wide middle (t=0.4), sharp tip (t=1.0)
      const widthFactor = Math.sin(t * Math.PI);
      const w = maxW * widthFactor;

      const rgb = t < 0.5
        ? [
            colBase[0] + (colMid[0] - colBase[0]) * (t * 2),
            colBase[1] + (colMid[1] - colBase[1]) * (t * 2),
            colBase[2] + (colMid[2] - colBase[2]) * (t * 2),
          ]
        : [
            colMid[0] + (colTip[0] - colMid[0]) * ((t - 0.5) * 2),
            colMid[1] + (colTip[1] - colMid[1]) * ((t - 0.5) * 2),
            colMid[2] + (colTip[2] - colMid[2]) * ((t - 0.5) * 2),
          ];

      const nx = -Math.sin(angle);
      const nz = Math.cos(angle);

      positions.push(cx - nx * w * 0.5, y, cz - nz * w * 0.5);
      normals.push(0, 1, 0);
      colors.push(...rgb);

      positions.push(cx + nx * w * 0.5, y, cz + nz * w * 0.5);
      normals.push(0, 1, 0);
      colors.push(...rgb);
    }

    for (let s = 0; s < segments; s++) {
      const i0 = baseVIdx + s * 2;
      const i1 = baseVIdx + s * 2 + 1;
      const i2 = baseVIdx + (s + 1) * 2;
      const i3 = baseVIdx + (s + 1) * 2 + 1;

      indices.push(i0, i1, i2);
      indices.push(i1, i3, i2);
      indices.push(i0, i2, i1);
      indices.push(i1, i2, i3);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

/**
 * 3. Java Fern (Microsorum pteropus)
 * Textured upright fronds with rhizome root base.
 */
export function createJavaFernGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const colBase = hexToRgb("#14532d");
  const colTip = hexToRgb("#15803d");

  const numFronds = 6;
  for (let f = 0; f < numFronds; f++) {
    const angle = (f / numFronds) * Math.PI * 2 + (f * 0.25);
    const frondH = 0.24 + (f % 3) * 0.05;
    const maxW = 0.034;
    const segments = 5;

    const baseVIdx = positions.length / 3;
    const archDist = 0.05 + (f % 2) * 0.025;

    for (let s = 0; s <= segments; s++) {
      const t = s / segments;
      const y = t * frondH;
      const r = Math.sin(t * 1.8) * archDist;
      const cx = Math.cos(angle) * r;
      const cz = Math.sin(angle) * r;
      const w = maxW * Math.sin(t * Math.PI * 0.85);

      const rgb = [
        colBase[0] + (colTip[0] - colBase[0]) * t,
        colBase[1] + (colTip[1] - colBase[1]) * t,
        colBase[2] + (colTip[2] - colBase[2]) * t,
      ];

      const nx = -Math.sin(angle);
      const nz = Math.cos(angle);

      positions.push(cx - nx * w * 0.5, y, cz - nz * w * 0.5);
      normals.push(0, 0, 1);
      colors.push(...rgb);

      positions.push(cx + nx * w * 0.5, y, cz + nz * w * 0.5);
      normals.push(0, 0, 1);
      colors.push(...rgb);
    }

    for (let s = 0; s < segments; s++) {
      const i0 = baseVIdx + s * 2;
      const i1 = baseVIdx + s * 2 + 1;
      const i2 = baseVIdx + (s + 1) * 2;
      const i3 = baseVIdx + (s + 1) * 2 + 1;

      indices.push(i0, i1, i2);
      indices.push(i1, i3, i2);
      indices.push(i0, i2, i1);
      indices.push(i1, i2, i3);
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

/**
 * 4. Stem Rotala (Rotala rotundifolia)
 * Stems with whorled small leaflets, warm coral pink tips.
 */
export function createStemRotalaGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const colGreenLeaf = hexToRgb("#22c55e");
  const colPinkTip = hexToRgb("#fb7185");

  const numStems = 4;
  for (let st = 0; st < numStems; st++) {
    const angle = (st / numStems) * Math.PI * 2;
    const stemX = Math.cos(angle) * 0.025;
    const stemZ = Math.sin(angle) * 0.025;
    const stemH = 0.32 + (st % 3) * 0.04;
    const nodes = 7;

    for (let n = 1; n <= nodes; n++) {
      const t = n / nodes;
      const y = t * stemH;
      const leafColor = t > 0.65 ? colPinkTip : colGreenLeaf;

      // 2 opposite leaflets per node
      for (let s = 0; s < 2; s++) {
        const leafAngle = angle + (n * 0.8) + (s * Math.PI);
        const lDirX = Math.cos(leafAngle);
        const lDirZ = Math.sin(leafAngle);
        const lLen = 0.022 * (0.8 + Math.sin(t * Math.PI) * 0.4);
        const lW = 0.012;

        const baseV = positions.length / 3;
        positions.push(stemX, y, stemZ);
        positions.push(stemX + lDirX * lLen * 0.5 - lDirZ * lW, y + 0.005, stemZ + lDirZ * lLen * 0.5 + lDirX * lW);
        positions.push(stemX + lDirX * lLen, y + 0.008, stemZ + lDirZ * lLen);
        positions.push(stemX + lDirX * lLen * 0.5 + lDirZ * lW, y + 0.005, stemZ + lDirZ * lLen * 0.5 - lDirX * lW);

        normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
        colors.push(...leafColor, ...leafColor, ...leafColor, ...leafColor);

        indices.push(baseV, baseV + 1, baseV + 2);
        indices.push(baseV, baseV + 2, baseV + 3);
        indices.push(baseV, baseV + 2, baseV + 1);
        indices.push(baseV, baseV + 3, baseV + 2);
      }
    }
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

/**
 * 5. Anubias on Wood (Anubias barteri var. nana)
 * Creeping dark green leathery leaves clustered on substrate/driftwood.
 */
export function createAnubiasGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const colBase = hexToRgb("#0e3d1a");
  const colLeaf = hexToRgb("#166534");

  const numLeaves = 8;
  for (let l = 0; l < numLeaves; l++) {
    const angle = (l / numLeaves) * Math.PI * 2 + (l * 0.3);
    const rad = 0.02 + (l % 3) * 0.015;
    const cx = Math.cos(angle) * rad;
    const cz = Math.sin(angle) * rad;
    const leafY = 0.02 + (l % 4) * 0.015;
    const leafL = 0.038;
    const leafW = 0.024;

    const baseV = positions.length / 3;
    const dirX = Math.cos(angle);
    const dirZ = Math.sin(angle);
    const perpX = -dirZ;
    const perpZ = dirX;

    positions.push(cx, leafY, cz);
    positions.push(cx + dirX * leafL * 0.5 - perpX * leafW * 0.5, leafY + 0.01, cz + dirZ * leafL * 0.5 - perpZ * leafW * 0.5);
    positions.push(cx + dirX * leafL, leafY + 0.005, cz + dirZ * leafL);
    positions.push(cx + dirX * leafL * 0.5 + perpX * leafW * 0.5, leafY + 0.01, cz + dirZ * leafL * 0.5 + perpZ * leafW * 0.5);

    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    colors.push(...colBase, ...colLeaf, ...colLeaf, ...colLeaf);

    indices.push(baseV, baseV + 1, baseV + 2);
    indices.push(baseV, baseV + 2, baseV + 3);
    indices.push(baseV, baseV + 2, baseV + 1);
    indices.push(baseV, baseV + 3, baseV + 2);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

/**
 * 6. Floating Plants with Hanging Roots (Pistia stratiotes)
 * Surface velvet rosette with hanging feather root filaments.
 */
export function createFloatingPlantGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const colLeaf = hexToRgb("#86efac");
  const colRoot = hexToRgb("#78350f");

  // A. Surface Leaf Rosette at water surface (y = 0.25)
  const numLeaves = 6;
  const surfY = 0.25;
  for (let l = 0; l < numLeaves; l++) {
    const angle = (l / numLeaves) * Math.PI * 2;
    const lLen = 0.035;
    const lW = 0.025;
    const dirX = Math.cos(angle);
    const dirZ = Math.sin(angle);
    const perpX = -dirZ;
    const perpZ = dirX;

    const baseV = positions.length / 3;
    positions.push(0, surfY, 0);
    positions.push(dirX * lLen * 0.5 - perpX * lW * 0.5, surfY + 0.006, dirZ * lLen * 0.5 - perpZ * lW * 0.5);
    positions.push(dirX * lLen, surfY + 0.002, dirZ * lLen);
    positions.push(dirX * lLen * 0.5 + perpX * lW * 0.5, surfY + 0.006, dirZ * lLen * 0.5 + perpZ * lW * 0.5);

    normals.push(0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0);
    colors.push(...colLeaf, ...colLeaf, ...colLeaf, ...colLeaf);

    indices.push(baseV, baseV + 1, baseV + 2);
    indices.push(baseV, baseV + 2, baseV + 3);
    indices.push(baseV, baseV + 2, baseV + 1);
    indices.push(baseV, baseV + 3, baseV + 2);
  }

  // B. Hanging pendant roots descending into water
  const numRoots = 5;
  for (let r = 0; r < numRoots; r++) {
    const angle = (r / numRoots) * Math.PI * 2;
    const rx = Math.cos(angle) * 0.01;
    const rz = Math.sin(angle) * 0.01;
    const rootLen = 0.14 + (r % 3) * 0.03;
    const baseV = positions.length / 3;

    positions.push(rx - 0.003, surfY, rz);
    positions.push(rx + 0.003, surfY, rz);
    positions.push(rx + Math.sin(r * 2.0) * 0.01, surfY - rootLen, rz + Math.cos(r * 2.0) * 0.01);

    normals.push(0, 0, 1, 0, 0, 1, 0, 0, 1);
    colors.push(...colRoot, ...colRoot, ...colRoot);

    indices.push(baseV, baseV + 1, baseV + 2);
    indices.push(baseV, baseV + 2, baseV + 1);
  }

  const geom = new THREE.BufferGeometry();
  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  geom.computeBoundingSphere();
  return geom;
}

export function getAquariumPlantGeometry(type: AquariumPlantType): THREE.BufferGeometry {
  switch (type) {
    case "vallisneria":
      return createVallisneriaGeometry();
    case "amazon-sword":
      return createAmazonSwordGeometry();
    case "java-fern":
      return createJavaFernGeometry();
    case "stem-rotala":
      return createStemRotalaGeometry();
    case "anubias-wood":
      return createAnubiasGeometry();
    case "floating-pistia":
      return createFloatingPlantGeometry();
    default:
      return createVallisneriaGeometry();
  }
}
