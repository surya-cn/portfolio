"use client";

import React, { useRef, useState, useEffect, useCallback } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { PetContent } from "@/lib/types";
import { DEFAULT_PETS, PET_MEADOW_CONTENT } from "@/lib/content/pets";
import { PET_MEADOW_CONFIG } from "./petMeadowConfig";
import { getHeightAt } from "./greenValleyTerrain";
import { interactionManager } from "@/lib/world/interactionManager";

export interface PetMeadowProps {
  petsList?: PetContent[];
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
}

// Helper function for shortest-angle interpolation (prevents 360-degree flip spins)
function slerpAngle(current: number, target: number, speed: number, dt: number): number {
  let diff = (target - current) % (Math.PI * 2);
  if (diff < -Math.PI) diff += Math.PI * 2;
  if (diff > Math.PI) diff -= Math.PI * 2;
  return current + diff * Math.min(1.0, speed * dt);
}

// Pre-allocated scratch objects to eliminate GC pauses
const _scratchPos = new THREE.Vector3();
const _scratchQuat = new THREE.Quaternion();
const _scratchScale = new THREE.Vector3();
const _scratchMat = new THREE.Matrix4();
const _scratchEuler = new THREE.Euler();
const _camDir = new THREE.Vector3();
const _toPet = new THREE.Vector3();

// Internal state machine per pet
interface PetSimState {
  pet: PetContent;
  x: number;
  y: number;
  z: number;
  rotY: number;
  targetX: number;
  targetZ: number;
  state: "IDLE" | "WALK" | "SIT" | "APPROACH" | "OBSERVE" | "PETTED";
  stateTimer: number;
  walkPhase: number;
  pettedTimer: number;
  isPetted: boolean;
}

// Heart particle pool entry
interface HeartParticle {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vy: number;
  rotSpeed: number;
  ageSec: number;
}

