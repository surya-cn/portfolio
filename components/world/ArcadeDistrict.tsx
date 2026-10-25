"use client";

import { useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider, CylinderCollider } from "@react-three/rapier";
import * as THREE from "three";
import { InteractionTarget } from "./CharacterController";
import PortalGate from "./PortalGate";
import TravelKiosk from "./TravelKiosk";
import ArrivalLightBeam from "./ArrivalLightBeam";
import { PortalState } from "./portalState";
import { WORLD_DISTRICTS } from "./worldConfig";
import {
  getArcadeSignTargets,
  checkSignProximity,
  toInteractionTarget,
} from "./signRegistry";

// Definitions for 3 Arcade Cabinets (Centered in standalone Arcade scene)
export interface ArcadeCabinetDef {
  id: string;
  name: string;
  subtitle: string;
  position: [number, number, number];
  rotationY: number;
  neonColor: string;
  secondaryColor: string;
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
}

export const ARCADE_CABINETS: ArcadeCabinetDef[] = [
  {
    id: "mario-run",
    name: "Mario Retro Run",
    subtitle: "Classic 8-Bit Jump & Run Platformer",
    position: [-10.5, 0, 7.5],
    rotationY: 2.19,
    neonColor: "#22d3ee",
    secondaryColor: "#f43f5e",
    cameraPos: [-9.2, 1.6, 6.5],
    lookAt: [-10.5, 1.45, 7.5],
  },
  {
    id: "space-invaders",
    name: "Space Invaders DX",
    subtitle: "Arcade Retro Alien Defence",
    position: [-13.5, 0, 0.0],
    rotationY: Math.PI / 2,
    neonColor: "#22d3ee",
    secondaryColor: "#fbbf24",
    cameraPos: [-11.8, 1.6, 0.0],
    lookAt: [-13.5, 1.45, 0.0],
  },
  {
    id: "tetris-matrix",
    name: "Tetris Matrix",
    subtitle: "Falling Polyominoes Puzzle",
    position: [-10.5, 0, -7.5],
    rotationY: 0.95,
    neonColor: "#f43f5e",
    secondaryColor: "#22d3ee",
    cameraPos: [-9.2, 1.6, -6.5],
    lookAt: [-10.5, 1.45, -7.5],
  },
];

// Definitions for 3 Project Pod Pads (Centered in standalone Arcade scene)
export interface ProjectPodDef {
  id: string;
  name: string;
  role: string;
  company: string;
  subtitle: string;
  position: [number, number, number];
  rotationY: number;
  neonColor: string;
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
}

export const PROJECT_PODS: ProjectPodDef[] = [
  {
    id: "javelin-anticheat",
    name: "Javelin Anti-Cheat",
    role: "Anti-Cheat QA Tester",
    company: "Electronic Arts",
    subtitle: "Kernel-Level Game Security & Testing at EA",
    position: [10.5, 0, 7.5],
    rotationY: -2.19,
    neonColor: "#22d3ee",
    cameraPos: [9.2, 1.6, 6.5],
    lookAt: [10.5, 1.35, 7.5],
  },
  {
    id: "playstation-compliance",
    name: "PlayStation TRC Suite",
    role: "Senior Test Engineer",
    company: "Side (PTW)",
    subtitle: "TRC & Console Certification Audits",
    position: [13.5, 0, 0.0],
    rotationY: -Math.PI / 2,
    neonColor: "#38bdf8",
    cameraPos: [11.8, 1.6, 0.0],
    lookAt: [13.5, 1.35, 0.0],
  },
  {
    id: "adtech-pipeline",
    name: "AdTech Telemetry",
    role: "AdTech Validator",
    company: "Electronic Arts",
    subtitle: "Telemetry Proxies & Data Privacy Compliance",
    position: [10.5, 0, -7.5],
    rotationY: -0.95,
    neonColor: "#fbbf24",
    cameraPos: [9.2, 1.6, -6.5],
    lookAt: [10.5, 1.35, -7.5],
  },
];

const CACHED_MARQUEE_TEX = new Map<string, THREE.Texture>();
const CACHED_SCREEN_TEX = new Map<string, THREE.Texture>();
const CACHED_POD_PLATE_TEX = new Map<string, THREE.Texture>();

