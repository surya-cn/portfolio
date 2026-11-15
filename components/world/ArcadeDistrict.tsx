"use client";

import { useMemo, useRef, useEffect, useState, forwardRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider, CylinderCollider } from "@react-three/rapier";
import * as THREE from "three";
import { InteractionTarget } from "./CharacterController";
import SingleDistrictPortal from "./SingleDistrictPortal";
import TravelKiosk from "./TravelKiosk";
import ArrivalLightBeam from "./ArrivalLightBeam";
import { PortalState } from "./portalState";
import { DISTRICT_REGISTRY } from "@/lib/world/districts";
import { ARCADE_TITLES, ARCADE_SUBTITLES } from "@/components/games/arcadeConfig";
import { useContent, Product, Project, PRODUCTS } from "@/lib/content";
import { interactionManager } from "@/lib/world/interactionManager";
import { districtStore } from "@/lib/world/districtStore";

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
    name: ARCADE_TITLES.mario,
    subtitle: ARCADE_SUBTITLES.mario,
    position: [-10.5, 0, 7.5],
    rotationY: 2.19,
    neonColor: "#22d3ee",
    secondaryColor: "#f43f5e",
    cameraPos: [-9.2, 1.6, 6.5],
    lookAt: [-10.5, 1.45, 7.5],
  },
  {
    id: "space-invaders",
    name: ARCADE_TITLES.invaders,
    subtitle: ARCADE_SUBTITLES.invaders,
    position: [-13.5, 0, 0.0],
    rotationY: Math.PI / 2,
    neonColor: "#22d3ee",
    secondaryColor: "#fbbf24",
    cameraPos: [-11.8, 1.6, 0.0],
    lookAt: [-13.5, 1.45, 0.0],
  },
  {
    id: "tetris-matrix",
    name: ARCADE_TITLES.matrix,
    subtitle: ARCADE_SUBTITLES.matrix,
    position: [-10.5, 0, -7.5],
    rotationY: 0.95,
    neonColor: "#f43f5e",
    secondaryColor: "#22d3ee",
    cameraPos: [-9.2, 1.6, -6.5],
    lookAt: [-10.5, 1.45, -7.5],
  },
];

// Definitions for Project Pod Pads dynamically generated from lib/content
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
  ringIndex?: number;
  url?: string;
  description?: string;
}

