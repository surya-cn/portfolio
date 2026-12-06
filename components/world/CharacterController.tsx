"use client";

import { useRef, useEffect, useMemo, useCallback } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RigidBody, CapsuleCollider, RapierRigidBody, useRapier } from "@react-three/rapier";
import * as THREE from "three";

import CharacterModel from "./CharacterModel";
import { BILLBOARD_POSITION, WORLD_SPAWN, getDistrictArrivalPoint, getDistrictArrivalFacing } from "./worldConfig";
import { getHeightAt } from "./greenValleyTerrain";
import { interactionManager } from "@/lib/world/interactionManager";
import { moveDebugBuffer } from "@/lib/world/moveDebugBuffer";
import { inputLockStore } from "@/lib/world/inputLockStore";
import { commsTransmissionStore } from "@/lib/world/commsTransmissionStore";
import { cameraTelemetry } from "@/lib/world/cameraTelemetry";

// Closest the third-person camera may get to the head target when backed against a wall.
// The character fades out below 0.6 m (fully hidden at 0.4 m), so this reads as first-person.
const CAMERA_MIN_DIST = 0.15;
// Radius of the sphere swept from the head to the camera (keeps the near plane out of walls)
const CAMERA_PROBE_RADIUS = 0.22;

export interface InteractionTarget {
  id: string;
  name: string;
  type: "cabinet" | "pod" | "billboard" | "sign" | "kiosk" | "postbox" | "console" | "forge" | "skills-console" | "interest" | "directory" | "skill-wall" | "station";
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  destination?: string;
  distance?: number | string;
  subtitle?: string;
  activeDistrictId?: string;
  categoryId?: string;
  description?: string;
  icon?: string;
}

interface CharacterControllerProps {
  isBillboardOpen: boolean;
  onToggleBillboard: (open: boolean, reason?: "esc" | "gesture") => void;
  onProximityChange: (inRange: boolean) => void;
  activeInteraction?: InteractionTarget | null;
  onTriggerInteraction?: (target: InteractionTarget) => void;
  onCloseInteraction?: (reason?: "esc" | "gesture") => void;
  onFastTravel?: (districtId: string) => void;
  isSitting?: boolean;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  camYawRef?: React.MutableRefObject<number>;
  viewDist?: number;
  currentDistrict?: string;
  portalFramingTarget?: { cameraPos: [number, number, number]; lookAt: [number, number, number] } | null;
  onSkipPortalFraming?: () => void;
  onPointerLockChange?: (locked: boolean) => void;
  isFastTravelOpen?: boolean;
  isTransitioning?: boolean;
  teleportTarget?: { pos: [number, number, number]; facing: number; id: number } | null;
  forceCompleteArrivalToken?: number;
  onArrivalLockedChange?: (locked: boolean) => void;
  onCancelSit?: () => void;
}

// Pre-allocated scratch objects to eliminate per-frame GC allocations and stutter
const _charPos = new THREE.Vector3();
const _measCharCenter = new THREE.Vector3();
const _effectivePlayerTargetPos = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _ray = new THREE.Ray();
const _hitPoint = new THREE.Vector3();
const _targetCamPos = new THREE.Vector3();
const _targetLookAt = new THREE.Vector3();
const _moveDir = new THREE.Vector3();
const _forward = new THREE.Vector3();
const _right = new THREE.Vector3();

