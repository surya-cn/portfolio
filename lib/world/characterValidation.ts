import * as THREE from "three";
import { resolveHumanoidBones, HumanoidBoneKey } from "./characterBoneMap";

/**
 * Single source of truth for character model validation thresholds.
 * Tunable in one location and shared between runtime and CLI check:character.
 */
export const CHARACTER_VALIDATION_CONFIG = {
  minTriangles: 4000,
  maxTriangles: 25000,
  minInfluencingBones: 8,
  minSkinWeightThreshold: 0.1,
  silhouetteBins: 64,
  legMinHeightRatio: 0.05,
  legMaxHeightRatio: 0.40,
  minTwoIntervalBinsRatio: 0.40,
  minWidthVariationCV: 0.25,
  maxMaterials: 10,
  maxFileSizeMB: 4.0,
  requiredHumanoidBones: [
    "hips",
    "spine",
    "chest",
    "neck",
    "head",
    "leftArm",
    "leftForeArm",
    "leftHand",
    "rightArm",
    "rightForeArm",
    "rightHand",
    "leftUpLeg",
    "leftLeg",
    "leftFoot",
    "rightUpLeg",
    "rightLeg",
    "rightFoot",
  ] as HumanoidBoneKey[],
};

export interface CharacterValidationMetrics {
  triangles: number;
  influencingBones: number;
  twoIntervalLegBinsPercent: number;
  widthVariationCV: number;
  materialCount: number;
  fileSizeBytes: number;
  foundBones: string[];
  missingBones: string[];
}

export interface CharacterValidationResult {
  valid: boolean;
  errors: string[];
  metrics: CharacterValidationMetrics;
  config: typeof CHARACTER_VALIDATION_CONFIG;
}

/**
 * Validates a loaded 3D character model against professional quality & realism invariants.
 * Fails if:
 * 1. Triangles < 4,000 (rejects blocky placeholders & primitive cylinders)
 * 2. Fewer than 8 bones actually influencing vertices with skin weight > 0.1
 * 3. Front silhouette check:
 *    - In bins between 5% and 40% of height, at least 40% must show two separate intervals (gap between legs)
 *    - Coefficient of variation (CV) of bin widths across height must be >= 0.25
 * 4. More than 3 materials
 * 5. File size > 8MB
 * 6. Missing required humanoid bones
 */