// Procedural, data-driven pod generation supporting 0, 1, and 30+ entries
// - Count 0: clean empty state, returns []
// - Count 1: single pod centered on East arc (symmetrical, 0 division)
// - Count 2-8: single ring (R = 12.0m)
// - Count 9-16: dual concentric rings (Ring 1 at 10.8m, Ring 2 at 14.8m staggered)
// - Count >16: paginated into pages of 16 (8 + 8) with console station
export function generateProjectPods(
  items: (Product | Project)[],
  page: number = 0
): ProjectPodDef[] {
  const count = items.length;
  if (count === 0) return [];

  const PAGE_SIZE = 16;
  const pageItems = count > PAGE_SIZE ? items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE) : items;
  const pageCount = pageItems.length;

  const neonPalette = ["#22d3ee", "#38bdf8", "#fbbf24", "#f43f5e", "#10b981", "#a855f7"];

  // Helper to extract clean display attributes from Product or Project
  const formatItem = (item: Product | Project) => {
    const isProduct = "type" in item;
    const name = item.name;
    const role = isProduct ? item.type : item.subtitle;
    const company = isProduct ? "Tool / App" : "Production";
    const subtitle = isProduct
      ? item.tags && item.tags.length > 0
        ? item.tags.join(" • ")
        : item.type
      : item.tags && item.tags.length > 0
      ? item.tags.join(" • ")
      : item.subtitle;
    const description = isProduct ? item.description : item.description.join(" ");
    const url = isProduct ? item.url : undefined;
    return { name, role, company, subtitle, description, url };
  };

  // 1. Single Item (Count = 1)
  if (pageCount === 1) {
    const item = pageItems[0];
    const details = formatItem(item);
    return [
      {
        id: item.id,
        name: details.name,
        role: details.role,
        company: details.company,
        subtitle: details.subtitle,
        description: details.description,
        url: details.url,
        position: [12.5, 0, 0],
        rotationY: -Math.PI / 2,
        neonColor: neonPalette[0],
        cameraPos: [10.7, 1.6, 0],
        lookAt: [12.5, 1.35, 0],
        ringIndex: 1,
      },
    ];
  }

  // 2. Single Ring Layout (2 to 8 items)
  if (pageCount <= 8) {
    const radius = 12.0;
    const span = Math.min(1.8, 0.45 + pageCount * 0.18);
    const startAngle = -span / 2;
    const angleStep = span / (pageCount - 1);

    return pageItems.map((item, idx) => {
      const angle = startAngle + idx * angleStep;
      const x = radius * Math.cos(angle);
      const z = radius * Math.sin(angle);
      const rotationY = -Math.PI / 2 - angle;

      const camDist = 1.8;
      const camX = (radius - camDist) * Math.cos(angle);
      const camZ = (radius - camDist) * Math.sin(angle);

      const details = formatItem(item);

      return {
        id: item.id,
        name: details.name,
        role: details.role,
        company: details.company,
        subtitle: details.subtitle,
        description: details.description,
        url: details.url,
        position: [x, 0, z],
        rotationY,
        neonColor: neonPalette[idx % neonPalette.length],
        cameraPos: [camX, 1.6, camZ],
        lookAt: [x, 1.35, z],
        ringIndex: 1,
      };
    });
  }

  // 3. Multi-Ring Layout (9 to 16 items)
  // Inner Ring (first 8 items) at R1 = 10.8m
  // Outer Ring (items 9 to 16) at R2 = 14.8m, staggered by half an angular step
  const innerCount = 8;
  const outerCount = pageCount - innerCount;

  const rInner = 10.8;
  const innerSpan = 1.8;
  const innerStartAngle = -innerSpan / 2;
  const innerAngleStep = innerSpan / (innerCount - 1);

  const rOuter = 14.8;
  const outerSpan = 1.9;
  const outerOffset = innerAngleStep / 2; // Staggered half-step offset
  const outerStartAngle = -outerSpan / 2 + outerOffset;
  const outerAngleStep = outerCount > 1 ? outerSpan / (outerCount - 1) : 0;

  return pageItems.map((item, idx) => {
    const isInner = idx < innerCount;
    const ringIndex = isInner ? 1 : 2;
    const radius = isInner ? rInner : rOuter;
    const angle = isInner
      ? innerStartAngle + idx * innerAngleStep
      : outerCount === 1
      ? 0
      : outerStartAngle + (idx - innerCount) * outerAngleStep;

    const x = radius * Math.cos(angle);
    const z = radius * Math.sin(angle);
    const rotationY = -Math.PI / 2 - angle;

    const camDist = 1.8;
    const camX = (radius - camDist) * Math.cos(angle);
    const camZ = (radius - camDist) * Math.sin(angle);

    const details = formatItem(item);

    return {
      id: item.id,
      name: details.name,
      role: details.role,
      company: details.company,
      subtitle: details.subtitle,
      description: details.description,
      url: details.url,
      position: [x, 0, z],
      rotationY,
      neonColor: neonPalette[idx % neonPalette.length],
      cameraPos: [camX, 1.6, camZ],
      lookAt: [x, 1.35, z],
      ringIndex,
    };
  });
}

// Automatic collider overlap validation
export function checkPodOverlaps(
  pods: ProjectPodDef[],
  minDistance = 2.6
): { hasOverlap: boolean; overlaps: string[] } {
  const overlaps: string[] = [];
  for (let i = 0; i < pods.length; i++) {
    for (let j = i + 1; j < pods.length; j++) {
      const p1 = pods[i];
      const p2 = pods[j];
      const dist = Math.hypot(p1.position[0] - p2.position[0], p1.position[2] - p2.position[2]);
      if (dist < minDistance) {
        overlaps.push(
          `${p1.id} (Ring ${p1.ringIndex}) <-> ${p2.id} (Ring ${p2.ringIndex}): ${dist.toFixed(2)}m < ${minDistance}m`
        );
      }
    }
  }
  return {
    hasOverlap: overlaps.length > 0,
    overlaps,
  };
}