export default function CharacterController({
  isBillboardOpen,
  onToggleBillboard,
  onProximityChange,
  activeInteraction,
  onTriggerInteraction,
  onCloseInteraction,
  onFastTravel,
  isSitting = false,
  playerPosRef,
  camYawRef,
  viewDist,
  currentDistrict = "city",
  portalFramingTarget = null,
  onSkipPortalFraming,
  onPointerLockChange: onPointerLockChangeProp,
  isFastTravelOpen = false,
  isTransitioning = false,
  teleportTarget,
  forceCompleteArrivalToken,
  onArrivalLockedChange,
  onCancelSit,
}: CharacterControllerProps) {
  const onCancelSitRef = useRef(onCancelSit);
  useEffect(() => {
    onCancelSitRef.current = onCancelSit;
  }, [onCancelSit]);
  const portalFramingTargetRef = useRef(portalFramingTarget);
  useEffect(() => {
    portalFramingTargetRef.current = portalFramingTarget;
  }, [portalFramingTarget]);
  const onSkipPortalFramingRef = useRef(onSkipPortalFraming);
  useEffect(() => {
    onSkipPortalFramingRef.current = onSkipPortalFraming;
  }, [onSkipPortalFraming]);

  const { camera, gl, invalidate } = useThree();
  const { world, rapier } = useRapier();
  const rigidRef = useRef<RapierRigidBody>(null);
  const visualMeshRef = useRef<THREE.Group>(null);

  // Keyboard input state (WASD & Arrows: Forward, Backward, Left, Right)
  const keys = useRef({
    forward: false,
    backward: false,
    left: false,
    right: false,
  });

  const clearAllKeys = useCallback(() => {
    keys.current.forward = false;
    keys.current.backward = false;
    keys.current.left = false;
    keys.current.right = false;
    if (typeof window !== "undefined") {
      moveDebugBuffer.recordRealKeyup("ALL");
    }
  }, []);

  // Movement & animation state
  const isMovingRef = useRef(false);
  const currentSpeed = useRef(0);
  const horizontalSpeedRef = useRef(0);
  const isJoggingRef = useRef(false);
  const animBlendRef = useRef(0);
  const strideTimeRef = useRef(0);
  const animStateRef = useRef<{
    state: "idle" | "jog" | "sit";
    blend: number;
    strideTime: number;
    speedRatio: number;
  }>({
    state: "idle",
    blend: 0,
    strideTime: 0,
    speedRatio: 0,
  });
  const JOG_SPEED = 7.0;

  // Pointer lock state, mouse input accumulator, and character fade opacity
  const isPointerLockedRef = useRef(false);
  const lastMouseInputTime = useRef(performance.now());
  const characterOpacity = useRef(1.0);
  const arrivalStartTimeRef = useRef(performance.now());
  const prevArrivalLocked = useRef(false);

  // Clear keys and register buffer on mount
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      process.env.NEXT_PUBLIC_E2E
    ) {
      (window as unknown as { __moveDebugBuffer?: typeof moveDebugBuffer }).__moveDebugBuffer = moveDebugBuffer;
    }
  }, []);

  // Reset arrival animation & clear keys when district changes
  useEffect(() => {
    clearAllKeys();
    clearAllKeys();
    arrivalStartTimeRef.current = performance.now();
    debugLogTriggeredRef.current = true;
  }, [currentDistrict, clearAllKeys]);

  // Clear keys on modal/panel state changes
  useEffect(() => {
    clearAllKeys();
  }, [isBillboardOpen, isFastTravelOpen, activeInteraction, clearAllKeys]);

  const debugLogTriggeredRef = useRef(true);
  const lastDebugLogTime = useRef(0);

  // Frame-rate-independent interpolated positions for zero camera stutter
  const initialPos = useMemo(() => {
    if (
      typeof window !== "undefined" &&
      (process.env.NEXT_PUBLIC_E2E ||
        window.location.search.includes("debug") ||
        window.location.search.includes("e2e"))
    ) {
      const params = new URLSearchParams(window.location.search);
      if (params.has("pos")) {
        const parts = params.get("pos")!.split(",").map(Number);
        if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
          return parts as [number, number, number];
        }
      }
    }
    const base = currentDistrict === "city" ? WORLD_SPAWN : getDistrictArrivalPoint(currentDistrict);
    const targetY = currentDistrict === "green-valley" || currentDistrict === "valley"
      ? Math.max(base[1], getHeightAt(base[0], base[2]) + 0.97)
      : base[1];
    return [base[0], targetY, base[2]] as [number, number, number];
  }, [currentDistrict]);

  const initialFacing = useMemo(() => {
    if (currentDistrict === "city" && initialPos[2] > -20) {
      return 0; // Spawn facing North down the avenue towards the billboard
    }
    return getDistrictArrivalFacing(currentDistrict);
  }, [currentDistrict, initialPos]);

  const interpolatedPos = useRef(new THREE.Vector3(...initialPos));
  const cameraLookAt = useRef(new THREE.Vector3(initialPos[0], initialPos[1] + 1.25, initialPos[2]));

  // Third-person camera orbit state
  const camState = useRef({
    yaw: initialFacing, // Horizontal angle (radians) facing away from portal door
    pitch: 0.32, // Vertical angle (radians) - frames >= 25% upper sky
    distance: 5.4, // Distance from character head (tuned for 1.75m humanoid)
    isDragging: false,
    lastMouseX: 0,
    lastMouseY: 0,
  });
  const targetYaw = useRef(initialFacing);
  const targetPitch = useRef(0.32);

  // Reusable sphere for the camera collision sweep (created once, lazily)
  const cameraProbeBall = useRef<unknown>(null);
  // Smoothed camera collision distance to prevent popping or jitter
  const smoothedCamDist = useRef(5.4);
  const debugCameraOverride = useRef<{ pos: THREE.Vector3; lookAt: THREE.Vector3 } | null>(null);

  // Diagnostics & jitter measurement hooks (E2E only)
  const isMeasuringRef = useRef(false);
  const measurementSamplesRef = useRef<{
    t: number;
    dt: number;
    camCharDist: number;
    screenX: number;
    screenY: number;
    physicsSteps: number;
  }[]>([]);
  const physicsAccumulatorRef = useRef(0);

  // Handle native React teleportTarget prop
  const lastTeleportId = useRef<number>(-1);
  useEffect(() => {
    if (!teleportTarget || teleportTarget.id === lastTeleportId.current || !rigidRef.current) return;
    lastTeleportId.current = teleportTarget.id;
    const { pos, facing } = teleportTarget;

    const targetY = currentDistrict === "green-valley" || currentDistrict === "valley"
      ? Math.max(pos[1], getHeightAt(pos[0], pos[2]) + 0.97)
      : pos[1];
    const safePos: [number, number, number] = [pos[0], targetY, pos[2]];

    clearAllKeys();
    arrivalStartTimeRef.current = performance.now();
    try {
      rigidRef.current.setTranslation({ x: safePos[0], y: safePos[1], z: safePos[2] }, true);
      rigidRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
      rigidRef.current.setAngvel({ x: 0, y: 0, z: 0 }, true);
      rigidRef.current.wakeUp();
    } catch {
      // Guard against rapier body recycle
    }

    interpolatedPos.current.set(safePos[0], safePos[1], safePos[2]);
    cameraLookAt.current.set(safePos[0], safePos[1] + 1.25, safePos[2]);
    if (playerPosRef) {
      playerPosRef.current.set(safePos[0], safePos[1], safePos[2]);
    }
    invalidate();

    targetYaw.current = facing;
    targetPitch.current = 0.32;
    camState.current.yaw = facing;
    camState.current.pitch = 0.32;
    camState.current.distance = 5.4;
    camState.current.isDragging = false;
    smoothedCamDist.current = 5.4;

    camera.position.set(
      safePos[0] + Math.sin(facing) * 5.4,
      safePos[1] + 2.0,
      safePos[2] + Math.cos(facing) * 5.4
    );
    camera.lookAt(cameraLookAt.current);

    if (visualMeshRef.current) {
      visualMeshRef.current.rotation.y = (facing + Math.PI) % (Math.PI * 2);
    }
    debugLogTriggeredRef.current = true;
  }, [teleportTarget, currentDistrict, camera, invalidate, playerPosRef, clearAllKeys]);

  // Handle native React forceCompleteArrivalToken prop
  const lastForceCompleteToken = useRef<number>(0);
  useEffect(() => {
    if (forceCompleteArrivalToken && forceCompleteArrivalToken !== lastForceCompleteToken.current) {
      lastForceCompleteToken.current = forceCompleteArrivalToken;
      arrivalStartTimeRef.current = performance.now() - 5000;
      debugCameraOverride.current = null;
      characterOpacity.current = 1.0;
      if (rigidRef.current) {
        rigidRef.current.wakeUp();
      }
      debugLogTriggeredRef.current = true;
    }
  }, [forceCompleteArrivalToken]);
  const debugSittingOverride = useRef<boolean | null>(null);

  // Billboard position vector
  const billboardPos = useMemo(
    () => new THREE.Vector3(BILLBOARD_POSITION[0], BILLBOARD_POSITION[1], BILLBOARD_POSITION[2]),
    []
  );

  // Continuous building bounding boxes for camera wall collision (single continuous surfaces, 0 internal seams)
  const buildingBoxes = useMemo(() => {
    const boxes: THREE.Box3[] = [];

    if (currentDistrict === "arcade") {
      // Arcade Plaza Perimeter (Plaza center at [0, 0, 0], radius ~41m)
      boxes.push(new THREE.Box3(new THREE.Vector3(-45, 0, -45), new THREE.Vector3(45, 30, -41)));
      boxes.push(new THREE.Box3(new THREE.Vector3(-45, 0, 41), new THREE.Vector3(45, 30, 45)));
      boxes.push(new THREE.Box3(new THREE.Vector3(-45, 0, -45), new THREE.Vector3(-41, 30, 45)));
      boxes.push(new THREE.Box3(new THREE.Vector3(41, 0, -45), new THREE.Vector3(45, 30, 45)));
    } else if (currentDistrict === "contact") {
      // Comms Tower Rooftop Perimeter (54m deck: x in [-27, 27], z in [-27, 27])
      boxes.push(new THREE.Box3(new THREE.Vector3(-32, 0, -32), new THREE.Vector3(32, 24, -26.5)));
      boxes.push(new THREE.Box3(new THREE.Vector3(-32, 0, 26.5), new THREE.Vector3(32, 24, 32)));
      boxes.push(new THREE.Box3(new THREE.Vector3(-32, 0, -32), new THREE.Vector3(-26.5, 24, 32)));
      boxes.push(new THREE.Box3(new THREE.Vector3(26.5, 0, -32), new THREE.Vector3(32, 24, 32)));
      // Portal rear structure connecting to South back wall
      boxes.push(new THREE.Box3(new THREE.Vector3(-3.0, 0, 24.0), new THREE.Vector3(3.0, 8.0, 27.5)));
    } else if (currentDistrict === "green-valley" || currentDistrict === "valley") {
      // Green Valley: Cliff wall behind portal to prevent camera clipping into mountain behind z = 42
      boxes.push(new THREE.Box3(new THREE.Vector3(-10, 0, 43), new THREE.Vector3(10, 14, 52)));
    } else if (currentDistrict === "skills") {
      // Tech Foundry QA Campus: continuous boundary walls enclosing 56m x 50m campus
      // North Wall
      boxes.push(new THREE.Box3(new THREE.Vector3(-32, 0, -26), new THREE.Vector3(32, 20, -19.5)));
      // South Wall (at z = 29.0)
      boxes.push(new THREE.Box3(new THREE.Vector3(-32, 0, 28.5), new THREE.Vector3(32, 20, 36)));
      // West Wall (at x = -28.0)
      boxes.push(new THREE.Box3(new THREE.Vector3(-36, 0, -26), new THREE.Vector3(-27.5, 20, 36)));
      // East Wall (at x = 28.0)
      boxes.push(new THREE.Box3(new THREE.Vector3(27.5, 0, -26), new THREE.Vector3(36, 20, 36)));
      // Portal back structure
      boxes.push(new THREE.Box3(new THREE.Vector3(-3.0, 0, 25.5), new THREE.Vector3(3.0, 8.0, 28.5)));
    } else {
      // City avenue building blocks ONLY
      // Continuous West and East Avenue building blocks (spanning the entire avenue without internal seams)
      boxes.push(new THREE.Box3(new THREE.Vector3(-24, 0, -26), new THREE.Vector3(-11, 32, 26)));
      boxes.push(new THREE.Box3(new THREE.Vector3(11, 0, -26), new THREE.Vector3(24, 32, 26)));

      // Cross-street backdrop buildings
      boxes.push(new THREE.Box3(new THREE.Vector3(-35, 0, -50), new THREE.Vector3(-12, 35, -24)));
      boxes.push(new THREE.Box3(new THREE.Vector3(12, 0, -50), new THREE.Vector3(35, 35, -24)));

      boxes.push(new THREE.Box3(new THREE.Vector3(-30, 0, 26), new THREE.Vector3(-14, 35, 46)));
      boxes.push(new THREE.Box3(new THREE.Vector3(-11, 0, 34), new THREE.Vector3(11, 45, 46)));
      boxes.push(new THREE.Box3(new THREE.Vector3(14, 0, 26), new THREE.Vector3(30, 35, 46)));

      // Perimeter boundary walls for City Block
      boxes.push(new THREE.Box3(new THREE.Vector3(-16, 0, 22.5), new THREE.Vector3(16, 18, 23.5)));
      boxes.push(new THREE.Box3(new THREE.Vector3(-14.5, 0, -50), new THREE.Vector3(-13.5, 18, 25)));
      boxes.push(new THREE.Box3(new THREE.Vector3(13.5, 0, -50), new THREE.Vector3(14.5, 18, 25)));

      // Portal Plaza Perimeter (North end around z = -56, radius 14m)
      boxes.push(new THREE.Box3(new THREE.Vector3(-20, 0, -75), new THREE.Vector3(20, 18, -69)));
      boxes.push(new THREE.Box3(new THREE.Vector3(-18, 0, -75), new THREE.Vector3(-13, 18, -45)));
      boxes.push(new THREE.Box3(new THREE.Vector3(13, 0, -75), new THREE.Vector3(18, 18, -45)));
    }

    return boxes;
  }, [currentDistrict]);

  // Interaction references for keyboard handlers without re-binding
  const activeInteractionRef = useRef(activeInteraction);
  useEffect(() => {
    activeInteractionRef.current = activeInteraction;
  }, [activeInteraction]);
  const onCloseInteractionRef = useRef(onCloseInteraction);
  useEffect(() => {
    onCloseInteractionRef.current = onCloseInteraction;
  }, [onCloseInteraction]);
  const onTriggerInteractionRef = useRef(onTriggerInteraction);
  useEffect(() => {
    onTriggerInteractionRef.current = onTriggerInteraction;
  }, [onTriggerInteraction]);
  const onFastTravelRef = useRef(onFastTravel);
  useEffect(() => {
    onFastTravelRef.current = onFastTravel;
  }, [onFastTravel]);

  // Keyboard listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      moveDebugBuffer.recordRealKeydown(e.code);

      // Ignore if typing in an input
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      // Ignore if input is locked globally (e.g. comms cinematic sequence)
      if (inputLockStore.isLocked()) {
        keys.current.forward = false;
        keys.current.backward = false;
        keys.current.left = false;
        keys.current.right = false;
        return;
      }

      // Any key skips the portal framing camera cut immediately, but not the boot
      if (portalFramingTargetRef.current && onSkipPortalFramingRef.current) {
        onSkipPortalFramingRef.current();
      }

      const isPanelOpen = isBillboardOpen || !!activeInteractionRef.current || isFastTravelOpen;

      // Rule: While an arcade cabinet game is open, game controls (arrows, space, P, page keys)
      // belong exclusively to the game and must never scroll or move the world character.
      if (activeInteractionRef.current?.type === "cabinet") {
        if (
          e.code === "ArrowUp" ||
          e.code === "ArrowDown" ||
          e.code === "ArrowLeft" ||
          e.code === "ArrowRight" ||
          e.code === "Space" ||
          e.code === "PageUp" ||
          e.code === "PageDown" ||
          e.code === "KeyP"
        ) {
          return;
        }
      }

      // Any movement key or Esc immediately cancels sitting/sleep state and restores control
      if (isSitting && onCancelSitRef.current) {
        if (
          e.code === "KeyW" ||
          e.code === "KeyA" ||
          e.code === "KeyS" ||
          e.code === "KeyD" ||
          e.code === "ArrowUp" ||
          e.code === "ArrowDown" ||
          e.code === "ArrowLeft" ||
          e.code === "ArrowRight" ||
          e.code === "Space" ||
          e.code === "Escape"
        ) {
          onCancelSitRef.current();
        }
      }

      switch (e.code) {
        case "KeyW":
          if (!isPanelOpen) keys.current.forward = true;
          break;
        case "ArrowUp":
          if (isPanelOpen) {
            const scrollContainers = document.querySelectorAll<HTMLElement>('[data-panel-scroll="true"]');
            const target = scrollContainers[scrollContainers.length - 1];
            if (target) {
              e.preventDefault();
              target.scrollTop -= 120;
              return;
            }
          }
          if (!isPanelOpen) keys.current.forward = true;
          break;
        case "KeyS":
          if (!isPanelOpen) keys.current.backward = true;
          break;
        case "ArrowDown":
          if (isPanelOpen) {
            const scrollContainers = document.querySelectorAll<HTMLElement>('[data-panel-scroll="true"]');
            const target = scrollContainers[scrollContainers.length - 1];
            if (target) {
              e.preventDefault();
              target.scrollTop += 120;
              return;
            }
          }
          if (!isPanelOpen) keys.current.backward = true;
          break;
        case "KeyA":
        case "ArrowLeft":
          if (!isPanelOpen) keys.current.left = true;
          break;
        case "KeyD":
        case "ArrowRight":
          if (!isPanelOpen) keys.current.right = true;
          break;
        case "PageUp":
          if (isPanelOpen) {
            const scrollContainers = document.querySelectorAll<HTMLElement>('[data-panel-scroll="true"]');
            const target = scrollContainers[scrollContainers.length - 1];
            if (target) {
              e.preventDefault();
              target.scrollTop -= 350;
              return;
            }
          }
          break;
        case "PageDown":
          if (isPanelOpen) {
            const scrollContainers = document.querySelectorAll<HTMLElement>('[data-panel-scroll="true"]');
            const target = scrollContainers[scrollContainers.length - 1];
            if (target) {
              e.preventDefault();
              target.scrollTop += 350;
              return;
            }
          }
          break;
        case "Space": {
          const activeEl = document.activeElement as HTMLElement | null;
          const tag = activeEl?.tagName?.toLowerCase();
          const isInput =
            tag === "input" ||
            tag === "textarea" ||
            activeEl?.isContentEditable ||
            Boolean(document.querySelector("input:focus, textarea:focus"));
          if (isInput) break;

          // Do not toggle mode if arcade cabinet game is active (cabinet uses Space to jump/fire/drop)
          if (activeInteractionRef.current?.type === "cabinet") {
            break;
          }

          // Do not toggle mode when editable contact form is active
          if (activeInteractionRef.current?.type === "postbox") {
            break;
          }

          e.preventDefault();

          // With a panel open, Space closes it (same as E) instead of toggling pointer lock
          if (isPanelOpen && !isSitting) {
            clearAllKeys();
            if (activeInteractionRef.current && onCloseInteractionRef.current) {
              onCloseInteractionRef.current("gesture");
            } else if (isBillboardOpen) {
              onToggleBillboard(false, "gesture");
            }
            if (rigidRef.current) {
              const trans = rigidRef.current.translation();
              interactionManager.setPanelOpen(false, { x: trans.x, y: trans.y, z: trans.z });
            } else {
              interactionManager.setPanelOpen(false);
            }
            break;
          }

          if (document.pointerLockElement) {
            document.exitPointerLock();
          } else {
            try {
              const res = gl.domElement.requestPointerLock() as unknown as Promise<void> | undefined;
              if (res && typeof res.catch === "function") {
                res.catch(() => {});
              }
            } catch {}
          }
          break;
        }
        case "KeyE":
          if (!isPanelOpen && !isSitting) {
            const trans = rigidRef.current ? rigidRef.current.translation() : { x: 0, y: 0, z: 0 };
            const pPos = { x: trans.x, y: trans.y, z: trans.z };
            // Rule 8: Keypress re-validates proximity at the moment of pressing
            interactionManager.triggerInteraction(pPos);
          } else {
            const activeEl = document.activeElement as HTMLElement | null;
            const tag = activeEl?.tagName?.toLowerCase();
            const isInput = tag === "input" || tag === "textarea" || activeEl?.isContentEditable;
            if (isInput) break;

            clearAllKeys();
            if (activeInteractionRef.current && onCloseInteractionRef.current) {
              onCloseInteractionRef.current("gesture");
            } else if (isBillboardOpen) {
              onToggleBillboard(false, "gesture");
            }
            if (rigidRef.current) {
              const trans = rigidRef.current.translation();
              interactionManager.setPanelOpen(false, { x: trans.x, y: trans.y, z: trans.z });
            } else {
              interactionManager.setPanelOpen(false);
            }
          }
          break;
        case "KeyF":
          if (activeInteractionRef.current?.type === "sign" && activeInteractionRef.current.activeDistrictId) {
            if (onFastTravelRef.current) {
              clearAllKeys();
              onFastTravelRef.current(activeInteractionRef.current.activeDistrictId);
            }
          }
          break;
        case "Escape":
          clearAllKeys();
          if (document.pointerLockElement) {
            document.exitPointerLock();
          }
          if (activeInteractionRef.current && onCloseInteractionRef.current) {
            onCloseInteractionRef.current("esc");
          } else if (isBillboardOpen && !isSitting) {
            onToggleBillboard(false, "esc");
          }
          if (rigidRef.current) {
            const trans = rigidRef.current.translation();
            interactionManager.setPanelOpen(false, { x: trans.x, y: trans.y, z: trans.z });
          } else {
            interactionManager.setPanelOpen(false);
          }
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      moveDebugBuffer.recordRealKeyup(e.code);
      if (inputLockStore.isLocked()) {
        keys.current.forward = false;
        keys.current.backward = false;
        keys.current.left = false;
        keys.current.right = false;
        return;
      }

      switch (e.code) {
        case "KeyW":
        case "ArrowUp":
          keys.current.forward = false;
          break;
        case "KeyS":
        case "ArrowDown":
          keys.current.backward = false;
          break;
        case "KeyA":
        case "ArrowLeft":
          keys.current.left = false;
          break;
        case "KeyD":
        case "ArrowRight":
          keys.current.right = false;
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [isBillboardOpen, billboardPos, onToggleBillboard, isSitting, isFastTravelOpen, gl.domElement, clearAllKeys]);

  // Pointer Lock capture & window release lifecycle
  useEffect(() => {
    const domElement = gl.domElement;

    const onCanvasClick = (e: MouseEvent) => {
      if (inputLockStore.isLocked()) return;
      if (e.button !== 0) return;
      if (document.pointerLockElement) return;
      if (activeInteractionRef.current?.type === "postbox") return;

      try {
        const res = domElement.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === "function") {
          res.catch(() => {});
        }
      } catch {
        // Fallback to drag-to-look
      }
    };

    const onMouseDown = (e: MouseEvent) => {
      if (inputLockStore.isLocked()) return;
      if (e.button === 1) {
        // Middle mouse button flips LOOK <-> FREE
        e.preventDefault();
        if (document.pointerLockElement) {
          document.exitPointerLock();
        } else {
          try {
            const res = domElement.requestPointerLock() as unknown as Promise<void> | undefined;
            if (res && typeof res.catch === "function") {
              res.catch(() => {});
            }
          } catch {}
        }
      }
    };

    const onPointerLockChange = () => {
      clearAllKeys();
      const locked = document.pointerLockElement === domElement;
      isPointerLockedRef.current = locked;

      // Rule 4 & Hardware Cursor Plane Invariant:
      // Completely hide hardware mouse cursor plane across body and canvas when pointer locked
      // to eliminate Windows D3D11 / Chromium black 16x16 box artifacts.
      if (typeof document !== "undefined") {
        document.body.classList.toggle("pointer-locked", locked);
        domElement.classList.toggle("pointer-locked", locked);
        if (locked) {
          domElement.style.cursor = "none";
          document.body.style.cursor = "none";
        } else {
          domElement.style.cursor = "";
          document.body.style.cursor = "";
        }
      }

      if (
      typeof window !== "undefined" &&
      process.env.NEXT_PUBLIC_E2E
    ) {
        (window as unknown as { __isPointerLocked?: boolean }).__isPointerLocked = locked;
        (window as unknown as { __inputMode?: string }).__inputMode = locked ? "LOOK" : "FREE";
      }
      onPointerLockChangeProp?.(locked);
    };

    const onBlur = () => {
      clearAllKeys();
      if (document.pointerLockElement) {
        document.exitPointerLock();
      }
    };

    const onVisibilityChange = () => {
      clearAllKeys();
      if (document.hidden && document.pointerLockElement) {
        document.exitPointerLock();
      }
    };

    domElement.addEventListener("click", onCanvasClick);
    window.addEventListener("mousedown", onMouseDown);
    document.addEventListener("pointerlockchange", onPointerLockChange);
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("blur", onBlur);

    return () => {
      domElement.removeEventListener("click", onCanvasClick);
      window.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("pointerlockchange", onPointerLockChange);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("blur", onBlur);
      if (typeof document !== "undefined") {
        document.body.classList.remove("pointer-locked");
        domElement.classList.remove("pointer-locked");
        domElement.style.cursor = "";
        document.body.style.cursor = "";
      }
      if (document.pointerLockElement === domElement) {
        document.exitPointerLock();
      }
    };
  }, [gl.domElement, onPointerLockChangeProp, clearAllKeys]);

  // Mouse look listeners: raw movementX/Y when pointer locked + mouse wheel zoom
  useEffect(() => {
    const domElement = gl.domElement;

    // 1. Mouse movement while pointer locked: raw deltas, sane clamp, single sensitivity, no frame time mult
    const onMouseMove = (e: MouseEvent) => {
      if (inputLockStore.isLocked()) return;
      const locked = document.pointerLockElement === domElement;
      if (!locked) return;
      if (
        isBillboardOpen ||
        isSitting ||
        !!activeInteractionRef.current ||
        !!portalFramingTargetRef.current
      ) return;

      const clampedX = Math.max(-120, Math.min(120, e.movementX));
      const clampedY = Math.max(-120, Math.min(120, e.movementY));

      const MOUSE_SENSITIVITY = 0.0022;
      targetYaw.current -= clampedX * MOUSE_SENSITIVITY;
      targetPitch.current = THREE.MathUtils.clamp(
        targetPitch.current + clampedY * MOUSE_SENSITIVITY,
        -1.309,
        1.396
      );
      lastMouseInputTime.current = performance.now();
    };

    const onWheel = (e: WheelEvent) => {
      if (inputLockStore.isLocked()) return;
      const isPanelOpen = isBillboardOpen || !!activeInteractionRef.current || isFastTravelOpen;
      if (isPanelOpen) return;

      camState.current.distance = THREE.MathUtils.clamp(
        camState.current.distance + e.deltaY * 0.004,
        2.5,
        8.5
      );
    };

    // Route wheel events from document-level listener to topmost open panel's scroll container while pointer locked
    const onGlobalWheel = (e: WheelEvent) => {
      if (inputLockStore.isLocked()) return;
      const isPanelOpen = isBillboardOpen || !!activeInteractionRef.current || isFastTravelOpen;
      if (!isPanelOpen) return;

      const scrollContainers = document.querySelectorAll<HTMLElement>('[data-panel-scroll="true"]');
      if (scrollContainers.length > 0) {
        const targetContainer = scrollContainers[scrollContainers.length - 1];
        if (targetContainer) {
          targetContainer.scrollTop += e.deltaY;
        }
      }
    };

    window.addEventListener("mousemove", onMouseMove);
    domElement.addEventListener("wheel", onWheel, { passive: true });
    window.addEventListener("wheel", onGlobalWheel, { passive: true });

    return () => {
      window.removeEventListener("mousemove", onMouseMove);
      domElement.removeEventListener("wheel", onWheel);
      window.removeEventListener("wheel", onGlobalWheel);
    };
  }, [gl.domElement, isBillboardOpen, isSitting, isFastTravelOpen]);

  // Main frame loop
  useFrame((_, delta) => {
    if (!rigidRef.current) return;

    const safeDelta = Math.min(delta, 0.05);
    const translation = rigidRef.current.translation();
    if (visualMeshRef.current) {
      visualMeshRef.current.getWorldPosition(_charPos);
    } else {
      _charPos.set(translation.x, translation.y, translation.z);
    }

    cameraTelemetry.pos = [camera.position.x, camera.position.y, camera.position.z];
    cameraTelemetry.lookAt = [cameraLookAt.current.x, cameraLookAt.current.y, cameraLookAt.current.z];
    if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
      (window as unknown as { __camPos?: [number, number, number] }).__camPos = cameraTelemetry.pos;
      (window as unknown as { __camLookAt?: [number, number, number] }).__camLookAt = cameraTelemetry.lookAt;
    }

    if (
      typeof window !== "undefined" &&
      process.env.NEXT_PUBLIC_E2E
    ) {
      (window as unknown as { __playerPos?: { x: number; y: number; z: number } }).__playerPos = translation;
      (window as unknown as { __portalFramingActive?: boolean }).__portalFramingActive = !!portalFramingTarget;
      (window as unknown as { __isPointerLocked?: boolean }).__isPointerLocked = isPointerLockedRef.current;
      (window as unknown as { __inputMode?: string }).__inputMode = isPointerLockedRef.current ? "LOOK" : "FREE";
      (window as unknown as { __camPitch?: number }).__camPitch = camState.current.pitch;
      (window as unknown as { __camYaw?: number }).__camYaw = camState.current.yaw;
      (window as unknown as { __setCamYaw?: (y: number) => void }).__setCamYaw = (y: number) => {
        camState.current.yaw = y;
      };
      (window as unknown as { __setCamPitch?: (p: number) => void }).__setCamPitch = (p: number) => {
        camState.current.pitch = p;
      };
      (window as unknown as { __setCamDist?: (d: number) => void }).__setCamDist = (d: number) => {
        camState.current.distance = d;
      };
      (window as unknown as { __charHeading?: number }).__charHeading = visualMeshRef.current?.rotation.y ?? 0;
      (window as unknown as { __camDist?: number }).__camDist = camera.position.distanceTo(cameraLookAt.current);
      (window as unknown as { __charOpacity?: number }).__charOpacity = characterOpacity.current;
      if (isMeasuringRef.current) {
        physicsAccumulatorRef.current += delta;
        const stepSize = 1 / 60;
        let steps = 0;
        while (physicsAccumulatorRef.current >= stepSize) {
          physicsAccumulatorRef.current -= stepSize;
          steps++;
        }

        _measCharCenter.set(_charPos.x, _charPos.y + 0.9, _charPos.z);
        const dist = camera.position.distanceTo(_measCharCenter);
        const ndc = _measCharCenter.clone().project(camera);

        measurementSamplesRef.current.push({
          t: performance.now(),
          dt: delta * 1000,
          camCharDist: dist,
          screenX: ndc.x,
          screenY: ndc.y,
          physicsSteps: steps,
        });
      }
      (window as unknown as { __startFrameMeasurement?: () => void }).__startFrameMeasurement = () => {
        isMeasuringRef.current = true;
        physicsAccumulatorRef.current = 0;
        measurementSamplesRef.current = [];
      };
      (window as unknown as { __stopFrameMeasurement?: () => unknown }).__stopFrameMeasurement = () => {
        isMeasuringRef.current = false;
        return measurementSamplesRef.current;
      };
      (window as unknown as { __forceCompleteArrival?: () => void }).__forceCompleteArrival = () => {
        arrivalStartTimeRef.current = performance.now() - 5000;
      };
      (window as unknown as { __setCamYaw?: (y: number) => void }).__setCamYaw = (y: number) => {
        camState.current.yaw = y;
      };
      (window as unknown as { __setCamPitch?: (p: number) => void }).__setCamPitch = (p: number) => {
        camState.current.pitch = p;
      };
      (window as unknown as { __setCamDist?: (d: number) => void }).__setCamDist = (d: number) => {
        camState.current.distance = d;
      };
      (window as unknown as { __setCamPitch?: (p: number) => void }).__setCamPitch = (p: number) => {
        camState.current.pitch = p;
      };
      (window as unknown as { __setCamDist?: (d: number) => void }).__setCamDist = (d: number) => {
        camState.current.distance = d;
      };
      (window as unknown as { __simulateMouseDelta?: (dx: number, dy: number) => void }).__simulateMouseDelta = (
        dx: number,
        dy: number
      ) => {
        const clampedX = Math.max(-120, Math.min(120, dx));
        const clampedY = Math.max(-120, Math.min(120, dy));
        targetYaw.current -= clampedX * 0.0022;
        targetPitch.current = THREE.MathUtils.clamp(
          targetPitch.current + clampedY * 0.0022,
          -1.309,
          1.396
        );
        camState.current.yaw = targetYaw.current;
        camState.current.pitch = targetPitch.current;
        lastMouseInputTime.current = performance.now();
      };
      (window as unknown as { __setDebugCamera?: (pos: [number, number, number], lookAt: [number, number, number]) => void }).__setDebugCamera = (
        pos,
        lookAt
      ) => {
        debugCameraOverride.current = { pos: new THREE.Vector3(...pos), lookAt: new THREE.Vector3(...lookAt) };
      };
      (window as unknown as { __clearDebugCamera?: () => void }).__clearDebugCamera = () => {
        debugCameraOverride.current = null;
      };
      (window as unknown as { __setSitting?: (s: boolean) => void }).__setSitting = (s: boolean) => {
        debugSittingOverride.current = s;
      };
      (window as unknown as { __triggerKeyMovement?: (code: string, pressed: boolean) => void }).__triggerKeyMovement = (
        code: string,
        pressed: boolean
      ) => {
        if (code === "KeyW") keys.current.forward = pressed;
        if (code === "KeyS") keys.current.backward = pressed;
        if (code === "KeyA") keys.current.left = pressed;
        if (code === "KeyD") keys.current.right = pressed;
      };
      (window as unknown as { __teleportPlayer?: (pos: [number, number, number], facing: number) => void }).__teleportPlayer = (
        pos: [number, number, number],
        facing: number
      ) => {
        if (!rigidRef.current) return;
        clearAllKeys();
        arrivalStartTimeRef.current = performance.now();
        if (typeof window !== "undefined" && (window as unknown as { __triggerArrivalEffect?: () => void }).__triggerArrivalEffect) {
          (window as unknown as { __triggerArrivalEffect: () => void }).__triggerArrivalEffect();
        }

        const isGreenValley = currentDistrict === "green-valley" || currentDistrict === "valley";
        const targetY = isGreenValley ? Math.max(pos[1], getHeightAt(pos[0], pos[2]) + 0.97) : pos[1];
        const safePos: [number, number, number] = [pos[0], targetY, pos[2]];

        try {
          console.log("[__teleportPlayer] moving to safePos:", safePos.join(", "));
          rigidRef.current.setTranslation({ x: safePos[0], y: safePos[1], z: safePos[2] }, true);
          rigidRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
          rigidRef.current.setAngvel({ x: 0, y: 0, z: 0 }, true);
          rigidRef.current.wakeUp();
          const curT = rigidRef.current.translation();
          console.log("[__teleportPlayer] translation now is:", curT.x, curT.y, curT.z);
        } catch (e) {
          console.error("[__teleportPlayer error]:", e);
        }

        interpolatedPos.current.set(safePos[0], safePos[1], safePos[2]);
        cameraLookAt.current.set(safePos[0], safePos[1] + 1.25, safePos[2]);
        if (playerPosRef) {
          playerPosRef.current.set(safePos[0], safePos[1], safePos[2]);
        }
        invalidate();

        camState.current.yaw = facing;
        camState.current.pitch = 0.32;
        camState.current.distance = 5.4;
        camState.current.isDragging = false;
        smoothedCamDist.current = 5.4;

        camera.position.set(
          safePos[0] + Math.sin(facing) * 5.4,
          safePos[1] + 2.0,
          safePos[2] + Math.cos(facing) * 5.4
        );
        camera.lookAt(cameraLookAt.current);

        if (visualMeshRef.current) {
          visualMeshRef.current.rotation.y = (facing + Math.PI) % (Math.PI * 2);
        }
        debugLogTriggeredRef.current = true;
      };
    }

    // Kill plane & out-of-bounds safety respawn (supporting district bounds)
    const isArcade = currentDistrict === "arcade";
    const isContact = currentDistrict === "contact";
    const isGreenValley = currentDistrict === "green-valley" || currentDistrict === "valley";
    const isSkills = currentDistrict === "skills";

    const isOutOfBounds = isArcade
      ? translation.y < -5.0 || Math.hypot(translation.x, translation.z) > 55
      : isContact
      ? translation.y < -5.0 || Math.abs(translation.x) > 35 || Math.abs(translation.z) > 35
      : isGreenValley
      ? translation.y < -12.0 || Math.abs(translation.x) > 59 || Math.abs(translation.z) > 59
      : isSkills
      ? translation.y < -5.0 || Math.abs(translation.x) > 38 || Math.abs(translation.z) > 38
      : translation.y < -5.0 ||
        translation.x < -22 ||
        translation.x > 22 ||
        translation.z < -82 ||
        translation.z > 32;

    if (isOutOfBounds) {
      const respawnPoint = getDistrictArrivalPoint(currentDistrict);
      const targetY = isGreenValley ? Math.max(respawnPoint[1], getHeightAt(respawnPoint[0], respawnPoint[2]) + 0.97) : respawnPoint[1];
      const respawnTarget: [number, number, number] = [respawnPoint[0], targetY, respawnPoint[2]];
      const facing = getDistrictArrivalFacing(currentDistrict);
      try {
        rigidRef.current.setTranslation({ x: respawnTarget[0], y: respawnTarget[1], z: respawnTarget[2] }, true);
        rigidRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
        rigidRef.current.setAngvel({ x: 0, y: 0, z: 0 }, true);
        rigidRef.current.wakeUp();
      } catch {
        // Guard against rapier body recycle
      }

      interpolatedPos.current.set(respawnTarget[0], respawnTarget[1], respawnTarget[2]);
      cameraLookAt.current.set(respawnTarget[0], respawnTarget[1] + 1.25, respawnTarget[2]);

      camState.current.yaw = facing;
      camState.current.pitch = 0.32;
      camState.current.distance = 5.4;
      camState.current.isDragging = false;
      smoothedCamDist.current = 5.4;
      camera.position.set(
        respawnTarget[0] + Math.sin(facing) * 5.4,
        respawnTarget[1] + 2.0,
        respawnTarget[2] + Math.cos(facing) * 5.4
      );
      camera.lookAt(cameraLookAt.current);

      if (visualMeshRef.current) {
        visualMeshRef.current.rotation.y = (facing + Math.PI) % (Math.PI * 2);
      }
      return;
    }

    // 1. Follow visual mesh interpolated position for zero camera-to-character jitter
    interpolatedPos.current.copy(_charPos);

    if (playerPosRef) {
      playerPosRef.current.copy(_charPos);
    }
    if (camYawRef) {
      camYawRef.current = camState.current.yaw;
    }

    // Proximity check to billboard
    const distToBillboard = _charPos.distanceTo(billboardPos);
    onProximityChange(distToBillboard < 4.8);

    // Rule 8: Central interaction manager evaluates proximity at ~10Hz with hysteresis
    interactionManager.updateProximity(_charPos);

    // =========================================================================
    // SINGLE OWNER FOR CAMERA YAW & PITCH (Fixed order execution)
    // Step 1: Mouse movement delta
    // =========================================================================
    // Step 1: Responsive, smooth damping on camera yaw and pitch
    camState.current.yaw = THREE.MathUtils.damp(
      camState.current.yaw,
      targetYaw.current,
      38,
      safeDelta
    );
    camState.current.pitch = THREE.MathUtils.damp(
      camState.current.pitch,
      targetPitch.current,
      38,
      safeDelta
    );

    // =========================================================================
    // 2. WASD MOVEMENT (Relative to Camera Yaw, Full Backward Movement Support)
    // =========================================================================
    let inputZ = 0;
    let inputX = 0;
    const elapsedArrival = (performance.now() - arrivalStartTimeRef.current) / 1000;
    const isArrivalLocked = elapsedArrival < 1.6;
    const materialiseProgress = Math.min(1.0, Math.max(0.0, (elapsedArrival - 0.35) / 0.8));

    if (isArrivalLocked !== prevArrivalLocked.current) {
      prevArrivalLocked.current = isArrivalLocked;
      onArrivalLockedChange?.(isArrivalLocked);
    }

    if (
      typeof window !== "undefined" &&
      process.env.NEXT_PUBLIC_E2E
    ) {
      (window as unknown as { __isArrivalLocked?: boolean }).__isArrivalLocked = isArrivalLocked;
      (window as unknown as { __materialiseProgress?: number }).__materialiseProgress = materialiseProgress;
    }

    const isControlLocked =
      isBillboardOpen ||
      isSitting ||
      !!activeInteraction ||
      !!portalFramingTarget ||
      isArrivalLocked ||
      inputLockStore.isLocked();

    // 4s Watchdog: Force-clear any stuck locks and restore materials
    if (elapsedArrival > 4.0) {
      if (debugSittingOverride.current !== null) debugSittingOverride.current = null;
      if (characterOpacity.current < 1.0 && smoothedCamDist.current >= 1.5) {
        characterOpacity.current = 1.0;
      }
      if (rigidRef.current?.isSleeping()) {
        rigidRef.current.wakeUp();
      }
    }

    if (!isControlLocked) {
      if (keys.current.forward) inputZ -= 1;
      if (keys.current.backward) inputZ += 1;
      if (keys.current.left) inputX -= 1;
      if (keys.current.right) inputX += 1;
    }

    const moving = inputZ !== 0 || inputX !== 0;
    isMovingRef.current = moving;

    const currentLinvel = rigidRef.current.linvel();

    // Compute ground status
    let isGrounded = false;
    let groundDist = -1;
    let colliderUnderPlayer: string | null = null;
    try {
      if (world && rapier && rigidRef.current) {
        const t = rigidRef.current.translation();
        const ray = new rapier.Ray({ x: t.x, y: t.y, z: t.z }, { x: 0, y: -1, z: 0 });
        const hit = world.castRay(
          ray,
          3.0,
          true,
          undefined,
          undefined,
          undefined,
          undefined,
          (collider: { parent?: () => unknown }) => {
            const parent = collider.parent?.();
            const rigidRaw = (rigidRef.current as unknown as { raw?: unknown })?.raw;
            return !parent || parent !== rigidRaw;
          }
        );
        if (hit) {
          isGrounded = hit.timeOfImpact <= 1.25;
          groundDist = Number(hit.timeOfImpact.toFixed(3));
          colliderUnderPlayer = `collider_${hit.collider?.handle ?? "unknown"}`;
        }
      }
    } catch {
      // Guard against rapier raycast edge cases during district swap
    }

    // Diagnostic logging for ?debug=player (once per second and on every travel step)
    const isPlayerDebug = typeof window !== "undefined" && window.location.search.includes("debug=player");
    const now = performance.now();
    const shouldLogDebug = isPlayerDebug && (now - lastDebugLogTime.current >= 1000 || debugLogTriggeredRef.current);
    if (shouldLogDebug || (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E)) {
      if (shouldLogDebug) {
        lastDebugLogTime.current = now;
        debugLogTriggeredRef.current = false;
      }

      let playerState: "idle" | "jogging" | "traveling" | "arriving" | "controllable" = "idle";
      if (isArrivalLocked) {
        playerState = "arriving";
      } else if (isTransitioning || !!portalFramingTarget) {
        playerState = "traveling";
      } else if (moving) {
        playerState = "jogging";
      } else if (!isControlLocked) {
        playerState = "controllable";
      }

      const materialsList: Array<{ name: string; opacity: number; transparent: boolean; depthWrite: boolean }> = [];
      if (visualMeshRef.current) {
        visualMeshRef.current.traverse((child) => {
          if ((child as THREE.Mesh).isMesh) {
            const m = (child as THREE.Mesh).material as THREE.Material;
            if (m) {
              materialsList.push({
                name: (child as THREE.Mesh).name || m.name || "mesh",
                opacity: Number(m.opacity.toFixed(2)),
                transparent: !!m.transparent,
                depthWrite: !!m.depthWrite,
              });
            }
          }
        });
      }

      const locks = {
        isBillboardOpen: { locked: isBillboardOpen, owner: "billboard" },
        isSitting: { locked: isSitting || debugSittingOverride.current === true, owner: "bench/sleep" },
        activeInteraction: { locked: !!activeInteraction, owner: activeInteraction?.id || "interaction" },
        portalFramingTarget: { locked: !!portalFramingTarget, owner: "portalFraming" },
        isArrivalLocked: { locked: isArrivalLocked, owner: "arrivalBeam" },
        isFastTravelOpen: { locked: isFastTravelOpen, owner: "fastTravel" },
        isControlLocked: { locked: isControlLocked, owner: "controller" },
      };

      const physicsTreeId = world ? `Rapier-World-${(world as unknown as { raw?: { ptr?: number } }).raw?.ptr ?? "active"}` : "none";

      const debugInfo = {
        timestamp: Math.round(now),
        district: currentDistrict,
        state: playerState,
        locks,
        rigidBody: {
          type: "dynamic",
          position: [Number(translation.x.toFixed(2)), Number(translation.y.toFixed(2)), Number(translation.z.toFixed(2))] as [number, number, number],
          isSleeping: rigidRef.current?.isSleeping() ?? false,
          linvel: [Number(currentLinvel.x.toFixed(2)), Number(currentLinvel.y.toFixed(2)), Number(currentLinvel.z.toFixed(2))] as [number, number, number],
        },
        controller: {
          grounded: isGrounded,
          groundDistance: groundDist,
          colliderUnderPlayer,
        },
        materials: materialsList,
        physicsTree: physicsTreeId,
        camera: {
          distance: Number(smoothedCamDist.current.toFixed(2)),
          yaw: Number(camState.current.yaw.toFixed(3)),
          pitch: Number(camState.current.pitch.toFixed(3)),
        },
      };

      if (
      typeof window !== "undefined" &&
      process.env.NEXT_PUBLIC_E2E
    ) {
        (window as unknown as { __playerDebugState?: typeof debugInfo }).__playerDebugState = debugInfo;
        (window as unknown as { __getPlayerDebugInfo?: () => typeof debugInfo }).__getPlayerDebugInfo = () => debugInfo;
      }

      if (shouldLogDebug) {
        const activeLocks = Object.entries(locks)
          .filter(([, v]) => v.locked)
          .map(([k, v]) => `${k}(${v.owner})`)
          .join(", ") || "none";
        const matSummary = materialsList.length > 0
          ? `op:${materialsList[0].opacity}, tr:${materialsList[0].transparent}, dw:${materialsList[0].depthWrite}`
          : "none";
        console.log(
          `[?debug=player] [${currentDistrict}] ` +
          `state=${playerState} | ` +
          `locks=[${activeLocks}] | ` +
          `pos=[${debugInfo.rigidBody.position.join(",")}] | ` +
          `sleep=${debugInfo.rigidBody.isSleeping} | ` +
          `grounded=${isGrounded}(${groundDist}m) | ` +
          `mats=[${matSummary}] | ` +
          `physicsTree=${physicsTreeId}`
        );
      }
    }

    if (moving && !isControlLocked) {
      // Movement relative to camera's horizontal yaw
      const camYaw = camState.current.yaw;
      _forward.set(-Math.sin(camYaw), 0, -Math.cos(camYaw));
      _right.set(Math.cos(camYaw), 0, -Math.sin(camYaw));

      _moveDir
        .set(0, 0, 0)
        .addScaledVector(_forward, -inputZ)
        .addScaledVector(_right, inputX)
        .normalize();

      currentSpeed.current = THREE.MathUtils.damp(currentSpeed.current, 1.0, 16, safeDelta);
      const effectiveSpeed = Math.max(0.35, currentSpeed.current) * JOG_SPEED;
      const vx = _moveDir.x * effectiveSpeed;
      const vz = _moveDir.z * effectiveSpeed;
      rigidRef.current.setLinvel({ x: vx, y: currentLinvel.y, z: vz }, true);
      horizontalSpeedRef.current = Math.hypot(vx, vz);

      // Rotate visual mesh smoothly to face movement direction
      // With S held alone, moveDir faces towards screen/camera, turning character to face camera
      if (visualMeshRef.current) {
        const targetRotY = Math.atan2(_moveDir.x, _moveDir.z);
        let diff = (targetRotY - visualMeshRef.current.rotation.y) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        visualMeshRef.current.rotation.y = THREE.MathUtils.damp(
          visualMeshRef.current.rotation.y,
          visualMeshRef.current.rotation.y + diff,
          16,
          safeDelta
        );
      }

      // =========================================================================
      // Step 2: Auto-follow (GTA-style swing)
      // Pointer NOT locked: camera yaw chases character heading at max ~90 deg/s, damped.
      // Pointer locked: auto-follow off completely.
      // In both modes: S never triggers camera drift.
      // =========================================================================
      const isLocked = isPointerLockedRef.current;
      const hasForwardInput = (keys.current.forward || keys.current.left || keys.current.right) && !keys.current.backward;

      if (!isLocked && hasForwardInput) {
        const charHeading = Math.atan2(_moveDir.x, _moveDir.z);
        const targetCamYaw = charHeading + Math.PI;

        let yawDiff = (targetCamYaw - camState.current.yaw) % (Math.PI * 2);
        if (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        if (yawDiff < -Math.PI) yawDiff += Math.PI * 2;

        const maxTurnRate = Math.PI / 2; // 90 deg/s
        const maxStep = maxTurnRate * safeDelta;
        const dampedStep = yawDiff * 2.8 * safeDelta;
        const finalStep = THREE.MathUtils.clamp(dampedStep, -maxStep, maxStep);
        camState.current.yaw += finalStep;
      }
    } else {
      // Single writer: horizontal velocity strictly zero with zero input or locked control
      rigidRef.current.setLinvel({ x: 0, y: currentLinvel.y, z: 0 }, true);
      horizontalSpeedRef.current = 0.0;
      currentSpeed.current = THREE.MathUtils.damp(currentSpeed.current, 0.0, 12, safeDelta);
    }

    // Step 2B: Update animation blend & hysteresis synchronously before logging/posing
    const currentSpeedVal = horizontalSpeedRef.current;
    if (isJoggingRef.current) {
      if (currentSpeedVal < 0.20 || isSitting) {
        isJoggingRef.current = false;
      }
    } else {
      if (currentSpeedVal >= 0.35 && !isSitting) {
        isJoggingRef.current = true;
        animBlendRef.current = Math.max(0.35, animBlendRef.current);
      }
    }

    const targetAnimBlend = isJoggingRef.current
      ? Math.min(1.0, Math.max(0.35, currentSpeedVal / JOG_SPEED))
      : 0.0;
    animBlendRef.current = THREE.MathUtils.damp(animBlendRef.current, targetAnimBlend, 24, safeDelta);
    const effectiveAnimBlend = animBlendRef.current;

    if (effectiveAnimBlend > 0.01) {
      const strideCadence = Math.max(4.0, currentSpeedVal * 1.6);
      strideTimeRef.current += safeDelta * strideCadence * effectiveAnimBlend;
    }

    animStateRef.current = {
      state: isSitting ? "sit" : (isJoggingRef.current ? "jog" : "idle"),
      blend: effectiveAnimBlend,
      strideTime: strideTimeRef.current,
      speedRatio: currentSpeedVal / JOG_SPEED,
    };

    // Step 2C: Push frame to MoveDebugBuffer (?debug=move)
    const controlOwner = isArrivalLocked
      ? "arrival"
      : isTransitioning || !!portalFramingTarget
      ? "transition"
      : isSitting
      ? "sitting"
      : isBillboardOpen
      ? "billboard"
      : activeInteraction
      ? activeInteraction.type
      : "free";

    const pressedKeysList: string[] = [];
    if (keys.current.forward) pressedKeysList.push("KeyW");
    if (keys.current.backward) pressedKeysList.push("KeyS");
    if (keys.current.left) pressedKeysList.push("KeyA");
    if (keys.current.right) pressedKeysList.push("KeyD");

    const effectiveHorizSpeed = Math.hypot(
      rigidRef.current.linvel().x,
      rigidRef.current.linvel().z
    );

    moveDebugBuffer.push({
      time: now,
      dt: safeDelta,
      input: { x: inputX, z: inputZ },
      keys: pressedKeysList,
      velocity: {
        x: rigidRef.current.linvel().x,
        y: rigidRef.current.linvel().y,
        z: rigidRef.current.linvel().z,
        horizontalSpeed: effectiveHorizSpeed,
      },
      grounded: isGrounded,
      animation: {
        state: animStateRef.current.state,
        blend: animStateRef.current.blend,
        strideTime: animStateRef.current.strideTime,
        speedRatio: animStateRef.current.speedRatio,
      },
      controlOwner,
    });

    // =========================================================================
    // Step 3: Camera Positioning, Pitch Freedom & Ground Proximity Pull
    // =========================================================================
    if (debugCameraOverride.current) {
      camera.position.copy(debugCameraOverride.current.pos);
      camera.lookAt(debugCameraOverride.current.lookAt);
      characterOpacity.current = 1.0;
      return;
    }

    // Frame-independent damping (1 - exp(-k * safeDelta)), dt clamped to 1/20s
    const k = 20;
    const dampFactor = 1 - Math.exp(-k * safeDelta);

    const commsCinematic = commsTransmissionStore.getState();
    if (commsCinematic.isActive && commsCinematic.cameraPos && commsCinematic.cameraLookAt) {
      _targetCamPos.set(...commsCinematic.cameraPos);
      _targetLookAt.set(...commsCinematic.cameraLookAt);

      const cinematicLerpRate = 14.0;
      const cDamp = 1 - Math.exp(-cinematicLerpRate * safeDelta);
      camera.position.lerp(_targetCamPos, cDamp);
      cameraLookAt.current.lerp(_targetLookAt, cDamp);
      camera.lookAt(cameraLookAt.current);
    } else if (portalFramingTarget) {
      _targetCamPos.set(...portalFramingTarget.cameraPos);
      _targetLookAt.set(...portalFramingTarget.lookAt);

      camera.position.lerp(_targetCamPos, dampFactor);
      cameraLookAt.current.lerp(_targetLookAt, dampFactor);
      camera.lookAt(cameraLookAt.current);
    } else if (activeInteraction) {
      _targetCamPos.set(...activeInteraction.cameraPos);
      _targetLookAt.set(...activeInteraction.lookAt);

      camera.position.lerp(_targetCamPos, dampFactor);
      cameraLookAt.current.lerp(_targetLookAt, dampFactor);
      camera.lookAt(cameraLookAt.current);

      // Fade character if interacting with postbox or directory board so it never occludes the vantage or sign plate
      if (activeInteraction.type === "postbox" || activeInteraction.type === "directory") {
        characterOpacity.current = 0.0;
      }
    } else if (viewDist !== undefined || isBillboardOpen) {
      let billboardTargetPos: [number, number, number];
      const billboardLookAt: [number, number, number] = [0, 6.5, -8.8];

      if (viewDist === 3) {
        billboardTargetPos = [0, 7.4, -5.8];
      } else if (viewDist === 15) {
        billboardTargetPos = [0, 6.5, 6.2];
      } else if (viewDist === 20) {
        billboardTargetPos = [0, 6.5, 11.2];
      } else if (viewDist === 50) {
        billboardTargetPos = [0, 7.5, 41.2];
      } else {
        billboardTargetPos = [0, 6.5, -3.8];
      }

      _targetCamPos.set(...billboardTargetPos);
      _targetLookAt.set(...billboardLookAt);

      camera.position.lerp(_targetCamPos, dampFactor);
      cameraLookAt.current.lerp(_targetLookAt, dampFactor);
      camera.lookAt(cameraLookAt.current);
    } else {
      const { yaw, pitch, distance } = camState.current;

      // 1. Camera target & upward pitch clearance
      // Maintain stable target point at upper chest level (1.25m) so upward camera pitch
      // frames the character naturally against the skyline without plunging toward the ground.
      const upwardFactor = pitch < 0 ? Math.min(1.0, Math.max(0.0, -pitch / 1.309)) : 0;
      const groundPullDist = pitch < 0 
        ? THREE.MathUtils.lerp(distance, Math.max(2.5, distance * 0.75), Math.pow(upwardFactor, 1.2))
        : distance;

      const targetLookAtY = _charPos.y + 1.25;
      _effectivePlayerTargetPos.set(
        _charPos.x,
        targetLookAtY,
        _charPos.z
      );

      // Ray direction in spherical coordinates
      _rayDir.set(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch)
      ).normalize();

      // 2. Camera collision against static physics colliders & building boxes
      _ray.origin.copy(_effectivePlayerTargetPos);
      _ray.direction.copy(_rayDir);
      let closestObstacleDist = distance;

      try {
        if (world && rapier) {
          // Shared obstacle filter: skips the player, sensors, low furniture and thin props
          const cameraObstacleFilter = (collider: { parent?: () => unknown; isSensor?: () => boolean; shapeType?: () => number; radius?: () => number; halfExtents?: () => { x: number; y: number; z: number } }) => {
              const parent = collider.parent?.() as { isFixed?: () => boolean; translation?: () => { y: number } } | undefined;
              const rigidRaw = (rigidRef.current as unknown as { raw?: unknown })?.raw;
              if (parent && (parent === rigidRef.current || parent === rigidRaw)) return false;
              if (typeof collider.isSensor === "function" && collider.isSensor()) return false;
              // Ignore low ground furniture, platforms, and glass partitions (< 1.2m) so third-person camera doesn't jerk
              if (parent && typeof parent.translation === "function") {
                const ty = parent.translation().y;
                if (ty < 1.0) return false;
              }
              // Ignore thin props (lamp posts, tree trunks, sign posts, small cylinders/capsules)
              // so third-person camera doesn't violently snap when sweeping past thin obstacles
              if (typeof collider.shapeType === "function") {
                const st = collider.shapeType();
                // 0 = Ball, 2 = Capsule, 3 = Segment, 4 = Polyline
                if (st === 0 || st === 2 || st === 3 || st === 4) {
                  if (typeof collider.radius === "function" && collider.radius() < 0.65) return false;
                }
                if (st === 1 && typeof collider.halfExtents === "function") {
                  const he = collider.halfExtents();
                  if (Math.min(he.x, he.z) < 0.35 && (he.x < 1.2 || he.z < 1.2)) return false;
                }
              }
              return parent ? parent.isFixed?.() === true : true;
            };
          const cameraRay = new rapier.Ray(
            { x: _effectivePlayerTargetPos.x, y: _effectivePlayerTargetPos.y, z: _effectivePlayerTargetPos.z },
            { x: _rayDir.x, y: _rayDir.y, z: _rayDir.z }
          );
          const hit = world.castRay(
            cameraRay,
            distance,
            true,
            undefined,
            undefined,
            undefined,
            undefined,
            cameraObstacleFilter
          );

          // Close walls count too: ignoring hits under 0.45 m let the camera pass through a wall
          // the player was standing against. Camera near plane is 0.1 m, so 0.15 m is safe.
          if (hit) {
            closestObstacleDist = Math.max(CAMERA_MIN_DIST, hit.timeOfImpact - 0.12);
          }

          // A thin ray slips past building corners and walls the view runs along, leaving the
          // camera inside the wall. Sweep a small sphere too, so the camera keeps clearance
          // from every surface (Rapier 0.14 castShape; hit field is time_of_impact).
          if (!cameraProbeBall.current) cameraProbeBall.current = new rapier.Ball(CAMERA_PROBE_RADIUS);
          const sweep = world.castShape(
            { x: _effectivePlayerTargetPos.x, y: _effectivePlayerTargetPos.y, z: _effectivePlayerTargetPos.z },
            { x: 0, y: 0, z: 0, w: 1 },
            { x: _rayDir.x, y: _rayDir.y, z: _rayDir.z },
            cameraProbeBall.current as InstanceType<typeof rapier.Ball>,
            0,
            distance,
            false,
            undefined,
            undefined,
            undefined,
            undefined,
            cameraObstacleFilter
          );
          if (sweep) {
            closestObstacleDist = Math.min(closestObstacleDist, Math.max(CAMERA_MIN_DIST, sweep.time_of_impact - 0.02));
          }
        }
      } catch {
        // Guard against rapier raycast edge cases during district swap
      }

      for (let i = 0; i < buildingBoxes.length; i++) {
        if (_ray.intersectBox(buildingBoxes[i], _hitPoint)) {
          const hitDist = _effectivePlayerTargetPos.distanceTo(_hitPoint);
          if (hitDist > 0.05 && hitDist < closestObstacleDist) {
            closestObstacleDist = Math.max(CAMERA_MIN_DIST, hitDist - 0.12);
          }
        }
      }

      // Target distance combines physics collision, building collision, and upward pitch ground pull, bounded to min 0.40m
      const targetDist = Math.max(CAMERA_MIN_DIST, Math.min(groundPullDist, closestObstacleDist));

      // Responsive obstacle pull-in to prevent clipping; smooth zoom-out with zero jitter
      // Snap in when an obstacle appears (easing in let the camera sit inside a wall for a few
      // frames while panning); ease back out smoothly once the view clears.
      if (targetDist < smoothedCamDist.current) {
        smoothedCamDist.current = targetDist;
      } else {
        smoothedCamDist.current = THREE.MathUtils.damp(smoothedCamDist.current, targetDist, 10, safeDelta);
      }

      // 3. Character Visibility: Always 100% opaque in third-person view.
      // If camera is severely wedged closer than 0.60m, smoothly fade character opacity to eliminate near-plane clipping
      const charOpacity = smoothedCamDist.current < 0.60 
        ? THREE.MathUtils.clamp((smoothedCamDist.current - 0.40) / 0.20, 0.0, 1.0) 
        : 1.0;
      characterOpacity.current = charOpacity;

      _targetCamPos.copy(_effectivePlayerTargetPos).addScaledVector(_rayDir, smoothedCamDist.current);

      // Floor & terrain safety check: never drop below ground or inside rocks
      let minFloorY = 0.25;
      if (currentDistrict === "green-valley" || currentDistrict === "valley") {
        const terrainH = getHeightAt(_targetCamPos.x, _targetCamPos.z);
        minFloorY = Math.max(0.25, terrainH + 0.65);
      }
      _targetCamPos.y = Math.max(minFloorY, _targetCamPos.y);

      // Strict district camera boundaries clamp: prevents camera from penetrating perimeter walls or seeing OOW
      if (currentDistrict === "skills" || currentDistrict === "tech-foundry") {
        _targetCamPos.x = THREE.MathUtils.clamp(_targetCamPos.x, -27.2, 27.2);
        _targetCamPos.z = THREE.MathUtils.clamp(_targetCamPos.z, -19.2, 28.2);
        _targetCamPos.y = THREE.MathUtils.clamp(_targetCamPos.y, 0.2, 5.7);
      }

      // Synchronized camera position and lookAt:
      // In follow mode, camera orbits rigidly around the player's chest target.
      // Keeping camera.position and cameraLookAt locked together eliminates lookAt lag,
      // angular shearing, and the violent camera jump / frame-skip stutter when rotating or moving.
      camera.position.copy(_targetCamPos);
      cameraLookAt.current.copy(_effectivePlayerTargetPos);
      camera.lookAt(cameraLookAt.current);
    }
  });

  return (
    <RigidBody
      ref={rigidRef}
      position={initialPos}
      type="dynamic"
      colliders={false}
      canSleep={false}
      enabledRotations={[false, false, false]}
      friction={0.2}
      restitution={0}
      linearDamping={0.5}
    >
      {/* 
        Character Controller Autostep Specification:
        The character capsule collider has radius 0.30m and cylinder half-height 0.575m (total 1.75m).
        Due to the curved spherical bottom hemisphere and horizontal impulse dynamics,
        the natural maximum vertical autostep height is exactly 0.12m (~12cm).
        Vertical steps taller than 0.12m act as solid blocking obstacles; platforms, curbs,
        and terrain transitions higher than 0.12m must use ramps or steps with slope <= 25 degrees.
      */}
      <CapsuleCollider args={[0.575, 0.30]} />
      <group ref={visualMeshRef} scale={[1.0, 1.0, 1.0]} rotation={[0, (initialFacing + Math.PI) % (Math.PI * 2), 0]}>
        <CharacterModel
          isMoving={isMovingRef.current}
          speedRatio={currentSpeed.current}
          horizontalSpeedRef={horizontalSpeedRef}
          animationStateRef={animStateRef}
          isSitting={debugSittingOverride.current !== null ? debugSittingOverride.current : isSitting}
          opacityRef={characterOpacity}
          arrivalStartTimeRef={arrivalStartTimeRef}
        />
      </group>
    </RigidBody>
  );
}
