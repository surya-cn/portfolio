"use client";

import { useRef, useState, useEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { RigidBody, CapsuleCollider, RapierRigidBody } from "@react-three/rapier";
import * as THREE from "three";

import CharacterModel from "./CharacterModel";
import { BILLBOARD_POSITION, getDistrictArrivalPoint } from "./worldConfig";

export interface InteractionTarget {
  id: string;
  name: string;
  type: "cabinet" | "pod" | "billboard" | "sign" | "kiosk";
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  destination?: string;
  distance?: number | string;
  subtitle?: string;
  activeDistrictId?: string;
}

interface CharacterControllerProps {
  isBillboardOpen: boolean;
  onToggleBillboard: (open: boolean) => void;
  onProximityChange: (inRange: boolean) => void;
  activeInteraction?: InteractionTarget | null;
  nearbyInteraction?: InteractionTarget | null;
  onTriggerInteraction?: (target: InteractionTarget) => void;
  onCloseInteraction?: () => void;
  onFastTravel?: (districtId: string) => void;
  isSitting?: boolean;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  camYawRef?: React.MutableRefObject<number>;
  viewDist?: number;
  currentDistrict?: string;
  portalFramingTarget?: { cameraPos: [number, number, number]; lookAt: [number, number, number] } | null;
  onSkipPortalFraming?: () => void;
}

export default function CharacterController({
  isBillboardOpen,
  onToggleBillboard,
  onProximityChange,
  activeInteraction,
  nearbyInteraction,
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
}: CharacterControllerProps) {
  const portalFramingTargetRef = useRef(portalFramingTarget);
  useEffect(() => {
    portalFramingTargetRef.current = portalFramingTarget;
  }, [portalFramingTarget]);
  const onSkipPortalFramingRef = useRef(onSkipPortalFraming);
  useEffect(() => {
    onSkipPortalFramingRef.current = onSkipPortalFraming;
  }, [onSkipPortalFraming]);
  const { camera, gl, invalidate } = useThree();
  const rigidRef = useRef<RapierRigidBody>(null);
  const visualMeshRef = useRef<THREE.Group>(null);

  // Keyboard input state (Backward movement removed: S/Down do not move character)
  const keys = useRef({
    forward: false,
    left: false,
    right: false,
  });

  // Movement & animation state
  const [isMoving, setIsMoving] = useState(false);
  const currentSpeed = useRef(0);
  const JOG_SPEED = 7.0;

  // Frame-rate-independent interpolated positions for zero camera stutter
  const initialPos = useMemo(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.has("pos")) {
        const parts = params.get("pos")!.split(",").map(Number);
        if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
          return parts as [number, number, number];
        }
      }
      if (params.get("zone") !== "arcade" && currentDistrict === "city") {
        return [0, 1.2, 0] as [number, number, number];
      }
    }
    return getDistrictArrivalPoint(currentDistrict);
  }, [currentDistrict]);

  const interpolatedPos = useRef(new THREE.Vector3(...initialPos));
  const cameraLookAt = useRef(new THREE.Vector3(initialPos[0], initialPos[1] + 1.25, initialPos[2]));

  // Third-person camera orbit state
  const camState = useRef({
    yaw: 0, // Horizontal angle (radians)
    pitch: 0.32, // Vertical angle (radians) - frames >= 25% upper sky
    distance: 5.6, // Distance from character head
    isDragging: false,
    lastMouseX: 0,
    lastMouseY: 0,
  });

  // Smoothed camera collision distance to prevent popping or jitter
  const smoothedCamDist = useRef(5.6);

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
    } else {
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
  const nearbyInteractionRef = useRef(nearbyInteraction);
  useEffect(() => {
    nearbyInteractionRef.current = nearbyInteraction;
  }, [nearbyInteraction]);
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
      // Ignore if typing in an input
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      // Any key skips the portal framing camera cut immediately, but not the boot
      if (portalFramingTargetRef.current && onSkipPortalFramingRef.current) {
        onSkipPortalFramingRef.current();
      }

      switch (e.code) {
        case "KeyW":
        case "ArrowUp":
          keys.current.forward = true;
          break;
        case "KeyA":
        case "ArrowLeft":
          keys.current.left = true;
          break;
        case "KeyD":
        case "ArrowRight":
          keys.current.right = true;
          break;
        case "KeyE":
          if (!isBillboardOpen && !isSitting && !activeInteractionRef.current) {
            if (nearbyInteractionRef.current && onTriggerInteractionRef.current) {
              onTriggerInteractionRef.current(nearbyInteractionRef.current);
            } else if (rigidRef.current) {
              const trans = rigidRef.current.translation();
              const pPos = new THREE.Vector3(trans.x, trans.y, trans.z);
              if (pPos.distanceTo(billboardPos) < 5.0) {
                onToggleBillboard(true);
              }
            }
          }
          break;
        case "KeyF":
          if (activeInteractionRef.current?.type === "sign" && activeInteractionRef.current.activeDistrictId) {
            if (onFastTravelRef.current) {
              onFastTravelRef.current(activeInteractionRef.current.activeDistrictId);
            }
          }
          break;
        case "Escape":
          if (activeInteractionRef.current && onCloseInteractionRef.current) {
            onCloseInteractionRef.current();
          } else if (isBillboardOpen && !isSitting) {
            onToggleBillboard(false);
          }
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case "KeyW":
        case "ArrowUp":
          keys.current.forward = false;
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
  }, [isBillboardOpen, billboardPos, onToggleBillboard, isSitting]);

  // Mouse orbit dragging listeners
  useEffect(() => {
    const domElement = gl.domElement;

    const onPointerDown = (e: PointerEvent) => {
      // Left or middle click starts drag
      if (e.button === 0 || e.button === 1) {
        camState.current.isDragging = true;
        camState.current.lastMouseX = e.clientX;
        camState.current.lastMouseY = e.clientY;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (!camState.current.isDragging || isBillboardOpen) return;

      const deltaX = e.clientX - camState.current.lastMouseX;
      const deltaY = e.clientY - camState.current.lastMouseY;
      camState.current.lastMouseX = e.clientX;
      camState.current.lastMouseY = e.clientY;

      // Sensitivity
      camState.current.yaw -= deltaX * 0.005;
      camState.current.pitch = THREE.MathUtils.clamp(
        camState.current.pitch + deltaY * 0.004,
        -0.2, // Vertical orbit range widened to look up at sky & buildings
        1.45 // Vertical orbit down with safety margin from straight up (PI/2)
      );
    };

    const onPointerUp = () => {
      camState.current.isDragging = false;
    };

    const onWheel = (e: WheelEvent) => {
      if (isBillboardOpen) return;
      camState.current.distance = THREE.MathUtils.clamp(
        camState.current.distance + e.deltaY * 0.004,
        3.0,
        8.5
      );
    };

    domElement.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    domElement.addEventListener("wheel", onWheel, { passive: true });

    return () => {
      domElement.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      domElement.removeEventListener("wheel", onWheel);
    };
  }, [gl.domElement, isBillboardOpen]);

  // Main frame loop
  useFrame((_, delta) => {
    if (!rigidRef.current) return;

    const translation = rigidRef.current.translation();
    if (typeof window !== "undefined") {
      (window as unknown as { __playerPos?: { x: number; y: number; z: number } }).__playerPos = translation;
      (window as unknown as { __portalFramingActive?: boolean }).__portalFramingActive = !!portalFramingTarget;
      (window as unknown as { __setCamYaw?: (y: number) => void }).__setCamYaw = (y: number) => {
        camState.current.yaw = y;
      };
      (window as unknown as { __teleportPlayer?: (pos: [number, number, number], facing: number) => void }).__teleportPlayer = (
        pos: [number, number, number],
        facing: number
      ) => {
        if (!rigidRef.current) return;
        rigidRef.current.setTranslation({ x: pos[0], y: pos[1], z: pos[2] }, true);
        rigidRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
        rigidRef.current.setAngvel({ x: 0, y: 0, z: 0 }, true);

        interpolatedPos.current.set(pos[0], pos[1], pos[2]);
        cameraLookAt.current.set(pos[0], pos[1] + 1.25, pos[2]);
        if (playerPosRef) {
          playerPosRef.current.set(pos[0], pos[1], pos[2]);
        }
        invalidate();

        camState.current.yaw = facing + Math.PI;
        camState.current.pitch = 0.32;
        camState.current.distance = 5.6;
        camState.current.isDragging = false;
        smoothedCamDist.current = 5.6;

        camera.position.set(
          pos[0] - Math.sin(facing) * 5.6,
          pos[1] + 2.0,
          pos[2] - Math.cos(facing) * 5.6
        );
        camera.lookAt(cameraLookAt.current);

        if (visualMeshRef.current) {
          visualMeshRef.current.rotation.y = facing;
        }
      };
    }

    // Kill plane & out-of-bounds safety respawn (supporting district bounds)
    const isArcade = currentDistrict === "arcade";
    const isOutOfBounds = isArcade
      ? translation.y < -5.0 || Math.hypot(translation.x, translation.z) > 55
      : translation.y < -5.0 ||
        translation.x < -22 ||
        translation.x > 22 ||
        translation.z < -82 ||
        translation.z > 32;

    if (isOutOfBounds) {
      // Respawn at district arrival point
      const respawnTarget = getDistrictArrivalPoint(currentDistrict);
      const facing = isArcade ? 0 : Math.PI;
      rigidRef.current.setTranslation({ x: respawnTarget[0], y: respawnTarget[1], z: respawnTarget[2] }, true);
      rigidRef.current.setLinvel({ x: 0, y: 0, z: 0 }, true);
      rigidRef.current.setAngvel({ x: 0, y: 0, z: 0 }, true);

      interpolatedPos.current.set(respawnTarget[0], respawnTarget[1], respawnTarget[2]);
      cameraLookAt.current.set(respawnTarget[0], respawnTarget[1] + 1.25, respawnTarget[2]);

      camState.current.yaw = facing + Math.PI;
      camState.current.pitch = 0.32;
      camState.current.distance = 5.6;
      camState.current.isDragging = false;
      smoothedCamDist.current = 5.6;
      camera.position.set(
        respawnTarget[0] - Math.sin(facing) * 5.6,
        respawnTarget[1] + 2.0,
        respawnTarget[2] - Math.cos(facing) * 5.6
      );
      camera.lookAt(cameraLookAt.current);

      if (visualMeshRef.current) {
        visualMeshRef.current.rotation.y = facing;
      }
      return;
    }

    // 1. Frame-rate-independent damping of player position for buttery camera tracking
    interpolatedPos.current.x = THREE.MathUtils.damp(interpolatedPos.current.x, translation.x, 28, delta);
    interpolatedPos.current.y = THREE.MathUtils.damp(interpolatedPos.current.y, translation.y, 28, delta);
    interpolatedPos.current.z = THREE.MathUtils.damp(interpolatedPos.current.z, translation.z, 28, delta);

    if (playerPosRef) {
      playerPosRef.current.copy(interpolatedPos.current);
    }
    if (camYawRef) {
      camYawRef.current = camState.current.yaw;
    }

    // Aim point positioned just above the character's head
    const playerTargetPos = new THREE.Vector3(
      interpolatedPos.current.x,
      interpolatedPos.current.y + 1.25,
      interpolatedPos.current.z
    );

    // Proximity check to billboard
    const distToBillboard = interpolatedPos.current.distanceTo(billboardPos);
    onProximityChange(distToBillboard < 4.8);

    // 2. Character Movement Handling (disabled when inspecting billboard, interacting, sitting/sleeping, or framing portal)
    let inputZ = 0;
    let inputX = 0;
    const isControlLocked = isBillboardOpen || isSitting || !!activeInteraction || !!portalFramingTarget;

    if (!isControlLocked) {
      if (keys.current.forward) inputZ -= 1;
      if (keys.current.left) inputX -= 1;
      if (keys.current.right) inputX += 1;
    }

    const moving = inputZ !== 0 || inputX !== 0;
    setIsMoving(moving);

    const currentLinvel = rigidRef.current.linvel();

    if (moving && !isControlLocked) {
      // Movement relative to camera's horizontal yaw
      const camYaw = camState.current.yaw;
      const forward = new THREE.Vector3(-Math.sin(camYaw), 0, -Math.cos(camYaw));
      const right = new THREE.Vector3(Math.cos(camYaw), 0, -Math.sin(camYaw));

      const moveDir = new THREE.Vector3()
        .addScaledVector(forward, -inputZ)
        .addScaledVector(right, inputX)
        .normalize();

      const vx = moveDir.x * JOG_SPEED;
      const vz = moveDir.z * JOG_SPEED;
      rigidRef.current.setLinvel({ x: vx, y: currentLinvel.y, z: vz }, true);

      currentSpeed.current = THREE.MathUtils.damp(currentSpeed.current, 1.0, 12, delta);

      // Rotate visual mesh smoothly to face movement direction
      if (visualMeshRef.current) {
        const targetRotY = Math.atan2(moveDir.x, moveDir.z);
        let diff = (targetRotY - visualMeshRef.current.rotation.y) % (Math.PI * 2);
        if (diff > Math.PI) diff -= Math.PI * 2;
        if (diff < -Math.PI) diff += Math.PI * 2;
        visualMeshRef.current.rotation.y = THREE.MathUtils.damp(
          visualMeshRef.current.rotation.y,
          visualMeshRef.current.rotation.y + diff,
          16,
          delta
        );
      }

      // 3. GTA Vice City-style auto-follow:
      // While running and not manually orbiting, smoothly steer camera behind the character
      if (!camState.current.isDragging) {
        const moveAngle = Math.atan2(moveDir.x, moveDir.z);
        const targetCamYaw = moveAngle + Math.PI;

        let yawDiff = (targetCamYaw - camState.current.yaw) % (Math.PI * 2);
        if (yawDiff > Math.PI) yawDiff -= Math.PI * 2;
        if (yawDiff < -Math.PI) yawDiff += Math.PI * 2;

        camState.current.yaw = THREE.MathUtils.damp(
          camState.current.yaw,
          camState.current.yaw + yawDiff,
          3.5,
          delta
        );
      }
    } else {
      // Decelerate
      rigidRef.current.setLinvel({ x: 0, y: currentLinvel.y, z: 0 }, true);
      currentSpeed.current = THREE.MathUtils.damp(currentSpeed.current, 0.0, 12, delta);
    }

    // 4. Camera Positioning with frame-rate-independent damping
    if (portalFramingTarget) {
      // Eases camera to frame portal during boot (about 2 seconds or until keypress)
      const targetPos = new THREE.Vector3(...portalFramingTarget.cameraPos);
      const lookAtPos = new THREE.Vector3(...portalFramingTarget.lookAt);

      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.x, 8, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.y, 8, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.z, 8, delta);

      cameraLookAt.current.x = THREE.MathUtils.damp(cameraLookAt.current.x, lookAtPos.x, 10, delta);
      cameraLookAt.current.y = THREE.MathUtils.damp(cameraLookAt.current.y, lookAtPos.y, 10, delta);
      cameraLookAt.current.z = THREE.MathUtils.damp(cameraLookAt.current.z, lookAtPos.z, 10, delta);
      camera.lookAt(cameraLookAt.current);
    } else if (activeInteraction) {
      // CUSTOM INTERACTION TAKEOVER (Cabinet, Pod, etc.)
      const targetPos = new THREE.Vector3(...activeInteraction.cameraPos);
      const lookAtPos = new THREE.Vector3(...activeInteraction.lookAt);

      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetPos.x, 8, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetPos.y, 8, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetPos.z, 8, delta);

      cameraLookAt.current.x = THREE.MathUtils.damp(cameraLookAt.current.x, lookAtPos.x, 10, delta);
      cameraLookAt.current.y = THREE.MathUtils.damp(cameraLookAt.current.y, lookAtPos.y, 10, delta);
      cameraLookAt.current.z = THREE.MathUtils.damp(cameraLookAt.current.z, lookAtPos.z, 10, delta);
      camera.lookAt(cameraLookAt.current);
    } else if (viewDist !== undefined || isBillboardOpen) {
      // CAMERA TAKEOVER / DISTANCE VIEW: Focus cleanly on the billboard screen
      let billboardTargetPos: THREE.Vector3;
      let billboardLookAt = new THREE.Vector3(0, 6.5, -8.8);

      if (viewDist === 3) {
        // Exactly 3m from billboard screen: frames top fixtures and wash
        billboardTargetPos = new THREE.Vector3(0, 7.4, -5.8);
        billboardLookAt = new THREE.Vector3(0, 7.2, -8.8);
      } else if (viewDist === 15) {
        // Exactly 15m from billboard screen
        billboardTargetPos = new THREE.Vector3(0, 6.5, 6.2);
      } else if (viewDist === 20) {
        // Exactly 20m from billboard screen
        billboardTargetPos = new THREE.Vector3(0, 6.5, 11.2);
      } else if (viewDist === 50) {
        // Exactly 50m from billboard screen
        billboardTargetPos = new THREE.Vector3(0, 7.5, 41.2);
      } else {
        // Default billboard focus framing the entire board
        billboardTargetPos = new THREE.Vector3(0, 6.5, -3.8);
      }

      camera.position.x = THREE.MathUtils.damp(camera.position.x, billboardTargetPos.x, 8, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, billboardTargetPos.y, 8, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, billboardTargetPos.z, 8, delta);

      cameraLookAt.current.x = THREE.MathUtils.damp(cameraLookAt.current.x, billboardLookAt.x, 10, delta);
      cameraLookAt.current.y = THREE.MathUtils.damp(cameraLookAt.current.y, billboardLookAt.y, 10, delta);
      cameraLookAt.current.z = THREE.MathUtils.damp(cameraLookAt.current.z, billboardLookAt.z, 10, delta);
      camera.lookAt(cameraLookAt.current);
    } else {
      // STANDARD THIRD-PERSON ORBIT CAMERA
      const { yaw, pitch, distance } = camState.current;

      // Ideal camera position in spherical coordinates relative to player head
      const idealOffset = new THREE.Vector3(
        Math.sin(yaw) * Math.cos(pitch) * distance,
        Math.sin(pitch) * distance,
        Math.cos(yaw) * Math.cos(pitch) * distance
      );

      // 5. CAMERA COLLISION AGAINST WALLS (Ignores ground colliders)
      // Cast a ray from above player head to ideal camera position
      const rayDir = idealOffset.clone().normalize();
      const ray = new THREE.Ray(playerTargetPos, rayDir);
      let closestDistance = distance;

      for (const box of buildingBoxes) {
        const hitPoint = new THREE.Vector3();
        if (ray.intersectBox(box, hitPoint)) {
          const hitDist = playerTargetPos.distanceTo(hitPoint);
          if (hitDist < closestDistance) {
            closestDistance = Math.max(1.3, hitDist - 0.4);
          }
        }
      }

      // Smooth camera distance with damping & hysteresis margin to completely eliminate flicker at corners
      if (Math.abs(closestDistance - smoothedCamDist.current) > 0.005) {
        if (closestDistance < smoothedCamDist.current) {
          // Obstacle encountered: pull in rapidly so camera never clips through walls
          smoothedCamDist.current = THREE.MathUtils.damp(smoothedCamDist.current, closestDistance, 24, delta);
        } else {
          // Obstacle cleared: ease back out smoothly without snapping
          smoothedCamDist.current = THREE.MathUtils.damp(smoothedCamDist.current, closestDistance, 8, delta);
        }
      }

      const finalOffset = rayDir.multiplyScalar(smoothedCamDist.current);
      const targetCamPos = playerTargetPos.clone().add(finalOffset);

      // Prevent camera from dipping below the floor level when tilting up
      targetCamPos.y = Math.max(0.4, targetCamPos.y);

      // Frame-rate-independent camera damping
      camera.position.x = THREE.MathUtils.damp(camera.position.x, targetCamPos.x, 16, delta);
      camera.position.y = THREE.MathUtils.damp(camera.position.y, targetCamPos.y, 16, delta);
      camera.position.z = THREE.MathUtils.damp(camera.position.z, targetCamPos.z, 16, delta);

      // Smooth look-at target damping
      cameraLookAt.current.x = THREE.MathUtils.damp(cameraLookAt.current.x, playerTargetPos.x, 22, delta);
      cameraLookAt.current.y = THREE.MathUtils.damp(cameraLookAt.current.y, playerTargetPos.y, 22, delta);
      cameraLookAt.current.z = THREE.MathUtils.damp(cameraLookAt.current.z, playerTargetPos.z, 22, delta);
      camera.lookAt(cameraLookAt.current);
    }
  });

  return (
    <RigidBody
      ref={rigidRef}
      position={initialPos}
      type="dynamic"
      colliders={false}
      enabledRotations={[false, false, false]}
      friction={0.2}
      restitution={0}
      linearDamping={0.5}
    >
      <CapsuleCollider args={[0.59, 0.38]} />
      <group ref={visualMeshRef} scale={[1.08, 1.08, 1.08]}>
        <CharacterModel
          isMoving={isMoving}
          speedRatio={currentSpeed.current}
          isSitting={isSitting}
        />
      </group>
    </RigidBody>
  );
}