export const PROJECT_PODS: ProjectPodDef[] = generateProjectPods(PRODUCTS);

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
    ctx.fillStyle = "#1e293b";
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
    ctx.fillStyle = "#1a2536";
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

    // High contrast panel background (#1e293b)
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, 512, 220);

    // Accent border
    ctx.strokeStyle = pod.neonColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 208);

    ctx.strokeStyle = "#263349";
    ctx.lineWidth = 2;
    ctx.strokeRect(12, 12, 488, 196);

    // Organization & Role tag (Safe slice to avoid overflow)
    ctx.fillStyle = pod.neonColor;
    ctx.font = "900 16px monospace";
    ctx.textAlign = "center";
    const headerTag = pod.company ? `${pod.company.toUpperCase()} // ${pod.role.toUpperCase()}` : pod.role.toUpperCase();
    ctx.fillText(headerTag.length > 44 ? headerTag.slice(0, 42) + ".." : headerTag, 256, 42);

    // Primary project title (Readable at 6m, auto shrink from 36px down to 18px)
    ctx.fillStyle = "#f1f5f9";
    let titleSize = 34;
    ctx.font = `900 ${titleSize}px monospace`;
    while (ctx.measureText(pod.name.toUpperCase()).width > 470 && titleSize > 18) {
      titleSize -= 2;
      ctx.font = `900 ${titleSize}px monospace`;
    }
    ctx.fillText(pod.name.toUpperCase(), 256, 92);

    // Subtitle / tags (Auto shrink or ellipsis)
    ctx.fillStyle = "#aab6cb";
    ctx.font = "bold 15px monospace";
    const rawSubtitle = pod.subtitle || "";
    const displaySubtitle = rawSubtitle.length > 46 ? rawSubtitle.slice(0, 44) + "..." : rawSubtitle;
    ctx.fillText(displaySubtitle, 256, 134);

    // Prompt badge
    ctx.fillStyle = "#fbbf24";
    ctx.font = "900 17px monospace";
    ctx.fillText("[ PRESS E TO INSPECT DOSSIER ]", 256, 178);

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
const ArcadeCabinetMesh = forwardRef<THREE.Group, { cab: ArcadeCabinetDef }>(
  function ArcadeCabinetMesh({ cab }, ref) {
    const marqueeTex = useMemo(() => getMarqueeTexture(cab), [cab]);
    const screenTex = useMemo(() => getScreenTexture(cab), [cab]);

    const primaryAccent = cab.neonColor;
    const secondaryAccent = cab.secondaryColor;
    const warmWhite = "#fffdf5";

    return (
      <group
        ref={ref}
        name={`arcade-cabinet-${cab.id}`}
        position={cab.position}
        rotation={[0, cab.rotationY, 0]}
      >
        {/* Explicit child anchor node at cabinet front */}
        <group name="interaction-anchor" position={[0, 1.1, 0.45]} />
        <RigidBody
          type="fixed"
          colliders={false}
          position={[0, 0, 0]}
        >
          {/* Exact Matching Rapier Collider (0.75m wide, 1.8m tall, 0.8m deep) */}
          <CuboidCollider args={[0.375, 0.9, 0.4]} position={[0, 0.9, 0]} />

      {/* 1. Symmetrical Flush Side Panels on both sides (0.8m deep, 1.8m tall, 0.02m thick) */}
      {/* Left side panel */}
      <mesh position={[-0.365, 0.90, 0]} receiveShadow>
        <boxGeometry args={[0.02, 1.80, 0.80]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
      </mesh>
      {/* Right side panel */}
      <mesh position={[0.365, 0.90, 0]} receiveShadow>
        <boxGeometry args={[0.02, 1.80, 0.80]} />
        <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
      </mesh>

      {/* 2. Main Chassis Internal Frame (Back, Roof, Base) */}
      {/* Back panel */}
      <mesh position={[0, 0.90, -0.39]}>
        <boxGeometry args={[0.71, 1.78, 0.02]} />
        <meshStandardMaterial color="#232d3f" roughness={0.5} />
      </mesh>
      {/* Top roof plane */}
      <mesh position={[0, 1.79, -0.02]}>
        <boxGeometry args={[0.71, 0.02, 0.76]} />
        <meshStandardMaterial color="#232d3f" roughness={0.5} />
      </mesh>
      {/* Bottom base plinth */}
      <mesh position={[0, 0.04, 0]}>
        <boxGeometry args={[0.71, 0.04, 0.78]} />
        <meshStandardMaterial color="#232d3f" roughness={0.5} />
      </mesh>

      {/* 3. Clean Flat Kick Plate (Lower front: y = 0.04 to 0.58) - ZERO buttons, ZERO face */}
      <mesh position={[0, 0.31, 0.38]} receiveShadow>
        <boxGeometry args={[0.71, 0.54, 0.04]} />
        <meshStandardMaterial color="#18202f" roughness={0.7} metalness={0.3} />
      </mesh>

      {/* 4. Realistic Coin Door (Mounted below control deck: y = 0.58 to 0.82) */}
      <mesh position={[0, 0.70, 0.385]}>
        <boxGeometry args={[0.34, 0.22, 0.02]} />
        <meshStandardMaterial color="#273244" roughness={0.4} metalness={0.8} />
      </mesh>
      {/* Two vertical metal coin slots */}
      <mesh position={[-0.07, 0.74, 0.398]}>
        <planeGeometry args={[0.012, 0.045]} />
        <meshBasicMaterial color={warmWhite} toneMapped={false} />
      </mesh>
      <mesh position={[0.07, 0.74, 0.398]}>
        <planeGeometry args={[0.012, 0.045]} />
        <meshBasicMaterial color={warmWhite} toneMapped={false} />
      </mesh>
      {/* Coin return reject cup */}
      <mesh position={[0, 0.63, 0.396]}>
        <boxGeometry args={[0.10, 0.045, 0.015]} />
        <meshStandardMaterial color="#334155" roughness={0.5} metalness={0.6} />
      </mesh>

      {/* 5. Angled Control Deck at Waist Height (y = 0.90, tilted -15 deg) */}
      <group position={[0, 0.90, 0.24]} rotation={[-0.26, 0, 0]}>
        {/* Deck body */}
        <mesh>
          <boxGeometry args={[0.71, 0.06, 0.28]} />
          <meshStandardMaterial color="#475569" roughness={0.4} metalness={0.6} />
        </mesh>
        {/* Subtle accent trim along front edge */}
        <mesh position={[0, 0, 0.141]}>
          <boxGeometry args={[0.71, 0.015, 0.005]} />
          <meshBasicMaterial color={primaryAccent} toneMapped={false} />
        </mesh>

        {/* Joystick: Chrome shaft + primary accent ball top */}
        <mesh position={[-0.18, 0.06, 0]}>
          <cylinderGeometry args={[0.007, 0.007, 0.08, 12]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.1} />
        </mesh>
        <mesh position={[-0.18, 0.105, 0]}>
          <sphereGeometry args={[0.024, 16, 16]} />
          <meshStandardMaterial color={primaryAccent} roughness={0.2} metalness={0.3} />
        </mesh>

        {/* 6 Action Buttons (2 rows of 3, secondary accent & warm white) */}
        {[-0.04, 0.05, 0.14].map((bx, i) => (
          <group key={`btn-col-${i}`}>
            <mesh position={[bx, 0.035, -0.03]}>
              <cylinderGeometry args={[0.016, 0.016, 0.012, 12]} />
              <meshBasicMaterial color={secondaryAccent} toneMapped={false} />
            </mesh>
            <mesh position={[bx, 0.035, 0.04]}>
              <cylinderGeometry args={[0.016, 0.016, 0.012, 12]} />
              <meshBasicMaterial color={warmWhite} toneMapped={false} />
            </mesh>
          </group>
        ))}

        {/* 1P / 2P Start buttons */}
        <mesh position={[-0.18, 0.035, -0.08]}>
          <cylinderGeometry args={[0.012, 0.012, 0.01, 12]} />
          <meshBasicMaterial color={warmWhite} toneMapped={false} />
        </mesh>
        <mesh position={[-0.11, 0.035, -0.08]}>
          <cylinderGeometry args={[0.012, 0.012, 0.01, 12]} />
          <meshBasicMaterial color={warmWhite} toneMapped={false} />
        </mesh>
      </group>

      {/* 6. Recessed CRT Screen with Bezel (y = 1.02 to 1.50, angled +20 deg) */}
      <group position={[0, 1.26, 0.12]} rotation={[0.35, 0, 0]}>
        {/* Recessed bezel frame */}
        <mesh>
          <boxGeometry args={[0.71, 0.44, 0.08]} />
          <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.4} />
        </mesh>
        {/* Screen Display Face */}
        <mesh position={[0, 0, 0.042]}>
          <planeGeometry args={[0.62, 0.38]} />
          <meshBasicMaterial map={screenTex} toneMapped={false} fog={false} />
        </mesh>
      </group>

      {/* 7. Lit Marquee on Top (y = 1.54 to 1.76, angled -7 deg) */}
      <group position={[0, 1.65, 0.24]} rotation={[-0.12, 0, 0]}>
        {/* Marquee casing */}
        <mesh>
          <boxGeometry args={[0.71, 0.20, 0.24]} />
          <meshStandardMaterial color="#232d3f" roughness={0.5} metalness={0.4} />
        </mesh>
        {/* Lit Marquee Plate */}
        <mesh position={[0, 0, 0.122]}>
          <planeGeometry args={[0.68, 0.17]} />
          <meshBasicMaterial map={marqueeTex} toneMapped={false} fog={false} />
        </mesh>
      </group>
    </RigidBody>
  </group>
);
});