// Lit Top Marquee Texture (Unlit readable texture in Day & Night)
function getMarqueeTexture(cab: ArcadeCabinetDef): THREE.Texture {
  if (!CACHED_MARQUEE_TEX.has(cab.id)) {
    if (typeof document === "undefined") return new THREE.Texture();
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 144;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    // Dark slate background
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, 512, 144);

    // Two accent glowing borders
    ctx.strokeStyle = cab.neonColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 132);

    ctx.strokeStyle = cab.secondaryColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, 488, 120);

    // Warm white glow behind title
    ctx.fillStyle = "#fffdf5";
    ctx.font = "900 42px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.shadowColor = cab.neonColor;
    ctx.shadowBlur = 12;
    ctx.fillText(cab.name.toUpperCase(), 256, 72);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    CACHED_MARQUEE_TEX.set(cab.id, tex);
  }
  return CACHED_MARQUEE_TEX.get(cab.id)!;
}

// Recessed Screen Texture (Unlit title screen with scanlines)
function getScreenTexture(cab: ArcadeCabinetDef): THREE.Texture {
  if (!CACHED_SCREEN_TEX.has(cab.id)) {
    if (typeof document === "undefined") return new THREE.Texture();
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 384;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    // Deep monitor cathode background
    ctx.fillStyle = "#070c16";
    ctx.fillRect(0, 0, 512, 384);

    // CRT scanlines
    ctx.fillStyle = "rgba(34, 211, 238, 0.05)";
    for (let y = 0; y < 384; y += 4) {
      ctx.fillRect(0, y, 512, 2);
    }

    // Outer neon screen bezel trim
    ctx.strokeStyle = cab.neonColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(12, 12, 488, 360);

    // Title graphics
    ctx.fillStyle = cab.secondaryColor;
    ctx.font = "bold 20px monospace";
    ctx.textAlign = "center";
    ctx.fillText("// ARCADE RETRO CORE //", 256, 80);

    ctx.fillStyle = "#fffdf5";
    ctx.font = "900 42px monospace";
    ctx.shadowColor = cab.neonColor;
    ctx.shadowBlur = 10;
    ctx.fillText(cab.name.toUpperCase(), 256, 150);

    ctx.shadowBlur = 0;
    ctx.fillStyle = cab.neonColor;
    ctx.font = "bold 24px monospace";
    ctx.fillText("PRESS 'E' TO PLAY", 256, 230);

    ctx.fillStyle = "#aab6cb";
    ctx.font = "bold 16px monospace";
    ctx.fillText("1 PLAYER // HIGH FIDELITY RUNNER", 256, 280);

    // Insert coin footer
    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 18px monospace";
    ctx.fillText("[ FREE PLAY // 1 CREDIT ]", 256, 335);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    CACHED_SCREEN_TEX.set(cab.id, tex);
  }
  return CACHED_SCREEN_TEX.get(cab.id)!;
}

// 6m-Readable Pod Nameplate Texture (High contrast, unlit)
function getPodPlateTexture(pod: ProjectPodDef): THREE.Texture {
  if (!CACHED_POD_PLATE_TEX.has(pod.id)) {
    if (typeof document === "undefined") return new THREE.Texture();
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 220;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    // High contrast panel background (#0b1220)
    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, 512, 220);

    // Accent border
    ctx.strokeStyle = pod.neonColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 208);

    ctx.strokeStyle = "#263349";
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, 488, 196);

    // Organization & Role tag
    ctx.fillStyle = pod.neonColor;
    ctx.font = "900 18px monospace";
    ctx.textAlign = "center";
    ctx.fillText(`${pod.company.toUpperCase()} // ${pod.role.toUpperCase()}`, 256, 45);

    // Primary project title (Readable at 6m)
    ctx.fillStyle = "#f1f5f9";
    ctx.font = "900 36px monospace";
    ctx.fillText(pod.name.toUpperCase(), 256, 95);

    // Subtitle
    ctx.fillStyle = "#aab6cb";
    ctx.font = "bold 15px monospace";
    ctx.fillText(pod.subtitle, 256, 135);

    // Prompt badge
    ctx.fillStyle = "#fbbf24";
    ctx.font = "900 18px monospace";
    ctx.fillText("[ PRESS E TO INSPECT DOSSIER ]", 256, 180);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    CACHED_POD_PLATE_TEX.set(pod.id, tex);
  }
  return CACHED_POD_PLATE_TEX.get(pod.id)!;
}

