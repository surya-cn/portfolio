#!/usr/bin/env node

/**
 * scripts/check-character.ts
 * CLI runner for 3D Character Model Validation.
 * Usage:
 *   npx tsx scripts/check-character.ts [path/to/character.glb]
 *   npm run check:character
 */

import fs from "fs";
import path from "path";
import * as THREE from "three";

// Node.js environment polyfills for GLTFLoader texture decoding
if (typeof (global as unknown as { self?: unknown }).self === "undefined") {
  (global as unknown as { self?: unknown }).self = global;
}
if (typeof (global as unknown as { createImageBitmap?: unknown }).createImageBitmap === "undefined") {
  (global as unknown as { createImageBitmap?: unknown }).createImageBitmap = async () => ({
    width: 1024,
    height: 1024,
    close() {},
  });
}

import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import {
  validateCharacterModel,
  CHARACTER_VALIDATION_CONFIG,
} from "../lib/world/characterValidation";

async function main() {
  const targetArg = process.argv[2];
  const defaultPath = path.join(process.cwd(), "public", "models", "character.glb");
  const modelPath = targetArg ? path.resolve(process.cwd(), targetArg) : defaultPath;

  console.log("====================================================");
  console.log("3D CHARACTER MODEL INVARIANT & QUALITY VALIDATOR");
  console.log("====================================================");
  console.log(`Target: ${modelPath}`);

  if (!fs.existsSync(modelPath)) {
    if (!targetArg) {
      console.log("\nℹ️ INFO: No custom GLB model found at public/models/character.glb.");
      console.log("Active state: Procedural humanoid rig fallback is active.\n");
      console.log("To validate a test or candidate model:");
      console.log("  npm run check:character scratch/test-models/character.glb\n");
      process.exit(0);
    } else {
      console.error(`\n❌ ERROR: File not found at ${modelPath}\n`);
      process.exit(1);
    }
  }

  const stat = fs.statSync(modelPath);
  const fileSizeBytes = stat.size;
  const fileBuffer = fs.readFileSync(modelPath);
  const arrayBuffer = fileBuffer.buffer.slice(
    fileBuffer.byteOffset,
    fileBuffer.byteOffset + fileBuffer.byteLength
  );

  console.log(`File Size: ${(fileSizeBytes / 1024).toFixed(1)} KB (${fileSizeBytes} bytes)`);

  const loader = new GLTFLoader();

  const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
    loader.parse(
      arrayBuffer,
      "",
      (loaded) => resolve(loaded as { scene: THREE.Group }),
      (err) => reject(err)
    );
  });

  const result = validateCharacterModel(gltf.scene, {
    fileSizeBytes,
    config: CHARACTER_VALIDATION_CONFIG,
  });

  const { metrics, config } = result;

  console.log("\n----------------------------------------------------");
  console.log("VALIDATION METRICS & INVARIANTS SUMMARY");
  console.log("----------------------------------------------------");

  const triPass =
    metrics.triangles >= config.minTriangles &&
    (!config.maxTriangles || metrics.triangles <= config.maxTriangles);
  console.log(
    `${triPass ? "✅ PASS" : "❌ FAIL"}: Triangles = ${metrics.triangles.toLocaleString()} (${config.minTriangles.toLocaleString()} - ${config.maxTriangles?.toLocaleString() || "unlimited"})`
  );

  const bonesPass = metrics.influencingBones >= config.minInfluencingBones;
  console.log(
    `${bonesPass ? "✅ PASS" : "❌ FAIL"}: Influencing Bones (weight > ${config.minSkinWeightThreshold}) = ${metrics.influencingBones} (Min required: ${config.minInfluencingBones})`
  );

  const legPass = metrics.twoIntervalLegBinsPercent >= config.minTwoIntervalBinsRatio * 100;
  console.log(
    `${legPass ? "✅ PASS" : "❌ FAIL"}: Leg Separation Bins = ${metrics.twoIntervalLegBinsPercent.toFixed(1)}% (Min required: ${(config.minTwoIntervalBinsRatio * 100).toFixed(0)}%)`
  );

  const cvPass = metrics.widthVariationCV >= config.minWidthVariationCV;
  console.log(
    `${cvPass ? "✅ PASS" : "❌ FAIL"}: Silhouette Width CV = ${metrics.widthVariationCV.toFixed(3)} (Min required: ${config.minWidthVariationCV.toFixed(3)})`
  );

  const matPass = metrics.materialCount <= config.maxMaterials;
  console.log(
    `${matPass ? "✅ PASS" : "❌ FAIL"}: Materials Count = ${metrics.materialCount} (Max allowed: ${config.maxMaterials})`
  );

  const sizePass = fileSizeBytes <= config.maxFileSizeMB * 1024 * 1024;
  console.log(
    `${sizePass ? "✅ PASS" : "❌ FAIL"}: File Size = ${(fileSizeBytes / (1024 * 1024)).toFixed(2)} MB (Max budget: ${config.maxFileSizeMB.toFixed(2)} MB)`
  );

  const skeletonPass = metrics.missingBones.length === 0;
  console.log(
    `${skeletonPass ? "✅ PASS" : "❌ FAIL"}: Humanoid Skeleton = ${metrics.foundBones.length}/${config.requiredHumanoidBones.length} bones mapped`
  );
  if (!skeletonPass) {
    console.log(`   Missing bones: ${metrics.missingBones.join(", ")}`);
  }

  console.log("----------------------------------------------------");

  if (!result.valid) {
    console.error("\n❌ VALIDATION FAILED: The candidate model does not meet character realism and budget invariants.");
    console.error("\nDetailed issues to fix:");
    result.errors.forEach((err, idx) => {
      console.error(`  ${idx + 1}. ${err}`);
    });
    console.error("\nAction: Model rejected. The procedural humanoid rig will remain active.\n");
    process.exit(1);
  } else {
    console.log("\n✨ ALL CHARACTER CHECKS PASSED: Model is approved for high-fidelity rendering.\n");
    process.exit(0);
  }
}

main().catch((err) => {
  console.error("Fatal error during character validation:", err);
  process.exit(1);
});
