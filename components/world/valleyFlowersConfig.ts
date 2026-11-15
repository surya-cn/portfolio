import * as THREE from "three";

// =========================================================================
// VALLEY BUSH FLOWER PALETTE & PROCEDURAL BLOSSOM GENERATOR
// =========================================================================

/**
 * Curated low-poly flower palette (white, pink, lilac, orange-red, soft blue).
 * No yellow cones, no pure-yellow dominance.
 */
export const FLOWER_PALETTE = [
  "#ffffff", // Clean Alpine White
  "#f472b6", // Soft Blossom Pink
  "#c084fc", // Gentle Meadow Lilac
  "#fb7185", // Sunset Rose
  "#f87171", // Soft Coral Orange-Red
  "#60a5fa", // Soft Forget-Me-Not Blue
  "#e0e7ff", // Pale Periwinkle
] as const;

export interface BushInstance {
  x: number;
  y: number;
  z: number;
  scale: number;
  rotY?: number;
}

export interface FlowerInstance {
  x: number;
  y: number;
  z: number;
  scale: number;
  normal: [number, number, number];
  color: string;
  bushIndex: number;
  twist: number;
}

/**
 * Deterministic pseudo-random number generator (Mulberry32)
 */
export function createSeededRandom(seed: number) {
  let s = seed | 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Constructs a low-poly 5-petal flower blossom geometry (21 vertices, 20 triangles)
 * with a warm golden center pistil and white petals (colored by instanceColor).
 */
export function createBlossomGeometry(): THREE.BufferGeometry {
  const geom = new THREE.BufferGeometry();
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const rInner = 0.035; // Center disc radius
  const rMid = 0.075;   // Petal widest point
  const rTip = 0.11;    // Petal tip (diameter ~0.22m, matches 0.15-0.3m spec)
  const numPetals = 5;

  const centerColor = [0.98, 0.75, 0.14]; // Warm golden center
  const petalColor = [1.0, 1.0, 1.0];     // White (multiplied by per-instance color)

  // 1. Center vertex (index 0)
  positions.push(0, 0.02, 0);
  colors.push(...centerColor);

  // 2. Inner ring vertices (indices 1 to 5)
  for (let i = 0; i < numPetals; i++) {
    const angle = (i / numPetals) * Math.PI * 2;
    positions.push(Math.cos(angle) * rInner, 0.012, Math.sin(angle) * rInner);
    colors.push(...centerColor);
  }

  // Center disc faces
  for (let i = 0; i < numPetals; i++) {
    const curr = i + 1;
    const next = ((i + 1) % numPetals) + 1;
    indices.push(0, curr, next);
  }

  // 3. Petal vertices and quads (as 2 triangles each)
  let vertOffset = 1 + numPetals; // 6
  for (let i = 0; i < numPetals; i++) {
    const currInner = i + 1;
    const nextInner = ((i + 1) % numPetals) + 1;

    const angleMid = ((i + 0.5) / numPetals) * Math.PI * 2;
    const angleLeft = angleMid - 0.22;
    const angleRight = angleMid + 0.22;

    const tipIdx = vertOffset++;
    positions.push(Math.cos(angleMid) * rTip, 0.028, Math.sin(angleMid) * rTip);
    colors.push(...petalColor);

    const leftIdx = vertOffset++;
    positions.push(Math.cos(angleLeft) * rMid, 0.02, Math.sin(angleLeft) * rMid);
    colors.push(...petalColor);

    const rightIdx = vertOffset++;
    positions.push(Math.cos(angleRight) * rMid, 0.02, Math.sin(angleRight) * rMid);
    colors.push(...petalColor);

    // Petal quad & base tri
    indices.push(currInner, leftIdx, tipIdx);
    indices.push(currInner, tipIdx, rightIdx);
    indices.push(currInner, rightIdx, nextInner);
  }

  geom.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geom.setAttribute("color", new THREE.Float32BufferAttribute(colors, 3));
  geom.setIndex(indices);
  geom.computeVertexNormals();
  geom.computeBoundingSphere();
  geom.computeBoundingBox();

  return geom;
}

/**
 * Procedurally generates flowers anchored directly to bush instance transforms.
 * - 40% to 60% of bushes get flowers (1 bush always gets flowers)
 * - 3 to 8 flowers per flowering bush
 * - Placed on the outer upper surface of the bush shape (hemisphere facing outward and up)
 * - Slightly above foliage so they are never occluded inside the dodecahedron
 */
export function generateBushFlowers(
  bushes: BushInstance[],
  baseSeed = 92415
): FlowerInstance[] {
  if (!bushes || bushes.length === 0) return [];

  const flowers: FlowerInstance[] = [];

  for (let bIdx = 0; bIdx < bushes.length; bIdx++) {
    const bush = bushes[bIdx];
    const rng = createSeededRandom(baseSeed + bIdx * 83);

    // Roughly 40-60% of bushes get flowers (single bush always gets flowers)
    const hasFlowers = bushes.length === 1 ? true : rng() < 0.52;
    if (!hasFlowers) continue;

    // 3 to 8 flowers per flowering bush
    const flowerCount = 3 + Math.floor(rng() * 6);
    const bushRotY = bush.rotY !== undefined ? bush.rotY : bIdx * 0.9;
    const cosY = Math.cos(bushRotY);
    const sinY = Math.sin(bushRotY);

    const bushBaseRadius = 0.85;
    const bushRadius = bushBaseRadius * bush.scale;

    for (let f = 0; f < flowerCount; f++) {
      // Upper hemisphere: elevation theta in [0.15, 1.25] rad (~10 to ~70 degrees)
      const theta = 0.15 + rng() * 1.1;
      const phi = rng() * Math.PI * 2;

      // Surface distance slightly above foliage
      const surfaceDist = bushRadius + (0.04 + rng() * 0.04) * bush.scale;

      const locX = surfaceDist * Math.sin(theta) * Math.cos(phi);
      const locY = surfaceDist * Math.cos(theta); // Always > 0 (upper hemisphere)
      const locZ = surfaceDist * Math.sin(theta) * Math.sin(phi);

      // Rotate by bush yaw and translate to bush center
      const worldX = bush.x + (locX * cosY - locZ * sinY);
      const worldY = bush.y + locY;
      const worldZ = bush.z + (locX * sinY + locZ * cosY);

      // Outward surface normal in world space
      const normX = locX * cosY - locZ * sinY;
      const normY = locY;
      const normZ = locX * sinY + locZ * cosY;
      const normLen = Math.hypot(normX, normY, normZ) || 1;

      // Color from palette
      const colorIdx = Math.floor(rng() * FLOWER_PALETTE.length);
      const color = FLOWER_PALETTE[colorIdx];

      // Flower scale: 0.15m to 0.3m across (base diameter 0.22m)
      const flowerScale = (0.85 + rng() * 0.35) * Math.min(1.2, Math.max(0.7, bush.scale));

      flowers.push({
        x: worldX,
        y: worldY,
        z: worldZ,
        scale: flowerScale,
        normal: [normX / normLen, normY / normLen, normZ / normLen],
        color,
        bushIndex: bIdx,
        twist: rng() * Math.PI * 2,
      });
    }
  }

  return flowers;
}