// =========================================================================
// 3D MODEL: PROJECT POD PAD
// Round pad with short plinth, small hologram preview, and 6m-readable nameplate.
// =========================================================================
const ProjectPodMesh = forwardRef<THREE.Group, { pod: ProjectPodDef }>(
  function ProjectPodMesh({ pod }, ref) {
    const holoMeshRef = useRef<THREE.Group>(null);
    const plateTex = useMemo(() => getPodPlateTexture(pod), [pod]);

    useFrame((_, delta) => {
      if (holoMeshRef.current) {
        holoMeshRef.current.rotation.y += delta * 0.9;
      }
    });

    return (
      <group ref={ref} name={`project-pod-${pod.id}`} position={pod.position} rotation={[0, pod.rotationY, 0]}>
        {/* Child anchor node on pod face */}
        <group name="interaction-anchor" position={[0, 0.9, 1.1]} />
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
          <meshStandardMaterial color="#232d3f" metalness={0.7} roughness={0.3} />
        </mesh>

        {/* Glowing Concentric Neon Ring on Pad Surface */}
        <mesh position={[0, 0.385, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.95, 1.05, 32]} />
          <meshBasicMaterial color={pod.neonColor} toneMapped={false} polygonOffset={true} polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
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
          <meshStandardMaterial color="#475569" roughness={0.5} metalness={0.5} emissive="#1e293b" emissiveIntensity={0.12} />
        </mesh>

        {/* Unlit, crisp, high-contrast display plate (512x220 texture) */}
        <mesh position={[0, 0, 0.022]}>
          <planeGeometry args={[0.85, 0.35]} />
          <meshBasicMaterial map={plateTex} toneMapped={false} fog={false} />
        </mesh>
      </group>
    </group>
  );
});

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

  ctx.fillStyle = "#4b5d75";
  ctx.fillRect(0, 0, 128, 256);

  ctx.strokeStyle = "#637792";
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
      color: "#6c7e96",
      map: CACHED_CYBER_FACADE_TEX,
      roughness: 0.5,
      metalness: 0.25,
      emissiveMap: CACHED_CYBER_FACADE_TEX,
      emissive: new THREE.Color("#38bdf8"),
      emissiveIntensity: 0.25,
    });
    const trim = new THREE.MeshStandardMaterial({
      color: "#74869e",
      roughness: 0.6,
      metalness: 0.3,
      emissive: new THREE.Color("#25364a"),
      emissiveIntensity: 0.22,
    });
    const ground = new THREE.MeshStandardMaterial({
      color: "#74869e",
      roughness: 0.9,
      metalness: 0.1,
      emissive: new THREE.Color("#25364a"),
      emissiveIntensity: 0.22,
    });
    CACHED_CYBER_MATERIALS = { facadeMat: facade, trimMat: trim, groundMat: ground };
  }
  return CACHED_CYBER_MATERIALS;
}

