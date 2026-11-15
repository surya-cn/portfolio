/**
 * components/world/aquariumLayout.ts
 *
 * Procedural layout generator for the Green Valley Curved 3-Stepped-Tier Aquarium Rack.
 * Replaces the old straight racks and flat slab with a single continuous concave arc
 * wrapping around a central viewing spot.
 *
 * Adapts dynamically to 0, 1, 5, 18, and 30 tanks:
 * - Tiers = min(3, tankCount)
 * - tanksPerTier = ceil(tankCount / tiers)
 * - Columns align radially (tank i of tier 2 sits behind tank i of tier 1)
 * - Arc radius expands with tanksPerTier so adjacent tanks never overlap
 * - Upper tiers step back radially and rise vertically for 100% unobstructed view
 */

import type { AquariumTank } from "../../lib/types";
import { AQUARIUM_CONFIG } from "./aquariumConfig";

export interface ComputedCurvedTankSlot {
  globalIndex: number;
  tierIndex: number;      // 0: lowest front tier, 1: middle tier, 2: top rear tier
  columnIndex: number;    // 0 to tanksPerTier - 1
  tank: AquariumTank;
  worldPos: [number, number, number];
  rotationY: number;      // Y-axis rotation facing toward viewing spot
  columnAngle: number;    // Theta angle along arc from center line (radians)
  tierRadius: number;     // Distance from viewing spot
  shelfY: number;         // Top surface of shelf plank
  bounds: {
    min: [number, number, number];
    max: [number, number, number];
  };
}

export interface ComputedCurvedShelf {
  shelfKey: string;
  tierIndex: number;
  columnIndex: number;
  worldPos: [number, number, number];
  rotationY: number;
  width: number;
  depth: number;
  height: number;
}

export interface ComputedCurvedBackPanel {
  panelKey: string;
  columnIndex: number;
  worldPos: [number, number, number];
  rotationY: number;
  width: number;
  height: number;
}

export interface ComputedCurvedPost {
  postKey: string;
  columnIndex: number;
  side: number; // -1: left, 1: right
  worldPos: [number, number, number];
  rotationY: number;
  height: number;
}

export interface ComputedCurvedCollider {
  colliderKey: string;
  tierIndex: number;
  columnIndex: number;
  worldPos: [number, number, number];
  rotationY: number;
  halfExtents: [number, number, number]; // [halfWidth, halfHeight, halfDepth]
}

export interface ComputedCurvedPlinthSegment {
  segmentKey: string;
  tierIndex: number;
  columnIndex: number;
  worldPos: [number, number, number];
  rotationY: number;
  width: number;
  depth: number;
  height: number;
}

export interface ComputedCurvedAquariumLayout {
  totalTanks: number;
  totalTiers: number;
  tanksPerTier: number;
  viewingSpot: [number, number, number];
  totalArcAngle: number;
  tier0Radius: number;
  tanks: ComputedCurvedTankSlot[];
  shelves: ComputedCurvedShelf[];
  backPanels: ComputedCurvedBackPanel[];
  posts: ComputedCurvedPost[];
  plinthSegments: ComputedCurvedPlinthSegment[];
  colliders: ComputedCurvedCollider[];
}