export default function PetMeadow({
  petsList = DEFAULT_PETS,
  playerPosRef,
}: PetMeadowProps) {
  const { camera } = useThree();

  // ---------------------------------------------------------------------------
  // 1. PROCEDURAL PET PLACEMENT & SIMULATION ENGINE
  // ---------------------------------------------------------------------------
  const { meadowCenter, wanderRadius, pondCenter, pondMinDistance } = PET_MEADOW_CONFIG;

  const simRef = useRef<PetSimState[]>([]);

  // Initialize pets state (procedurally distributed across meadow)
  useEffect(() => {
    const N = petsList.length;
    simRef.current = petsList.map((pet, idx) => {
      let initX = meadowCenter[0];
      let initZ = meadowCenter[2];

      if (N === 1) {
        initX = meadowCenter[0];
        initZ = meadowCenter[2];
      } else {
        const angle = (idx / N) * Math.PI * 2;
        const dist = 3.5 + (idx % 3) * 2.2;
        initX = meadowCenter[0] + Math.cos(angle) * dist;
        initZ = meadowCenter[2] + Math.sin(angle) * dist;
      }

      const initY = getHeightAt(initX, initZ);

      return {
        pet,
        x: initX,
        y: initY,
        z: initZ,
        rotY: Math.random() * Math.PI * 2,
        targetX: initX,
        targetZ: initZ,
        state: "IDLE",
        stateTimer: 2.0 + Math.random() * 3.0,
        walkPhase: Math.random() * Math.PI * 2,
        pettedTimer: 0,
        isPetted: false,
      };
    });
  }, [petsList, meadowCenter]);

  // Aiming & interaction state
  const [aimedPet, setAimedPet] = useState<PetContent | null>(null);
  const [distanceToPet, setDistanceToPet] = useState(999);
  const [, setToastMessage] = useState<string | null>(null);

  // Mutable refs for 60fps simulation loop (Zero React state churn in useFrame)
  const aimedPetIdxRef = useRef<number | null>(null);
  const lastPetTimeRef = useRef(0);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const lastHudUpdateRef = useRef(0);
  const lastAnchorUpdateRef = useRef(0);

  // Visual mesh references for each pet
  const petGroupRefs = useRef<(THREE.Group | null)[]>([]);

  // ---------------------------------------------------------------------------
  // 2. HEART PARTICLE POOL (48 instances, 1 draw call, zero allocations)
  // ---------------------------------------------------------------------------
  const heartPool = useRef<HeartParticle[]>(
    Array.from({ length: PET_MEADOW_CONFIG.maxParticles }, () => ({
      active: false,
      x: 0,
      y: 0,
      z: 0,
      vy: 0.95,
      rotSpeed: 2.5,
      ageSec: 0,
    }))
  );

  const heartMeshRef = useRef<THREE.InstancedMesh>(null);

  useEffect(() => {
    if (heartMeshRef.current) {
      heartMeshRef.current.boundingSphere = new THREE.Sphere(new THREE.Vector3(4.0, 1.5, 20.0), 22.0);
      heartMeshRef.current.boundingBox = new THREE.Box3(new THREE.Vector3(-18, -1, -2), new THREE.Vector3(26, 6, 42));
    }
  }, []);

  // ---------------------------------------------------------------------------
  // 3. PETTING INTERACTION ACTION
  // ---------------------------------------------------------------------------
  const petAimedPet = useCallback(() => {
    const aimedIdx = aimedPetIdxRef.current;
    if (aimedIdx === null || aimedIdx >= simRef.current.length) return false;

    const nowSec = performance.now() / 1000;
    if (nowSec - lastPetTimeRef.current < PET_MEADOW_CONFIG.petCooldownSec) {
      return false; // On cooldown
    }

    lastPetTimeRef.current = nowSec;
    const petSim = simRef.current[aimedIdx];
    petSim.state = "PETTED";
    petSim.pettedTimer = PET_MEADOW_CONFIG.headNudgeDurationSec;
    petSim.isPetted = true;

    // Spawn 8 heart particles above pet's head
    let spawned = 0;
    for (let i = 0; i < heartPool.current.length && spawned < 8; i++) {
      const p = heartPool.current[i];
      if (!p.active) {
        p.active = true;
        p.x = petSim.x + (Math.random() - 0.5) * 0.4;
        p.y = petSim.y + 0.65 + Math.random() * 0.2;
        p.z = petSim.z + (Math.random() - 0.5) * 0.4;
        p.vy = PET_MEADOW_CONFIG.particleRiseSpeed * (0.8 + Math.random() * 0.4);
        p.rotSpeed = (Math.random() - 0.5) * 4.0;
        p.ageSec = 0;
        spawned++;
      }
    }

    // Display compact toast
    const toast = `Petted ${petSim.pet.name}! ${PET_MEADOW_CONTENT.pettedToastSuffix}`;
    setToastMessage(toast);

    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => {
      setToastMessage(null);
    }, 2400);

    return true;
  }, []);

  // Register pets in central InteractionManager (WORLD_RULES.md Rule 8)
  useEffect(() => {
    const unsubs = simRef.current.map((s, idx) => {
      return interactionManager.register({
        id: `pet-${s.pet.name.toLowerCase()}`,
        districtId: "green-valley",
        kind: "pet",
        title: `${s.pet.name} (${s.pet.kind === "dog" ? "Dog" : "Cat"})`,
        verb: `Pat ${s.pet.name}`,
        anchor: [s.x, s.y, s.z],
        objectRef: {
          get current() {
            return petGroupRefs.current[idx] || null;
          },
        },
        radius: 2.2,
        labelSubtitle: s.pet.personality || "Friendly meadow companion",
        onInteract: () => {
          aimedPetIdxRef.current = idx;
          petAimedPet();
        },
      });
    });

    return () => {
      unsubs.forEach((u) => u());
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    };
  }, [petAimedPet]);

  // ---------------------------------------------------------------------------
  // 4. 60FPS SIMULATION LOOP (useFrame)
  // Distance culling: freeze pets when player is > 40m away.
  // ---------------------------------------------------------------------------
  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const time = state.clock.getElapsedTime();
    const nowMs = performance.now();

    // Check player distance to meadow center
    const playerPos = playerPosRef?.current;
    if (playerPos) {
      const distToMeadow = Math.hypot(playerPos.x - meadowCenter[0], playerPos.z - meadowCenter[2]);
      if (distToMeadow > PET_MEADOW_CONFIG.cullingDistance) {
        return; // CULLED: Freeze simulation beyond 40m
      }
    }

    // --- A. AIMING & PROXIMITY DETECTION ---
    let bestAimedIdx: number | null = null;
    let closestDist = Infinity;

    if (playerPos) {
      camera.getWorldDirection(_camDir);

      for (let i = 0; i < simRef.current.length; i++) {
        const petSim = simRef.current[i];
        _toPet.set(petSim.x - playerPos.x, petSim.y - playerPos.y, petSim.z - playerPos.z);
        const dist = _toPet.length();

        const maxRange = petSim.pet.kind === "dog" ? PET_MEADOW_CONFIG.pettingRangeDog : PET_MEADOW_CONFIG.pettingRangeCat;
        if (dist <= maxRange) {
          _toPet.normalize();
          const dot = _camDir.dot(_toPet);
          if (dot > 0.35 && dist < closestDist) {
            closestDist = dist;
            bestAimedIdx = i;
          }
        }
      }
    }

    // Throttle HUD updates to eliminate per-frame React state churn
    const prevAimed = aimedPetIdxRef.current;
    aimedPetIdxRef.current = bestAimedIdx;

    const aimedChanged = bestAimedIdx !== prevAimed;
    if (aimedChanged || nowMs - lastHudUpdateRef.current > 100) {
      lastHudUpdateRef.current = nowMs;
      if (bestAimedIdx !== null) {
        setAimedPet(simRef.current[bestAimedIdx].pet);
        setDistanceToPet(closestDist);
      } else {
        if (prevAimed !== null) {
          setAimedPet(null);
        }
      }
    }

    // Periodically update pet anchors in InteractionManager as they wander
    if (nowMs - lastAnchorUpdateRef.current > 200) {
      lastAnchorUpdateRef.current = nowMs;
      for (let i = 0; i < simRef.current.length; i++) {
        const s = simRef.current[i];
        interactionManager.update(`pet-${s.pet.name.toLowerCase()}`, {
          anchor: [s.x, s.y, s.z],
        });
      }
    }

    // --- B. PET AUTONOMOUS AI & ANIMATION LOOP ---
    const simList = simRef.current;

    for (let i = 0; i < simList.length; i++) {
      const s = simList[i];
      const isDog = s.pet.kind === "dog";

      // Calculate distance to player for proximity behaviors
      const pDist = playerPos ? Math.hypot(playerPos.x - s.x, playerPos.z - s.z) : 999;

      // Handle PETTED state
      if (s.state === "PETTED") {
        s.pettedTimer -= dt;
        if (s.pettedTimer <= 0) {
          s.state = "SIT";
          s.stateTimer = 4.0;
        }
      } else if (playerPos && pDist < (isDog ? PET_MEADOW_CONFIG.dogApproachDistance : PET_MEADOW_CONFIG.catNoticeDistance)) {
        // Player is nearby!
        if (isDog) {
          // Dog approach behavior
          if (pDist > PET_MEADOW_CONFIG.dogStopDistance) {
            s.state = "APPROACH";
            // Walk towards player
            const dx = playerPos.x - s.x;
            const dz = playerPos.z - s.z;
            const targetYaw = Math.atan2(dx, dz);
            s.rotY = slerpAngle(s.rotY, targetYaw, 4.0, dt);

            const speed = PET_MEADOW_CONFIG.dogWalkSpeed;
            s.x += Math.sin(s.rotY) * speed * dt;
            s.z += Math.cos(s.rotY) * speed * dt;
            s.walkPhase += dt * 10.0;
          } else {
            // Dog is close: sit down and face player
            s.state = "SIT";
            const dx = playerPos.x - s.x;
            const dz = playerPos.z - s.z;
            s.rotY = slerpAngle(s.rotY, Math.atan2(dx, dz), 4.0, dt);
          }
        } else {
          // Cat observation behavior: stop and maintain polite distance
          s.state = "OBSERVE";
          const dx = playerPos.x - s.x;
          const dz = playerPos.z - s.z;
          s.rotY = slerpAngle(s.rotY, Math.atan2(dx, dz), 3.0, dt);

          if (pDist < PET_MEADOW_CONFIG.catComfortDistance - 0.4) {
            // Player too close: cat takes a couple quiet steps back
            s.x -= Math.sin(s.rotY) * PET_MEADOW_CONFIG.catWalkSpeed * 0.5 * dt;
            s.z -= Math.cos(s.rotY) * PET_MEADOW_CONFIG.catWalkSpeed * 0.5 * dt;
            s.walkPhase += dt * 6.0;
          }
        }
      } else {
        // Autonomous wander cycle
        s.stateTimer -= dt;
        if (s.stateTimer <= 0) {
          // Switch state
          if (s.state === "WALK") {
            s.state = Math.random() < 0.5 ? "IDLE" : "SIT";
            s.stateTimer = 3.0 + Math.random() * 4.0;
          } else {
            s.state = "WALK";
            s.stateTimer = 4.0 + Math.random() * 5.0;

            // Pick valid wander target within meadow
            const randAngle = Math.random() * Math.PI * 2;
            const randDist = Math.random() * wanderRadius;
            let tx = meadowCenter[0] + Math.cos(randAngle) * randDist;
            let tz = meadowCenter[2] + Math.sin(randAngle) * randDist;

            // Avoid pond basin
            const dPond = Math.hypot(tx - pondCenter[0], tz - pondCenter[1]);
            if (dPond < pondMinDistance) {
              const fromPondAngle = Math.atan2(tz - pondCenter[1], tx - pondCenter[0]);
              tx = pondCenter[0] + Math.cos(fromPondAngle) * (pondMinDistance + 2.0);
              tz = pondCenter[1] + Math.sin(fromPondAngle) * (pondMinDistance + 2.0);
            }

            s.targetX = tx;
            s.targetZ = tz;
          }
        }

        if (s.state === "WALK") {
          const dx = s.targetX - s.x;
          const dz = s.targetZ - s.z;
          const distToTarget = Math.hypot(dx, dz);

          if (distToTarget > 0.3) {
            const targetYaw = Math.atan2(dx, dz);
            s.rotY = slerpAngle(s.rotY, targetYaw, 3.5, dt);

            const speed = isDog ? PET_MEADOW_CONFIG.dogWalkSpeed : PET_MEADOW_CONFIG.catWalkSpeed;
            s.x += Math.sin(s.rotY) * speed * dt;
            s.z += Math.cos(s.rotY) * speed * dt;
            s.walkPhase += dt * 8.5;
          } else {
            s.state = "IDLE";
            s.stateTimer = 2.5 + Math.random() * 3.0;
          }
        }
      }

      // Ground clamping on heightfield
      s.y = getHeightAt(s.x, s.z);

      // --- C. PROCEDURAL ANIMATION POSE UPDATE ---
      const petGroup = petGroupRefs.current[i];
      if (petGroup) {
        // Sample ground normal using finite differences around pet position
        const step = 0.25;
        const hL = getHeightAt(s.x - step, s.z);
        const hR = getHeightAt(s.x + step, s.z);
        const hB = getHeightAt(s.x, s.z - step);
        const hF = getHeightAt(s.x, s.z + step);
        const slopeX = (hR - hL) / (2 * step);
        const slopeZ = (hF - hB) / (2 * step);

        const cosY = Math.cos(s.rotY);
        const sinY = Math.sin(s.rotY);
        // Pitch along heading and Roll across width (clamped so pet never flips on steep edge)
        const pitch = THREE.MathUtils.clamp(-(slopeX * sinY + slopeZ * cosY), -0.26, 0.26);
        const roll = THREE.MathUtils.clamp(-(slopeX * cosY - slopeZ * sinY), -0.18, 0.18);

        petGroup.position.set(s.x, s.y, s.z);
        petGroup.rotation.set(pitch, s.rotY, roll, "YXZ");

        // Keep anchor updated in interactionManager
        interactionManager.update(`pet-${s.pet.name.toLowerCase()}`, {
          anchor: [s.x, s.y, s.z],
        });

        // Apply postures to limbs
        const isWalking = s.state === "WALK" || s.state === "APPROACH";
        const isSitting = s.state === "SIT" || s.state === "OBSERVE";
        const isPetted = s.state === "PETTED";

        // Find rigged body components
        const bodyGroup = petGroup.getObjectByName("body-group");
        const headGroup = petGroup.getObjectByName("head-group");
        const tail = petGroup.getObjectByName("tail");
        const legFLPivot = petGroup.getObjectByName("leg-fl-pivot");
        const legFRPivot = petGroup.getObjectByName("leg-fr-pivot");
        const legBLPivot = petGroup.getObjectByName("leg-bl-pivot");
        const legBRPivot = petGroup.getObjectByName("leg-br-pivot");

        const baseBodyY = isDog ? 0.32 : 0.24;
        const sitBodyY = isDog ? 0.22 : 0.16;

        if (bodyGroup) {
          if (isSitting) {
            bodyGroup.position.y = THREE.MathUtils.lerp(bodyGroup.position.y, sitBodyY, 6.0 * dt);
            bodyGroup.rotation.x = THREE.MathUtils.lerp(bodyGroup.rotation.x, -0.38, 6.0 * dt);
            bodyGroup.rotation.z = 0;
            bodyGroup.scale.y = 1.0;
          } else if (isWalking) {
            bodyGroup.position.y = THREE.MathUtils.lerp(bodyGroup.position.y, baseBodyY, 6.0 * dt);
            bodyGroup.rotation.x = THREE.MathUtils.lerp(bodyGroup.rotation.x, 0, 6.0 * dt);
            bodyGroup.rotation.z = Math.sin(s.walkPhase) * 0.035; // Walking weight shift
            bodyGroup.scale.y = 1.0;
          } else if (isPetted) {
            bodyGroup.position.y = THREE.MathUtils.lerp(bodyGroup.position.y, baseBodyY * 0.95, 6.0 * dt);
            bodyGroup.rotation.x = THREE.MathUtils.lerp(bodyGroup.rotation.x, -0.1, 6.0 * dt);
            bodyGroup.rotation.z = Math.sin(time * 12.0) * 0.02; // Joyful purr / pant vibration
            bodyGroup.scale.y = 1.0;
          } else {
            // Idle
            bodyGroup.position.y = THREE.MathUtils.lerp(bodyGroup.position.y, baseBodyY, 6.0 * dt);
            bodyGroup.rotation.x = THREE.MathUtils.lerp(bodyGroup.rotation.x, 0, 6.0 * dt);
            bodyGroup.rotation.z = 0;
            bodyGroup.scale.y = 1.0 + Math.sin(time * 2.6) * 0.02; // Breathing
          }
        }

        if (headGroup) {
          if (isPetted) {
            headGroup.rotation.x = -0.36; // Head nudge upwards into hand
            headGroup.rotation.y = Math.sin(time * 6.0) * 0.1;
          } else if (isSitting) {
            headGroup.rotation.x = 0.22; // Level head relative to tilted torso
            headGroup.rotation.y = 0;
          } else {
            headGroup.rotation.x = 0;
            headGroup.rotation.y = 0;
          }
        }

        if (tail) {
          if (isPetted) {
            // Rapid ecstatic wag
            tail.rotation.y = Math.sin(time * 18.0) * (isDog ? 0.75 : 0.45);
          } else if (isWalking) {
            tail.rotation.y = Math.sin(s.walkPhase) * 0.35;
          } else {
            // Gentle lazy swish
            tail.rotation.y = Math.sin(time * 2.2) * 0.22;
          }
        }

        // Leg swing gait from hip pivots
        const legSwing = isWalking ? Math.sin(s.walkPhase) * 0.45 : 0;
        if (legFLPivot) legFLPivot.rotation.x = isSitting ? 0.12 : legSwing;
        if (legFRPivot) legFRPivot.rotation.x = isSitting ? 0.12 : -legSwing;
        if (legBLPivot) legBLPivot.rotation.x = isSitting ? -1.25 : -legSwing;
        if (legBRPivot) legBRPivot.rotation.x = isSitting ? -1.25 : legSwing;
      }
    }

    // --- D. HEART PARTICLES POOL UPDATE ---
    const hearts = heartPool.current;
    for (let pIdx = 0; pIdx < hearts.length; pIdx++) {
      const p = hearts[pIdx];
      if (!p.active) {
        if (heartMeshRef.current) {
          _scratchMat.makeScale(0, 0, 0);
          heartMeshRef.current.setMatrixAt(pIdx, _scratchMat);
        }
        continue;
      }

      p.ageSec += dt;
      if (p.ageSec >= PET_MEADOW_CONFIG.particleLifetimeSec) {
        p.active = false;
        continue;
      }

      // Ascend upwards with rotation
      p.y += p.vy * dt;
      const progress = p.ageSec / PET_MEADOW_CONFIG.particleLifetimeSec;
      const scale = (1.0 - progress) * (progress < 0.2 ? progress / 0.2 : 1.0);

      _scratchPos.set(p.x, p.y, p.z);
      _scratchEuler.set(0, time * p.rotSpeed, Math.sin(time * 3.0) * 0.3);
      _scratchQuat.setFromEuler(_scratchEuler);
      _scratchScale.set(scale * 0.12, scale * 0.12, scale * 0.04);
      _scratchMat.compose(_scratchPos, _scratchQuat, _scratchScale);

      if (heartMeshRef.current) {
        heartMeshRef.current.setMatrixAt(pIdx, _scratchMat);
      }
    }

    if (heartMeshRef.current) {
      heartMeshRef.current.instanceMatrix.needsUpdate = true;
    }
  });

  // Expose automated E2E testing hook for Puppeteer
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
    (window as unknown as { __petMeadow?: unknown }).__petMeadow = {
      getTelemetry: () => ({
        totalPets: simRef.current.length,
        aimedPet: aimedPet ? aimedPet.name : null,
        aimedPetKind: aimedPet ? aimedPet.kind : null,
        distanceToPet,
        pettedPets: simRef.current.filter((s) => s.isPetted).map((s) => s.pet.name),
        activeHearts: heartPool.current.filter((p) => p.active).length,
      }),
      petAimedPet: () => petAimedPet(),
      getPetPositions: () =>
        simRef.current.map((s) => ({
          name: s.pet.name,
          kind: s.pet.kind,
          pos: [s.x, s.y, s.z],
        })),
    };
  }

  // If 0 pets in content, render dormant clean state
  if (petsList.length === 0) {
    return null;
  }

  return (
    <group name="pet-meadow" position={[0, 0, 0]}>
      {/* =======================================================================
          1. PROCEDURAL 3D PETS (Dogs & Cats)
         ======================================================================= */}
      {petsList.map((pet, idx) => {
        const isDog = pet.kind === "dog";
        const legH = isDog ? 0.32 : 0.24;
        const xOffset = isDog ? 0.12 : 0.09;
        const frontZ = isDog ? 0.22 : 0.17;
        const rearZ = isDog ? -0.22 : -0.17;
        const legRTop = isDog ? 0.05 : 0.035;
        const legRBot = isDog ? 0.045 : 0.03;

        return (
          <group
            key={`pet-${pet.id}`}
            ref={(el) => {
              petGroupRefs.current[idx] = el;
            }}
            name={`pet-${pet.id}`}
          >
            {/* Explicit child anchor node */}
            <group name="interaction-anchor" position={[0, isDog ? 0.32 : 0.24, 0]} />

            {/* BODY GROUP (Torso, Chest, Head, Tail) */}
            <group name="body-group" position={[0, isDog ? 0.32 : 0.24, 0]}>
              {/* Torso Box */}
              <mesh name="torso" castShadow receiveShadow position={[0, 0, 0]}>
                <boxGeometry args={isDog ? [0.32, 0.32, 0.64] : [0.22, 0.22, 0.50]} />
                <meshStandardMaterial
                  color={pet.colors.primary}
                  emissive="#120c04"
                  emissiveIntensity={0.5}
                  roughness={0.7}
                />
              </mesh>

              {/* Chest / Belly Accent */}
              <mesh position={[0, -0.04, 0.06]}>
                <boxGeometry args={isDog ? [0.26, 0.22, 0.40] : [0.18, 0.16, 0.34]} />
                <meshStandardMaterial
                  color={pet.colors.secondary}
                  emissive="#1f180a"
                  emissiveIntensity={0.5}
                  roughness={0.75}
                />
              </mesh>

              {/* Head Group: naturally anchored to the front of the body */}
              <group name="head-group" position={[0, isDog ? 0.16 : 0.12, isDog ? 0.34 : 0.26]}>
                <mesh castShadow>
                  {isDog ? (
                    <boxGeometry args={[0.26, 0.26, 0.30]} />
                  ) : (
                    <sphereGeometry args={[0.15, 8, 8]} />
                  )}
                  <meshStandardMaterial
                    color={pet.colors.primary}
                    emissive="#120c04"
                    emissiveIntensity={0.5}
                    roughness={0.65}
                  />
                </mesh>

                {/* Snout / Muzzle */}
                <mesh position={[0, isDog ? -0.05 : -0.04, isDog ? 0.18 : 0.12]}>
                  <boxGeometry args={isDog ? [0.16, 0.14, 0.18] : [0.12, 0.1, 0.10]} />
                  <meshStandardMaterial
                    color={pet.colors.secondary}
                    emissive="#1f180a"
                    emissiveIntensity={0.5}
                    roughness={0.75}
                  />
                </mesh>

                {/* Nose */}
                <mesh position={[0, isDog ? 0.01 : 0.0, isDog ? 0.28 : 0.17]}>
                  <boxGeometry args={[0.07, 0.06, 0.05]} />
                  <meshStandardMaterial color="#0f172a" roughness={0.3} />
                </mesh>

                {/* Collar */}
                <mesh position={[0, -0.10, -0.06]} rotation={[Math.PI / 2, 0, 0]}>
                  <torusGeometry args={[isDog ? 0.15 : 0.11, 0.03, 6, 12]} />
                  <meshStandardMaterial color={pet.colors.collar} roughness={0.3} metalness={0.4} />
                </mesh>

                {/* Ears */}
                {isDog ? (
                  <>
                    <mesh position={[-0.14, 0.04, 0]} rotation={[0, 0, -0.2]}>
                      <boxGeometry args={[0.08, 0.22, 0.06]} />
                      <meshStandardMaterial color={pet.colors.primary} roughness={0.7} />
                    </mesh>
                    <mesh position={[0.14, 0.04, 0]} rotation={[0, 0, 0.2]}>
                      <boxGeometry args={[0.08, 0.22, 0.06]} />
                      <meshStandardMaterial color={pet.colors.primary} roughness={0.7} />
                    </mesh>
                  </>
                ) : (
                  <>
                    <mesh position={[-0.1, 0.16, 0]} rotation={[0, 0, -0.15]}>
                      <coneGeometry args={[0.07, 0.15, 3]} />
                      <meshStandardMaterial color={pet.colors.primary} roughness={0.7} />
                    </mesh>
                    <mesh position={[0.1, 0.16, 0]} rotation={[0, 0, 0.15]}>
                      <coneGeometry args={[0.07, 0.15, 3]} />
                      <meshStandardMaterial color={pet.colors.primary} roughness={0.7} />
                    </mesh>
                  </>
                )}
              </group>

              {/* Tail Group */}
              <group
                name="tail-group"
                position={[0, isDog ? 0.08 : 0.06, isDog ? -0.32 : -0.25]}
                rotation={[isDog ? 0.5 : 0.65, 0, 0]}
              >
                <mesh name="tail" position={[0, isDog ? 0.18 : 0.16, 0]}>
                  <cylinderGeometry args={isDog ? [0.03, 0.045, 0.36, 6] : [0.02, 0.035, 0.38, 6]} />
                  <meshStandardMaterial color={pet.colors.primary} roughness={0.7} />
                </mesh>
              </group>
            </group>

            {/* 4 ARTICULATED LEGS (Hip pivots at ground height + leg height) */}
            {/* Front-Left */}
            <group name="leg-fl-pivot" position={[-xOffset, legH, frontZ]}>
              <mesh name="leg-fl" position={[0, -legH * 0.5, 0]}>
                <cylinderGeometry args={[legRTop, legRBot, legH, 6]} />
                <meshStandardMaterial color={pet.colors.secondary} roughness={0.8} />
              </mesh>
            </group>
            {/* Front-Right */}
            <group name="leg-fr-pivot" position={[xOffset, legH, frontZ]}>
              <mesh name="leg-fr" position={[0, -legH * 0.5, 0]}>
                <cylinderGeometry args={[legRTop, legRBot, legH, 6]} />
                <meshStandardMaterial color={pet.colors.secondary} roughness={0.8} />
              </mesh>
            </group>
            {/* Back-Left */}
            <group name="leg-bl-pivot" position={[-xOffset, legH, rearZ]}>
              <mesh name="leg-bl" position={[0, -legH * 0.5, 0]}>
                <cylinderGeometry args={[legRTop * 1.1, legRBot, legH, 6]} />
                <meshStandardMaterial color={pet.colors.primary} roughness={0.8} />
              </mesh>
            </group>
            {/* Back-Right */}
            <group name="leg-br-pivot" position={[xOffset, legH, rearZ]}>
              <mesh name="leg-br" position={[0, -legH * 0.5, 0]}>
                <cylinderGeometry args={[legRTop * 1.1, legRBot, legH, 6]} />
                <meshStandardMaterial color={pet.colors.primary} roughness={0.8} />
              </mesh>
            </group>
          </group>
        );
      })}

      {/* =======================================================================
          2. INSTANCED HEART PARTICLES (Pool of 48, 1 Draw Call)
         ======================================================================= */}
      <instancedMesh
        ref={heartMeshRef}
        args={[undefined, undefined, PET_MEADOW_CONFIG.maxParticles]}
        castShadow={false}
      >
        <boxGeometry args={[1, 1, 1]} />
        <meshStandardMaterial
          color="#f43f5e"
          emissive="#f43f5e"
          emissiveIntensity={1.6}
          roughness={0.2}
        />
      </instancedMesh>
    </group>
  );
}
