"use client";

import { useRef, useState, useEffect, useMemo } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import {
  interactionManager,
  InteractableTarget,
  evaluateViewingZone,
} from "@/lib/world/interactionManager";

interface Target3DIndicatorProps {
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
}

/**
 * Procedural high-resolution Canvas texture generator for the "E to interact" pill.
 * Opaque pill: #0b1220 at >= 95% alpha, 2px #22d3ee border, text #f1f5f9.
 */
let CACHED_PILL_TEXTURE: THREE.Texture | null = null;
function getPillTexture(): THREE.Texture {
  if (CACHED_PILL_TEXTURE) return CACHED_PILL_TEXTURE;
  if (typeof document === "undefined") return new THREE.Texture();

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 144;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  const w = 512;
  const h = 144;
  const radius = h / 2 - 8;
  const pad = 8;

  // Background pill shape (#0b1220 at >= 95% alpha)
  ctx.beginPath();
  ctx.arc(pad + radius, h / 2, radius, Math.PI / 2, (Math.PI * 3) / 2);
  ctx.arc(w - pad - radius, h / 2, radius, -Math.PI / 2, Math.PI / 2);
  ctx.closePath();

  ctx.fillStyle = "rgba(11, 18, 32, 0.96)";
  ctx.fill();

  // 2px cyan border (#22d3ee) scaled to 6px for 512x144 canvas
  ctx.lineWidth = 6;
  ctx.strokeStyle = "#22d3ee";
  ctx.stroke();

  // Key badge "E" circle (#22d3ee background, #0b1220 text)
  const badgeCenterX = pad + radius + 12;
  const badgeCenterY = h / 2;
  const badgeR = radius - 16;

  ctx.beginPath();
  ctx.arc(badgeCenterX, badgeCenterY, badgeR, 0, Math.PI * 2);
  ctx.fillStyle = "#22d3ee";
  ctx.fill();

  ctx.fillStyle = "#0b1220";
  ctx.font = "900 46px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("E", badgeCenterX, badgeCenterY + 2);

  // Label text "to interact" (#f1f5f9, min 14px equivalent, crisp 42px bold)
  ctx.fillStyle = "#f1f5f9";
  ctx.font = "bold 44px sans-serif";
  ctx.textAlign = "left";
  ctx.textBaseline = "middle";
  ctx.fillText("to interact", badgeCenterX + badgeR + 24, badgeCenterY + 1);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  CACHED_PILL_TEXTURE = texture;
  return texture;
}

export default function Target3DIndicator({ playerPosRef }: Target3DIndicatorProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const matRef = useRef<THREE.MeshBasicMaterial>(null);

  const activeDistRef = useRef<number>(999);
  const activeEdgeFactorRef = useRef<number>(1.0);
  const [activeTarget, setActiveTarget] = useState<InteractableTarget | null>(
    interactionManager.getActiveTarget()
  );
  const [isPanelOpen, setIsPanelOpen] = useState<boolean>(interactionManager.getIsPanelOpen());
  const [isTargetDisabled, setIsTargetDisabled] = useState<boolean>(
    interactionManager.getIsTargetDisabled()
  );

  const pillTexture = useMemo(() => getPillTexture(), []);

  useEffect(() => {
    const unsub = interactionManager.subscribe(
      (target, dist, disabled, _reason, edgeFactor = 1.0) => {
        setActiveTarget(target);
        setIsPanelOpen(interactionManager.getIsPanelOpen());
        setIsTargetDisabled(disabled);
        activeDistRef.current = dist;
        activeEdgeFactorRef.current = edgeFactor;
      }
    );
    return unsub;
  }, []);

  useFrame(({ camera }) => {
    if (!meshRef.current || !activeTarget || isPanelOpen || isTargetDisabled) {
      if (meshRef.current) meshRef.current.visible = false;
      return;
    }

    // 1. Compute player-based distance and edge factor
    if (playerPosRef?.current && activeTarget) {
      const zoneEval = evaluateViewingZone(playerPosRef.current, activeTarget, true);
      activeDistRef.current = zoneEval.distance;
      activeEdgeFactorRef.current = zoneEval.edgeFactor;
    }

    // 2. Compute fade from PLAYER's distance to the zone, NOT camera distance.
    // Opacity 1 everywhere inside zone; fade ONLY in outer 10% of zone edge; never below 0.85 inside.
    let markerOpacity = 1.0;
    if (activeTarget.viewingZone) {
      const edge = activeEdgeFactorRef.current;
      if (edge >= 0.1) {
        markerOpacity = 1.0;
      } else if (edge > 0.0) {
        // Fade from 1.0 down to 0.85 in outer 10%
        markerOpacity = 0.85 + (edge / 0.1) * 0.15;
      } else {
        markerOpacity = 0.85;
      }
    } else {
      const R = Math.max(1.0, activeTarget.radius);
      const playerDist = activeDistRef.current;
      const outerEdgeStart = 0.9 * R;
      if (playerDist <= outerEdgeStart) {
        markerOpacity = 1.0;
      } else if (playerDist <= R) {
        const t = (playerDist - outerEdgeStart) / (0.1 * R);
        markerOpacity = 1.0 - t * 0.15;
      } else {
        markerOpacity = 0.85;
      }
    }

    if (matRef.current) {
      matRef.current.opacity = markerOpacity;
    }

    // 3. Position the physical 3D marker above active target anchor
    const markerY =
      activeTarget.anchor[1] + (activeTarget.floatingMarkerOffset?.[1] ?? 1.5);
    const posX = activeTarget.anchor[0] + (activeTarget.floatingMarkerOffset?.[0] ?? 0);
    const posZ = activeTarget.anchor[2] + (activeTarget.floatingMarkerOffset?.[2] ?? 0);

    meshRef.current.position.set(posX, markerY, posZ);

    // 4. Orient billboard to always face the camera
    meshRef.current.quaternion.copy(camera.quaternion);

    // 5. Scale smoothly so the marker maintains comfortable screen pixel size (min 14px text)
    const distToCam = camera.position.distanceTo(meshRef.current.position);
    const scale = THREE.MathUtils.clamp(distToCam * 0.14, 0.45, 2.2);
    meshRef.current.scale.set(scale, scale, 1.0);

    meshRef.current.visible = true;
  });

  // Physical in-world 3D billboard mesh (PlaneGeometry 1.15m x 0.32m, aspect ~3.55)
  // depthTest: false guarantees geometry never hides it
  return (
    <group name="interaction-3d-indicator">
      <mesh
        ref={meshRef}
        name="active-target-marker-mesh"
        renderOrder={9999}
        visible={false}
      >
        <planeGeometry args={[1.15, 0.32]} />
        <meshBasicMaterial
          ref={matRef}
          map={pillTexture}
          transparent={true}
          opacity={1.0}
          depthTest={false}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
}
