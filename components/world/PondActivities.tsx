"use client";

import React, { useRef, useState, useEffect, useMemo, useCallback } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";
import { POND_ACTIVITIES_CONTENT } from "@/lib/content/pondActivities";
import { AQUARIUM_TANKS } from "@/lib/content/aquarium";
import { createFishSpeciesGeometry } from "./fishBuilder";
import {
  FISHING_CONFIG,
  STONE_SKIPPING_CONFIG,
  RIPPLE_POOL_CONFIG,
  computeAutomaticStoneSkip,
  AutomaticStoneSkipResult,
  AutomaticSkipBounce,
} from "./pondActivityConfig";
import { FishingState, StoneState, pondActivityStore } from "@/lib/world/activityStore";
import { interactionManager } from "@/lib/world/interactionManager";

import { characterAttachManager } from "@/lib/world/characterAttachPoints";

export interface PondActivitiesProps {
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  dayFactor?: number;
}

// Pre-allocated scratch objects to prevent garbage collection stutter
const _tempMat = new THREE.Matrix4();
const _tempPos = new THREE.Vector3();
const _tempScale = new THREE.Vector3();
const _tempQuat = new THREE.Quaternion();
const _tempHandPos = new THREE.Vector3();
const _tempHandQuat = new THREE.Quaternion();
const _rodDir = new THREE.Vector3();
const _rodQuat = new THREE.Quaternion();
const _unitZ = new THREE.Vector3(0, 0, 1);

interface RippleItem {
  active: boolean;
  x: number;
  y: number;
  z: number;
  startTime: number;
  duration: number;
  maxRadius: number;
}

// Helper to safely get character forward heading in E2E mode, cleanly stripped in production builds
const getCharacterHeading = (fallback: number): number => {
  if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
    const charHeading = (window as unknown as { __charHeading?: number }).__charHeading;
    if (typeof charHeading === "number") return charHeading;
    const camYaw = (window as unknown as { __camYaw?: number }).__camYaw;
    if (typeof camYaw === "number") return camYaw;
  }
  return fallback;
};