// =========================================================================
// 3D MODEL: ARCADE CABINET AT REAL SCALE (~1.8m tall, 0.75m wide, 0.8m deep)
// Exactly two accent colours + warm white only, matching Rapier colliders.
// =========================================================================
function ArcadeCabinetMesh({ cab }: { cab: ArcadeCabinetDef }) {
  const marqueeTex = useMemo(() => getMarqueeTexture(cab), [cab]);
  const screenTex = useMemo(() => getScreenTexture(cab), [cab]);

  const primaryAccent = cab.neonColor;
  const secondaryAccent = cab.secondaryColor;
  const warmWhite = "#fffdf5";

  return (
    <RigidBody
      name={`arcade-cabinet-${cab.id}`}
      type="fixed"
      colliders={false}
      position={cab.position}
      rotation={[0, cab.rotationY, 0]}
    >
      {/* Exact Matching Rapier Collider (0.75m wide, 1.8m tall, 0.8m deep) */}
      <CuboidCollider args={[0.375, 0.9, 0.4]} position={[0, 0.9, 0]} />

      {/* 1. Main Base Chassis (Dark charcoal finish) */}
      <mesh position={[0, 0.42, 0]} receiveShadow>
        <boxGeometry args={[0.71, 0.84, 0.76]} />
        <meshStandardMaterial color="#111827" roughness={0.45} metalness={0.4} />
      </mesh>

      {/* 2. Kick Plate & Coin Door (Lower Front) */}
      <mesh position={[0, 0.12, 0.385]}>
        <planeGeometry args={[0.55, 0.18]} />
        <meshStandardMaterial color="#1e293b" roughness={0.6} metalness={0.7} />
      </mesh>
      {/* Coin Door Frame */}
      <mesh position={[0, 0.45, 0.385]}>
        <planeGeometry args={[0.32, 0.36]} />
        <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.8} />
      </mesh>
      {/* Illuminated Coin Slots (Warm white) */}
      <mesh position={[-0.06, 0.52, 0.388]}>
        <planeGeometry args={[0.015, 0.05]} />
        <meshBasicMaterial color={warmWhite} toneMapped={false} />
      </mesh>
      <mesh position={[0.06, 0.52, 0.388]}>
        <planeGeometry args={[0.015, 0.05]} />
        <meshBasicMaterial color={warmWhite} toneMapped={false} />
      </mesh>
      {/* Coin Return Buttons (Primary Accent) */}
      <mesh position={[-0.06, 0.40, 0.388]}>
        <planeGeometry args={[0.04, 0.04]} />
        <meshBasicMaterial color={primaryAccent} toneMapped={false} />
      </mesh>
      <mesh position={[0.06, 0.40, 0.388]}>
        <planeGeometry args={[0.04, 0.04]} />
        <meshBasicMaterial color={primaryAccent} toneMapped={false} />
      </mesh>

      {/* 3. Angled Control Panel (At y = 0.88, tilted -18 deg) */}
      <group position={[0, 0.88, 0.28]} rotation={[-0.31, 0, 0]}>
        {/* Panel surface */}
        <mesh>
          <boxGeometry args={[0.71, 0.08, 0.28]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.6} />
        </mesh>
        {/* T-molding trim on front edge */}
        <mesh position={[0, 0, 0.142]}>
          <boxGeometry args={[0.72, 0.02, 0.01]} />
          <meshBasicMaterial color={primaryAccent} toneMapped={false} />
        </mesh>

        {/* Joystick: Chrome shaft + primary accent ball top */}
        <mesh position={[-0.18, 0.07, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.08, 12]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.1} />
        </mesh>
        <mesh position={[-0.18, 0.115, 0]}>
          <sphereGeometry args={[0.024, 16, 16]} />
          <meshStandardMaterial color={primaryAccent} roughness={0.2} metalness={0.3} />
        </mesh>

        {/* 6 Action Buttons (2 rows of 3, secondary accent & warm white) */}
        {[-0.04, 0.05, 0.14].map((bx, i) => (
          <group key={`btn-row1-${i}`}>
            <mesh position={[bx, 0.046, -0.04]}>
              <cylinderGeometry args={[0.016, 0.016, 0.012, 12]} />
              <meshBasicMaterial color={secondaryAccent} toneMapped={false} />
            </mesh>
            <mesh position={[bx, 0.046, 0.03]}>
              <cylinderGeometry args={[0.016, 0.016, 0.012, 12]} />
              <meshBasicMaterial color={warmWhite} toneMapped={false} />
            </mesh>
          </group>
        ))}

        {/* 1P / 2P Start buttons */}
        <mesh position={[-0.18, 0.046, -0.08]}>
          <cylinderGeometry args={[0.012, 0.012, 0.01, 12]} />
          <meshBasicMaterial color={warmWhite} toneMapped={false} />
        </mesh>
        <mesh position={[-0.12, 0.046, -0.08]}>
          <cylinderGeometry args={[0.012, 0.012, 0.01, 12]} />
          <meshBasicMaterial color={warmWhite} toneMapped={false} />
        </mesh>
      </group>

      {/* 4. Recessed CRT Screen with Bezel (y = 1.05 to 1.52, angled +22 deg) */}
      <group position={[0, 1.28, 0.14]} rotation={[0.38, 0, 0]}>
        {/* Recessed bezel frame */}
        <mesh>
          <boxGeometry args={[0.71, 0.44, 0.06]} />
          <meshStandardMaterial color="#0a0f1d" roughness={0.7} metalness={0.3} />
        </mesh>
        {/* Screen Display Face */}
        <mesh position={[0, 0, 0.032]}>
          <planeGeometry args={[0.62, 0.38]} />
          <meshBasicMaterial map={screenTex} toneMapped={false} fog={false} />
        </mesh>
      </group>

      {/* 5. Lit Marquee on Top (y = 1.68, angled -12 deg) */}
      <group position={[0, 1.68, 0.22]} rotation={[-0.20, 0, 0]}>
        {/* Marquee casing */}
        <mesh>
          <boxGeometry args={[0.73, 0.20, 0.24]} />
          <meshStandardMaterial color="#111827" roughness={0.5} metalness={0.4} />
        </mesh>
        {/* Lit Marquee Plate */}
        <mesh position={[0, 0, 0.122]}>
          <planeGeometry args={[0.69, 0.17]} />
          <meshBasicMaterial map={marqueeTex} toneMapped={false} fog={false} />
        </mesh>
      </group>

      {/* Cabinet Top Roof Plane */}
      <mesh position={[0, 1.80, -0.05]}>
        <boxGeometry args={[0.73, 0.04, 0.65]} />
        <meshStandardMaterial color="#111827" roughness={0.5} />
      </mesh>

      {/* 6. Side Art Panels (Left & Right Flanks) */}
      {/* Left flank */}
      <mesh position={[-0.37, 0.90, 0]}>
        <boxGeometry args={[0.02, 1.80, 0.78]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Left side art stripe */}
      <mesh position={[-0.382, 0.90, 0]}>
        <planeGeometry args={[0.65, 1.4]} />
        <meshBasicMaterial color={primaryAccent} toneMapped={false} />
      </mesh>
      <mesh position={[-0.383, 0.90, 0]}>
        <planeGeometry args={[0.55, 1.2]} />
        <meshStandardMaterial color="#0b1220" roughness={0.3} />
      </mesh>

      {/* Right flank */}
      <mesh position={[0.37, 0.90, 0]}>
        <boxGeometry args={[0.02, 1.80, 0.78]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Right side art stripe */}
      <mesh position={[0.382, 0.90, 0]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.65, 1.4]} />
        <meshBasicMaterial color={primaryAccent} toneMapped={false} />
      </mesh>
      <mesh position={[0.383, 0.90, 0]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[0.55, 1.2]} />
        <meshStandardMaterial color="#0b1220" roughness={0.3} />
      </mesh>
    </RigidBody>
  );
}