export function validateCharacterModel(
  root: THREE.Object3D,
  options?: {
    fileSizeBytes?: number;
    config?: Partial<typeof CHARACTER_VALIDATION_CONFIG>;
  }
): CharacterValidationResult {
  const cfg = { ...CHARACTER_VALIDATION_CONFIG, ...options?.config };
  const errors: string[] = [];

  root.updateMatrixWorld(true);

  // 1. Triangle Count Check
  let totalTriangles = 0;
  const uniqueMaterials = new Set<THREE.Material>();
  const verticesXY: Array<{ x: number; y: number }> = [];

  // 2. Bone Influence Tracking
  const influencingBoneIndices = new Set<number>();
  let hasSkinnedMesh = false;

  root.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const mesh = child as THREE.Mesh;
      const geom = mesh.geometry;
      if (geom) {
        if (geom.index) {
          totalTriangles += geom.index.count / 3;
        } else if (geom.attributes.position) {
          totalTriangles += geom.attributes.position.count / 3;
        }

        // Collect world positions projected onto front XY plane
        const pos = geom.attributes.position;
        if (pos) {
          const v = new THREE.Vector3();
          for (let i = 0; i < pos.count; i++) {
            v.fromBufferAttribute(pos, i);
            v.applyMatrix4(mesh.matrixWorld);
            verticesXY.push({ x: v.x, y: v.y });
          }
        }
      }

      // Collect materials
      if (mesh.material) {
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => uniqueMaterials.add(m));
        } else {
          uniqueMaterials.add(mesh.material);
        }
      }
    }

    if ((child as THREE.SkinnedMesh).isSkinnedMesh) {
      hasSkinnedMesh = true;
      const sm = child as THREE.SkinnedMesh;
      const geom = sm.geometry;
      const weights = geom.attributes.skinWeight;
      const indices = geom.attributes.skinIndex;
      if (weights && indices) {
        const count = weights.count;
        for (let i = 0; i < count; i++) {
          const wX = weights.getX(i);
          const wY = weights.getY(i);
          const wZ = weights.getZ(i);
          const wW = weights.getW(i);
          if (wX > cfg.minSkinWeightThreshold) influencingBoneIndices.add(indices.getX(i));
          if (wY > cfg.minSkinWeightThreshold) influencingBoneIndices.add(indices.getY(i));
          if (wZ > cfg.minSkinWeightThreshold) influencingBoneIndices.add(indices.getZ(i));
          if (wW > cfg.minSkinWeightThreshold) influencingBoneIndices.add(indices.getW(i));
        }
      }
    }
  });

  if (totalTriangles < cfg.minTriangles) {
    errors.push(
      `Triangle count (${totalTriangles.toLocaleString()}) is below required minimum (${cfg.minTriangles.toLocaleString()}). Model is too low-poly or a placeholder.`
    );
  }
  if (cfg.maxTriangles && totalTriangles > cfg.maxTriangles) {
    errors.push(
      `Triangle count (${totalTriangles.toLocaleString()}) exceeds maximum allowed budget (${cfg.maxTriangles.toLocaleString()}). Optimize model geometry.`
    );
  }

  const influencingBonesCount = influencingBoneIndices.size;
  if (!hasSkinnedMesh || influencingBonesCount < cfg.minInfluencingBones) {
    errors.push(
      `Only ${influencingBonesCount} bones actively influence vertices with skin weight > ${cfg.minSkinWeightThreshold} (minimum required: ${cfg.minInfluencingBones}).`
    );
  }

  // 3. Front Silhouette Check (64 height bins, leg gap test, width variation CV)
  let twoIntervalLegBinsPercent = 0;
  let widthVariationCV = 0;

  if (verticesXY.length < 50) {
    errors.push("Insufficient vertices to compute front silhouette.");
  } else {
    let minY = Infinity;
    let maxY = -Infinity;
    for (const p of verticesXY) {
      if (p.y < minY) minY = p.y;
      if (p.y > maxY) maxY = p.y;
    }
    const H = maxY - minY;

    if (H <= 0.05) {
      errors.push(`Model height (${H.toFixed(2)}m) is too small to form a human silhouette.`);
    } else {
      const numBins = cfg.silhouetteBins;
      const bins: number[][] = Array.from({ length: numBins }, () => []);

      for (const p of verticesXY) {
        const normY = (p.y - minY) / H;
        const bIdx = Math.min(numBins - 1, Math.max(0, Math.floor(normY * numBins)));
        bins[bIdx].push(p.x);
      }

      // A. Leg gap check: bins between legMinHeightRatio and legMaxHeightRatio (5% to 40%)
      const minLegBin = Math.floor(cfg.legMinHeightRatio * numBins);
      const maxLegBin = Math.floor(cfg.legMaxHeightRatio * numBins);
      let testedLegBins = 0;
      let twoIntervalLegBins = 0;

      for (let b = minLegBin; b <= maxLegBin; b++) {
        const xList = bins[b];
        if (xList.length < 4) continue;
        testedLegBins++;
        xList.sort((a, b) => a - b);

        const w = xList[xList.length - 1] - xList[0];
        if (w < 0.04) continue;

        // Search for significant gap between points in the inner 75% of span
        const innerMin = xList[0] + w * 0.12;
        const innerMax = xList[xList.length - 1] - w * 0.12;
        let maxInteriorGap = 0;

        for (let j = 0; j < xList.length - 1; j++) {
          const mid = (xList[j] + xList[j + 1]) / 2;
          if (mid >= innerMin && mid <= innerMax) {
            const gap = xList[j + 1] - xList[j];
            if (gap > maxInteriorGap) {
              maxInteriorGap = gap;
            }
          }
        }

        // An interval gap between human legs must be at least 3cm or 15% of the local span
        if (maxInteriorGap >= Math.max(0.03, w * 0.15)) {
          twoIntervalLegBins++;
        }
      }

      twoIntervalLegBinsPercent =
        testedLegBins > 0 ? (twoIntervalLegBins / testedLegBins) * 100 : 0;

      if (twoIntervalLegBinsPercent < cfg.minTwoIntervalBinsRatio * 100) {
        errors.push(
          `Leg separation gap present in only ${twoIntervalLegBinsPercent.toFixed(1)}% of lower body height bins (minimum required: ${(cfg.minTwoIntervalBinsRatio * 100).toFixed(0)}%). Silhouette lacks distinct left and right legs.`
        );
      }

      // B. Width Variation Coefficient of Variation (CV = stdDev / mean)
      const widths: number[] = [];
      for (let b = 0; b < numBins; b++) {
        const xList = bins[b];
        if (xList.length >= 2) {
          xList.sort((a, b) => a - b);
          widths.push(xList[xList.length - 1] - xList[0]);
        }
      }

      if (widths.length >= 10) {
        const mean = widths.reduce((sum, v) => sum + v, 0) / widths.length;
        if (mean > 0.001) {
          const variance =
            widths.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / widths.length;
          const stdDev = Math.sqrt(variance);
          widthVariationCV = stdDev / mean;
        }
      }

      if (widthVariationCV < cfg.minWidthVariationCV) {
        errors.push(
          `Silhouette width variation CV (${widthVariationCV.toFixed(3)}) is below required minimum (${cfg.minWidthVariationCV.toFixed(3)}). Model width does not vary naturally across height and resembles a column or cylinder.`
        );
      }
    }
  }

  // 4. Material Count Check
  const materialCount = uniqueMaterials.size;
  if (materialCount > cfg.maxMaterials) {
    errors.push(
      `Material count (${materialCount}) exceeds maximum allowed (${cfg.maxMaterials}). Consolidate textures and materials to keep draw calls low.`
    );
  }

  // 5. File Size Check
  const fileSizeBytes = options?.fileSizeBytes ?? 0;
  if (fileSizeBytes > cfg.maxFileSizeMB * 1024 * 1024) {
    errors.push(
      `File size (${(fileSizeBytes / (1024 * 1024)).toFixed(2)} MB) exceeds limit of ${cfg.maxFileSizeMB.toFixed(2)} MB.`
    );
  }

  // 6. Humanoid Bones Check
  const boneMap = resolveHumanoidBones(root);
  const foundBones: string[] = [];
  const missingBones: string[] = [];

  for (const boneKey of cfg.requiredHumanoidBones) {
    if (boneMap.has(boneKey)) {
      foundBones.push(boneKey);
    } else {
      missingBones.push(boneKey);
    }
  }

  if (missingBones.length > 0) {
    errors.push(
      `Missing ${missingBones.length} required humanoid bones: ${missingBones.join(", ")}.`
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    metrics: {
      triangles: totalTriangles,
      influencingBones: influencingBonesCount,
      twoIntervalLegBinsPercent: Number(twoIntervalLegBinsPercent.toFixed(1)),
      widthVariationCV: Number(widthVariationCV.toFixed(3)),
      materialCount,
      fileSizeBytes,
      foundBones,
      missingBones,
    },
    config: cfg,
  };
}