export default function PondActivities({
  playerPosRef,
}: PondActivitiesProps) {

  // ---------------------------------------------------------------------------
  // 1. ACTIVITY STATES (React state only for HUD/milestones, refs for 60fps animations)
  // ---------------------------------------------------------------------------
  const [activeMode, setActiveMode] = useState<"none" | "fishing" | "stone">("none");
  const [fishingState, setFishingState] = useState<FishingState>("STANDBY");
  const [stoneState, setStoneState] = useState<StoneState>("STANDBY");

  const [nearFishingStand, setNearFishingStand] = useState(false);
  const [nearStonePile, setNearStonePile] = useState(false);

  const [lastCaughtFish, setLastCaughtFish] = useState<{
    name: string;
    sizeCm: number;
  } | null>(null);
  const [fishingMessage, setFishingMessage] = useState<string | null>(null);

  const [lastSkipCount, setLastSkipCount] = useState<number | null>(null);
  const [bestSkips, setBestSkips] = useState<number>(0);
  const [stoneMessage, setStoneMessage] = useState<string | null>(null);

  // Sync state to central pondActivityStore for the fixed 2D HUD (outside 3D Canvas)
  useEffect(() => {
    pondActivityStore.setState({
      activeMode,
      fishingState,
      stoneState,
      lastCaughtFish,
      fishingMessage,
      lastSkipCount,
      bestSkips,
      stoneMessage,
    });
  }, [
    activeMode,
    fishingState,
    stoneState,
    lastCaughtFish,
    fishingMessage,
    lastSkipCount,
    bestSkips,
    stoneMessage,
  ]);

  useEffect(() => {
    return () => {
      pondActivityStore.reset();
    };
  }, []);

  // Synchronous mutable animation refs (NO React state churn in useFrame)
  const animRef = useRef({
    // General
    mode: "none" as "none" | "fishing" | "stone",
    lastInteractionTime: 0,

    // Fishing Loop
    fishingState: "STANDBY" as FishingState,
    stateTimer: 0,
    biteWaitTarget: 3.0,
    biteWindowTimer: 0,
    bobberPos: new THREE.Vector3(FISHING_CONFIG.spotPos[0], 0.25, FISHING_CONFIG.spotPos[2]),
    bobberTarget: new THREE.Vector3(),
    rodTipPos: new THREE.Vector3(),
    hookPos: new THREE.Vector3(),
    fishFlyStart: new THREE.Vector3(),
    fishFlyPos: new THREE.Vector3(),
    fishFlyActive: false,
    fishFlyProgress: 0,
    caughtSpeciesIndex: 0,

    // Stone Skipping
    stoneState: "STANDBY" as StoneState,
    stoneFlightProgress: 0,
    stoneFlightDuration: 0,
    skipResult: null as AutomaticStoneSkipResult | null,
    lastBounces: [] as AutomaticSkipBounce[],
    throwStartPos: new THREE.Vector3(),
    throwDir: new THREE.Vector3(1, 0, 0),
    stonePos: new THREE.Vector3(),
    stoneActive: false,
    lastThrowEndTime: 0,
    triggeredBounces: new Set<number>(),

    // Statistics for verification
    totalCatches: 0,
    totalThrows: 0,
  });

  // ---------------------------------------------------------------------------
  // 2. PRE-GENERATE FISH 3D GEOMETRIES (From lib/content/aquarium)
  // ---------------------------------------------------------------------------
  const fishGeometries = useMemo(() => {
    return AQUARIUM_TANKS.map((tank) => ({
      id: tank.id,
      name: tank.commonName,
      geom: createFishSpeciesGeometry(tank.look, tank.id, 0.42),
    }));
  }, []);

  const fishMaterial = useMemo(() => {
    return new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.35,
      metalness: 0.15,
      emissive: new THREE.Color("#1e293b"),
      emissiveIntensity: 0.3,
      side: THREE.DoubleSide,
    });
  }, []);

  // ---------------------------------------------------------------------------
  // 3. LOAD PERSISTED BEST SKIPS
  // ---------------------------------------------------------------------------
  useEffect(() => {
    try {
      if (typeof window !== "undefined") {
        const saved = window.localStorage.getItem(STONE_SKIPPING_CONFIG.storageKey);
        if (saved !== null) {
          const parsed = parseInt(saved, 10);
          if (!isNaN(parsed) && parsed >= 0) {
            setBestSkips(parsed);
          }
        }
      }
    } catch {
      // LocalStorage unavailable, graceful fallback
    }
  }, []);

  // ---------------------------------------------------------------------------
  // 4. 32-INSTANCE RIPPLE POOL (Zero runtime GC allocations)
  // ---------------------------------------------------------------------------
  const rippleMeshRef = useRef<THREE.InstancedMesh>(null);
  const ripplePool = useRef<RippleItem[]>(
    Array.from({ length: RIPPLE_POOL_CONFIG.maxRipples }, () => ({
      active: false,
      x: 0,
      y: -0.045,
      z: 0,
      startTime: 0,
      duration: RIPPLE_POOL_CONFIG.durationSec,
      maxRadius: RIPPLE_POOL_CONFIG.maxRadius,
    }))
  );

  const triggerRipple = (x: number, y: number, z: number, maxRadius = 1.3, duration = 1.6) => {
    const pool = ripplePool.current;
    let slot = pool.find((r) => !r.active);
    if (!slot) {
      slot = pool.reduce((oldest, curr) => (curr.startTime < oldest.startTime ? curr : oldest), pool[0]);
    }
    slot.active = true;
    slot.x = x;
    slot.y = -0.045;
    slot.z = z;
    slot.startTime = performance.now() / 1000;
    slot.duration = duration;
    slot.maxRadius = maxRadius;
  };

  useEffect(() => {
    if (rippleMeshRef.current) {
      for (let i = 0; i < RIPPLE_POOL_CONFIG.maxRipples; i++) {
        _tempMat.makeScale(0, 0, 0);
        rippleMeshRef.current.setMatrixAt(i, _tempMat);
      }
      rippleMeshRef.current.instanceMatrix.needsUpdate = true;
      rippleMeshRef.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(-18, 0, -12), 22.0);
      rippleMeshRef.current.boundingBox = new THREE.Box3(new THREE.Vector3(-40, -2, -34), new THREE.Vector3(4, 4, 10));
    }
  }, []);

  // ---------------------------------------------------------------------------
  // 5. 3D OBJECT REFERENCES
  // ---------------------------------------------------------------------------
  const heldRodGroupRef = useRef<THREE.Group>(null);
  const standRodGroupRef = useRef<THREE.Group>(null);
  const bobberMeshRef = useRef<THREE.Mesh>(null);
  const caughtFishGroupRef = useRef<THREE.Group>(null);
  const caughtFishMeshRef = useRef<THREE.Mesh>(null);
  const flyingFishGroupRef = useRef<THREE.Group>(null);
  const flyingFishMeshRef = useRef<THREE.Mesh>(null);
  const lineGeomRef = useRef<THREE.BufferGeometry>(null);
  const flyingStoneMeshRef = useRef<THREE.Mesh>(null);
  const heldStoneMeshRef = useRef<THREE.Mesh>(null);
  const fishingStandRef = useRef<THREE.Group>(null);
  const stonePileRef = useRef<THREE.Group>(null);
  const bucketFish1Ref = useRef<THREE.Group>(null);
  const bucketFish2Ref = useRef<THREE.Group>(null);

  // Line segment positions buffer (8 vertices = 24 floats)
  const linePositions = useMemo(() => new Float32Array(8 * 3), []);

  // ---------------------------------------------------------------------------
  // 6. ACTIVITY ACTIONS (Triggered by real E key or InteractionManager)
  // ---------------------------------------------------------------------------
  const triggerAction = useCallback(
    (targetKind?: "fishing" | "stone") => {
      const anim = animRef.current;
      const nowSec = performance.now() / 1000;

      // Debounce duplicate KeyE triggers within 250ms
      if (nowSec - anim.lastInteractionTime < 0.25) {
        return;
      }
      anim.lastInteractionTime = nowSec;

      // Re-validate zone at keypress: E outside zone never casts or throws (Rule 1)
      if (playerPosRef?.current) {
        const p = playerPosRef.current;
        if (targetKind === "fishing" || anim.mode === "fishing") {
          const dFishing = Math.hypot(p.x - FISHING_CONFIG.zoneCenter[0], p.z - FISHING_CONFIG.zoneCenter[2]);
          if (dFishing > FISHING_CONFIG.zoneRadius) {
            return; // Outside fishing zone: keypress re-validates zone and ignores E
          }
        }
        if (targetKind === "stone" || anim.mode === "stone") {
          const dStone = Math.hypot(p.x - STONE_SKIPPING_CONFIG.zoneCenter[0], p.z - STONE_SKIPPING_CONFIG.zoneCenter[2]);
          if (dStone > STONE_SKIPPING_CONFIG.zoneRadius) {
            return; // Outside stone skipping zone: keypress re-validates zone and ignores E
          }
        }
      }

      if (interactionManager.getIsPanelOpen()) {
        return; // No activity runs while another panel is open
      }

      // --- FISHING ACTION LOOP ---
      if (targetKind === "fishing" || (anim.mode === "fishing" && !targetKind)) {
        if (anim.mode !== "fishing") {
          // Switch mode to fishing and equip fishing rod
          anim.mode = "fishing";
          anim.fishingState = "EQUIPPED_IDLE";
          anim.stoneActive = false;
          anim.stoneState = "STANDBY";
          setActiveMode("fishing");
          setFishingState("EQUIPPED_IDLE");
          setStoneState("STANDBY");
          setFishingMessage(null);
          setLastCaughtFish(null);
          return;
        }

        if (anim.fishingState === "EQUIPPED_IDLE" || anim.fishingState === "IDLE") {
          // E cast -> bobber lands on water
          anim.fishingState = "CASTING";
          anim.stateTimer = 0;
          const heading = getCharacterHeading(FISHING_CONFIG.spotFacing);
          const p = playerPosRef?.current || new THREE.Vector3(...FISHING_CONFIG.spotPos);
          anim.bobberTarget.set(
            p.x + Math.sin(heading) * FISHING_CONFIG.bobberCastDistance,
            -0.05,
            p.z + Math.cos(heading) * FISHING_CONFIG.bobberCastDistance
          );
          setFishingState("CASTING");
          setFishingMessage(null);
          return;
        }

        if (anim.fishingState === "WAITING") {
          // E while waiting: cancels!
          anim.fishingState = "EQUIPPED_IDLE";
          anim.stateTimer = 0;
          setFishingState("EQUIPPED_IDLE");
          setFishingMessage("Cast canceled.");
          setTimeout(() => setFishingMessage(null), 1200);
          return;
        }

        if (anim.fishingState === "BITE") {
          // E reel -> rod lifts and a FISH is attached at the line tip/hook
          anim.fishingState = "REELING";
          anim.stateTimer = 0;
          setFishingState("REELING");

          // Select caught species from content / aquarium tanks
          anim.totalCatches += 1;
          const tankIdx = (anim.totalCatches - 1) % AQUARIUM_TANKS.length;
          anim.caughtSpeciesIndex = tankIdx;
          const chosenTank = AQUARIUM_TANKS[tankIdx];
          const fishData = {
            name: chosenTank.commonName,
            sizeCm: Math.round(chosenTank.lengthCm * (0.85 + Math.random() * 0.3)),
          };
          setLastCaughtFish(fishData);

          // Update geometry on caught fish mesh
          if (caughtFishMeshRef.current && fishGeometries[tankIdx]) {
            caughtFishMeshRef.current.geometry = fishGeometries[tankIdx].geom;
          }
          if (flyingFishMeshRef.current && fishGeometries[tankIdx]) {
            flyingFishMeshRef.current.geometry = fishGeometries[tankIdx].geom;
          }
          return;
        }

        if (anim.fishingState === "FISH_ON_ROD" || anim.fishingState === "HOLDING") {
          // Locked during 3-second fish showcase until it auto-disappears into bucket
          return;
        }
      }

      // --- STONE SKIPPING ACTION LOOP ---
      if (targetKind === "stone" || (anim.mode === "stone" && !targetKind)) {
        if (anim.stoneState === "FLYING") {
          // E during throw is ignored!
          return;
        }

        // Short cooldown check (>= 0.6s since last throw completion)
        if (nowSec - anim.lastThrowEndTime < STONE_SKIPPING_CONFIG.throwCooldownSec) {
          return;
        }

        if (anim.mode !== "stone") {
          anim.mode = "stone";
          anim.fishingState = "STANDBY";
          setActiveMode("stone");
          setFishingState("STANDBY");
        }

        // E at the stone pile throws one stone automatically: random 1-5 skips,
        // the whole path strictly inside pond boundary polygon
        const origin: [number, number, number] = playerPosRef?.current
          ? [playerPosRef.current.x, playerPosRef.current.y, playerPosRef.current.z]
          : STONE_SKIPPING_CONFIG.spotPos;

        const result = computeAutomaticStoneSkip(origin);
        anim.skipResult = result;
        anim.lastBounces = result.bounces;
        anim.stoneState = "FLYING";
        anim.stoneActive = true;
        anim.stoneFlightProgress = 0;
        anim.triggeredBounces.clear();

        let totalDuration = 0;
        for (const b of result.bounces) totalDuration += b.travelTime;
        anim.stoneFlightDuration = Math.max(0.9, totalDuration);
        anim.totalThrows += 1;

        if (playerPosRef?.current) {
          anim.throwStartPos.copy(playerPosRef.current);
          anim.throwStartPos.y += 1.05;
        } else {
          anim.throwStartPos.set(STONE_SKIPPING_CONFIG.spotPos[0], 1.25, STONE_SKIPPING_CONFIG.spotPos[2]);
        }

        const dx = Math.cos(result.throwAngleRad);
        const dz = Math.sin(result.throwAngleRad);
        anim.throwDir.set(dx, 0, dz);

        setStoneState("FLYING");
        setStoneMessage(null);
      }
    },
    [fishGeometries, playerPosRef]
  );

  // Register with central InteractionManager (WORLD_RULES.md Rule 8)
  useEffect(() => {
    const getFishingVerb = () => {
      if (animRef.current.mode !== "fishing") return "Equip fishing rod";
      const fs = animRef.current.fishingState;
      if (fs === "FISH_ON_ROD" || fs === "HOLDING") {
        const remaining = Math.max(0, Math.ceil(3.0 - animRef.current.stateTimer));
        return `Fish caught! Storing in ${remaining}s...`;
      }
      if (fs === "REELING") return "Reeling in...";
      if (fs === "BITE") return "Hook fish";
      if (fs === "WAITING") return "Cancel cast";
      return "Cast fishing line";
    };

    const getStoneVerb = () => {
      if (animRef.current.mode !== "stone") return "Pick up skipping stone";
      return "Throw skipping stone";
    };

    const unsubs = [
      interactionManager.register({
        id: "green-valley-fishing-stand",
        districtId: "green-valley",
        kind: "fishing",
        title: "Pond Fishing Pier",
        verb: getFishingVerb(),
        anchor: FISHING_CONFIG.spotPos,
        objectRef: fishingStandRef,
        radius: 2.8,
        onInteract: () => {
          triggerAction("fishing");
        },
      }),
      interactionManager.register({
        id: "green-valley-stone-pile",
        districtId: "green-valley",
        kind: "stone-skipping",
        title: "Stone Skipping Pier",
        verb: getStoneVerb(),
        anchor: STONE_SKIPPING_CONFIG.spotPos,
        objectRef: stonePileRef,
        radius: 2.8,
        onInteract: () => {
          triggerAction("stone");
        },
      }),
    ];

    return () => {
      unsubs.forEach((u) => u());
    };
  }, [activeMode, fishingState, stoneState, triggerAction]);

  // ---------------------------------------------------------------------------
  // 7. KEYBOARD LISTENER (Real key input only)
  // ---------------------------------------------------------------------------
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // ESC / Q: Safe exit / unequip
      if (e.code === "Escape" || e.code === "KeyQ") {
        if (animRef.current.mode === "fishing") {
          animRef.current.mode = "none";
          animRef.current.fishingState = "STANDBY";
          animRef.current.fishFlyActive = false;
          setActiveMode("none");
          setFishingState("STANDBY");
          setFishingMessage(null);
          setLastCaughtFish(null);
        } else if (animRef.current.mode === "stone") {
          animRef.current.mode = "none";
          animRef.current.stoneState = "STANDBY";
          animRef.current.stoneActive = false;
          setActiveMode("none");
          setStoneState("STANDBY");
          setStoneMessage(null);
        }
        return;
      }

      // No activity runs while another panel is open
      if (interactionManager.getIsPanelOpen()) {
        return;
      }

      if (e.code === "KeyE") {
        const activeEl = document.activeElement as HTMLElement | null;
        const tag = activeEl?.tagName?.toLowerCase();
        if (tag === "input" || tag === "textarea" || activeEl?.isContentEditable) return;

        // Yield to interactionManager if an active interactable target handles onInteract
        const activeTarget = interactionManager.getActiveTarget();
        if (
          activeTarget?.id === "green-valley-fishing-stand" ||
          activeTarget?.id === "green-valley-stone-pile"
        ) {
          return;
        }

        const { mode } = animRef.current;
        if (mode === "fishing") {
          triggerAction("fishing");
        } else if (mode === "stone") {
          triggerAction("stone");
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [nearFishingStand, nearStonePile, triggerAction]);

  // ---------------------------------------------------------------------------
  // 8. 60FPS SIMULATION LOOP (useFrame - 0 React state churn)
  // ---------------------------------------------------------------------------
  useFrame((state, delta) => {
    const t = state.clock.getElapsedTime();
    const dt = Math.min(delta, 0.05);
    const nowSec = performance.now() / 1000;
    const anim = animRef.current;

    // --- ACTIVITY ZONE VALIDATION & AUTOMATIC EXIT (Rule 1) ---
    if (playerPosRef?.current) {
      const p = playerPosRef.current;
      const dFishing = Math.hypot(p.x - FISHING_CONFIG.zoneCenter[0], p.z - FISHING_CONFIG.zoneCenter[2]);
      const isInsideFishingZone = dFishing <= FISHING_CONFIG.zoneRadius;
      if (isInsideFishingZone !== nearFishingStand) setNearFishingStand(isInsideFishingZone);

      const dStone = Math.hypot(p.x - STONE_SKIPPING_CONFIG.zoneCenter[0], p.z - STONE_SKIPPING_CONFIG.zoneCenter[2]);
      const isInsideStoneZone = dStone <= STONE_SKIPPING_CONFIG.zoneRadius;
      if (isInsideStoneZone !== nearStonePile) setNearStonePile(isInsideStoneZone);

      const isPanelOpen = interactionManager.getIsPanelOpen();

      // Fishing: automatically ENDS when player is > 1.5m outside zone or another panel opens
      if (anim.mode === "fishing") {
        if (dFishing > FISHING_CONFIG.zoneRadius + FISHING_CONFIG.exitBuffer || isPanelOpen) {
          anim.mode = "none";
          anim.fishingState = "STANDBY";
          anim.fishFlyActive = false;
          setActiveMode("none");
          setFishingState("STANDBY");
          setFishingMessage(null);
          setLastCaughtFish(null);
        }
      }

      // Stone skipping: automatically ENDS when player is > 1.5m outside zone or another panel opens
      if (anim.mode === "stone") {
        if (dStone > STONE_SKIPPING_CONFIG.zoneRadius + STONE_SKIPPING_CONFIG.exitBuffer || isPanelOpen) {
          anim.mode = "none";
          anim.stoneState = "STANDBY";
          anim.stoneActive = false;
          setActiveMode("none");
          setStoneState("STANDBY");
          setStoneMessage(null);
        }
      }
    }

    // --- 4s WATCHDOG SAFETY NET ---
    if (anim.mode !== "none") {
      const isBusy =
        anim.fishingState === "CASTING" ||
        anim.fishingState === "BITE" ||
        anim.fishingState === "REELING" ||
        anim.stoneState === "FLYING";
      if (isBusy && nowSec - anim.lastInteractionTime > FISHING_CONFIG.watchdogTimeoutSec + 2.0) {
        if (anim.mode === "fishing") {
          anim.fishingState = "EQUIPPED_IDLE";
          setFishingState("EQUIPPED_IDLE");
        } else if (anim.mode === "stone") {
          anim.stoneState = "STANDBY";
          anim.mode = "none";
          setActiveMode("none");
          setStoneState("STANDBY");
        }
      }
    }

    // --- RIPPLE POOL INSTANCES TICK ---
    if (rippleMeshRef.current) {
      let needsRippleUpdate = false;
      const pool = ripplePool.current;
      for (let i = 0; i < pool.length; i++) {
        const item = pool[i];
        if (!item.active) {
          _tempMat.makeScale(0, 0, 0);
          rippleMeshRef.current.setMatrixAt(i, _tempMat);
          continue;
        }

        const age = nowSec - item.startTime;
        if (age >= item.duration) {
          item.active = false;
          _tempMat.makeScale(0, 0, 0);
          rippleMeshRef.current.setMatrixAt(i, _tempMat);
          needsRippleUpdate = true;
          continue;
        }

        const progress = age / item.duration;
        const currentRadius = THREE.MathUtils.lerp(0.12, item.maxRadius, Math.sqrt(progress));
        _tempPos.set(item.x, item.y, item.z);
        _tempQuat.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
        _tempScale.set(currentRadius, currentRadius, 1);
        _tempMat.compose(_tempPos, _tempQuat, _tempScale);
        rippleMeshRef.current.setMatrixAt(i, _tempMat);
        needsRippleUpdate = true;
      }
      if (needsRippleUpdate) {
        rippleMeshRef.current.instanceMatrix.needsUpdate = true;
      }
    }

    // --- HELD ROD POSE POSITIONING (Held in front, angled 40-60 deg forward toward water) ---
    const isRodEquipped = anim.mode === "fishing";
    if (standRodGroupRef.current) {
      standRodGroupRef.current.visible = !isRodEquipped;
    }

    if (heldRodGroupRef.current) {
      heldRodGroupRef.current.visible = isRodEquipped;
      if (isRodEquipped && playerPosRef?.current) {
        const p = playerPosRef.current;
        const heading = getCharacterHeading(FISHING_CONFIG.spotFacing);
        const sinH = Math.sin(heading);
        const cosH = Math.cos(heading);

        // Attach directly to Right Hand bone from character skeleton attach manager
        const hasHandTransform = characterAttachManager.getWorldTransform(
          "rightHand",
          _tempHandPos,
          _tempHandQuat
        );

        if (hasHandTransform) {
          heldRodGroupRef.current.position.copy(_tempHandPos);
        } else {
          // Hand position fallback: held in front of character in the right hand
          const rightOffset = 0.28;
          const forwardOffset = 0.38;
          const heightOffset = 0.82;

          const handX = p.x + cosH * rightOffset + sinH * forwardOffset;
          const handY = p.y + heightOffset;
          const handZ = p.z - sinH * rightOffset + cosH * forwardOffset;
          heldRodGroupRef.current.position.set(handX, handY, handZ);
        }

        // Rod pitch angle (above horizontal toward water): 40-60 degrees
        // Baseline idle: ~48 degrees (0.84 rad)
        let pitchRad = 0.84;
        if (anim.fishingState === "CASTING") {
          // Casting swings it forward toward water
          const castNorm = Math.min(1.0, anim.stateTimer / FISHING_CONFIG.castArcDurationSec);
          const castArc = Math.sin(castNorm * Math.PI);
          pitchRad = THREE.MathUtils.lerp(0.84, 0.31, castArc);
        } else if (anim.fishingState === "REELING") {
          // Reeling: rod tips up smoothly over 1.2s to ~68 deg (1.18 rad)
          const reelNorm = Math.min(1.0, anim.stateTimer / FISHING_CONFIG.reelLiftDurationSec);
          pitchRad = THREE.MathUtils.lerp(0.84, 1.18, reelNorm);
        } else if (anim.fishingState === "HOLDING" || anim.fishingState === "FISH_ON_ROD") {
          // Holding: rod stays tipped up at ~65 deg with subtle sway
          pitchRad = 1.14 + Math.sin(t * 3.5) * 0.015;
        }

        // Rod direction vector: forward * cos(pitch) + UP * sin(pitch)
        _rodDir.set(
          sinH * Math.cos(pitchRad),
          Math.sin(pitchRad),
          cosH * Math.cos(pitchRad)
        ).normalize();

        _rodQuat.setFromUnitVectors(_unitZ, _rodDir);
        heldRodGroupRef.current.quaternion.copy(_rodQuat);

        // Rod tip world position for line anchor
        anim.rodTipPos.copy(heldRodGroupRef.current.position).addScaledVector(_rodDir, FISHING_CONFIG.rodLength);
      }
    }

    // --- FISHING STATE MACHINE ---
    if (anim.mode === "fishing") {
      anim.stateTimer += dt;

      if (anim.fishingState === "EQUIPPED_IDLE" || anim.fishingState === "IDLE") {
        anim.bobberPos.copy(anim.rodTipPos).add(new THREE.Vector3(0, -0.45, 0));
        if (bobberMeshRef.current) bobberMeshRef.current.visible = true;
      } else if (anim.fishingState === "CASTING") {
        if (bobberMeshRef.current) bobberMeshRef.current.visible = true;
        const castNorm = Math.min(1.0, anim.stateTimer / FISHING_CONFIG.castArcDurationSec);

        // Parabolic cast arc
        anim.bobberPos.lerpVectors(anim.rodTipPos, anim.bobberTarget, castNorm);
        anim.bobberPos.y += Math.sin(castNorm * Math.PI) * 1.8;

        if (castNorm >= 1.0) {
          triggerRipple(anim.bobberTarget.x, anim.bobberTarget.y, anim.bobberTarget.z, 0.85, 1.4);
          anim.fishingState = "WAITING";
          anim.stateTimer = 0;
          anim.biteWaitTarget =
            FISHING_CONFIG.biteWaitMinSec +
            Math.random() * (FISHING_CONFIG.biteWaitMaxSec - FISHING_CONFIG.biteWaitMinSec);
          setFishingState("WAITING");
        }
      } else if (anim.fishingState === "WAITING") {
        // Gentle water bobbing
        anim.bobberPos.x = anim.bobberTarget.x;
        anim.bobberPos.z = anim.bobberTarget.z;
        anim.bobberPos.y = -0.05 + Math.sin(t * 2.2) * 0.02;

        if (anim.stateTimer >= anim.biteWaitTarget) {
          // Bite after 2-6s (bobber dips, ripple, HUD cue)
          anim.fishingState = "BITE";
          anim.biteWindowTimer = 0;
          triggerRipple(anim.bobberPos.x, anim.bobberPos.y, anim.bobberPos.z, 0.95, 1.2);
          setFishingState("BITE");
        }
      } else if (anim.fishingState === "BITE") {
        anim.biteWindowTimer += dt;
        // Bobber dips sharply underwater
        anim.bobberPos.y = -0.05 - FISHING_CONFIG.bobberDipDepth + Math.sin(t * 14.0) * 0.06;

        if (anim.biteWindowTimer >= FISHING_CONFIG.biteWindowSec) {
          // Missing bite window: fish escapes, line reels back
          anim.fishingState = "EQUIPPED_IDLE";
          setFishingState("EQUIPPED_IDLE");
          setFishingMessage(POND_ACTIVITIES_CONTENT.fishing.missedMessage);
          setTimeout(() => setFishingMessage(null), 1600);
        }
      } else if (anim.fishingState === "REELING") {
        const reelNorm = Math.min(1.0, anim.stateTimer / FISHING_CONFIG.reelLiftDurationSec);
        anim.bobberPos.lerpVectors(anim.bobberTarget, anim.rodTipPos, reelNorm);

        // Fish attached to hook while reeling in from the water
        if (caughtFishGroupRef.current) {
          caughtFishGroupRef.current.position.copy(anim.bobberPos);
          const heading = getCharacterHeading(FISHING_CONFIG.spotFacing);
          caughtFishGroupRef.current.rotation.set(
            -Math.PI * 0.45,
            heading + Math.sin(t * 16.0) * 0.45,
            Math.sin(t * 12.0) * 0.35
          );
          caughtFishGroupRef.current.visible = true;
        }

        if (reelNorm >= 1.0) {
          // Rod lifted: FISH is attached at hook/line tip, hanging and wiggling (HOLDING state)
          anim.fishingState = "HOLDING";
          anim.stateTimer = 0; // Reset timer for 3-second hold window
          setFishingState("HOLDING");
        }
      }

      // Fish on rod (HOLDING state): attached at line tip/hook, hanging and wiggling
      // Disappears automatically after 3s before allowing player to re-interact to drop bait in pond
      if (anim.fishingState === "HOLDING" || anim.fishingState === "FISH_ON_ROD") {
        anim.hookPos.copy(anim.rodTipPos).add(new THREE.Vector3(0, -0.72, 0));
        anim.bobberPos.copy(anim.hookPos);
        if (caughtFishGroupRef.current) {
          caughtFishGroupRef.current.position.copy(anim.hookPos);
          // Hanging vertically from mouth with tail waggle
          const heading = getCharacterHeading(FISHING_CONFIG.spotFacing);
          caughtFishGroupRef.current.rotation.set(
            -Math.PI * 0.45 + Math.sin(t * 8.0) * 0.1,
            heading + Math.sin(t * 14.0) * 0.45,
            Math.sin(t * 10.0) * 0.3
          );
          caughtFishGroupRef.current.visible = true;
        }

        // Auto-disappear after exactly 3.0s and reset to EQUIPPED_IDLE
        if (anim.stateTimer >= 3.0) {
          const bucketTarget = FISHING_CONFIG.bucketPos;
          triggerRipple(bucketTarget[0], bucketTarget[1] + 0.38, bucketTarget[2], 0.28, 1.0);
          if (caughtFishGroupRef.current) {
            caughtFishGroupRef.current.visible = false;
          }
          anim.fishingState = "EQUIPPED_IDLE";
          anim.stateTimer = 0;
          setFishingState("EQUIPPED_IDLE");
          setLastCaughtFish(null);
          setFishingMessage(null);
        }
      } else if (anim.fishingState !== "REELING" && caughtFishGroupRef.current) {
        caughtFishGroupRef.current.visible = false;
      }

      // Caught fish detaches in short arc into bucket
      if (anim.fishFlyActive && flyingFishGroupRef.current) {
        anim.fishFlyProgress += dt / FISHING_CONFIG.catchArcDurationSec;
        const norm = Math.min(1.0, anim.fishFlyProgress);
        const bucketTarget = new THREE.Vector3(
          FISHING_CONFIG.bucketPos[0],
          FISHING_CONFIG.bucketPos[1] + 0.42,
          FISHING_CONFIG.bucketPos[2]
        );

        anim.fishFlyPos.lerpVectors(anim.fishFlyStart, bucketTarget, norm);
        anim.fishFlyPos.y += Math.sin(norm * Math.PI) * 1.4;

        flyingFishGroupRef.current.position.copy(anim.fishFlyPos);
        flyingFishGroupRef.current.rotation.set(norm * Math.PI * 2, norm * Math.PI, 0);
        flyingFishGroupRef.current.visible = true;

        if (norm >= 1.0) {
          anim.fishFlyActive = false;
          flyingFishGroupRef.current.visible = false;
          triggerRipple(bucketTarget.x, bucketTarget.y - 0.04, bucketTarget.z, 0.28, 1.0);
          anim.fishingState = "EQUIPPED_IDLE";
          setFishingState("EQUIPPED_IDLE");
          setLastCaughtFish(null);
        }
      } else if (flyingFishGroupRef.current) {
        flyingFishGroupRef.current.visible = false;
      }

      // Update bobber mesh position
      if (bobberMeshRef.current) {
        bobberMeshRef.current.position.copy(anim.bobberPos);
      }

      // Update 8-segment catenary fishing line
      if (lineGeomRef.current) {
        const pArray = linePositions;
        for (let i = 0; i < 8; i++) {
          const frac = i / 7;
          _tempPos.lerpVectors(anim.rodTipPos, anim.bobberPos, frac);
          const sag = Math.sin(frac * Math.PI) * 0.18;
          _tempPos.y -= sag;
          pArray[i * 3 + 0] = _tempPos.x;
          pArray[i * 3 + 1] = _tempPos.y;
          pArray[i * 3 + 2] = _tempPos.z;
        }
        lineGeomRef.current.attributes.position.needsUpdate = true;
      }
    } else {
      if (bobberMeshRef.current) bobberMeshRef.current.visible = false;
      if (caughtFishGroupRef.current) caughtFishGroupRef.current.visible = false;
      if (flyingFishGroupRef.current) flyingFishGroupRef.current.visible = false;
    }

    // --- STONE SKIPPING FLIGHT SIMULATION ---
    if (anim.mode === "stone" && anim.stoneState === "FLYING" && anim.stoneActive && anim.skipResult) {
      anim.stoneFlightProgress += dt;
      const progress = anim.stoneFlightProgress;
      const bounces = anim.skipResult.bounces;
      const skipCount = anim.skipResult.skipCount;

      let elapsedSoFar = 0;
      let currentHopIdx = 0;
      let hopProgress = 0;

      for (let i = 0; i < bounces.length; i++) {
        const b = bounces[i];
        if (progress <= elapsedSoFar + b.travelTime) {
          currentHopIdx = i;
          hopProgress = (progress - elapsedSoFar) / b.travelTime;
          break;
        }
        elapsedSoFar += b.travelTime;
        if (i === bounces.length - 1) {
          currentHopIdx = bounces.length - 1;
          hopProgress = 1.0;
        }
      }

      const prevDist = currentHopIdx === 0 ? 0 : bounces[currentHopIdx - 1].xDist;
      const curDist = THREE.MathUtils.lerp(prevDist, bounces[currentHopIdx].xDist, hopProgress);

      _tempPos.copy(anim.throwStartPos).addScaledVector(anim.throwDir, curDist);

      if (currentHopIdx === 0) {
        const initialY = anim.throwStartPos.y;
        const descentY = THREE.MathUtils.lerp(initialY, -0.05, Math.pow(hopProgress, 1.2));
        _tempPos.y = descentY + Math.sin(hopProgress * Math.PI) * bounces[0].arcHeight * 0.6;
      } else {
        _tempPos.y = -0.05 + Math.sin(Math.min(1.0, hopProgress) * Math.PI) * bounces[currentHopIdx].arcHeight;
      }

      // Contact point ripple and small splash
      if (hopProgress >= 0.92 && !anim.triggeredBounces.has(currentHopIdx)) {
        anim.triggeredBounces.add(currentHopIdx);
        const b = bounces[currentHopIdx];
        triggerRipple(b.worldX, -0.05, b.worldZ, 0.95 * Math.pow(0.85, currentHopIdx), 1.4);
      }

      if (flyingStoneMeshRef.current) {
        flyingStoneMeshRef.current.position.copy(_tempPos);
        flyingStoneMeshRef.current.rotation.set(0, t * 24.0, 0.05);
        flyingStoneMeshRef.current.visible = true;
      }

      if (progress >= anim.stoneFlightDuration) {
        // Final sink into pond after last skip
        const lastBounce = bounces[bounces.length - 1];
        triggerRipple(lastBounce.worldX, -0.05, lastBounce.worldZ, 0.6, 1.1);
        anim.stoneActive = false;
        anim.stoneState = "RESULT";
        anim.lastThrowEndTime = nowSec;
        setStoneState("RESULT");
        setLastSkipCount(skipCount);

        const newBest = Math.max(bestSkips, skipCount);
        if (newBest > bestSkips) {
          setBestSkips(newBest);
          try {
            window.localStorage.setItem(STONE_SKIPPING_CONFIG.storageKey, newBest.toString());
          } catch {}
        }
        setStoneMessage(`Skips: ${skipCount} | Best: ${newBest}`);

        if (flyingStoneMeshRef.current) {
          flyingStoneMeshRef.current.visible = false;
        }

        setTimeout(() => {
          if (animRef.current.mode === "stone") {
            animRef.current.stoneState = "HELD_IDLE";
            setStoneState("HELD_IDLE");
          }
        }, 600);
      }
    } else if (flyingStoneMeshRef.current) {
      flyingStoneMeshRef.current.visible = false;
    }

    // --- BUCKET WATER & 2 VISIBLE FISH SUBTLE SWIM MOTION ---
    if (bucketFish1Ref.current) {
      bucketFish1Ref.current.rotation.y = 0.6 + Math.sin(t * 1.2) * 0.2;
      bucketFish1Ref.current.position.y = 0.385 + Math.sin(t * 1.8) * 0.005;
    }
    if (bucketFish2Ref.current) {
      bucketFish2Ref.current.rotation.y = -2.4 + Math.cos(t * 1.4) * 0.2;
      bucketFish2Ref.current.position.y = 0.385 + Math.cos(t * 2.0) * 0.005;
    }
  });

  // Expose test automation interface for Puppeteer acceptance verification
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
    (window as unknown as { __pondActivities?: unknown }).__pondActivities = {
      getTelemetry: () => ({
        activeMode: animRef.current.mode,
        fishingState: animRef.current.fishingState,
        stoneState: animRef.current.stoneState,
        totalCatches: animRef.current.totalCatches,
        totalThrows: animRef.current.totalThrows,
        lastCaughtFish,
        lastSkipCount,
        bestSkips,
        nearFishingStand,
        nearStonePile,
        bobberPosition: animRef.current.bobberPos.toArray(),
        isFishOnRod:
          animRef.current.fishingState === "FISH_ON_ROD" ||
          animRef.current.fishingState === "HOLDING",
        isCaughtFishMeshVisible: !!caughtFishGroupRef.current?.visible,
        caughtFishPos: caughtFishGroupRef.current ? caughtFishGroupRef.current.position.toArray() : null,
        lastBounces: animRef.current.lastBounces,
      }),
      triggerAction: (kind?: "fishing" | "stone") => triggerAction(kind),
    };
  }

  return (
    <group name="pond-activities">
      {/* =======================================================================
          1. WOODEN FISHING DOCK & SHORE RIGID BODIES
         ======================================================================= */}
      <group position={[-5.8, 0.2, -8.25]}>
        {/* Dock walking platform collider */}
        <RigidBody type="fixed" colliders={false} position={[0, 0, 0]}>
          <CuboidCollider args={[2.2, 0.12, 1.1]} />
          {/* Main wooden plank deck */}
          <mesh castShadow={false} receiveShadow>
            <boxGeometry args={[4.4, 0.16, 2.2]} />
            <meshStandardMaterial color="#6b4c35" roughness={0.85} />
          </mesh>
        </RigidBody>

        {/* Dock edge bumper trims */}
        <mesh position={[0, 0.1, -1.05]} castShadow={false} receiveShadow>
          <boxGeometry args={[4.4, 0.1, 0.1]} />
          <meshStandardMaterial color="#4a3322" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0.1, 1.05]} castShadow={false} receiveShadow>
          <boxGeometry args={[4.4, 0.1, 0.1]} />
          <meshStandardMaterial color="#4a3322" roughness={0.9} />
        </mesh>

        {/* Under-deck wooden stilts/pilings into pond bed */}
        {[-1.8, 0, 1.8].map((px) => (
          <group key={`piling-group-${px}`}>
            <mesh position={[px, -0.6, -0.9]} castShadow={false}>
              <cylinderGeometry args={[0.08, 0.1, 1.4, 8]} />
              <meshStandardMaterial color="#382414" roughness={0.95} />
            </mesh>
            <mesh position={[px, -0.6, 0.9]} castShadow={false}>
              <cylinderGeometry args={[0.08, 0.1, 1.4, 8]} />
              <meshStandardMaterial color="#382414" roughness={0.95} />
            </mesh>
          </group>
        ))}
      </group>

      {/* =======================================================================
          2. FISHING ROD STAND AT SHORE
         ======================================================================= */}
      <group ref={fishingStandRef} position={[FISHING_CONFIG.spotPos[0] - 0.4, 0.28, FISHING_CONFIG.spotPos[2]]}>
        <group name="interaction-anchor" position={[0.4, 0.2, 0]} />
        {/* Vertical Notched Wood Supports */}
        <mesh position={[-0.25, 0.45, 0]} castShadow={false}>
          <boxGeometry args={[0.06, 0.9, 0.06]} />
          <meshStandardMaterial color="#543820" roughness={0.85} />
        </mesh>
        <mesh position={[0.25, 0.45, 0]} castShadow={false}>
          <boxGeometry args={[0.06, 0.9, 0.06]} />
          <meshStandardMaterial color="#543820" roughness={0.85} />
        </mesh>
        {/* Horizontal resting crossbar */}
        <mesh position={[0, 0.72, 0]} castShadow={false}>
          <boxGeometry args={[0.65, 0.05, 0.05]} />
          <meshStandardMaterial color="#422c19" roughness={0.85} />
        </mesh>

        {/* Resting fishing rod (visible when unequipped) */}
        <group ref={standRodGroupRef} position={[0, 0.75, 0]} rotation={[0.2, 0.6, 0.8]}>
          <mesh castShadow={false}>
            <cylinderGeometry args={[0.015, 0.035, FISHING_CONFIG.rodLength, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.3} />
          </mesh>
        </group>
      </group>

      {/* =======================================================================
          3. BAIT BUCKET (OPEN-TOP WITH WATER SURFACE & EXACTLY 2 FISH VISIBLE)
         ======================================================================= */}
      <group position={FISHING_CONFIG.bucketPos}>
        {/* Wooden Bucket Body (open top, flared rim) */}
        <mesh position={[0, 0.22, 0]} castShadow={false} receiveShadow>
          <cylinderGeometry args={[0.34, 0.28, 0.44, 16, 1, true]} />
          <meshStandardMaterial color="#78350f" roughness={0.8} />
        </mesh>
        {/* Bucket Bottom */}
        <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow={false}>
          <circleGeometry args={[0.28, 16]} />
          <meshStandardMaterial color="#451a03" roughness={0.9} />
        </mesh>
        {/* Dark Iron Hoops */}
        <mesh position={[0, 0.12, 0]} castShadow={false}>
          <cylinderGeometry args={[0.30, 0.295, 0.03, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, 0.35, 0]} castShadow={false}>
          <cylinderGeometry args={[0.335, 0.33, 0.03, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Water surface inside bucket near top rim (y = 0.38m, rim at 0.44m) */}
        <mesh position={[0, 0.38, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow={false}>
          <circleGeometry args={[0.32, 16]} />
          <meshStandardMaterial color="#0284c7" roughness={0.12} metalness={0.2} transparent opacity={0.88} />
        </mesh>

        {/* EXACTLY 2 FISH VISIBLE FROM DEFAULT CAMERA (Slow swimming/floating) */}
        {/* Bucket Fish 1 (Golden Pearl Gourami) */}
        <group ref={bucketFish1Ref} position={[-0.08, 0.385, 0.04]} rotation={[0, 0.6, 0]}>
          <mesh
            geometry={fishGeometries[4].geom}
            material={fishMaterial}
            castShadow={false}
          />
        </group>
        {/* Bucket Fish 2 (Vibrant Neon Tetra) */}
        <group ref={bucketFish2Ref} position={[0.08, 0.385, -0.04]} rotation={[0, -2.4, 0]}>
          <mesh
            geometry={fishGeometries[0].geom}
            material={fishMaterial}
            castShadow={false}
          />
        </group>
      </group>

      {/* =======================================================================
          4. RIVER STONE PILE (Flat smooth stones at shore)
         ======================================================================= */}
      <group ref={stonePileRef} position={STONE_SKIPPING_CONFIG.spotPos}>
        <group name="interaction-anchor" position={[0, 0.2, 0]} />
        {[
          { x: 0, z: 0, s: 1.0, r: 0.2 },
          { x: 0.16, z: 0.1, s: 0.85, r: 0.8 },
          { x: -0.14, z: 0.08, s: 0.9, r: -0.5 },
          { x: 0.05, z: -0.15, s: 0.8, r: 1.2 },
          { x: -0.12, z: -0.12, s: 0.75, r: 0.4 },
          { x: 0.02, z: 0.04, s: 0.7, r: -0.9, y: 0.06 },
          { x: -0.05, z: 0.02, s: 0.65, r: 0.3, y: 0.11 },
        ].map((st, idx) => (
          <mesh
            key={`stone-prop-${idx}`}
            position={[st.x, (st.y ?? 0) + 0.03, st.z]}
            rotation={[0.1, st.r, 0.08]}
            scale={[st.s * 1.3, st.s * 0.4, st.s]}
            castShadow={false}
            receiveShadow
          >
            <cylinderGeometry args={[0.16, 0.18, 0.1, 8]} />
            <meshStandardMaterial color="#64748b" roughness={0.65} metalness={0.1} />
          </mesh>
        ))}
      </group>

      {/* =======================================================================
          5. HELD FISHING ROD & LINE (Procedural Mesh Updated in useFrame)
         ======================================================================= */}
      <group ref={heldRodGroupRef} visible={false}>
        {/* Carbon fiber rod blank */}
        <mesh position={[0, 0, FISHING_CONFIG.rodLength * 0.5]} rotation={[Math.PI / 2, 0, 0]} castShadow={false}>
          <cylinderGeometry args={[0.012, 0.03, FISHING_CONFIG.rodLength, 8]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.2} />
        </mesh>
        {/* Cork grip */}
        <mesh position={[0, 0, 0.22]} rotation={[Math.PI / 2, 0, 0]} castShadow={false}>
          <cylinderGeometry args={[0.035, 0.035, 0.42, 8]} />
          <meshStandardMaterial color="#a16207" roughness={0.9} />
        </mesh>
        {/* Golden reel body */}
        <mesh position={[0, -0.07, 0.3]} castShadow={false}>
          <cylinderGeometry args={[0.05, 0.05, 0.08, 12]} />
          <meshStandardMaterial color="#d97706" metalness={0.85} roughness={0.25} />
        </mesh>
      </group>

      {/* Catenary Fishing Line */}
      {activeMode === "fishing" && (
        <line>
          <bufferGeometry ref={lineGeomRef}>
            <bufferAttribute
              attach="attributes-position"
              count={8}
              array={linePositions}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color="#f8fafc" linewidth={1.5} transparent opacity={0.7} />
        </line>
      )}

      {/* Red/White Bobber Mesh */}
      <mesh ref={bobberMeshRef} visible={false} castShadow={false}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#ef4444" roughness={0.3} emissive="#ef4444" emissiveIntensity={0.25} />
      </mesh>

      {/* 3D FISH ATTACHED AT HOOK / LINE TIP (Wiggling on rod, scaled up for clear camera visibility) */}
      <group ref={caughtFishGroupRef} visible={false} scale={[2.0, 2.0, 2.0]}>
        <mesh
          ref={caughtFishMeshRef}
          geometry={fishGeometries[0].geom}
          material={fishMaterial}
          castShadow={false}
        />
      </group>

      {/* Parabolic Flying Fish into Bucket */}
      <group ref={flyingFishGroupRef} visible={false} scale={[2.0, 2.0, 2.0]}>
        <mesh
          ref={flyingFishMeshRef}
          geometry={fishGeometries[0].geom}
          material={fishMaterial}
          castShadow={false}
        />
      </group>

      {/* =======================================================================
          6. STONE SKIPPING PROPS & FLYING STONE
         ======================================================================= */}
      {/* Stone held in hand */}
      <mesh ref={heldStoneMeshRef} visible={false} scale={[1.3, 0.35, 1.0]} castShadow={false}>
        <cylinderGeometry args={[0.12, 0.14, 0.08, 8]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.6} />
      </mesh>

      {/* Flying skipping stone across water */}
      <mesh ref={flyingStoneMeshRef} visible={false} scale={[1.3, 0.35, 1.0]} castShadow={false}>
        <cylinderGeometry args={[0.12, 0.14, 0.08, 8]} />
        <meshStandardMaterial color="#94a3b8" roughness={0.6} />
      </mesh>

      {/* =======================================================================
          7. INSTANCED WATER RIPPLE POOL (32 instances, zero GC churn)
         ======================================================================= */}
      <instancedMesh
        ref={rippleMeshRef}
        args={[undefined, undefined, RIPPLE_POOL_CONFIG.maxRipples]}
        castShadow={false}
        receiveShadow={false}
      >
        <ringGeometry args={[0.15, 0.28, 24]} />
        <meshBasicMaterial
          color="#e0f2fe"
          transparent
          opacity={0.65}
          depthWrite={false}
          side={THREE.DoubleSide}
        />
      </instancedMesh>

    </group>
  );
}