// =========================================================================
// 3D MODEL: PAGINATED PROJECT CONSOLE (Active when items > 16)
// =========================================================================
function ProjectConsoleMesh({
  page,
  totalPages,
  totalCount,
  onCyclePage,
}: {
  page: number;
  totalPages: number;
  totalCount: number;
  onCyclePage?: () => void;
}) {
  const consoleScreenTex = useMemo(() => {
    if (typeof document === "undefined") return new THREE.Texture();
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    ctx.fillStyle = "#070c16";
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 240);

    ctx.fillStyle = "#fbbf24";
    ctx.font = "bold 20px monospace";
    ctx.textAlign = "center";
    ctx.fillText("// PROJECT ARCHIVE CONSOLE //", 256, 45);

    ctx.fillStyle = "#f1f5f9";
    ctx.font = "900 32px monospace";
    ctx.fillText(`PAGE ${page + 1} OF ${totalPages}`, 256, 105);

    ctx.fillStyle = "#aab6cb";
    ctx.font = "bold 16px monospace";
    ctx.fillText(`[ ${totalCount} TOTAL REPOSITORY ENTRIES ]`, 256, 150);

    ctx.fillStyle = "#22d3ee";
    ctx.font = "900 20px monospace";
    ctx.fillText("[ PRESS E TO INSPECT / FLIP PAGE ]", 256, 205);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    return tex;
  }, [page, totalPages, totalCount]);

  return (
    <group position={[7.0, 0, 0]} rotation={[0, -Math.PI / 2, 0]} onClick={onCyclePage}>
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.7, 0.9, 0.45]} position={[0, 0.9, 0]} />
        {/* Base pedestal */}
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[1.2, 1.0, 0.7]} />
          <meshStandardMaterial color="#232d3f" roughness={0.4} metalness={0.6} />
        </mesh>
        {/* Angled console hood */}
        <mesh position={[0, 1.15, 0]} rotation={[-0.35, 0, 0]}>
          <boxGeometry args={[1.1, 0.65, 0.12]} />
          <meshStandardMaterial color="#1e293b" roughness={0.4} metalness={0.5} />
        </mesh>
        {/* Screen plate */}
        <mesh position={[0, 1.16, 0.07]} rotation={[-0.35, 0, 0]}>
          <planeGeometry args={[0.98, 0.52]} />
          <meshBasicMaterial map={consoleScreenTex} toneMapped={false} />
        </mesh>
      </RigidBody>
    </group>
  );
}

