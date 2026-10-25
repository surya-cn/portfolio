"use client";

import { useMemo } from "react";
import { RigidBody, CylinderCollider, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";
import {
  ARCADE_ROAD_MILESTONES,
  ARCADE_GATE_POSITION,
  getDistanceToZone,
} from "./worldConfig";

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

// Spawn Directional Signpost
export function SpawnDirectionalSignpost({
  playerPosRef,
}: {
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
}) {
  const pPos = playerPosRef?.current || new THREE.Vector3(0, 1.2, 0);
  const distToArcade = Math.round(getDistanceToZone(pPos, "arcade"));

  // Textures for 4 directional plates
  const arcadePlateTex = useMemo(
    () => createSignPlateTexture("ARCADE DISTRICT", `↑ ${distToArcade} M // RETRO & PODS`, "#00f0ff", "up"),
    [distToArcade]
  );
  const cityPlateTex = useMemo(
    () => createSignPlateTexture("CENTRAL BLOCK", "↓ CAREER DOSSIER // HERE", "#10b981", "down"),
    []
  );
  const valleyPlateTex = useMemo(
    () => createSignPlateTexture("GREEN VALLEY", "→ 160 M [COMING SOON]", "#eab308", "right"),
    []
  );
  const skillsPlateTex = useMemo(
    () => createSignPlateTexture("TECH FOUNDRY", "← 150 M [COMING SOON]", "#c084fc", "left"),
    []
  );

  return (
    <group position={[4.6, 0.2, -1.5]}>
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

// 50m Milestone Marker along Arcade Road
export function RoadMilestoneMarker({
  milestone,
}: {
  milestone: (typeof ARCADE_ROAD_MILESTONES)[0];
}) {
  const plateTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 160;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, 512, 160);

    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 148);

    ctx.fillStyle = "#00f0ff";
    ctx.font = "bold 26px monospace";
    ctx.fillText("// ROADWAY MILESTONE", 24, 44);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 38px monospace";
    ctx.fillText(milestone.label, 24, 96);

    ctx.fillStyle = "#a5f3fc";
    ctx.font = "bold 24px monospace";
    ctx.fillText(`DISTANCE: ${milestone.distanceToArcade} M`, 24, 136);

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }, [milestone]);

  return (
    <RigidBody type="fixed" colliders={false} position={milestone.position} rotation={[0, milestone.rotationY, 0]}>
      <CylinderCollider args={[1.1, 0.12]} position={[0, 1.1, 0]} />
      {/* Heavy bollard post */}
      <mesh position={[0, 1.1, 0]}>
        <cylinderGeometry args={[0.08, 0.1, 2.2, 12]} />
        <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
      </mesh>
      {/* Milestone plate */}
      <mesh position={[0, 1.7, 0.02]}>
        <boxGeometry args={[1.3, 0.44, 0.06]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} />
      </mesh>
      <mesh position={[0, 1.7, 0.052]}>
        <planeGeometry args={[1.26, 0.4]} />
        <meshBasicMaterial map={plateTex} toneMapped={false} fog={false} />
      </mesh>
      {/* Glowing beacon cap */}
      <mesh position={[0, 2.24, 0]}>
        <sphereGeometry args={[0.05, 12, 12]} />
        <meshStandardMaterial color="#00f0ff" emissive="#00f0ff" emissiveIntensity={2.0} />
      </mesh>
    </RigidBody>
  );
}

// Large Arcade District Entry Gate Sign
export function ArcadeGateSign() {
  const frontTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    // Dark cyber gradient
    const grad = ctx.createLinearGradient(0, 0, 1024, 0);
    grad.addColorStop(0, "#030712");
    grad.addColorStop(0.5, "#0b1329");
    grad.addColorStop(1, "#030712");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 256);

    // Glowing dual border: cyan & magenta
    ctx.strokeStyle = "#00f0ff";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 1004, 236);

    ctx.strokeStyle = "#f000ff";
    ctx.lineWidth = 3;
    ctx.strokeRect(20, 20, 984, 216);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    // Header tag
    ctx.fillStyle = "#38bdf8";
    ctx.font = "bold 28px monospace";
    ctx.fillText("⚡ DISTRICT SECTOR 02 // ACCESS GRANTED", 512, 54);

    // Main sign title
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 68px sans-serif";
    ctx.fillText("ARCADE DISTRICT", 512, 125);

    // Subtitle
    ctx.fillStyle = "#f0abfc";
    ctx.font = "bold 28px monospace";
    ctx.fillText("RETRO GAMES • PROJECT PODS • CYBER PLAZA", 512, 195);

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }, []);

  const backTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    ctx.fillStyle = "#090d16";
    ctx.fillRect(0, 0, 1024, 256);

    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 1004, 236);

    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    ctx.fillStyle = "#34d399";
    ctx.font = "bold 28px monospace";
    ctx.fillText("// RETURNING TO SECTOR 01", 512, 54);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 64px sans-serif";
    ctx.fillText("CENTRAL CITY BLOCK", 512, 125);

    ctx.fillStyle = "#6ee7b7";
    ctx.font = "bold 28px monospace";
    ctx.fillText("↑ SURYA CN CAREER DOSSIER • 180 M", 512, 195);

    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }, []);

  return (
    <group position={ARCADE_GATE_POSITION}>
      {/* Left and Right Arch Pylons with Rapier colliders (Straddling 19m roadway corridor) */}
      <RigidBody type="fixed" colliders={false} position={[-10.8, 0, 0]}>
        <CuboidCollider args={[0.5, 3.8, 0.5]} position={[0, 3.8, 0]} />
        <mesh position={[0, 3.8, 0]}>
          <boxGeometry args={[1.0, 7.6, 1.0]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Neon vertical edge trim */}
        <mesh position={[0.51, 3.8, 0]}>
          <planeGeometry args={[0.08, 7.2]} />
          <meshBasicMaterial color="#00f0ff" toneMapped={false} />
        </mesh>
      </RigidBody>

      <RigidBody type="fixed" colliders={false} position={[10.8, 0, 0]}>
        <CuboidCollider args={[0.5, 3.8, 0.5]} position={[0, 3.8, 0]} />
        <mesh position={[0, 3.8, 0]}>
          <boxGeometry args={[1.0, 7.6, 1.0]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Neon vertical edge trim */}
        <mesh position={[-0.51, 3.8, 0]}>
          <planeGeometry args={[0.08, 7.2]} />
          <meshBasicMaterial color="#00f0ff" toneMapped={false} />
        </mesh>
      </RigidBody>

      {/* Overhead Truss Bar */}
      <mesh position={[0, 6.8, 0]}>
        <boxGeometry args={[22.5, 0.6, 0.8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.3} />
      </mesh>

      {/* Main Overhead Gate Signboard (Front: entering Arcade) */}
      <mesh position={[0, 6.8, 0.42]}>
        <planeGeometry args={[14, 2.8]} />
        <meshBasicMaterial map={frontTex} toneMapped={false} fog={false} />
      </mesh>

      {/* Back Signboard (Exiting Arcade towards City) */}
      <mesh position={[0, 6.8, -0.42]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[14, 2.8]} />
        <meshBasicMaterial map={backTex} toneMapped={false} fog={false} />
      </mesh>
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