// =========================================================================
// 3D MODEL: PROJECT POD PAD
// Round pad with short plinth, small hologram preview, and 6m-readable nameplate.
// =========================================================================
function ProjectPodMesh({ pod }: { pod: ProjectPodDef }) {
  const holoMeshRef = useRef<THREE.Group>(null);
  const plateTex = useMemo(() => getPodPlateTexture(pod), [pod]);

  useFrame((_, delta) => {
    if (holoMeshRef.current) {
      holoMeshRef.current.rotation.y += delta * 0.9;
    }
  });

  return (
    <group name={`project-pod-${pod.id}`} position={pod.position} rotation={[0, pod.rotationY, 0]}>
      <RigidBody type="fixed" colliders={false}>
        {/* Matching Rapier cylinder collider (radius 1.35m, height 0.38m) */}
        <CylinderCollider args={[0.19, 1.35]} position={[0, 0.19, 0]} />

        {/* 1. Base Round Pad (Short plinth r = 1.35m, h = 0.26m) */}
        <mesh position={[0, 0.13, 0]} receiveShadow>
          <cylinderGeometry args={[1.35, 1.45, 0.26, 32]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* 2. Stepped Upper Plinth (r = 1.15m, h = 0.12m) */}
        <mesh position={[0, 0.32, 0]} receiveShadow>
          <cylinderGeometry args={[1.15, 1.25, 0.12, 32]} />
          <meshStandardMaterial color="#111827" metalness={0.8} roughness={0.25} />
        </mesh>

        {/* Glowing Concentric Neon Ring on Pad Surface */}
        <mesh position={[0, 0.385, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.95, 1.05, 32]} />
          <meshBasicMaterial color={pod.neonColor} toneMapped={false} />
        </mesh>
      </RigidBody>

      {/* 3. Small Hologram Preview floating at y = 1.4m */}
      <group ref={holoMeshRef} position={[0, 1.4, 0]}>
        <mesh>
          <octahedronGeometry args={[0.38, 0]} />
          <meshStandardMaterial
            color={pod.neonColor}
            emissive={pod.neonColor}
            emissiveIntensity={2.0}
            wireframe
          />
        </mesh>
        <mesh rotation={[Math.PI / 4, Math.PI / 4, 0]}>
          <octahedronGeometry args={[0.24, 0]} />
          <meshStandardMaterial
            color="#fffdf5"
            emissive="#fffdf5"
            emissiveIntensity={1.5}
            wireframe
          />
        </mesh>
        <sprite scale={[1.8, 1.8, 1]}>
          <spriteMaterial
            color={pod.neonColor}
            transparent
            opacity={0.3}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      </group>

      {/* 4. Name Plate Readable at 6m in Day & Night (Angled Display Plinth) */}
      <group position={[0, 0.52, 1.35]} rotation={[-0.45, 0, 0]}>
        {/* Pedestal bracket */}
        <mesh position={[0, -0.15, -0.05]}>
          <boxGeometry args={[0.12, 0.3, 0.08]} />
          <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Backing plate */}
        <mesh>
          <boxGeometry args={[0.88, 0.38, 0.04]} />
          <meshStandardMaterial color="#0b1220" roughness={0.5} metalness={0.5} />
        </mesh>

        {/* Unlit, crisp, high-contrast display plate (512x220 texture) */}
        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[0.85, 0.35]} />
          <meshBasicMaterial map={plateTex} toneMapped={false} fog={false} />
        </mesh>
      </group>
    </group>
  );
}

