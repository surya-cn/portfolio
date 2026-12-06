"use client";

import React, { useRef, useState, useEffect, useMemo, useCallback } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";
import { AquariumTank, AquariumPlantType, FishLookDescriptor } from "@/lib/types";
import { AQUARIUM_TANKS } from "@/lib/content/aquarium";
import { AQUARIUM_CONFIG } from "./aquariumConfig";
import { computeAquariumLayout, ComputedCurvedAquariumLayout } from "./aquariumLayout";
import { createNameplateAtlas, createMergedNameplatesGeometry } from "./nameplateAtlas";
import { createFishSpeciesGeometry } from "./fishBuilder";
import {
  createVallisneriaGeometry,
  createAmazonSwordGeometry,
  createJavaFernGeometry,
  createStemRotalaGeometry,
  createAnubiasGeometry,
  createFloatingPlantGeometry,
} from "./plantBuilder";
import { interactionManager } from "@/lib/world/interactionManager";

export interface AquariumHallProps {
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  tanksList?: AquariumTank[];
}

// Pre-allocated scratch objects to eliminate per-frame GC pauses
const _scratchMat = new THREE.Matrix4();
const _scratchPos = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _scratchScale = new THREE.Vector3();
const _scratchEuler = new THREE.Euler();
const _scratchColor = new THREE.Color();
const _scratchAimDir = new THREE.Vector3();
const _scratchVec = new THREE.Vector3();

// Module-level species geometry cache to prevent redundant recalculation on remount or layout updates
const SPECIES_GEOM_CACHE = new Map<string, THREE.BufferGeometry>();

function getCachedFishSpeciesGeometry(look: FishLookDescriptor, id: string): THREE.BufferGeometry {
  if (!SPECIES_GEOM_CACHE.has(id)) {
    SPECIES_GEOM_CACHE.set(id, createFishSpeciesGeometry(look, id));
  }
  return SPECIES_GEOM_CACHE.get(id)!;
}

// Food pellet pool entry
interface FoodPellet {
  active: boolean;
  tankIdx: number;
  x: number;
  y: number;
  z: number;
  vy: number;
  driftPhase: number;
  restTimer: number;
}