export function computeAquariumLayout(
  tanksList: AquariumTank[],
  viewingSpot = AQUARIUM_CONFIG.viewingSpot
): ComputedCurvedAquariumLayout {
  const totalTanks = tanksList.length;

  if (totalTanks === 0) {
    return {
      totalTanks: 0,
      totalTiers: 0,
      tanksPerTier: 0,
      viewingSpot,
      totalArcAngle: 0,
      tier0Radius: AQUARIUM_CONFIG.baseArcRadius,
      tanks: [],
      shelves: [],
      backPanels: [],
      posts: [],
      plinthSegments: [],
      colliders: [],
    };
  }

  const {
    maxTiers,
    tierRise,
    tierSetback,
    plinthHeight,
    baseArcRadius,
    maxArcAngle,
    tankWidth,
    tankDepth,
    tankHeight,
    tankGap,
  } = AQUARIUM_CONFIG;

  // Derivation of tiers and columns
  const totalTiers = Math.min(maxTiers, totalTanks);
  const tanksPerTier = Math.ceil(totalTanks / totalTiers);
  const C = tanksPerTier;

  // Compute minimum arc length needed so tanks on Tier 0 never overlap
  const arcSlotSpan = tankWidth + tankGap;
  const neededArcLength = (C - 1) * arcSlotSpan;

  // Dynamically grow radius if C is large so angle is strictly clamped within maxArcAngle
  let tier0Radius = baseArcRadius;
  if (C > 1) {
    const minRadius = neededArcLength / maxArcAngle;
    tier0Radius = Math.max(baseArcRadius, minRadius);
  }

  // Clamped total arc angle
  const totalArcAngle =
    C > 1 ? Math.min(maxArcAngle, neededArcLength / tier0Radius) : 0;

  // Compute column angles along the arc
  const columnAngles: number[] = [];
  for (let c = 0; c < C; c++) {
    if (C === 1) {
      columnAngles.push(0);
    } else {
      const angle = -(totalArcAngle * 0.5) + c * (totalArcAngle / (C - 1));
      columnAngles.push(angle);
    }
  }

  const tanks: ComputedCurvedTankSlot[] = [];
  const shelves: ComputedCurvedShelf[] = [];
  const backPanels: ComputedCurvedBackPanel[] = [];
  const posts: ComputedCurvedPost[] = [];
  const plinthSegments: ComputedCurvedPlinthSegment[] = [];
  const colliders: ComputedCurvedCollider[] = [];

  const [cx, cy, cz] = viewingSpot;

  // Generate tank slots, shelves, and tiered structure
  for (let i = 0; i < totalTanks; i++) {
    const tank = tanksList[i];
    const tier = Math.floor(i / C);
    const col = i % C;
    const theta = columnAngles[col];

    // Radial distance for this tier (stepped setback)
    const R_k = tier0Radius + tier * tierSetback;

    // Vertical Y levels
    const shelfY = cy + plinthHeight + tier * tierRise;
    const tankY = shelfY + 0.04 + tankHeight * 0.5;

    // World position: concave toward viewer at viewingSpot
    const sinT = Math.sin(theta);
    const cosT = Math.cos(theta);

    const tankX = cx + R_k * sinT;
    const tankZ = cz + R_k * cosT;
    const worldPos: [number, number, number] = [tankX, tankY, tankZ];

    // Facing rotation: faces toward viewingSpot (theta + PI)
    const rotationY = theta + Math.PI;

    // Bounds calculation for collision and overlap validation
    const halfW = tankWidth * 0.5;
    const halfH = tankHeight * 0.5;
    const halfD = tankDepth * 0.5;
    const bounds = {
      min: [tankX - halfW, tankY - halfH, tankZ - halfD] as [number, number, number],
      max: [tankX + halfW, tankY + halfH, tankZ + halfD] as [number, number, number],
    };

    tanks.push({
      globalIndex: i,
      tierIndex: tier,
      columnIndex: col,
      tank,
      worldPos,
      rotationY,
      columnAngle: theta,
      tierRadius: R_k,
      shelfY,
      bounds,
    });

    // 1. Tier Shelf Plank under this tank
    shelves.push({
      shelfKey: `shelf-t${tier}-c${col}`,
      tierIndex: tier,
      columnIndex: col,
      worldPos: [tankX, shelfY + 0.02, tankZ],
      rotationY,
      width: tankWidth + 0.10,
      depth: tankDepth + 0.12,
      height: 0.04,
    });

    // 2. Base Plinth / Foundation segment under Tier 0 and stepping up
    plinthSegments.push({
      segmentKey: `plinth-t${tier}-c${col}`,
      tierIndex: tier,
      columnIndex: col,
      worldPos: [tankX, cy + (shelfY - cy) * 0.5, tankZ],
      rotationY,
      width: tankWidth + tankGap * 0.95,
      depth: tankDepth + tierSetback * 0.9,
      height: shelfY - cy,
    });

    // 3. Solid Rapier Collider for this tank column (covering base to tank top)
    const totalColH = (tankY + halfH) - cy;
    const colCenterY = cy + totalColH * 0.5;
    colliders.push({
      colliderKey: `col-t${tier}-c${col}`,
      tierIndex: tier,
      columnIndex: col,
      worldPos: [tankX, colCenterY, tankZ],
      rotationY,
      halfExtents: [
        (tankWidth + tankGap * 0.92) * 0.5,
        totalColH * 0.5,
        (tankDepth + tierSetback * 0.85) * 0.5,
      ],
    });

    // 4. Back Panels behind top tier (or single tier)
    if (tier === totalTiers - 1) {
      const backDist = R_k + (tankDepth * 0.5 + 0.06);
      const backX = cx + backDist * sinT;
      const backZ = cz + backDist * cosT;
      const backH = (tankY + halfH) - cy;
      const backY = cy + backH * 0.5;

      backPanels.push({
        panelKey: `back-panel-c${col}`,
        columnIndex: col,
        worldPos: [backX, backY, backZ],
        rotationY,
        width: tankWidth + tankGap * 0.98,
        height: backH,
      });

      // Extra solid rear boundary collider behind top tier
      colliders.push({
        colliderKey: `col-rear-c${col}`,
        tierIndex: tier,
        columnIndex: col,
        worldPos: [backX, backY, backZ],
        rotationY,
        halfExtents: [
          (tankWidth + tankGap * 0.98) * 0.5,
          backH * 0.5,
          0.12,
        ],
      });
    }

    // 5. Upright Support Struts along radial column flanks
    [-1, 1].forEach((side) => {
      const tangentDist = side * (tankWidth * 0.5 + 0.05);
      const postX = tankX + Math.cos(theta) * tangentDist;
      const postZ = tankZ - Math.sin(theta) * tangentDist;
      const postH = (tankY + halfH + 0.15) - cy;
      const postY = cy + postH * 0.5;

      posts.push({
        postKey: `post-t${tier}-c${col}-s${side}`,
        columnIndex: col,
        side,
        worldPos: [postX, postY, postZ],
        rotationY,
        height: postH,
      });
    });
  }

  return {
    totalTanks,
    totalTiers,
    tanksPerTier,
    viewingSpot,
    totalArcAngle,
    tier0Radius,
    tanks,
    shelves,
    backPanels,
    posts,
    plinthSegments,
    colliders,
  };
}