// Central Holo-Tower
function CentralHoloTower() {
  const ringsRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (ringsRef.current) ringsRef.current.rotation.y += delta * 0.45;
    if (coreRef.current) {
      coreRef.current.rotation.x += delta * 0.8;
      coreRef.current.rotation.y += delta * 0.6;
    }
  });

  return (
    <group position={[0, 0, 0]}>
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[1.8, 2.2]} position={[0, 1.8, 0]} />
        <mesh position={[0, 1.8, 0]} receiveShadow>
          <cylinderGeometry args={[1.8, 2.4, 3.6, 24]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>
      </RigidBody>
      <group ref={ringsRef} position={[0, 4.4, 0]}>
        <mesh rotation={[Math.PI / 3, 0, 0]}>
          <torusGeometry args={[2.8, 0.05, 16, 48]} />
          <meshBasicMaterial color="#22d3ee" toneMapped={false} />
        </mesh>
        <mesh rotation={[-Math.PI / 3, 0, 0]}>
          <torusGeometry args={[2.5, 0.04, 16, 48]} />
          <meshBasicMaterial color="#f43f5e" toneMapped={false} />
        </mesh>
      </group>
      <mesh ref={coreRef} position={[0, 5.2, 0]}>
        <dodecahedronGeometry args={[0.7, 0]} />
        <meshStandardMaterial color="#38bdf8" emissive="#22d3ee" emissiveIntensity={2.5} wireframe />
      </mesh>
      <sprite position={[0, 5.2, 0]} scale={[4.5, 4.5, 1]}>
        <spriteMaterial color="#22d3ee" transparent opacity={0.35} blending={THREE.AdditiveBlending} depthWrite={false} />
      </sprite>
    </group>
  );
}