export default function ArcadeDistrict({
  dayFactor = 1.0,
  playerPosRef,
  onPortalEnter,
  onPreloadDistrict,
  onInteractionTrigger,
  portalState = "OFF",
  targetDistrictId = null,
  uBoot = 0,
  isArrivalLocked = false,
}: {
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onPortalEnter?: (districtId: string) => void;
  onPreloadDistrict?: (districtId: string) => void;
  onInteractionTrigger: (target: InteractionTarget | null) => void;
  portalState?: PortalState;
  targetDistrictId?: string | null;
  uBoot?: number;
  isArrivalLocked?: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const kioskRef = useRef<THREE.Group>(null);
  const cabinetRefs = useRef<Map<string, THREE.Group>>(new Map());
  const podRefs = useRef<Map<string, THREE.Group>>(new Map());

  const { products, projects } = useContent();
  const podItems = useMemo(() => {
    return products.length > 0 ? products : projects;
  }, [products, projects]);

  const [podPage, setPodPage] = useState(0);
  const totalPodPages = Math.ceil(podItems.length / 16) || 1;
  const activePage = Math.min(podPage, totalPodPages - 1);

  const activePods = useMemo(() => {
    const pods = generateProjectPods(podItems, activePage);
    checkPodOverlaps(pods);
    return pods;
  }, [podItems, activePage]);

  // Register Arcade District interactables in central InteractionManager (WORLD_RULES.md Rule 8)
  useEffect(() => {
    districtStore.logMount("arcade", ARCADE_CABINETS.length + activePods.length + 1);
    const unsubs: Array<() => void> = [];

    // 1. Retro Cabinets
    for (const cab of ARCADE_CABINETS) {
      unsubs.push(
        interactionManager.register({
          id: cab.id,
          districtId: "arcade",
          kind: "cabinet",
          title: cab.name,
          verb: "Play retro cabinet",
          anchor: cab.position,
          objectRef: {
            get current() {
              return (
                cabinetRefs.current.get(cab.id) ||
                rootRef.current?.getObjectByName(`arcade-cabinet-${cab.id}`) ||
                null
              );
            },
          },
          radius: 2.8,
          cameraPos: cab.cameraPos,
          lookAt: cab.lookAt,
          onInteract: () => {
            onInteractionTrigger({
              id: cab.id,
              name: cab.name,
              type: "cabinet",
              cameraPos: cab.cameraPos,
              lookAt: cab.lookAt,
            });
          },
        })
      );
    }

    // 2. Project Pods
    for (const pod of activePods) {
      unsubs.push(
        interactionManager.register({
          id: pod.id,
          districtId: "arcade",
          kind: "pod",
          title: pod.name,
          verb: "Inspect project pod",
          anchor: pod.position,
          objectRef: {
            get current() {
              return (
                podRefs.current.get(pod.id) ||
                rootRef.current?.getObjectByName(`project-pod-${pod.id}`) ||
                null
              );
            },
          },
          radius: 3.2,
          cameraPos: pod.cameraPos,
          lookAt: pod.lookAt,
          labelSubtitle: pod.company || pod.role,
          onInteract: () => {
            onInteractionTrigger({
              id: pod.id,
              name: pod.name,
              type: "pod",
              cameraPos: pod.cameraPos,
              lookAt: pod.lookAt,
            });
          },
        })
      );
    }

    // 3. Travel Kiosk
    unsubs.push(
      interactionManager.register({
        id: "arcade-travel-kiosk",
        districtId: "arcade",
        kind: "kiosk",
        title: "District Transit Kiosk",
        verb: "Open travel map",
        anchor: [
          DISTRICT_REGISTRY.arcade.kioskPos[0],
          DISTRICT_REGISTRY.arcade.kioskPos[1] + 0.3,
          DISTRICT_REGISTRY.arcade.kioskPos[2],
        ],
        objectRef: kioskRef,
        radius: 4.8,
        onInteract: () => {
          onInteractionTrigger({
            id: "kiosk-arcade",
            name: "TRAVEL MAP",
            type: "kiosk",
            cameraPos: [3.5, 1.4, 26.5],
            lookAt: [3.5, 1.2, 24.0],
          });
        },
      })
    );

    // 4. Archive Console (if > 16 items)
    if (podItems.length > 16) {
      unsubs.push(
        interactionManager.register({
          id: "project-console",
          districtId: "arcade",
          kind: "console",
          title: `Pod Archive (Page ${activePage + 1}/${totalPodPages})`,
          verb: "Cycle archive page",
          anchor: [7.0, 0.0, 0.0],
          radius: 3.2,
          onInteract: () => {
            setPodPage((p) => (p + 1) % totalPodPages);
          },
        })
      );
    }

    return () => {
      districtStore.logUnmount("arcade");
      unsubs.forEach((u) => u());
      interactionManager.unregisterDistrict("arcade");
    };
  }, [activePods, onInteractionTrigger, podItems.length, activePage, totalPodPages]);

  // Shared finished materials for perimeter buildings
  const { facadeMat, trimMat, groundMat } = useMemo(() => getCyberMaterials(), []);

  // Shared plaza paving material with dayFactor interpolation and emissive floor
  const plazaMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#8899af",
        roughness: 0.35,
        metalness: 0.35,
        emissive: new THREE.Color("#2a3c52"),
        emissiveIntensity: 0.26,
      }),
    []
  );

  useEffect(() => {
    plazaMaterial.color.lerpColors(new THREE.Color("#7c8fa6"), new THREE.Color("#a2b5ce"), dayFactor);
    groundMat.color.lerpColors(new THREE.Color("#708298"), new THREE.Color("#889bb2"), dayFactor);
    facadeMat.color.lerpColors(new THREE.Color("#74869e"), new THREE.Color("#96a6bb"), dayFactor);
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
        <meshBasicMaterial color="#22d3ee" toneMapped={false} polygonOffset={true} polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      <mesh position={[0, 0.030, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[23.8, 24.2, 48]} />
        <meshBasicMaterial color="#f43f5e" toneMapped={false} polygonOffset={true} polygonOffsetFactor={-2} polygonOffsetUnits={-2} />
      </mesh>
      <mesh position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[35.8, 36.2, 48]} />
        <meshBasicMaterial color="#22d3ee" toneMapped={false} polygonOffset={true} polygonOffsetFactor={-3} polygonOffsetUnits={-3} />
      </mesh>

      {/* Central Holo-Tower */}
      <CentralHoloTower />

      {/* SINGLE DISTRICT PORTAL (Elevates out of flush ground hatch when target selected at kiosk) */}
      <SingleDistrictPortal
        districtId="arcade"
        position={DISTRICT_REGISTRY.arcade.portalPos}
        rotationY={DISTRICT_REGISTRY.arcade.portalFacing}
        portalState={portalState}
        targetDistrictId={targetDistrictId}
        uBoot={uBoot}
        dayFactor={dayFactor}
        playerPosRef={playerPosRef}
        onPortalEnter={onPortalEnter}
        onPreload={onPreloadDistrict}
        isArrivalLocked={isArrivalLocked}
      />

      {/* Vertical Cylindrical Light Beam Arrival Effect */}
      <ArrivalLightBeam
        position={[
          DISTRICT_REGISTRY.arcade.arrivalPoint[0],
          0,
          DISTRICT_REGISTRY.arcade.arrivalPoint[2],
        ]}
        themeColor="#10b981"
      />

      {/* Travel Map Kiosk near Arrival Point */}
      <TravelKiosk
        ref={kioskRef}
        position={DISTRICT_REGISTRY.arcade.kioskPos}
        rotationY={DISTRICT_REGISTRY.arcade.kioskFacing}
        currentDistrictName="Arcade District"
      />

      {/* =========================================================================
          3 ARCADE CABINETS (Exact ~1.8m x 0.75m x 0.8m with matching colliders)
         ========================================================================= */}
      {ARCADE_CABINETS.map((cab) => (
        <ArcadeCabinetMesh
          key={cab.id}
          ref={(el) => {
            if (el) cabinetRefs.current.set(cab.id, el);
            else cabinetRefs.current.delete(cab.id);
          }}
          cab={cab}
        />
      ))}

      {/* =========================================================================
          DYNAMIC PROJECT POD PADS (Round pad with plinth & 6m readable nameplate)
         ========================================================================= */}
      {activePods.map((pod) => (
        <ProjectPodMesh
          key={pod.id}
          ref={(el) => {
            if (el) podRefs.current.set(pod.id, el);
            else podRefs.current.delete(pod.id);
          }}
          pod={pod}
        />
      ))}

      {/* Paginated Console Station when count > 16 */}
      {podItems.length > 16 && (
        <ProjectConsoleMesh
          page={activePage}
          totalPages={totalPodPages}
          totalCount={podItems.length}
          onCyclePage={() => setPodPage((p) => (p + 1) % totalPodPages)}
        />
      )}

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
