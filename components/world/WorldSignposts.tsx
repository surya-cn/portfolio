"use client";

import { useMemo } from "react";
import { RigidBody, CylinderCollider } from "@react-three/rapier";
import * as THREE from "three";

// Canvas helper for directional arrow sign plates
function createSignPlateTexture(
  title: string,
  sub: string,
  accentColor: string,
  arrowDirection: "up" | "down" | "left" | "right"
) {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  // Dark slate plate background
  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, 512, 128);

  // Neon plate border
  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

  // Arrow box on left
  ctx.fillStyle = accentColor;
  ctx.fillRect(14, 14, 80, 100);

  ctx.fillStyle = "#000000";
  ctx.font = "bold 64px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  let arrowChar = "↑";
  if (arrowDirection === "down") arrowChar = "↓";
  else if (arrowDirection === "left") arrowChar = "←";
  else if (arrowDirection === "right") arrowChar = "→";

  ctx.fillText(arrowChar, 54, 66);

  // Title text
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 34px monospace, sans-serif";
  ctx.fillText(title, 110, 48);

  // Subtitle / distance
  ctx.fillStyle = accentColor;
  ctx.font = "bold 26px monospace";
  ctx.fillText(sub, 110, 92);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

const SIGN_PLATE_CACHE = new Map<string, THREE.Texture>();

function getSignPlateTexture(
  title: string,
  sub: string,
  accentColor: string,
  arrowDirection: "up" | "down" | "left" | "right"
): THREE.Texture {
  const key = `${title}_${sub}_${accentColor}_${arrowDirection}`;
  if (!SIGN_PLATE_CACHE.has(key)) {
    SIGN_PLATE_CACHE.set(key, createSignPlateTexture(title, sub, accentColor, arrowDirection));
  }
  return SIGN_PLATE_CACHE.get(key)!;
}

// Spawn Directional Signpost
export function SpawnDirectionalSignpost({
  position = [4.6, 0.2, -1.5],
  rotationY = 0,
}: {
  position?: [number, number, number];
  rotationY?: number;
} = {}) {
  // Textures for 4 directional plates (Cached statically for 0 runtime allocations)
  const arcadePlateTex = useMemo(
    () => getSignPlateTexture("ARCADE DISTRICT", "↑ ACTIVE // RETRO & PODS", "#00f0ff", "up"),
    []
  );
  const cityPlateTex = useMemo(
    () => getSignPlateTexture("CENTRAL BLOCK", "↓ CAREER DOSSIER // HERE", "#10b981", "down"),
    []
  );
  const valleyPlateTex = useMemo(
    () => getSignPlateTexture("GREEN VALLEY", "→ 160 M [COMING SOON]", "#eab308", "right"),
    []
  );
  const skillsPlateTex = useMemo(
    () => getSignPlateTexture("TECH FOUNDRY", "← 150 M [COMING SOON]", "#c084fc", "left"),
    []
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Post with Rapier cylinder collider */}
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[1.9, 0.12]} position={[0, 1.9, 0]} />
        <mesh position={[0, 1.9, 0]}>
          <cylinderGeometry args={[0.07, 0.08, 3.8, 12]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
        </mesh>
        {/* Base mounting flange */}
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.22, 0.25, 0.1, 12]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.3} />
        </mesh>
      </RigidBody>

      {/* Plate 1: North -> Arcade District (y = 3.4m) */}
      <group position={[0, 3.4, 0]} rotation={[0, 0, 0]}>
        <mesh position={[0.7, 0, 0.05]}>
          <boxGeometry args={[1.5, 0.38, 0.04]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
        <mesh position={[0.7, 0, 0.072]}>
          <planeGeometry args={[1.46, 0.35]} />
          <meshBasicMaterial map={arcadePlateTex} toneMapped={false} fog={false} />
        </mesh>
      </group>

      {/* Plate 2: South -> Central Block / Dossier (y = 2.9m) */}
      <group position={[0, 2.9, 0]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0.7, 0, 0.05]}>
          <boxGeometry args={[1.5, 0.38, 0.04]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
        <mesh position={[0.7, 0, 0.072]}>
          <planeGeometry args={[1.46, 0.35]} />
          <meshBasicMaterial map={cityPlateTex} toneMapped={false} fog={false} />
        </mesh>
      </group>

      {/* Plate 3: East -> Green Valley (y = 2.4m) */}
      <group position={[0, 2.4, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0.7, 0, 0.05]}>
          <boxGeometry args={[1.5, 0.38, 0.04]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
        <mesh position={[0.7, 0, 0.072]}>
          <planeGeometry args={[1.46, 0.35]} />
          <meshBasicMaterial map={valleyPlateTex} toneMapped={false} fog={false} />
        </mesh>
      </group>

      {/* Plate 4: West -> Tech Foundry / Skills (y = 1.9m) */}
      <group position={[0, 1.9, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0.7, 0, 0.05]}>
          <boxGeometry args={[1.5, 0.38, 0.04]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
        <mesh position={[0.7, 0, 0.072]}>
          <planeGeometry args={[1.46, 0.35]} />
          <meshBasicMaterial map={skillsPlateTex} toneMapped={false} fog={false} />
        </mesh>
      </group>
    </group>
  );
}



// Blocked Destination Road Sign & Barrier
export function BlockedRoadGate({
  position,
  rotationY = 0,
  destinationName,
  distance,
}: {
  position: [number, number, number];
  rotationY?: number;
  destinationName: string;
  distance: number;
}) {
  const signTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 140;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    ctx.fillStyle = "#18181b";
    ctx.fillRect(0, 0, 512, 140);

    ctx.strokeStyle = "#eab308";
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 128);

    ctx.fillStyle = "#eab308";
    ctx.font = "bold 24px monospace";
    ctx.fillText("ROAD CLOSED // ACCESS UNDER CONSTRUCTION", 24, 40);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px monospace";
    ctx.fillText(`${destinationName.toUpperCase()} [${distance} M]`, 24, 82);

    ctx.fillStyle = "#fde047";
    ctx.font = "bold 22px monospace";
    ctx.fillText("COMING SOON IN FUTURE SECTORS", 24, 118);

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }, [destinationName, distance]);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Heavy road barrier collider */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, 0.6, 0]}>
          <boxGeometry args={[7, 1.2, 0.6]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>
      </RigidBody>

      {/* Warning Sign */}
      <mesh position={[0, 1.8, 0.05]}>
        <boxGeometry args={[3.2, 0.85, 0.06]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0, 1.8, 0.082]}>
        <planeGeometry args={[3.1, 0.8]} />
        <meshBasicMaterial map={signTex} toneMapped={false} fog={false} />
      </mesh>

      {/* Flashing Amber Warning Beacons */}
      <mesh position={[-1.4, 2.35, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 0.16, 12]} />
        <meshStandardMaterial color="#eab308" emissive="#ca8a04" emissiveIntensity={2.0} />
      </mesh>
      <mesh position={[1.4, 2.35, 0]}>
        <cylinderGeometry args={[0.06, 0.08, 0.16, 12]} />
        <meshStandardMaterial color="#eab308" emissive="#ca8a04" emissiveIntensity={2.0} />
      </mesh>
    </group>
  );
}
