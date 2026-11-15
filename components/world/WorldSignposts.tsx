"use client";

import { useMemo, forwardRef } from "react";
import { RigidBody, CylinderCollider, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";
import {
  RoadMilestoneDef,
  CITY_WAYFINDING_CONFIG,
  getCityWayfindingPosition,
} from "./worldConfig";
import { DISTRICTS } from "@/lib/content";

// =========================================================================
// TEXTURE GENERATION & CACHING (Module singletons for 0 GPU memory leaks)
// =========================================================================

const SIGN_PLATE_CACHE = new Map<string, THREE.Texture>();
const MILESTONE_PLATE_CACHE = new Map<string, THREE.Texture>();
const BLOCKED_ROAD_CACHE = new Map<string, THREE.Texture>();
let CACHED_GATE_FRONT_TEX: THREE.Texture | null = null;
let CACHED_GATE_BACK_TEX: THREE.Texture | null = null;

// Canvas helper for directional arrow sign plates
function createSignPlateTexture(
  title: string,
  sub: string,
  accentColor: string,
  arrowDirection: "up" | "down" | "left" | "right"
): THREE.Texture {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = accentColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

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

  ctx.textAlign = "left";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 34px monospace, sans-serif";
  ctx.fillText(title, 110, 48);

  ctx.fillStyle = accentColor;
  ctx.font = "bold 26px monospace";
  ctx.fillText(sub, 110, 92);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

export function getSignPlateTexture(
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

// Milestone marker plate texture
function createMilestonePlateTexture(label: string, destination: string): THREE.Texture {
  if (typeof document === "undefined") return new THREE.Texture();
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
  ctx.fillText(label, 24, 96);

  ctx.fillStyle = "#a5f3fc";
  ctx.font = "bold 24px monospace";
  ctx.fillText(`DESTINATION: ${destination.toUpperCase()}`, 24, 136);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

export function getMilestonePlateTexture(label: string, destination: string): THREE.Texture {
  const key = `${label}_${destination}`;
  if (!MILESTONE_PLATE_CACHE.has(key)) {
    MILESTONE_PLATE_CACHE.set(key, createMilestonePlateTexture(label, destination));
  }
  return MILESTONE_PLATE_CACHE.get(key)!;
}

// Blocked road warning sign texture
function createBlockedRoadTexture(destinationName: string, distance: number): THREE.Texture {
  if (typeof document === "undefined") return new THREE.Texture();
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
  texture.anisotropy = 8;
  return texture;
}

export function getBlockedRoadTexture(destinationName: string, distance: number): THREE.Texture {
  const key = `${destinationName}_${distance}`;
  if (!BLOCKED_ROAD_CACHE.has(key)) {
    BLOCKED_ROAD_CACHE.set(key, createBlockedRoadTexture(destinationName, distance));
  }
  return BLOCKED_ROAD_CACHE.get(key)!;
}

// Overhead Arcade Gate Signboard Textures
function createArcadeGateFrontTexture(): THREE.Texture {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#050811";
  ctx.fillRect(0, 0, 1024, 256);

  ctx.strokeStyle = "#00f0ff";
  ctx.lineWidth = 8;
  ctx.strokeRect(10, 10, 1004, 236);

  ctx.textAlign = "center";
  ctx.textBaseline = "middle";

  ctx.fillStyle = "#00f0ff";
  ctx.font = "bold 28px monospace";
  ctx.fillText("// WELCOME TO SECTOR 02", 512, 54);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 68px sans-serif";
  ctx.fillText("ARCADE DISTRICT", 512, 125);

  ctx.fillStyle = "#f000ff";
  ctx.font = "bold 28px monospace";
  ctx.fillText("RETRO GAMING CABINS • INTERACTIVE 3D PODS", 512, 195);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

function createArcadeGateBackTexture(): THREE.Texture {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#050811";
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
  texture.anisotropy = 8;
  return texture;
}

export function getArcadeGateFrontTexture(): THREE.Texture {
  if (!CACHED_GATE_FRONT_TEX) CACHED_GATE_FRONT_TEX = createArcadeGateFrontTexture();
  return CACHED_GATE_FRONT_TEX;
}

export function getArcadeGateBackTexture(): THREE.Texture {
  if (!CACHED_GATE_BACK_TEX) CACHED_GATE_BACK_TEX = createArcadeGateBackTexture();
  return CACHED_GATE_BACK_TEX;
}

// =========================================================================
// 0. SPAWN WAYFINDING SIGN (Single sign pointing to Portal Plaza; 0 pole overlap)
// =========================================================================

function createSpawnWayfindingTexture(distanceText: string = "56 M"): THREE.Texture {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  // Dark slate background (luminance >= 0.08)
  ctx.fillStyle = "#0c1322";
  ctx.fillRect(0, 0, 512, 320);

  // Border with neon cyan accent
  ctx.strokeStyle = "#00f0ff";
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 496, 304);

  // Header tag
  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 20px monospace";
  ctx.fillText("// WAYFINDING DIRECTORY", 30, 48);

  // Arrow box on left
  ctx.fillStyle = "#00f0ff";
  ctx.fillRect(30, 72, 70, 70);
  ctx.fillStyle = "#000000";
  ctx.font = "900 48px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("↑", 65, 107);

  // Main Destination
  ctx.textAlign = "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 36px monospace, sans-serif";
  ctx.fillText("PORTAL PLAZA", 120, 114);

  // Live Distance Tag
  ctx.fillStyle = "rgba(0, 240, 255, 0.18)";
  ctx.fillRect(120, 130, 150, 36);
  ctx.strokeStyle = "#00f0ff";
  ctx.lineWidth = 2;
  ctx.strokeRect(120, 130, 150, 36);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "900 22px monospace";
  ctx.fillText(distanceText, 134, 156);

  // Subtitle / Sector description
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 18px monospace";
  ctx.fillText("SECTOR TRANSIT GATEWAYS", 30, 215);

  const activeDistricts = Object.values(DISTRICTS)
    .filter((d) => d.id !== "city" && d.badge !== "COMING SOON")
    .map((d) => d.name.toUpperCase());
  const dormantDistricts = Object.values(DISTRICTS)
    .filter((d) => d.id !== "city" && d.badge === "COMING SOON")
    .map((d) => d.name.toUpperCase());

  ctx.fillStyle = "#67e8f9";
  ctx.font = "16px monospace";
  const activeLine = `• ACTIVE: ${activeDistricts.join(", ")}`;
  const dormantLine = `• COMING SOON: ${dormantDistricts.join(", ")}`;
  ctx.fillText(activeLine.length > 36 ? activeLine.slice(0, 35) + "…" : activeLine, 30, 245);
  ctx.fillText(dormantLine.length > 36 ? dormantLine.slice(0, 35) + "…" : dormantLine, 30, 272);

  // Proximity prompt reminder (Type scale minimum >= 14px)
  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 15px monospace";
  ctx.textAlign = "right";
  ctx.fillText("[E] READ SIGN", 480, 298);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

let CACHED_SPAWN_WAYFINDING_TEX: THREE.Texture | null = null;
function getSpawnWayfindingTexture(distanceText: string = "56 M"): THREE.Texture {
  if (!CACHED_SPAWN_WAYFINDING_TEX) {
    CACHED_SPAWN_WAYFINDING_TEX = createSpawnWayfindingTexture(distanceText);
  }
  return CACHED_SPAWN_WAYFINDING_TEX;
}

export const SpawnWayfindingSign = forwardRef<
  THREE.Group,
  {
    position?: [number, number, number];
    rotationY?: number;
    distanceText?: string;
  }
>(function SpawnWayfindingSign(
  { position, rotationY, distanceText = "56 M" },
  ref
) {
  const actualPos = position || getCityWayfindingPosition();
  const actualRotY = rotationY !== undefined ? rotationY : CITY_WAYFINDING_CONFIG.facing;
  const texture = useMemo(() => getSpawnWayfindingTexture(distanceText), [distanceText]);

  return (
    <group ref={ref} position={actualPos} rotation={[0, actualRotY, 0]}>
      {/* Explicit child anchor node at front reading face */}
      <group name="interaction-anchor" position={[0, 1.2, 0.4]} />
      {/* Dual Steel Mounting Posts - Mounted strictly behind the sign plate at z = -0.08 */}
      <RigidBody type="fixed" colliders={false} position={[0, 1.9, -0.08]}>
        <CuboidCollider args={[0.9, 1.9, 0.15]} />
        <mesh position={[-0.6, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.055, 3.8, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.25} />
        </mesh>
        <mesh position={[0.6, 0, 0]}>
          <cylinderGeometry args={[0.05, 0.055, 3.8, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.25} />
        </mesh>
        {/* Footing flange */}
        <mesh position={[0, -1.85, 0]}>
          <boxGeometry args={[1.5, 0.1, 0.35]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
      </RigidBody>

      {/* Crossbar brackets connecting posts to plate back at z = -0.04 */}
      <mesh position={[0, 3.5, -0.04]}>
        <boxGeometry args={[1.4, 0.08, 0.08]} />
        <meshStandardMaterial color="#334155" metalness={0.85} />
      </mesh>
      <mesh position={[0, 2.9, -0.04]}>
        <boxGeometry args={[1.4, 0.08, 0.08]} />
        <meshStandardMaterial color="#334155" metalness={0.85} />
      </mesh>

      {/* Main Sign Plate (Mounted in front of posts at z = 0, y = 3.2m, facing +Z): ZERO pole overlap! */}
      <mesh position={[0, 3.2, 0]}>
        <boxGeometry args={[1.9, 1.15, 0.05]} />
        <meshStandardMaterial color="#3b4759" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Front Face Plane (Double-sided to guarantee zero backface culling) */}
      <mesh position={[0, 3.2, 0.028]}>
        <planeGeometry args={[1.86, 1.11]} />
        <meshBasicMaterial map={texture} toneMapped={false} fog={false} side={THREE.DoubleSide} />
      </mesh>
    </group>
  );
});

// =========================================================================
// 1. SPAWN DIRECTIONAL SIGNPOST (Zero pole overlap; side mounting arms)
// =========================================================================

export function SpawnDirectionalSignpost({
  position = [4.6, 0.2, -1.5],
  rotationY = 0,
}: {
  position?: [number, number, number];
  rotationY?: number;
} = {}) {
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
      {/* Central Post with Rapier cylinder collider (Radius 0.075m) */}
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[1.9, 0.12]} position={[0, 1.9, 0]} />
        <mesh position={[0, 1.9, 0]}>
          <cylinderGeometry args={[0.075, 0.085, 3.8, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.25} />
        </mesh>
        {/* Base mounting flange */}
        <mesh position={[0, 0.05, 0]}>
          <cylinderGeometry args={[0.22, 0.25, 0.1, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.3} />
        </mesh>
      </RigidBody>

      {/* Plate 1: North -> Arcade District (y = 3.4m, rotation = 0)
          Mounted on the side of the pole starting at x = 0.18m with a horizontal arm.
          Margin between pole (0.075m) and plate (0.18m) is 0.105m. Zero pole overlap! */}
      <group position={[0, 3.4, 0]} rotation={[0, 0, 0]}>
        {/* Mounting Collar clamped around pole */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.088, 0.088, 0.14, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.3} />
        </mesh>
        {/* Horizontal mounting bracket arm extending to plate */}
        <mesh position={[0.11, 0, 0]}>
          <boxGeometry args={[0.14, 0.06, 0.05]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
        </mesh>
        {/* Sign Plate: starts at x = 0.18, width 1.5m -> center at x = 0.93m */}
        <mesh position={[0.93, 0, 0.02]}>
          <boxGeometry args={[1.5, 0.38, 0.04]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
        <mesh position={[0.93, 0, 0.042]}>
          <planeGeometry args={[1.46, 0.35]} />
          <meshBasicMaterial map={arcadePlateTex} toneMapped={false} fog={false} />
        </mesh>
      </group>

      {/* Plate 2: South -> Central Block / Dossier (y = 2.9m, rotation = Math.PI) */}
      <group position={[0, 2.9, 0]} rotation={[0, Math.PI, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.088, 0.088, 0.14, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0.11, 0, 0]}>
          <boxGeometry args={[0.14, 0.06, 0.05]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0.93, 0, 0.02]}>
          <boxGeometry args={[1.5, 0.38, 0.04]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
        <mesh position={[0.93, 0, 0.042]}>
          <planeGeometry args={[1.46, 0.35]} />
          <meshBasicMaterial map={cityPlateTex} toneMapped={false} fog={false} />
        </mesh>
      </group>

      {/* Plate 3: East -> Green Valley (y = 2.4m, rotation = -Math.PI / 2) */}
      <group position={[0, 2.4, 0]} rotation={[0, -Math.PI / 2, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.088, 0.088, 0.14, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0.11, 0, 0]}>
          <boxGeometry args={[0.14, 0.06, 0.05]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0.93, 0, 0.02]}>
          <boxGeometry args={[1.5, 0.38, 0.04]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
        <mesh position={[0.93, 0, 0.042]}>
          <planeGeometry args={[1.46, 0.35]} />
          <meshBasicMaterial map={valleyPlateTex} toneMapped={false} fog={false} />
        </mesh>
      </group>

      {/* Plate 4: West -> Tech Foundry (y = 1.9m, rotation = Math.PI / 2) */}
      <group position={[0, 1.9, 0]} rotation={[0, Math.PI / 2, 0]}>
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.088, 0.088, 0.14, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.3} />
        </mesh>
        <mesh position={[0.11, 0, 0]}>
          <boxGeometry args={[0.14, 0.06, 0.05]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0.93, 0, 0.02]}>
          <boxGeometry args={[1.5, 0.38, 0.04]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
        <mesh position={[0.93, 0, 0.042]}>
          <planeGeometry args={[1.46, 0.35]} />
          <meshBasicMaterial map={skillsPlateTex} toneMapped={false} fog={false} />
        </mesh>
      </group>
    </group>
  );
}

// =========================================================================
// 2. ROADWAY MILESTONE MARKER (Post is placed strictly behind the plate face)
// =========================================================================

export function RoadMilestoneMarker({
  milestone,
}: {
  milestone: RoadMilestoneDef;
}) {
  const plateTex = useMemo(
    () => getMilestonePlateTexture(milestone.label, milestone.destinationName),
    [milestone.label, milestone.destinationName]
  );

  return (
    <group position={milestone.position} rotation={[0, milestone.rotationY, 0]}>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[1.1, 0.14]} position={[0, 1.1, -0.12]} />

        {/* Heavy bollard post mounted strictly BEHIND the plate face at z = -0.12 */}
        <mesh position={[0, 1.0, -0.12]}>
          <cylinderGeometry args={[0.08, 0.1, 2.0, 16]} />
          <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
        </mesh>

        {/* Base flange */}
        <mesh position={[0, 0.05, -0.12]}>
          <cylinderGeometry args={[0.2, 0.22, 0.1, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} />
        </mesh>

        {/* Mounting brackets extending forward from post to plate back */}
        <mesh position={[0, 1.35, -0.06]}>
          <boxGeometry args={[0.32, 0.06, 0.12]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} />
        </mesh>
        <mesh position={[0, 1.65, -0.06]}>
          <boxGeometry args={[0.32, 0.06, 0.12]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} />
        </mesh>

        {/* Milestone Plate mounted squarely IN FRONT at z = 0.02. Zero pole overlap! */}
        <mesh position={[0, 1.55, 0.02]}>
          <boxGeometry args={[1.3, 0.44, 0.04]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
        <mesh position={[0, 1.55, 0.042]}>
          <planeGeometry args={[1.26, 0.4]} />
          <meshBasicMaterial map={plateTex} toneMapped={false} fog={false} />
        </mesh>

        {/* Glowing cyan status beacon atop post */}
        <mesh position={[0, 2.06, -0.12]}>
          <sphereGeometry args={[0.05, 12, 12]} />
          <meshStandardMaterial color="#00f0ff" emissive="#00f0ff" emissiveIntensity={2.5} />
        </mesh>
      </RigidBody>
    </group>
  );
}

// =========================================================================
// 3. ARCADE GATE SIGN (Pylons & truss mounted behind signboard with forward margin)
// =========================================================================

export function ArcadeGateSign({
  position = [0, 0, 24],
  rotationY = 0,
}: {
  position?: [number, number, number];
  rotationY?: number;
}) {
  const frontTex = useMemo(() => getArcadeGateFrontTexture(), []);
  const backTex = useMemo(() => getArcadeGateBackTexture(), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Left Pillar at x = -8.5m */}
      <RigidBody type="fixed" colliders={false} position={[-8.5, 0, 0]}>
        <CuboidCollider args={[0.5, 3.8, 0.5]} position={[0, 3.8, 0]} />
        <mesh position={[0, 3.8, 0]} receiveShadow>
          <boxGeometry args={[1.0, 7.6, 1.0]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0.51, 3.8, 0]}>
          <planeGeometry args={[0.08, 7.2]} />
          <meshBasicMaterial color="#00f0ff" toneMapped={false} />
        </mesh>
      </RigidBody>

      {/* Right Pillar at x = 8.5m */}
      <RigidBody type="fixed" colliders={false} position={[8.5, 0, 0]}>
        <CuboidCollider args={[0.5, 3.8, 0.5]} position={[0, 3.8, 0]} />
        <mesh position={[0, 3.8, 0]} receiveShadow>
          <boxGeometry args={[1.0, 7.6, 1.0]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[-0.51, 3.8, 0]}>
          <planeGeometry args={[0.08, 7.2]} />
          <meshBasicMaterial color="#00f0ff" toneMapped={false} />
        </mesh>
      </RigidBody>

      {/* Overhead Truss Beam at y = 6.2m, z in [-0.4, 0.4] */}
      <mesh position={[0, 6.2, 0]}>
        <boxGeometry args={[18.0, 0.6, 0.8]} />
        <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.3} />
      </mesh>

      {/* Forward mounting brackets extending to z = 0.52m */}
      <mesh position={[-3.5, 6.2, 0.46]}>
        <boxGeometry args={[0.2, 0.4, 0.3]} />
        <meshStandardMaterial color="#334155" metalness={0.9} />
      </mesh>
      <mesh position={[3.5, 6.2, 0.46]}>
        <boxGeometry args={[0.2, 0.4, 0.3]} />
        <meshStandardMaterial color="#334155" metalness={0.9} />
      </mesh>

      {/* Main Overhead Gate Signboard: mounted in front at z = 0.62m. Zero pylon/truss overlap! */}
      <mesh position={[0, 6.2, 0.62]}>
        <boxGeometry args={[12.0, 2.2, 0.08]} />
        <meshStandardMaterial color="#090d16" metalness={0.8} />
      </mesh>
      <mesh position={[0, 6.2, 0.67]}>
        <planeGeometry args={[11.8, 2.05]} />
        <meshBasicMaterial map={frontTex} toneMapped={false} fog={false} />
      </mesh>

      {/* Rear Overhead Signboard facing South */}
      <mesh position={[0, 6.2, -0.62]} rotation={[0, Math.PI, 0]}>
        <boxGeometry args={[12.0, 2.2, 0.08]} />
        <meshStandardMaterial color="#090d16" metalness={0.8} />
      </mesh>
      <mesh position={[0, 6.2, -0.67]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[11.8, 2.05]} />
        <meshBasicMaterial map={backTex} toneMapped={false} fog={false} />
      </mesh>
    </group>
  );
}

// =========================================================================
// 4. BLOCKED ROAD BARRIER & SIGN (Posts mounted strictly behind warning sign)
// =========================================================================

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
  const signTex = useMemo(
    () => getBlockedRoadTexture(destinationName, distance),
    [destinationName, distance]
  );

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Heavy road barrier collider */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, 0.6, 0]}>
          <boxGeometry args={[7, 1.2, 0.6]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>
      </RigidBody>

      {/* Support posts placed strictly BEHIND the warning sign at z = -0.05 */}
      <mesh position={[-1.2, 1.7, -0.05]}>
        <cylinderGeometry args={[0.045, 0.045, 1.6, 12]} />
        <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.3} />
      </mesh>
      <mesh position={[1.2, 1.7, -0.05]}>
        <cylinderGeometry args={[0.045, 0.045, 1.6, 12]} />
        <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.3} />
      </mesh>

      {/* Warning Sign mounted in front of posts at z = 0.08. Zero pole overlap! */}
      <mesh position={[0, 1.8, 0.08]}>
        <boxGeometry args={[3.2, 0.85, 0.04]} />
        <meshStandardMaterial color="#0f172a" />
      </mesh>
      <mesh position={[0, 1.8, 0.102]}>
        <planeGeometry args={[3.1, 0.8]} />
        <meshBasicMaterial map={signTex} toneMapped={false} fog={false} />
      </mesh>

      {/* Flashing Amber Warning Beacons atop the posts */}
      <mesh position={[-1.2, 2.52, -0.05]}>
        <cylinderGeometry args={[0.06, 0.08, 0.16, 12]} />
        <meshStandardMaterial color="#eab308" emissive="#ca8a04" emissiveIntensity={2.0} />
      </mesh>
      <mesh position={[1.2, 2.52, -0.05]}>
        <cylinderGeometry args={[0.06, 0.08, 0.16, 12]} />
        <meshStandardMaterial color="#eab308" emissive="#ca8a04" emissiveIntensity={2.0} />
      </mesh>
    </group>
  );
}