// Shared procedural sci-fi window and panel texture
function createCyberFacadeTexture() {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#273549";
  ctx.fillRect(0, 0, 128, 256);

  ctx.strokeStyle = "#384a63";
  ctx.lineWidth = 1;
  for (let y = 16; y < 256; y += 32) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(128, y);
    ctx.stroke();
  }
  for (let x = 16; x < 128; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }

  const colors = ["#22d3ee", "#38bdf8", "#f43f5e", "#0ea5e9", "#fde047"];
  for (let y = 20; y < 240; y += 32) {
    for (let x = 20; x < 120; x += 32) {
      if ((x + y) % 3 === 0) {
        ctx.fillStyle = colors[(x * 7 + y * 13) % colors.length];
        ctx.fillRect(x, y, 10, 6);
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 8;
  texture.generateMipmaps = true;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  return texture;
}

// Finished Cyber Perimeter Buildings with Lightened Albedo
function CyberBuilding({
  position,
  size,
  neonColor = "#22d3ee",
  facadeMat,
  trimMat,
}: {
  position: [number, number, number];
  size: [number, number, number];
  neonColor?: string;
  facadeMat: THREE.Material;
  trimMat: THREE.Material;
}) {
  const [w, h, d] = size;
  return (
    <RigidBody name="cyber-building" type="fixed" colliders="cuboid" position={[position[0], h / 2, position[2]]}>
      <mesh material={facadeMat} receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      <mesh position={[0, -h / 2 + 1.6, 0.04]} material={trimMat}>
        <boxGeometry args={[w + 0.1, 3.2, d + 0.1]} />
      </mesh>
      <mesh position={[0, h / 2 + 0.2, 0]} material={trimMat}>
        <boxGeometry args={[w + 0.4, 0.4, d + 0.4]} />
      </mesh>
      <mesh position={[0, h / 2 + 1.6, 0]}>
        <cylinderGeometry args={[0.06, 0.15, 2.8, 8]} />
        <meshStandardMaterial color="#64748b" metalness={0.7} roughness={0.3} />
      </mesh>
      <mesh position={[w / 2 + 0.02, 0, 0]}>
        <planeGeometry args={[0.15, h - 4]} />
        <meshBasicMaterial color={neonColor} toneMapped={false} />
      </mesh>
      <mesh position={[-w / 2 - 0.02, 0, 0]}>
        <planeGeometry args={[0.15, h - 4]} />
        <meshBasicMaterial color={neonColor} toneMapped={false} />
      </mesh>
    </RigidBody>
  );
}

let CACHED_CYBER_FACADE_TEX: THREE.Texture | null = null;
let CACHED_CYBER_MATERIALS: {
  facadeMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  groundMat: THREE.MeshStandardMaterial;
} | null = null;

function getCyberMaterials() {
  if (!CACHED_CYBER_MATERIALS) {
    if (!CACHED_CYBER_FACADE_TEX) {
      CACHED_CYBER_FACADE_TEX = createCyberFacadeTexture();
    }
    const facade = new THREE.MeshStandardMaterial({
      color: "#475569",
      map: CACHED_CYBER_FACADE_TEX,
      roughness: 0.5,
      metalness: 0.25,
      emissiveMap: CACHED_CYBER_FACADE_TEX,
      emissive: new THREE.Color("#38bdf8"),
      emissiveIntensity: 0.25,
    });
    const trim = new THREE.MeshStandardMaterial({
      color: "#334155",
      roughness: 0.6,
      metalness: 0.3,
    });
    const ground = new THREE.MeshStandardMaterial({
      color: "#334155",
      roughness: 0.9,
      metalness: 0.1,
    });
    CACHED_CYBER_MATERIALS = { facadeMat: facade, trimMat: trim, groundMat: ground };
  }
  return CACHED_CYBER_MATERIALS;
}

export default function ArcadeDistrict({
  dayFactor = 1.0,
  playerPosRef,
  onPortalEnter,
  onPreloadDistrict,
  onInteractionTrigger,
  portalState = "OFF",
  uBoot = 0,
}: {
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onPortalEnter?: (districtId: string) => void;
  onPreloadDistrict?: (districtId: string) => void;
  onInteractionTrigger: (target: InteractionTarget | null) => void;
  portalState?: PortalState;
  uBoot?: number;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const lastCheckTime = useRef(0);

  // Shared finished materials for perimeter buildings
  const { facadeMat, trimMat, groundMat } = useMemo(() => getCyberMaterials(), []);

  // Shared plaza paving material with dayFactor interpolation
  const plazaMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#70829b", roughness: 0.35, metalness: 0.35 }),
    []
  );

  useEffect(() => {
    plazaMaterial.color.lerpColors(new THREE.Color("#364761"), new THREE.Color("#98aecd"), dayFactor);
    groundMat.color.lerpColors(new THREE.Color("#2e3e56"), new THREE.Color("#74869e"), dayFactor);
    facadeMat.color.lerpColors(new THREE.Color("#445773"), new THREE.Color("#8293aa"), dayFactor);
  }, [dayFactor, plazaMaterial, groundMat, facadeMat]);

  // Continuous invisible perimeter collision walls around the 80m plaza
  const perimeterWalls = useMemo(() => {
    const walls: { x: number; z: number; angle: number; width: number }[] = [];
    const count = 28;
    const radius = 41.5;
    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2;
      const wx = Math.cos(theta) * radius;
      const wz = Math.sin(theta) * radius;

      // Skip the south entrance portal opening where z >= 30 and |x| <= 4.0
      if (wz > 30 && Math.abs(wx) < 4.0) {
        continue;
      }

      const segWidth = (2 * Math.PI * radius) / count + 0.8;
      walls.push({ x: wx, z: wz, angle: theta + Math.PI / 2, width: segWidth });
    }
    return walls;
  }, []);

  // Proximity check for cabinets, pods and signposts in useFrame
  useFrame((state) => {
    const now = state.clock.getElapsedTime();
    if (now - lastCheckTime.current < 0.15) return;
    lastCheckTime.current = now;

    const pPos = playerPosRef?.current;
    if (!pPos) return;

    let bestTarget: InteractionTarget | null = null;
    let closestDist = Number.POSITIVE_INFINITY;

    // Check cabinets (proximity 3.2m)
    for (const cab of ARCADE_CABINETS) {
      const dist = Math.hypot(pPos.x - cab.position[0], pPos.z - cab.position[2]);
      if (dist < 3.2 && dist < closestDist) {
        closestDist = dist;
        bestTarget = {
          id: cab.id,
          name: cab.name,
          type: "cabinet",
          cameraPos: cab.cameraPos,
          lookAt: cab.lookAt,
        };
      }
    }

    // Check project pods (proximity 3.2m)
    for (const pod of PROJECT_PODS) {
      const dist = Math.hypot(pPos.x - pod.position[0], pPos.z - pod.position[2]);
      if (dist < 3.2 && dist < closestDist) {
        closestDist = dist;
        bestTarget = {
          id: pod.id,
          name: pod.name,
          type: "pod",
          cameraPos: pod.cameraPos,
          lookAt: pod.lookAt,
        };
      }
    }

    // Check all sign targets in Arcade District
    const signTargets = getArcadeSignTargets(pPos);
    for (const sign of signTargets) {
      if (checkSignProximity(pPos, sign, 3.0, 0.15)) {
        const dist = Math.hypot(pPos.x - sign.plateCenter[0], pPos.z - sign.plateCenter[2]);
        if (dist < closestDist) {
          closestDist = dist;
          bestTarget = toInteractionTarget(sign);
        }
      }
    }

    // Show only the nearest interaction prompt if multiple are in range
    onInteractionTrigger(bestTarget);
  });

  return (
    <group ref={rootRef}>
      {/* =========================================================================
          GIANT DARK BASE GROUND PLANE (Extending past fog far, 0 white voids)
         ========================================================================= */}
      <mesh position={[0, -0.6, 0]} rotation={[-Math.PI / 2, 0, 0]} material={groundMat}>
        <planeGeometry args={[800, 800]} />
      </mesh>

      {/* =========================================================================
          80M GLOSSY SCI-FI PLAZA GROUND & CONCENTRIC NEON LANES
         ========================================================================= */}
      {/* Ground Physics Collider */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, -0.5, 0]}>
          <boxGeometry args={[86, 1, 86]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
        </mesh>
      </RigidBody>

      {/* Invisible Plaza Perimeter Collision Walls (Keeps player safe from void fall) */}
      {perimeterWalls.map((w, idx) => (
        <RigidBody key={`plaza-wall-${idx}`} type="fixed" colliders={false} position={[w.x, 2.5, w.z]} rotation={[0, w.angle, 0]}>
          <CuboidCollider args={[w.width / 2, 3.5, 0.5]} />
        </RigidBody>
      ))}

      {/* Glossy Mid-Tone Plaza Surface (Lightened albedo for mid-grey reading) */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={plazaMaterial} receiveShadow>
        <circleGeometry args={[41, 48]} />
      </mesh>

      {/* Concentric Emissive Neon Rings */}
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[11.8, 12.2, 48]} />
        <meshBasicMaterial color="#22d3ee" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[23.8, 24.2, 48]} />
        <meshBasicMaterial color="#f43f5e" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[35.8, 36.2, 48]} />
        <meshBasicMaterial color="#22d3ee" toneMapped={false} />
      </mesh>

      {/* Central Holo-Tower */}
      <CentralHoloTower />

      {/* RETURN PORTAL TO CENTRAL BLOCK (South perimeter at Z = 32, facing North into plaza, operated from Kiosk) */}
      <PortalGate
        position={[0, 0, 32]}
        rotationY={Math.PI}
        districtId="city"
        name="Central Block"
        subtitle="Return to City Portal Plaza"
        isActive={true}
        dayFactor={dayFactor}
        playerPosRef={playerPosRef}
        onPortalEnter={onPortalEnter}
        onPreload={onPreloadDistrict}
        themeColor="#10b981"
        state={portalState}
        uBoot={uBoot}
      />

      {/* Vertical Cylindrical Light Beam Arrival Effect (Exact single arrivalPoint [0, 0, 26]) */}
      <ArrivalLightBeam
        position={[
          WORLD_DISTRICTS.arcade.arrivalPoint[0],
          0,
          WORLD_DISTRICTS.arcade.arrivalPoint[2],
        ]}
        themeColor="#10b981"
      />

      {/* Travel Map Kiosk near Arrival Point */}
      <TravelKiosk position={[3.5, 0, 26.0]} rotationY={-Math.PI / 2} />

      {/* =========================================================================
          3 ARCADE CABINETS (Exact ~1.8m x 0.75m x 0.8m with matching colliders)
         ========================================================================= */}
      {ARCADE_CABINETS.map((cab) => (
        <ArcadeCabinetMesh key={cab.id} cab={cab} />
      ))}

      {/* =========================================================================
          3 PROJECT POD PADS (Round pad with plinth & 6m readable nameplate)
         ========================================================================= */}
      {PROJECT_PODS.map((pod) => (
        <ProjectPodMesh key={pod.id} pod={pod} />
      ))}

      {/* =========================================================================
          CONTINUOUS OVERLAPPING PERIMETER CYBER BUILDINGS
          Enclosing the 80m plaza completely: 0 white voids or horizon gaps.
         ========================================================================= */}
      {/* North / Northwest / Northeast Arc */}
      <CyberBuilding position={[0, 0, -42]} size={[28, 44, 20]} neonColor="#22d3ee" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[-20, 0, -38]} size={[24, 40, 20]} neonColor="#f43f5e" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[20, 0, -38]} size={[24, 42, 20]} neonColor="#22d3ee" facadeMat={facadeMat} trimMat={trimMat} />

      {/* West Arc */}
      <CyberBuilding position={[-34, 0, -26]} size={[22, 38, 20]} neonColor="#22d3ee" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[-42, 0, -10]} size={[20, 44, 22]} neonColor="#f43f5e" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[-42, 0, 10]} size={[20, 42, 22]} neonColor="#22d3ee" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[-34, 0, 26]} size={[22, 36, 20]} neonColor="#f43f5e" facadeMat={facadeMat} trimMat={trimMat} />

      {/* East Arc */}
      <CyberBuilding position={[34, 0, -26]} size={[22, 40, 20]} neonColor="#f43f5e" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[42, 0, -10]} size={[20, 44, 22]} neonColor="#22d3ee" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[42, 0, 10]} size={[20, 42, 22]} neonColor="#f43f5e" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[34, 0, 26]} size={[22, 38, 20]} neonColor="#22d3ee" facadeMat={facadeMat} trimMat={trimMat} />

      {/* South Arc flanking the portal entrance */}
      <CyberBuilding position={[-18, 0, 38]} size={[22, 36, 18]} neonColor="#22d3ee" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[18, 0, 38]} size={[22, 36, 18]} neonColor="#f43f5e" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[-6, 0, 44]} size={[14, 32, 16]} neonColor="#22d3ee" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[6, 0, 44]} size={[14, 32, 16]} neonColor="#f43f5e" facadeMat={facadeMat} trimMat={trimMat} />
    </group>
  );
}