export default function AquariumHall({
  playerPosRef,
  tanksList = AQUARIUM_TANKS,
}: AquariumHallProps) {
  // ---------------------------------------------------------------------------
  // 1. PROCEDURAL 3-STEPPED-TIER CURVED LAYOUT DERIVATION
  // ---------------------------------------------------------------------------
  const layout: ComputedCurvedAquariumLayout = useMemo(() => {
    return computeAquariumLayout(tanksList);
  }, [tanksList]);

  // Targeting state
  const targetedTankIdxRef = useRef<number | null>(null);
  const rayOriginRef = useRef(new THREE.Vector3());
  const rayDirRef = useRef(new THREE.Vector3());
  const lastAimDebugRef = useRef<Array<Record<string, unknown>>>([]);
  const [, setTargetedTankState] = useState<AquariumTank | null>(null);
  const feedCooldownsRef = useRef<Float32Array>(new Float32Array(Math.max(1, layout.totalTanks)));
  const totalFeedsCountRef = useRef(0);
  const lastHudUpdateRef = useRef(0);

  // Resize cooldown array when tank count changes
  useEffect(() => {
    feedCooldownsRef.current = new Float32Array(Math.max(1, layout.totalTanks));
  }, [layout.totalTanks]);

  // ---------------------------------------------------------------------------
  // 2. FOOD PELLETS POOL (160 pellets total, max 12 per tank, zero allocation)
  // ---------------------------------------------------------------------------
  const pelletPool = useRef<FoodPellet[]>(
    Array.from({ length: AQUARIUM_CONFIG.maxTotalPellets }, () => ({
      active: false,
      tankIdx: -1,
      x: 0,
      y: 0,
      z: 0,
      vy: -AQUARIUM_CONFIG.pelletSinkSpeed,
      driftPhase: 0,
      restTimer: 0,
    }))
  );

  // ---------------------------------------------------------------------------
  // 3. TYPED ARRAYS FISH SIMULATION ENGINE (18 Real Species, Local Volume Clamped)
  // ---------------------------------------------------------------------------
  const totalFishCount = useMemo(() => {
    return layout.tanks.reduce((sum, t) => sum + Math.max(4, t.tank.count), 0);
  }, [layout.tanks]);

  const tankFishOffsets = useMemo(() => {
    const starts = new Int32Array(Math.max(1, layout.totalTanks));
    const counts = new Int32Array(Math.max(1, layout.totalTanks));
    let offset = 0;
    layout.tanks.forEach((slot, tIdx) => {
      starts[tIdx] = offset;
      const c = Math.max(4, slot.tank.count);
      counts[tIdx] = c;
      offset += c;
    });
    return { starts, counts };
  }, [layout.totalTanks, layout.tanks]);

  const sim = useMemo(() => {
    const N = Math.max(1, totalFishCount);
    return {
      count: totalFishCount,
      // Local coordinates inside rotated tank volume
      localX: new Float32Array(N),
      localY: new Float32Array(N),
      localZ: new Float32Array(N),
      // Local velocities
      velX: new Float32Array(N),
      velY: new Float32Array(N),
      velZ: new Float32Array(N),
      // World coordinates
      worldX: new Float32Array(N),
      worldY: new Float32Array(N),
      worldZ: new Float32Array(N),
      rotY: new Float32Array(N),
      tankIdx: new Uint8Array(N),
      localFishIdx: new Uint8Array(N),
      behaviorId: new Uint8Array(N), // 0: schooling, 1: mid-water, 2: bottom, 3: surface-glider
      state: new Uint8Array(N),      // 0: WANDER, 1: SEEK_FOOD, 2: EATING
      stateTimer: new Float32Array(N),
      scale: new Float32Array(N),
    };
  }, [totalFishCount]);

  // Initialize fish inside curved tank local bounds
  useEffect(() => {
    let fishIdx = 0;
    layout.tanks.forEach((slot, tIdx) => {
      const count = Math.max(4, slot.tank.count);
      const isBottom = slot.tank.swimBehavior === "bottom";
      const isSurface = slot.tank.swimStyle === "surface-glider";
      const bhv = isBottom ? 2 : isSurface ? 3 : slot.tank.swimBehavior === "schooling" ? 0 : 1;

      for (let i = 0; i < count && fishIdx < sim.count; i++) {
        const lx = (Math.random() - 0.5) * (AQUARIUM_CONFIG.tankWidth - 0.26);
        const lz = (Math.random() - 0.5) * (AQUARIUM_CONFIG.tankDepth - 0.22);
        let ly = (Math.random() - 0.5) * 0.28;

        if (isBottom) {
          ly = AQUARIUM_CONFIG.substrateY + 0.05 + Math.random() * 0.04;
        } else if (isSurface) {
          ly = AQUARIUM_CONFIG.waterSurfaceY - 0.07 + Math.random() * 0.04;
        }

        sim.localX[fishIdx] = lx;
        sim.localY[fishIdx] = ly;
        sim.localZ[fishIdx] = lz;

        const heading = (Math.random() - 0.5) * Math.PI;
        const speed = AQUARIUM_CONFIG.swimSpeedBase * (0.85 + Math.random() * 0.3);
        sim.velX[fishIdx] = Math.sin(heading) * speed;
        sim.velY[fishIdx] = (Math.random() - 0.5) * 0.02;
        sim.velZ[fishIdx] = Math.cos(heading) * speed;
        sim.rotY[fishIdx] = heading;

        sim.tankIdx[fishIdx] = tIdx;
        sim.localFishIdx[fishIdx] = i;
        sim.behaviorId[fishIdx] = bhv;
        sim.state[fishIdx] = 0; // WANDER
        sim.stateTimer[fishIdx] = 0;
        sim.scale[fishIdx] = slot.tank.size || 1.0;

        fishIdx++;
      }
    });
  }, [layout.tanks, sim]);

  // ---------------------------------------------------------------------------
  // 4. MESH GEOMETRIES, MATERIALS & SHADERS (8 Draw Calls Structural Budget)
  // ---------------------------------------------------------------------------
  const speciesGeometries = useMemo(() => {
    const geoms: Record<string, THREE.BufferGeometry> = {};
    layout.tanks.forEach((slot) => {
      if (!geoms[slot.tank.id]) {
        geoms[slot.tank.id] = getCachedFishSpeciesGeometry(slot.tank.look, slot.tank.id);
      }
    });
    return geoms;
  }, [layout.tanks]);

  const plantGeometries = useMemo(() => {
    return {
      vallisneria: createVallisneriaGeometry(),
      "amazon-sword": createAmazonSwordGeometry(),
      "java-fern": createJavaFernGeometry(),
      "stem-rotala": createStemRotalaGeometry(),
      "anubias-wood": createAnubiasGeometry(),
      "floating-pistia": createFloatingPlantGeometry(),
    };
  }, []);

  // Physical Nameplates Canvas Texture Atlas & Merged Geometry
  const { nameplateTexture, nameplateGeometry } = useMemo(() => {
    const atlas = createNameplateAtlas(tanksList);
    const geom = createMergedNameplatesGeometry(layout, atlas.slotUvs);
    return { nameplateTexture: atlas.texture, nameplateGeometry: geom };
  }, [tanksList, layout]);

  // Shared Materials with Vertex Shader Fluid Animation
  const {
    glassMaterial,
    waterVolumeMaterial,
    fishMaterial,
    plantMaterial,
    glowFrameMaterial,
  } = useMemo(() => {
    // 1. Shared Glass Material (depthWrite: false, fixed renderOrder 20)
    const glassMat = new THREE.MeshStandardMaterial({
      color: "#e0f2fe",
      transparent: true,
      opacity: 0.18,
      roughness: 0.06,
      metalness: 0.15,
      depthWrite: false,
    });

    // 2. Shared Water Volume Material
    const waterMat = new THREE.MeshStandardMaterial({
      color: "#0284c7",
      transparent: true,
      opacity: 0.12,
      roughness: 0.1,
      metalness: 0.05,
      depthWrite: false,
    });

    // 3. Shared Fish Material with Vertex-Shader Tail Sway
    const fishMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.35,
      metalness: 0.20,
      side: THREE.DoubleSide,
    });
    fishMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      fishMat.userData.shader = shader;
      shader.vertexShader = `
        uniform float uTime;
        ${shader.vertexShader}
      `;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        float zNorm = clamp(-position.z / 0.24, 0.0, 1.0);
        float sway = sin(uTime * ${AQUARIUM_CONFIG.tailWaveFreq.toFixed(2)} + position.z * 14.0) * (zNorm * zNorm * 0.026);
        transformed.x += sway;
        `
      );
    };

    // 4. Shared Aquatic Plants Material with Vertex-Shader Wave
    const plantMat = new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.45,
      metalness: 0.1,
      side: THREE.DoubleSide,
    });
    plantMat.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = { value: 0 };
      plantMat.userData.shader = shader;
      shader.vertexShader = `
        uniform float uTime;
        ${shader.vertexShader}
      `;
      shader.vertexShader = shader.vertexShader.replace(
        "#include <begin_vertex>",
        `
        #include <begin_vertex>
        float hFactor = clamp(position.y / 0.35, 0.0, 1.0);
        float plantSway = sin(uTime * 2.8 + position.x * 6.0) * (hFactor * hFactor * 0.022);
        transformed.x += plantSway;
        transformed.z += plantSway * 0.5;
        `
      );
    };

    // 5. Targeted Tank Emissive Glow Frame Material
    const glowFrameMat = new THREE.MeshStandardMaterial({
      color: "#38bdf8",
      emissive: "#38bdf8",
      emissiveIntensity: 1.85,
      roughness: 0.2,
      metalness: 0.7,
    });

    return {
      glassMaterial: glassMat,
      waterVolumeMaterial: waterMat,
      fishMaterial: fishMat,
      plantMaterial: plantMat,
      glowFrameMaterial: glowFrameMat,
    };
  }, []);

  // Frame component refs
  const plinthMeshRef = useRef<THREE.InstancedMesh>(null);
  const shelfMeshRef = useRef<THREE.InstancedMesh>(null);
  const postMeshRef = useRef<THREE.InstancedMesh>(null);
  const backPanelMeshRef = useRef<THREE.InstancedMesh>(null);
  const emissiveStripMeshRef = useRef<THREE.InstancedMesh>(null);
  const substrateMeshRef = useRef<THREE.InstancedMesh>(null);
  const waterVolumeMeshRef = useRef<THREE.InstancedMesh>(null);
  const glassMeshRef = useRef<THREE.InstancedMesh>(null);
  const pelletMeshRef = useRef<THREE.InstancedMesh>(null);

  // 6 Plants InstancedMesh References
  const plantVallisneriaRef = useRef<THREE.InstancedMesh>(null);
  const plantAmazonSwordRef = useRef<THREE.InstancedMesh>(null);
  const plantJavaFernRef = useRef<THREE.InstancedMesh>(null);
  const plantStemRotalaRef = useRef<THREE.InstancedMesh>(null);
  const plantAnubiasRef = useRef<THREE.InstancedMesh>(null);
  const plantFloatingPistiaRef = useRef<THREE.InstancedMesh>(null);

  // 18 Fish InstancedMesh References
  const fishMeshRefs = useRef<(THREE.InstancedMesh | null)[]>([]);

  // Subtle Emissive Glow Frame ref
  const glowFrameGroupRef = useRef<THREE.Group>(null);

  // ---------------------------------------------------------------------------
  // 5. INITIALIZE STATIC SCENE MATRICES (Curved Plinth, Shelves, Posts, Plants)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (layout.totalTanks === 0) return;

    // A. Plinth / Foundation Base Segments
    if (plinthMeshRef.current) {
      layout.plinthSegments.forEach((seg, i) => {
        _scratchPos.set(...seg.worldPos);
        _scratchQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), seg.rotationY);
        _scratchScale.set(seg.width, seg.height, seg.depth);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
        plinthMeshRef.current!.setMatrixAt(i, _scratchMat);
      });
      plinthMeshRef.current.count = layout.plinthSegments.length;
      plinthMeshRef.current.instanceMatrix.needsUpdate = true;
      plinthMeshRef.current.computeBoundingSphere();
    }

    // B. Tier Shelves
    if (shelfMeshRef.current) {
      layout.shelves.forEach((s, i) => {
        _scratchPos.set(...s.worldPos);
        _scratchQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), s.rotationY);
        _scratchScale.set(s.width, s.height, s.depth);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
        shelfMeshRef.current!.setMatrixAt(i, _scratchMat);
      });
      shelfMeshRef.current.count = layout.shelves.length;
      shelfMeshRef.current.instanceMatrix.needsUpdate = true;
      shelfMeshRef.current.computeBoundingSphere();
    }

    // C. Upright Structural Posts
    if (postMeshRef.current) {
      layout.posts.forEach((p, i) => {
        _scratchPos.set(...p.worldPos);
        _scratchQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.rotationY);
        _scratchScale.set(0.08, p.height, 0.08);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
        postMeshRef.current!.setMatrixAt(i, _scratchMat);
      });
      postMeshRef.current.count = layout.posts.length;
      postMeshRef.current.instanceMatrix.needsUpdate = true;
      postMeshRef.current.computeBoundingSphere();
    }

    // D. Back Panels behind top tier
    if (backPanelMeshRef.current) {
      layout.backPanels.forEach((bp, i) => {
        _scratchPos.set(...bp.worldPos);
        _scratchQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), bp.rotationY);
        _scratchScale.set(bp.width, bp.height, 0.06);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
        backPanelMeshRef.current!.setMatrixAt(i, _scratchMat);
      });
      backPanelMeshRef.current.count = layout.backPanels.length;
      backPanelMeshRef.current.instanceMatrix.needsUpdate = true;
      backPanelMeshRef.current.computeBoundingSphere();
    }

    // E. Overhead Emissive LED Strip Lights (directly above each tank)
    if (emissiveStripMeshRef.current) {
      layout.tanks.forEach((slot, i) => {
        const [tx, ty, tz] = slot.worldPos;
        const stripY = ty + AQUARIUM_CONFIG.tankHeight * 0.5 + 0.12;
        _scratchPos.set(tx, stripY, tz);
        _scratchQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), slot.rotationY);
        _scratchScale.set(AQUARIUM_CONFIG.tankWidth * 0.88, 0.035, AQUARIUM_CONFIG.tankDepth * 0.35);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
        emissiveStripMeshRef.current!.setMatrixAt(i, _scratchMat);
      });
      emissiveStripMeshRef.current.count = layout.totalTanks;
      emissiveStripMeshRef.current.instanceMatrix.needsUpdate = true;
      emissiveStripMeshRef.current.computeBoundingSphere();
    }

    // F. Tanks: Substrates, Water Volumes, Glass Boxes
    if (substrateMeshRef.current && waterVolumeMeshRef.current && glassMeshRef.current) {
      layout.tanks.forEach((slot, i) => {
        const [tx, ty, tz] = slot.worldPos;
        const rotY = slot.rotationY;
        const { tankWidth, tankDepth, tankHeight, substrateHeight } = AQUARIUM_CONFIG;

        // Substrate gravel bed
        _scratchPos.set(tx, ty - tankHeight * 0.5 + substrateHeight * 0.5, tz);
        _scratchQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
        _scratchScale.set(tankWidth - 0.04, substrateHeight, tankDepth - 0.04);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
        substrateMeshRef.current!.setMatrixAt(i, _scratchMat);
        substrateMeshRef.current!.setColorAt(i, _scratchColor.set(slot.tank.substrateColor));

        // Water volume inside tank
        _scratchPos.set(tx, ty + 0.01, tz);
        _scratchScale.set(tankWidth - 0.03, tankHeight - substrateHeight - 0.03, tankDepth - 0.03);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
        waterVolumeMeshRef.current!.setMatrixAt(i, _scratchMat);
        waterVolumeMeshRef.current!.setColorAt(i, _scratchColor.set(slot.tank.waterTint));

        // Glass box
        _scratchPos.set(tx, ty, tz);
        _scratchScale.set(tankWidth, tankHeight, tankDepth);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
        glassMeshRef.current!.setMatrixAt(i, _scratchMat);
      });

      substrateMeshRef.current.count = layout.totalTanks;
      substrateMeshRef.current.instanceMatrix.needsUpdate = true;
      if (substrateMeshRef.current.instanceColor) substrateMeshRef.current.instanceColor.needsUpdate = true;
      substrateMeshRef.current.computeBoundingSphere();

      waterVolumeMeshRef.current.count = layout.totalTanks;
      waterVolumeMeshRef.current.instanceMatrix.needsUpdate = true;
      if (waterVolumeMeshRef.current.instanceColor) waterVolumeMeshRef.current.instanceColor.needsUpdate = true;
      waterVolumeMeshRef.current.computeBoundingSphere();

      glassMeshRef.current.count = layout.totalTanks;
      glassMeshRef.current.instanceMatrix.needsUpdate = true;
      glassMeshRef.current.computeBoundingSphere();
    }

    // G. Real Aquatic Plants inside rotated curved tanks (>= 6 plants per tank)
    if (
      plantVallisneriaRef.current &&
      plantAmazonSwordRef.current &&
      plantJavaFernRef.current &&
      plantStemRotalaRef.current &&
      plantAnubiasRef.current &&
      plantFloatingPistiaRef.current
    ) {
      let valIdx = 0;
      let swordIdx = 0;
      let fernIdx = 0;
      let stemIdx = 0;
      let anubiasIdx = 0;
      let floatIdx = 0;

      layout.tanks.forEach((slot) => {
        const [tx, ty, tz] = slot.worldPos;
        const theta = slot.columnAngle;
        const pCount = Math.max(6, slot.tank.plantCount);
        const types = slot.tank.plantTypes && slot.tank.plantTypes.length > 0
          ? slot.tank.plantTypes
          : (["vallisneria", "amazon-sword", "java-fern"] as AquariumPlantType[]);

        const subY = ty - AQUARIUM_CONFIG.tankHeight * 0.5 + AQUARIUM_CONFIG.substrateHeight;

        for (let p = 0; p < pCount; p++) {
          const plantType = types[p % types.length];
          const isFloating = plantType === "floating-pistia";

          // Local coordinates inside the rotated tank
          const lx = -0.42 + (p / (pCount - 1)) * 0.84;
          const lz = Math.sin(p * 2.1 + slot.globalIndex) * 0.16;
          const py = isFloating ? ty + 0.24 : subY;

          // Transform to world coordinates using tank rotation
          const cosT = Math.cos(theta);
          const sinT = Math.sin(theta);
          const wx = tx + lx * cosT + lz * sinT;
          const wz = tz - lx * sinT + lz * cosT;

          const pScale = 0.85 + (p % 3) * 0.15;
          _scratchPos.set(wx, py, wz);
          _scratchQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), theta + Math.PI + p * 1.4);
          _scratchScale.set(pScale, pScale, pScale);
          _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);

          if (plantType === "vallisneria" && valIdx < 120) {
            plantVallisneriaRef.current!.setMatrixAt(valIdx++, _scratchMat);
          } else if (plantType === "amazon-sword" && swordIdx < 120) {
            plantAmazonSwordRef.current!.setMatrixAt(swordIdx++, _scratchMat);
          } else if (plantType === "java-fern" && fernIdx < 120) {
            plantJavaFernRef.current!.setMatrixAt(fernIdx++, _scratchMat);
          } else if (plantType === "stem-rotala" && stemIdx < 120) {
            plantStemRotalaRef.current!.setMatrixAt(stemIdx++, _scratchMat);
          } else if (plantType === "anubias-wood" && anubiasIdx < 120) {
            plantAnubiasRef.current!.setMatrixAt(anubiasIdx++, _scratchMat);
          } else if (isFloating && floatIdx < 120) {
            plantFloatingPistiaRef.current!.setMatrixAt(floatIdx++, _scratchMat);
          }
        }
      });

      plantVallisneriaRef.current.count = valIdx;
      plantAmazonSwordRef.current.count = swordIdx;
      plantJavaFernRef.current.count = fernIdx;
      plantStemRotalaRef.current.count = stemIdx;
      plantAnubiasRef.current.count = anubiasIdx;
      plantFloatingPistiaRef.current.count = floatIdx;

      plantVallisneriaRef.current.instanceMatrix.needsUpdate = true;
      plantAmazonSwordRef.current.instanceMatrix.needsUpdate = true;
      plantJavaFernRef.current.instanceMatrix.needsUpdate = true;
      plantStemRotalaRef.current.instanceMatrix.needsUpdate = true;
      plantAnubiasRef.current.instanceMatrix.needsUpdate = true;
      plantFloatingPistiaRef.current.instanceMatrix.needsUpdate = true;

      plantVallisneriaRef.current.computeBoundingSphere();
      plantAmazonSwordRef.current.computeBoundingSphere();
      plantJavaFernRef.current.computeBoundingSphere();
      plantStemRotalaRef.current.computeBoundingSphere();
      plantAnubiasRef.current.computeBoundingSphere();
      plantFloatingPistiaRef.current.computeBoundingSphere();
    }
  }, [layout]);

  // ---------------------------------------------------------------------------
  // 6. FEEDING MECHANICS (E drops food into targeted tank only, 1.5s cooldown)
  // ---------------------------------------------------------------------------
  const feedTargetedTank = useCallback((overrideIdx?: number) => {
    const targetIdx = typeof overrideIdx === "number" ? overrideIdx : targetedTankIdxRef.current;
    if (targetIdx === null || targetIdx < 0 || targetIdx >= layout.totalTanks) return false;

    // Check tank cooldown
    if (feedCooldownsRef.current[targetIdx] > 0) return false;

    feedCooldownsRef.current[targetIdx] = AQUARIUM_CONFIG.feedCooldownSec;
    totalFeedsCountRef.current++;

    const slot = layout.tanks[targetIdx];
    const [tx, ty, tz] = slot.worldPos;
    const theta = slot.columnAngle;
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    // Count existing active pellets in this tank to enforce 12-pellet cap
    let existingInTank = 0;
    for (let i = 0; i < pelletPool.current.length; i++) {
      if (pelletPool.current[i].active && pelletPool.current[i].tankIdx === targetIdx) {
        existingInTank++;
      }
    }

    const availableSlots = Math.max(0, AQUARIUM_CONFIG.maxPelletsPerTank - existingInTank);
    const pelletsToSpawn = Math.min(
      availableSlots,
      AQUARIUM_CONFIG.pelletsPerFeedMin +
        Math.floor(Math.random() * (AQUARIUM_CONFIG.pelletsPerFeedMax - AQUARIUM_CONFIG.pelletsPerFeedMin + 1))
    );

    let spawned = 0;
    for (let i = 0; i < pelletPool.current.length && spawned < pelletsToSpawn; i++) {
      const p = pelletPool.current[i];
      if (!p.active) {
        p.active = true;
        p.tankIdx = targetIdx;
        // Local random spread inside tank
        const lx = (Math.random() - 0.5) * (AQUARIUM_CONFIG.tankWidth - 0.28);
        const lz = (Math.random() - 0.5) * (AQUARIUM_CONFIG.tankDepth - 0.22);
        // Transform to world coordinates
        p.x = tx + lx * cosT + lz * sinT;
        p.y = ty + AQUARIUM_CONFIG.waterSurfaceY - 0.02; // Water surface
        p.z = tz - lx * sinT + lz * cosT;
        p.vy = -AQUARIUM_CONFIG.pelletSinkSpeed * (0.85 + Math.random() * 0.3);
        p.driftPhase = Math.random() * Math.PI * 2;
        p.restTimer = 0;
        spawned++;
      }
    }

    return spawned > 0;
  }, [layout]);

  // Central interactionManager registration for the targeted tank
  const currentRegisteredTargetRef = useRef<number | null>(null);
  const unregisterInteractionRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    return () => {
      unregisterInteractionRef.current?.();
      unregisterInteractionRef.current = null;
    };
  }, []);

  // Keyboard listener for KeyE (direct trigger as well as central interactionManager)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.code === "KeyE") {
        const activeEl = document.activeElement as HTMLElement | null;
        const tag = activeEl?.tagName?.toLowerCase();
        if (tag === "input" || tag === "textarea" || activeEl?.isContentEditable) return;
        if (targetedTankIdxRef.current !== null) {
          feedTargetedTank(targetedTankIdxRef.current);
        }
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [feedTargetedTank]);

  // ---------------------------------------------------------------------------
  // 7. E2E TELEMETRY EXPOSURE (window.__aquarium & window.__aquariumHall)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
      const api = {
        computeLayout: (tList: AquariumTank[]) => computeAquariumLayout(tList),
        getTelemetry: () => {
          const targetedIdx = targetedTankIdxRef.current;
          const activePellets = pelletPool.current.filter((p) => p.active);
          const targetedSlot = targetedIdx !== null ? layout.tanks[targetedIdx] : null;
          return {
            totalTanks: layout.totalTanks,
            totalTiers: layout.totalTiers,
            tanksPerTier: layout.tanksPerTier,
            totalFishCount,
            targetedTankIndex: targetedIdx,
            targetedTankId: targetedSlot ? targetedSlot.tank.id : null,
            targetedTankName: targetedSlot ? targetedSlot.tank.commonName : null,
            activePelletsCount: activePellets.length,
            totalFeeds: totalFeedsCountRef.current,
            viewingSpot: layout.viewingSpot,
            playerPos: playerPosRef?.current ? [playerPosRef.current.x, playerPosRef.current.y, playerPosRef.current.z] : null,
            rayOrigin: [rayOriginRef.current.x, rayOriginRef.current.y, rayOriginRef.current.z],
            rayDir: [rayDirRef.current.x, rayDirRef.current.y, rayDirRef.current.z],
          };
        },
        tanks: layout.tanks.map((s, idx) => ({
          idx,
          id: s.tank.id,
          commonName: s.tank.commonName,
          scientificName: s.tank.scientificName,
          worldPos: s.worldPos,
          rotationY: s.rotationY,
          columnAngle: s.columnAngle,
          tierIndex: s.tierIndex,
          columnIndex: s.columnIndex,
          fishCount: Math.max(4, s.tank.count),
          plantCount: Math.max(6, s.tank.plantCount),
          plantTypes: s.tank.plantTypes,
          swimStyle: s.tank.swimStyle,
          swimBehavior: s.tank.swimBehavior,
        })),
        feedTargetedTank: () => feedTargetedTank(),
        feedTankByIndex: (idx: number) => feedTargetedTank(idx),
        getActivePellets: () => pelletPool.current.filter((p) => p.active),
        getAimDiagnostics: () => lastAimDebugRef.current,
        getFishStates: () => {
          const res = [];
          for (let i = 0; i < sim.count; i++) {
            res.push({
              tankIdx: sim.tankIdx[i],
              state: sim.state[i],
              x: sim.worldX[i],
              y: sim.worldY[i],
              z: sim.worldZ[i],
              velX: sim.velX[i],
              velY: sim.velY[i],
              velZ: sim.velZ[i],
            });
          }
          return res;
        },
      };

      const win = window as unknown as { __aquarium?: unknown; __aquariumHall?: unknown };
      win.__aquarium = api;
      win.__aquariumHall = api;
    }
  }, [layout, totalFishCount, feedTargetedTank, sim, playerPosRef]);

  // ---------------------------------------------------------------------------
  // 8. 60FPS SIMULATION LOOP (Targeting Ray, Pellet Physics, Fish Swarming)
  // Distance Culling: Simulation completely freezes beyond 25m!
  // ---------------------------------------------------------------------------
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const time = state.clock.getElapsedTime();
    const nowMs = performance.now();

    // Update vertex shader time uniforms
    if (fishMaterial.userData.shader) {
      fishMaterial.userData.shader.uniforms.uTime.value = time;
    }
    if (plantMaterial.userData.shader) {
      plantMaterial.userData.shader.uniforms.uTime.value = time;
    }

    // Distance Culling Check: freeze simulation when player is > 25m from viewing spot
    const playerPos = playerPosRef?.current;
    if (playerPos) {
      const distToHall = Math.hypot(
        playerPos.x - AQUARIUM_CONFIG.viewingSpot[0],
        playerPos.z - AQUARIUM_CONFIG.viewingSpot[2]
      );
      if (distToHall > AQUARIUM_CONFIG.cullingDistance) {
        return; // CULLED
      }
    }

    // --- A. TARGET SELECTION (Ray-to-tank distance within 4m with hysteresis) ---
    // Cast ray from camera view direction (works seamlessly in both LOOK and FREE third-person modes)
    const rayOrigin = state.camera.position;
    state.camera.getWorldDirection(_scratchAimDir);
    const rayDir = _scratchAimDir;
    rayOriginRef.current.copy(rayOrigin);
    rayDirRef.current.copy(rayDir);

    let candidateIdx: number | null = null;
    let bestScore = Infinity;
    const debugList: Array<Record<string, unknown>> = [];

    if (playerPos) {
      for (let t = 0; t < layout.totalTanks; t++) {
        const slot = layout.tanks[t];
        const [tx, ty, tz] = slot.worldPos;

        // Player must be within 4m horizontal distance of tank
        const horizDist = Math.hypot(playerPos.x - tx, playerPos.z - tz);
        if (horizDist > AQUARIUM_CONFIG.aimMaxDistance) {
          debugList.push({ t, name: slot.tank.commonName, reject: "horizDist > 4m", horizDist });
          continue;
        }

        // Vector from ray origin to tank center
        _scratchVec.set(tx - rayOrigin.x, ty - rayOrigin.y, tz - rayOrigin.z);
        const proj = _scratchVec.dot(rayDir);
        if (proj < 0.2) {
          debugList.push({ t, name: slot.tank.commonName, reject: "proj < 0.2 (behind)", proj });
          continue;
        }

        const perpDistSq = Math.max(0, _scratchVec.lengthSq() - proj * proj);
        const perpDist = Math.sqrt(perpDistSq);
        if (perpDist > 2.2) {
          debugList.push({ t, name: slot.tank.commonName, reject: "perpDist > 2.2m", perpDist });
          continue;
        }

        // Score: perpendicular distance to crosshair ray heavily prioritized
        const score = perpDist * 2.5 + horizDist * 0.15;
        debugList.push({ t, name: slot.tank.commonName, score, perpDist, horizDist, proj });

        if (score < bestScore) {
          bestScore = score;
          candidateIdx = t;
        }
      }
    }
    lastAimDebugRef.current = debugList;

    // Hysteresis: prevent flicker between immediate neighboring tanks
    const currentTarget = targetedTankIdxRef.current;
    if (currentTarget !== null && candidateIdx !== null && candidateIdx !== currentTarget && playerPos) {
      const prevSlot = layout.tanks[currentTarget];
      const candSlot = layout.tanks[candidateIdx];
      // Only apply hysteresis if previous target is an immediate neighbor
      const isNeighbor =
        Math.abs(candSlot.columnIndex - prevSlot.columnIndex) <= 1 &&
        Math.abs(candSlot.tierIndex - prevSlot.tierIndex) <= 1;

      if (isNeighbor) {
        _scratchVec.set(
          prevSlot.worldPos[0] - rayOrigin.x,
          prevSlot.worldPos[1] - rayOrigin.y,
          prevSlot.worldPos[2] - rayOrigin.z
        );
        const prevProj = _scratchVec.dot(rayDir);
        if (prevProj > 0.2) {
          const prevPerpDist = Math.sqrt(Math.max(0, _scratchVec.lengthSq() - prevProj * prevProj));
          const prevHorizDist = Math.hypot(playerPos.x - prevSlot.worldPos[0], playerPos.z - prevSlot.worldPos[2]);
          const prevScore = prevPerpDist * 2.5 + prevHorizDist * 0.15;
          // Keep current target only if previous target is still close to crosshair
          if (prevPerpDist < 0.70 && bestScore > prevScore - 0.25) {
            candidateIdx = currentTarget; // Keep previous target
          }
        }
      }
    }

    targetedTankIdxRef.current = candidateIdx;

    // Position Subtle Emissive Glow Frame around targeted tank
    if (glowFrameGroupRef.current) {
      if (candidateIdx !== null) {
        const slot = layout.tanks[candidateIdx];
        glowFrameGroupRef.current.position.set(...slot.worldPos);
        glowFrameGroupRef.current.rotation.y = slot.rotationY;
        glowFrameGroupRef.current.visible = true;
      } else {
        glowFrameGroupRef.current.visible = false;
      }
    }

    // Dynamically register ONLY the targeted tank in central interactionManager (Rule 8)
    if (candidateIdx !== currentRegisteredTargetRef.current) {
      unregisterInteractionRef.current?.();
      unregisterInteractionRef.current = null;
      currentRegisteredTargetRef.current = candidateIdx;

      if (candidateIdx !== null) {
        const slot = layout.tanks[candidateIdx];
        const unsub = interactionManager.register({
          id: `fish-tank-${slot.tank.id}`,
          districtId: "green-valley",
          kind: "Fish Tank",
          title: `Feed ${slot.tank.commonName} (${slot.tank.scientificName})`,
          verb: "Feed",
          anchor: [slot.worldPos[0], slot.worldPos[1], slot.worldPos[2]],
          floatingMarkerOffset: [0, AQUARIUM_CONFIG.tankHeight * 0.5 + 0.36, 0],
          radius: 4.2,
          onInteract: () => {
            feedTargetedTank(candidateIdx);
          },
        });
        unregisterInteractionRef.current = unsub;
        if (playerPos) {
          interactionManager.updateProximity(playerPos, true);
        }
      } else if (playerPos) {
        interactionManager.updateProximity(playerPos, true);
      }
    }

    // Update cooldown timers
    for (let t = 0; t < layout.totalTanks; t++) {
      if (feedCooldownsRef.current[t] > 0) {
        feedCooldownsRef.current[t] = Math.max(0, feedCooldownsRef.current[t] - dt);
      }
    }

    // Throttle React state
    if (nowMs - lastHudUpdateRef.current > 120) {
      lastHudUpdateRef.current = nowMs;
      setTargetedTankState(candidateIdx !== null ? layout.tanks[candidateIdx].tank : null);
    }

    // --- B. FOOD PELLETS SIMULATION ---
    let activePelletCount = 0;
    const pool = pelletPool.current;

    for (let pIdx = 0; pIdx < pool.length; pIdx++) {
      const p = pool[pIdx];
      if (!p.active) continue;

      const slot = layout.tanks[p.tankIdx];
      const [, ty] = slot.worldPos;
      const subWorldY = ty + AQUARIUM_CONFIG.substrateY + 0.02;

      // If still falling above substrate
      if (p.y > subWorldY) {
        p.y += p.vy * dt;
        p.driftPhase += dt * 3.2;
        p.x += Math.sin(p.driftPhase) * 0.006 * dt;
      } else {
        // Rests on substrate gravel, dissolves after 15s
        p.y = subWorldY;
        p.restTimer += dt;
        if (p.restTimer >= AQUARIUM_CONFIG.pelletDissolveSec) {
          p.active = false;
          continue;
        }
      }

      // Update pellet instanced matrix
      if (pelletMeshRef.current) {
        _scratchPos.set(p.x, p.y, p.z);
        _scratchQuat.identity();
        _scratchScale.set(0.012, 0.012, 0.012);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);
        pelletMeshRef.current.setMatrixAt(activePelletCount, _scratchMat);
      }
      activePelletCount++;
    }

    if (pelletMeshRef.current) {
      pelletMeshRef.current.count = activePelletCount;
      pelletMeshRef.current.instanceMatrix.needsUpdate = true;
      if (activePelletCount > 0) {
        pelletMeshRef.current.computeBoundingSphere();
      }
    }

    // --- C. PER-SPECIES INSTANCED FISH SIMULATION & SWIMMING ---
    for (let t = 0; t < layout.totalTanks; t++) {
      const slot = layout.tanks[t];
      const fishMesh = fishMeshRefs.current[t];
      if (!fishMesh) continue;

      const [tx, ty, tz] = slot.worldPos;
      const theta = slot.columnAngle;
      const cosT = Math.cos(theta);
      const sinT = Math.sin(theta);

      const startF = tankFishOffsets.starts[t];
      const countF = tankFishOffsets.counts[t];

      // Local tank volume bounds
      const halfW = (AQUARIUM_CONFIG.tankWidth - 0.24) * 0.5;
      const halfD = (AQUARIUM_CONFIG.tankDepth - 0.22) * 0.5;
      const subLocalY = AQUARIUM_CONFIG.substrateY + 0.05;
      const surfLocalY = AQUARIUM_CONFIG.waterSurfaceY - 0.04;

      for (let f = 0; f < countF; f++) {
        const idx = startF + f;
        const bhv = sim.behaviorId[idx];
        const stateCode = sim.state[idx];

        let lx = sim.localX[idx];
        let ly = sim.localY[idx];
        let lz = sim.localZ[idx];
        let vx = sim.velX[idx];
        let vy = sim.velY[idx];
        let vz = sim.velZ[idx];

        // Current world position of this fish
        const wx = tx + lx * cosT + lz * sinT;
        const wy = ty + ly;
        const wz = tz - lx * sinT + lz * cosT;

        // 1. Feeding Detection: seek pellets IN THIS TANK ONLY
        let targetPellet: FoodPellet | null = null;
        let closestDist = AQUARIUM_CONFIG.seekRadius;

        for (let pIdx = 0; pIdx < pool.length; pIdx++) {
          const p = pool[pIdx];
          if (p.active && p.tankIdx === t) {
            const d = Math.hypot(p.x - wx, p.y - wy, p.z - wz);
            if (d < closestDist) {
              closestDist = d;
              targetPellet = p;
            }
          }
        }

        if (targetPellet && stateCode !== 2) {
          // Switch to SEEK_FOOD
          sim.state[idx] = 1;

          // Convert target pellet world position to local tank coordinates
          const pdx = targetPellet.x - tx;
          const pdz = targetPellet.z - tz;
          const targetLx = pdx * cosT - pdz * sinT;
          const targetLz = pdx * sinT + pdz * cosT;
          const targetLy = targetPellet.y - ty;

          const dx = targetLx - lx;
          const dy = targetLy - ly;
          const dz = targetLz - lz;
          const dLen = Math.hypot(dx, dy, dz) || 1;

          const seekSpeed = AQUARIUM_CONFIG.swimSpeedSeek;
          vx = (dx / dLen) * seekSpeed;
          vy = (dy / dLen) * seekSpeed * 0.7;
          vz = (dz / dLen) * seekSpeed;

          // Eat pellet on contact
          if (closestDist < AQUARIUM_CONFIG.eatRadius) {
            targetPellet.active = false;
            sim.state[idx] = 2; // EATING
            sim.stateTimer[idx] = 0.45; // Brief eating pause
          }
        } else if (stateCode === 2) {
          // Eating state pause
          sim.stateTimer[idx] -= dt;
          vx *= 0.82;
          vy *= 0.82;
          vz *= 0.82;
          if (sim.stateTimer[idx] <= 0) {
            sim.state[idx] = 0; // Return to WANDER
          }
        } else {
          // 2. Normal Wandering Swimming
          const curSpeed = Math.hypot(vx, vz);
          if (curSpeed < 0.05) {
            const h = Math.random() * Math.PI * 2;
            vx = Math.sin(h) * AQUARIUM_CONFIG.swimSpeedBase;
            vz = Math.cos(h) * AQUARIUM_CONFIG.swimSpeedBase;
          }

          // Boundary bounce inside local volume
          if (lx < -halfW) vx = Math.abs(vx) * 0.9 + 0.05;
          if (lx > halfW) vx = -Math.abs(vx) * 0.9 - 0.05;
          if (lz < -halfD) vz = Math.abs(vz) * 0.9 + 0.05;
          if (lz > halfD) vz = -Math.abs(vz) * 0.9 - 0.05;

          // Depth bounds per behavior
          if (bhv === 2) {
            // Bottom dwellers (Corydoras, Plecos, Loaches): hug substrate
            const targetSubY = subLocalY + 0.01 + Math.sin(f + time * 1.5) * 0.015;
            vy = (targetSubY - ly) * 2.5;
          } else if (bhv === 3) {
            // Surface glider (Silver Arowana): cruise water top
            const targetSurfY = surfLocalY - 0.03 + Math.sin(time * 1.2) * 0.015;
            vy = (targetSurfY - ly) * 2.0;
          } else {
            // Schoolers & mid-water
            if (ly < subLocalY + 0.05) vy = Math.abs(vy) + 0.02;
            if (ly > surfLocalY - 0.04) vy = -Math.abs(vy) - 0.02;
          }
        }

        // Integrate local positions
        lx += vx * dt;
        ly += vy * dt;
        lz += vz * dt;

        sim.localX[idx] = lx;
        sim.localY[idx] = ly;
        sim.localZ[idx] = lz;
        sim.velX[idx] = vx;
        sim.velY[idx] = vy;
        sim.velZ[idx] = vz;

        // Convert updated local to world position
        const updatedWx = tx + lx * cosT + lz * sinT;
        const updatedWy = ty + ly;
        const updatedWz = tz - lx * sinT + lz * cosT;

        sim.worldX[idx] = updatedWx;
        sim.worldY[idx] = updatedWy;
        sim.worldZ[idx] = updatedWz;

        // Heading in world coordinates along velocity
        const worldVx = vx * cosT + vz * sinT;
        const worldVz = -vx * sinT + vz * cosT;
        const targetRotY = Math.atan2(worldVx, -worldVz);
        sim.rotY[idx] = targetRotY;

        // Compose fish instance matrix
        _scratchPos.set(updatedWx, updatedWy, updatedWz);
        _scratchQuat.setFromEuler(_scratchEuler.set(0, targetRotY, 0));
        const s = sim.scale[idx] * (stateCode === 2 ? 1.15 : 1.0); // Mouth pop on eating
        _scratchScale.set(s, s, s);
        _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);

        fishMesh.setMatrixAt(f, _scratchMat);
      }

      fishMesh.instanceMatrix.needsUpdate = true;
      if (!fishMesh.boundingSphere || fishMesh.boundingSphere.radius <= 0.5) {
        fishMesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(...slot.worldPos), 1.25);
      }
    }
  });

  return (
    <group name="aquarium-curved-gallery">
      {/* =======================================================================
          1. VIEWING SPOT AT ARC CENTRE WITH SUBTLE FLOOR RING
         ======================================================================= */}
      <mesh
        position={[layout.viewingSpot[0], layout.viewingSpot[1] + 0.015, layout.viewingSpot[2]]}
        rotation={[-Math.PI / 2, 0, 0]}
        receiveShadow
      >
        <ringGeometry
          args={[
            AQUARIUM_CONFIG.viewingRingRadius - AQUARIUM_CONFIG.viewingRingWidth,
            AQUARIUM_CONFIG.viewingRingRadius,
            48,
          ]}
        />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={0.8}
          roughness={0.4}
          metalness={0.7}
          transparent
          opacity={0.75}
        />
      </mesh>

      {/* =======================================================================
          2. RAPID SOLID COLLIDERS (Matched cuboids per column per tier + rear)
         ======================================================================= */}
      <RigidBody type="fixed" colliders={false}>
        {layout.colliders.map((c) => (
          <CuboidCollider
            key={c.colliderKey}
            position={c.worldPos}
            rotation={[0, c.rotationY, 0]}
            args={c.halfExtents}
          />
        ))}
      </RigidBody>

      {/* =======================================================================
          3. 8-DRAW-CALL ARCHITECTURAL STRUCTURE & TANKS
         ======================================================================= */}
      {/* Call 1: Stepped Foundation Plinth Segments */}
      <instancedMesh
        ref={plinthMeshRef}
        args={[undefined, undefined, Math.max(1, layout.plinthSegments.length)]}
        receiveShadow
        castShadow={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1e293b" roughness={0.75} metalness={0.25} />
      </instancedMesh>

      {/* Call 2: Tier Shelves */}
      <instancedMesh
        ref={shelfMeshRef}
        args={[undefined, undefined, Math.max(1, layout.shelves.length)]}
        receiveShadow
        castShadow={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#334155" roughness={0.7} metalness={0.3} />
      </instancedMesh>

      {/* Call 3: Upright Support Posts */}
      <instancedMesh
        ref={postMeshRef}
        args={[undefined, undefined, Math.max(1, layout.posts.length)]}
        receiveShadow
        castShadow={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#0f172a" roughness={0.6} metalness={0.5} />
      </instancedMesh>

      {/* Call 4: Curved Back Panels behind top tier */}
      <instancedMesh
        ref={backPanelMeshRef}
        args={[undefined, undefined, Math.max(1, layout.backPanels.length)]}
        receiveShadow
        castShadow={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial color="#1e293b" roughness={0.85} metalness={0.2} />
      </instancedMesh>

      {/* Call 5: Emissive LED Lighting Strips (Overhead each tank) */}
      <instancedMesh
        ref={emissiveStripMeshRef}
        args={[undefined, undefined, Math.max(1, layout.totalTanks)]}
        castShadow={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={1.45}
          roughness={0.2}
        />
      </instancedMesh>

      {/* Call 6: Substrate Gravel Beds */}
      <instancedMesh
        ref={substrateMeshRef}
        args={[undefined, undefined, Math.max(1, layout.totalTanks)]}
        receiveShadow
        castShadow={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial roughness={0.9} metalness={0.05} />
      </instancedMesh>

      {/* Call 7: Tinted Water Volumes */}
      <instancedMesh
        ref={waterVolumeMeshRef}
        args={[undefined, undefined, Math.max(1, layout.totalTanks)]}
        material={waterVolumeMaterial}
        castShadow={false}
      >
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>

      {/* Call 8: Shared Tank Glass Boxes (renderOrder: 20, depthWrite: false) */}
      <instancedMesh
        ref={glassMeshRef}
        args={[undefined, undefined, Math.max(1, layout.totalTanks)]}
        material={glassMaterial}
        renderOrder={20}
        castShadow={false}
        onClick={(e) => {
          e.stopPropagation();
          if (targetedTankIdxRef.current !== null) {
            feedTargetedTank(targetedTankIdxRef.current);
          }
        }}
      >
        <boxGeometry args={[1, 1, 1]} />
      </instancedMesh>

      {/* =======================================================================
          4. PHYSICAL NAMEPLATES (Single Texture Atlas, 1 Merged Quad Geometry)
         ======================================================================= */}
      <mesh geometry={nameplateGeometry} castShadow={false}>
        <meshStandardMaterial
          map={nameplateTexture}
          emissive="#ffffff"
          emissiveMap={nameplateTexture}
          emissiveIntensity={0.55}
          roughness={0.3}
          metalness={0.2}
          side={THREE.DoubleSide}
        />
      </mesh>

      {/* =======================================================================
          5. 6 INSTANCED AQUATIC PLANTS
         ======================================================================= */}
      <instancedMesh
        ref={plantVallisneriaRef}
        args={[plantGeometries.vallisneria, plantMaterial, 120]}
        castShadow={false}
      />
      <instancedMesh
        ref={plantAmazonSwordRef}
        args={[plantGeometries["amazon-sword"], plantMaterial, 120]}
        castShadow={false}
      />
      <instancedMesh
        ref={plantJavaFernRef}
        args={[plantGeometries["java-fern"], plantMaterial, 120]}
        castShadow={false}
      />
      <instancedMesh
        ref={plantStemRotalaRef}
        args={[plantGeometries["stem-rotala"], plantMaterial, 120]}
        castShadow={false}
      />
      <instancedMesh
        ref={plantAnubiasRef}
        args={[plantGeometries["anubias-wood"], plantMaterial, 120]}
        castShadow={false}
      />
      <instancedMesh
        ref={plantFloatingPistiaRef}
        args={[plantGeometries["floating-pistia"], plantMaterial, 120]}
        castShadow={false}
      />

      {/* =======================================================================
          6. 18 REAL FISH SPECIES (One InstancedMesh per Species)
         ======================================================================= */}
      {layout.tanks.map((slot, sIdx) => {
        const geom = speciesGeometries[slot.tank.id];
        if (!geom) return null;
        return (
          <instancedMesh
            key={`fish-${slot.tank.id}`}
            ref={(el) => {
              fishMeshRefs.current[sIdx] = el;
            }}
            args={[geom, fishMaterial, Math.max(4, slot.tank.count)]}
            castShadow={false}
          />
        );
      })}

      {/* =======================================================================
          7. INSTANCED FOOD PELLETS POOL
         ======================================================================= */}
      <instancedMesh
        ref={pelletMeshRef}
        args={[undefined, undefined, AQUARIUM_CONFIG.maxTotalPellets]}
        castShadow={false}
      >
        <sphereGeometry args={[1.0, 6, 6]} />
        <meshStandardMaterial
          color="#f59e0b"
          roughness={0.5}
          emissive="#f59e0b"
          emissiveIntensity={0.6}
        />
      </instancedMesh>

      {/* =======================================================================
          8. SUBTLE EMISSIVE GLOW FRAME AROUND TARGETED TANK
         ======================================================================= */}
      <group ref={glowFrameGroupRef} visible={false}>
        {/* Top & Bottom Beveled Glowing Rims */}
        {[-1, 1].map((sideY) => (
          <mesh
            key={`glow-rim-y-${sideY}`}
            position={[0, sideY * (AQUARIUM_CONFIG.tankHeight * 0.5 + 0.01), 0]}
            material={glowFrameMaterial}
          >
            <boxGeometry
              args={[
                AQUARIUM_CONFIG.tankWidth + 0.03,
                0.02,
                AQUARIUM_CONFIG.tankDepth + 0.03,
              ]}
            />
          </mesh>
        ))}
        {/* Left & Right Glowing Corner Pillars */}
        {[-1, 1].map((sideX) => (
          <mesh
            key={`glow-rim-x-${sideX}`}
            position={[sideX * (AQUARIUM_CONFIG.tankWidth * 0.5 + 0.01), 0, 0]}
            material={glowFrameMaterial}
          >
            <boxGeometry
              args={[
                0.02,
                AQUARIUM_CONFIG.tankHeight + 0.03,
                AQUARIUM_CONFIG.tankDepth + 0.03,
              ]}
            />
          </mesh>
        ))}
      </group>
    </group>
  );
}
