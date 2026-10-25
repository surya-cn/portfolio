"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider, CylinderCollider } from "@react-three/rapier";
import * as THREE from "three";
import { WORLD_ZONES } from "./worldConfig";
import { InteractionTarget } from "./CharacterController";

const ARCADE_CENTER = WORLD_ZONES.arcade.center; // [-15, 0, -185]

// Definitions for 3 Arcade Cabinets
export interface ArcadeCabinetDef {
  id: string;
  name: string;
  subtitle: string;
  position: [number, number, number];
  rotationY: number;
  neonColor: string;
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
}

export const ARCADE_CABINETS: ArcadeCabinetDef[] = [
  {
    id: "mario-run",
    name: "Mario Retro Run",
    subtitle: "Classic 8-Bit Jump & Run Platformer",
    position: [-22.5, 0, -177.5],
    rotationY: 0.65,
    neonColor: "#ef4444", // Red/orange neon
    cameraPos: [-21.2, 1.8, -175.8],
    lookAt: [-22.5, 1.6, -177.5],
  },
  {
    id: "space-invaders",
    name: "Space Invaders DX",
    subtitle: "Arcade Retro Alien Defence",
    position: [-25.5, 0, -185.0],
    rotationY: 0.0,
    neonColor: "#00f0ff", // Electric cyan neon
    cameraPos: [-23.8, 1.8, -185.0],
    lookAt: [-25.5, 1.6, -185.0],
  },
  {
    id: "tetris-matrix",
    name: "Tetris Matrix",
    subtitle: "Falling Polyominoes Puzzle",
    position: [-22.5, 0, -192.5],
    rotationY: -0.65,
    neonColor: "#f000ff", // Magenta neon
    cameraPos: [-21.2, 1.8, -194.2],
    lookAt: [-22.5, 1.6, -192.5],
  },
];

// Definitions for 3 Project Pod Pads
export interface ProjectPodDef {
  id: string;
  name: string;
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
    name: "Javelin Anti-Cheat Engine",
    subtitle: "Kernel-Level Game Security & Testing at EA",
    position: [-7.5, 0, -177.5],
    rotationY: -0.65,
    neonColor: "#10b981", // Emerald neon
    cameraPos: [-8.8, 1.8, -175.8],
    lookAt: [-7.5, 1.6, -177.5],
  },
  {
    id: "playstation-compliance",
    name: "PlayStation Compliance Suite",
    subtitle: "TRC & Console Certification Audits",
    position: [-4.5, 0, -185.0],
    rotationY: Math.PI,
    neonColor: "#3b82f6", // PlayStation blue neon
    cameraPos: [-6.2, 1.8, -185.0],
    lookAt: [-4.5, 1.6, -185.0],
  },
  {
    id: "adtech-pipeline",
    name: "AdTech Network Validator",
    subtitle: "Telemetry Proxies & Data Privacy Compliance",
    position: [-7.5, 0, -192.5],
    rotationY: -2.45,
    neonColor: "#eab308", // Amber gold neon
    cameraPos: [-8.8, 1.8, -194.2],
    lookAt: [-7.5, 1.6, -192.5],
  },
];

// 3D Model: Arcade Cabinet
function ArcadeCabinetMesh({
  cab,
}: {
  cab: ArcadeCabinetDef;
}) {
  const marqueeTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 80;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    ctx.fillStyle = "#05070f";
    ctx.fillRect(0, 0, 256, 80);

    ctx.strokeStyle = cab.neonColor;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 248, 72);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 26px monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(cab.name.toUpperCase(), 128, 40);

    return new THREE.CanvasTexture(canvas);
  }, [cab]);

  const screenTex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    ctx.fillStyle = "#000814";
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = cab.neonColor;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 244, 244);

    // Pixel scanlines
    ctx.fillStyle = "rgba(0, 240, 255, 0.08)";
    for (let y = 0; y < 256; y += 8) {
      ctx.fillRect(0, y, 256, 2);
    }

    ctx.fillStyle = cab.neonColor;
    ctx.font = "bold 24px monospace";
    ctx.textAlign = "center";
    ctx.fillText("[ INSERT COIN ]", 128, 70);

    ctx.fillStyle = "#ffffff";
    ctx.font = "900 32px sans-serif";
    ctx.fillText("PRESS 'E'", 128, 130);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 20px monospace";
    ctx.fillText("TO PLAY GAME", 128, 175);

    return new THREE.CanvasTexture(canvas);
  }, [cab]);

  return (
    <RigidBody type="fixed" colliders={false} position={cab.position} rotation={[0, cab.rotationY, 0]}>
      {/* Physics Collider */}
      <CuboidCollider args={[0.55, 1.05, 0.55]} position={[0, 1.05, 0]} />

      {/* Main Base Housing */}
      <mesh position={[0, 0.65, 0]} castShadow>
        <boxGeometry args={[0.9, 1.3, 0.85]} />
        <meshStandardMaterial color="#0b0f19" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Coin Door Detail */}
      <mesh position={[0, 0.45, 0.44]}>
        <planeGeometry args={[0.35, 0.45]} />
        <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.2} />
      </mesh>

      {/* Angled Control Deck */}
      <mesh position={[0, 0.95, 0.38]} rotation={[-0.25, 0, 0]}>
        <boxGeometry args={[0.88, 0.12, 0.4]} />
        <meshStandardMaterial color="#111827" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* Joystick & Buttons */}
      <mesh position={[-0.2, 1.06, 0.35]}>
        <cylinderGeometry args={[0.015, 0.015, 0.12, 8]} />
        <meshStandardMaterial color="#e2e8f0" metalness={0.9} />
      </mesh>
      <mesh position={[-0.2, 1.13, 0.35]}>
        <sphereGeometry args={[0.035, 12, 12]} />
        <meshStandardMaterial color={cab.neonColor} emissive={cab.neonColor} emissiveIntensity={1.5} />
      </mesh>
      <mesh position={[0.12, 1.02, 0.35]}>
        <cylinderGeometry args={[0.025, 0.025, 0.03, 8]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={1.0} />
      </mesh>
      <mesh position={[0.22, 1.02, 0.38]}>
        <cylinderGeometry args={[0.025, 0.025, 0.03, 8]} />
        <meshStandardMaterial color="#3b82f6" emissive="#3b82f6" emissiveIntensity={1.0} />
      </mesh>

      {/* Angled CRT Screen */}
      <mesh position={[0, 1.38, 0.22]} rotation={[0.25, 0, 0]}>
        <planeGeometry args={[0.72, 0.65]} />
        <meshBasicMaterial map={screenTex} toneMapped={false} fog={false} />
      </mesh>

      {/* Upper Cabinet Hood */}
      <mesh position={[0, 1.82, 0.12]}>
        <boxGeometry args={[0.9, 0.4, 0.95]} />
        <meshStandardMaterial color="#0b0f19" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Marquee Sign */}
      <mesh position={[0, 1.9, 0.52]} rotation={[-0.15, 0, 0]}>
        <planeGeometry args={[0.82, 0.26]} />
        <meshBasicMaterial map={marqueeTex} toneMapped={false} fog={false} />
      </mesh>

      {/* Neon Edge Strips */}
      <mesh position={[-0.45, 1.2, 0.44]}>
        <planeGeometry args={[0.04, 1.9]} />
        <meshBasicMaterial color={cab.neonColor} toneMapped={false} />
      </mesh>
      <mesh position={[0.45, 1.2, 0.44]}>
        <planeGeometry args={[0.04, 1.9]} />
        <meshBasicMaterial color={cab.neonColor} toneMapped={false} />
      </mesh>
    </RigidBody>
  );
}

// 3D Model: Project Pod Pad
function ProjectPodMesh({
  pod,
}: {
  pod: ProjectPodDef;
}) {
  const holoMeshRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (holoMeshRef.current) {
      holoMeshRef.current.rotation.y += delta * 1.2;
    }
  });

  return (
    <group position={pod.position} rotation={[0, pod.rotationY, 0]}>
      {/* Circular Glowing Floor Pad */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 1.6, 32]} />
        <meshBasicMaterial color={pod.neonColor} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.4, 32]} />
        <meshStandardMaterial color="#050811" roughness={0.3} metalness={0.7} />
      </mesh>

      {/* Central Holographic Podium with Rapier Collider */}
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[0.55, 0.4]} position={[0, 0.55, 0]} />
        <mesh position={[0, 0.55, 0]}>
          <cylinderGeometry args={[0.35, 0.45, 1.1, 16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Neon ring trim */}
        <mesh position={[0, 1.08, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.3, 0.38, 24]} />
          <meshBasicMaterial color={pod.neonColor} toneMapped={false} />
        </mesh>
      </RigidBody>

      {/* Floating Holographic Project Emblem (Spins slowly) */}
      <mesh ref={holoMeshRef} position={[0, 1.6, 0]}>
        <octahedronGeometry args={[0.32, 0]} />
        <meshStandardMaterial
          color={pod.neonColor}
          emissive={pod.neonColor}
          emissiveIntensity={1.8}
          wireframe
        />
      </mesh>
    </group>
  );
}

// Central Holo-Tower / Holo-Ring
function CentralHoloTower() {
  const outerRingRef = useRef<THREE.Group>(null);
  const innerRingRef = useRef<THREE.Group>(null);
  const coreRef = useRef<THREE.Mesh>(null);

  useFrame((_, delta) => {
    if (outerRingRef.current) outerRingRef.current.rotation.y += delta * 0.4;
    if (innerRingRef.current) {
      innerRingRef.current.rotation.y -= delta * 0.6;
      innerRingRef.current.rotation.z += delta * 0.2;
    }
    if (coreRef.current) coreRef.current.rotation.y += delta * 0.8;
  });

  return (
    <group position={ARCADE_CENTER}>
      {/* Tiered Hexagonal Pedestal with Rapier Collider */}
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[0.6, 4.2]} position={[0, 0.6, 0]} />
        <mesh position={[0, 0.3, 0]}>
          <cylinderGeometry args={[4.4, 4.8, 0.6, 6]} />
          <meshStandardMaterial color="#0b0f19" roughness={0.4} metalness={0.7} />
        </mesh>
        <mesh position={[0, 0.8, 0]}>
          <cylinderGeometry args={[3.2, 3.6, 0.6, 6]} />
          <meshStandardMaterial color="#111827" roughness={0.3} metalness={0.8} />
        </mesh>
        {/* Core base column */}
        <mesh position={[0, 3.5, 0]}>
          <cylinderGeometry args={[0.8, 1.2, 5.0, 12]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
        </mesh>
      </RigidBody>

      {/* Neon Base Emissive Lines */}
      <mesh position={[0, 1.12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[2.8, 3.1, 6]} />
        <meshBasicMaterial color="#00f0ff" toneMapped={false} />
      </mesh>

      {/* Floating Outer Holo-Ring */}
      <group ref={outerRingRef} position={[0, 5.2, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[3.8, 0.08, 12, 48]} />
          <meshBasicMaterial color="#00f0ff" toneMapped={false} />
        </mesh>
      </group>

      {/* Floating Inner Holo-Ring (Tilted) */}
      <group ref={innerRingRef} position={[0, 5.2, 0]} rotation={[0.4, 0, 0.4]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.6, 0.07, 12, 36]} />
          <meshBasicMaterial color="#f000ff" toneMapped={false} />
        </mesh>
      </group>

      {/* Pulsing Energy Core */}
      <mesh ref={coreRef} position={[0, 5.2, 0]}>
        <dodecahedronGeometry args={[0.7, 0]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#00f0ff"
          emissiveIntensity={2.5}
          wireframe
        />
      </mesh>

      {/* Soft fake glow sprite around energy core */}
      <sprite position={[0, 5.2, 0]} scale={[4.5, 4.5, 1]}>
        <spriteMaterial
          color="#00f0ff"
          transparent
          opacity={0.35}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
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

  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, 128, 256);

  // Subtle sci-fi panel grid
  ctx.strokeStyle = "#1e293b";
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

  // Soft glowing office & terminal window slits
  const colors = ["#00f0ff", "#38bdf8", "#f000ff", "#0ea5e9"];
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

// Finished Cyber Perimeter Buildings with Storey Entrance, Window Facade, Roof Trim & Antenna Spire
function CyberBuilding({
  position,
  size,
  neonColor = "#00f0ff",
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
    <RigidBody type="fixed" colliders="cuboid" position={[position[0], h / 2, position[2]]}>
      {/* Finished Facade with Sci-Fi Grid Windows */}
      <mesh material={facadeMat} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      {/* Ground Floor Tech Base (Storey height 3.2m) */}
      <mesh position={[0, -h / 2 + 1.6, 0.04]} material={trimMat}>
        <boxGeometry args={[w + 0.1, 3.2, d + 0.1]} />
      </mesh>
      {/* Roof Parapet Rim */}
      <mesh position={[0, h / 2 + 0.2, 0]} material={trimMat}>
        <boxGeometry args={[w + 0.4, 0.4, d + 0.4]} />
      </mesh>
      {/* Rooftop Antenna Spire */}
      <mesh position={[0, h / 2 + 1.6, 0]}>
        <cylinderGeometry args={[0.06, 0.15, 2.8, 8]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.2} />
      </mesh>
      {/* Vertical Neon Corner Trims (Inside Arcade District) */}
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

// Low-Detail Unlit Silhouette Proxy of the Arcade District (Rendered when > 85m away)
export function ArcadeProxy({ visible = true }: { visible?: boolean }) {
  if (!visible) return null;

  return (
    <group position={[ARCADE_CENTER[0], 0, ARCADE_CENTER[2]]}>
      {/* Plaza Floor Disc Proxy */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[41, 24]} />
        <meshBasicMaterial color="#080c16" />
      </mesh>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[23.8, 24.2, 24]} />
        <meshBasicMaterial color="#00f0ff" />
      </mesh>

      {/* Holo-Tower Unlit Silhouette */}
      <mesh position={[0, 1.8, 0]}>
        <cylinderGeometry args={[1.8, 2.4, 3.6, 12]} />
        <meshBasicMaterial color="#0b1220" />
      </mesh>
      <mesh position={[0, 5.2, 0]}>
        <dodecahedronGeometry args={[0.7, 0]} />
        <meshBasicMaterial color="#00f0ff" wireframe />
      </mesh>

      {/* Cyber Skyline Silhouettes with Emissive Trims */}
      <mesh position={[-29, 21, -23]}>
        <boxGeometry args={[20, 42, 20]} />
        <meshBasicMaterial color="#080e1a" />
      </mesh>
      <mesh position={[0, 21, -40]}>
        <boxGeometry args={[26, 42, 22]} />
        <meshBasicMaterial color="#050a14" />
      </mesh>
      <mesh position={[29, 20, -23]}>
        <boxGeometry args={[20, 40, 20]} />
        <meshBasicMaterial color="#080e1a" />
      </mesh>
      <mesh position={[39, 18, 3]}>
        <boxGeometry args={[18, 36, 18]} />
        <meshBasicMaterial color="#060b16" />
      </mesh>
      <mesh position={[-37, 19, 3]}>
        <boxGeometry args={[18, 38, 18]} />
        <meshBasicMaterial color="#060b16" />
      </mesh>
    </group>
  );
}

export default function ArcadeDistrict({
  playerPosRef,
  onInteractionTrigger,
}: {
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onInteractionTrigger: (target: InteractionTarget | null) => void;
}) {
  const lastCheckTime = useRef(0);

  // Shared finished materials for perimeter buildings
  const { facadeMat, trimMat } = useMemo(() => {
    const tex = createCyberFacadeTexture();
    const facade = new THREE.MeshStandardMaterial({
      color: "#0f172a",
      map: tex,
      roughness: 0.5,
      metalness: 0.5,
      emissiveMap: tex,
      emissive: new THREE.Color("#38bdf8"),
      emissiveIntensity: 0.25,
    });
    const trim = new THREE.MeshStandardMaterial({
      color: "#030712",
      roughness: 0.7,
      metalness: 0.6,
    });
    return { facadeMat: facade, trimMat: trim };
  }, []);

  // Continuous invisible perimeter collision walls around the 80m plaza (skipping south gate at z = -155)
  const perimeterWalls = useMemo(() => {
    const walls: { x: number; z: number; angle: number; width: number }[] = [];
    const count = 24;
    const radius = 41.5;
    for (let i = 0; i < count; i++) {
      const theta = (i / count) * Math.PI * 2;
      const wx = ARCADE_CENTER[0] + Math.cos(theta) * radius;
      const wz = ARCADE_CENTER[2] + Math.sin(theta) * radius;

      // Skip the gate entrance at the south (facing towards the incoming road at z >= -160 and |x - (-15)| <= 10)
      if (wz > -162 && Math.abs(wx - ARCADE_CENTER[0]) < 10) {
        continue;
      }

      const segWidth = (2 * Math.PI * radius) / count + 0.8;
      walls.push({ x: wx, z: wz, angle: theta + Math.PI / 2, width: segWidth });
    }
    return walls;
  }, []);

  // Proximity check for cabinets and pods (runs in useFrame throttled)
  useFrame((state) => {
    const now = state.clock.getElapsedTime();
    if (now - lastCheckTime.current < 0.15) return;
    lastCheckTime.current = now;

    const pPos = playerPosRef?.current;
    if (!pPos) return;

    // Check cabinets first (proximity 3.2m)
    for (const cab of ARCADE_CABINETS) {
      const dist = Math.hypot(pPos.x - cab.position[0], pPos.z - cab.position[2]);
      if (dist < 3.2) {
        onInteractionTrigger({
          id: cab.id,
          name: cab.name,
          type: "cabinet",
          cameraPos: cab.cameraPos,
          lookAt: cab.lookAt,
        });
        return;
      }
    }

    // Check project pods (proximity 3.2m)
    for (const pod of PROJECT_PODS) {
      const dist = Math.hypot(pPos.x - pod.position[0], pPos.z - pod.position[2]);
      if (dist < 3.2) {
        onInteractionTrigger({
          id: pod.id,
          name: pod.name,
          type: "pod",
          cameraPos: pod.cameraPos,
          lookAt: pod.lookAt,
        });
        return;
      }
    }

    // If none nearby, clear interaction prompt
    onInteractionTrigger(null);
  });

  return (
    <group>
      {/* =========================================================================
          80M GLOSSY SCI-FI PLAZA GROUND & CONCENTRIC NEON LANES
         ========================================================================= */}
      {/* Ground Physics Collider (Width 86m, depth 86m - overlaps road by > 10m) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[ARCADE_CENTER[0], -0.5, ARCADE_CENTER[2]]}>
          <boxGeometry args={[86, 1, 86]} />
          <meshStandardMaterial color="#050811" roughness={0.3} metalness={0.7} />
        </mesh>
      </RigidBody>

      {/* Invisible Plaza Perimeter Collision Walls (Keeps player safe from void fall) */}
      {perimeterWalls.map((w, idx) => (
        <RigidBody key={`plaza-wall-${idx}`} type="fixed" colliders={false} position={[w.x, 2.5, w.z]} rotation={[0, w.angle, 0]}>
          <CuboidCollider args={[w.width / 2, 3.5, 0.5]} />
        </RigidBody>
      ))}

      {/* Glossy Dark Plaza Surface */}
      <mesh position={[ARCADE_CENTER[0], 0.02, ARCADE_CENTER[2]]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[41, 48]} />
        <meshStandardMaterial color="#0a0f1d" roughness={0.25} metalness={0.65} />
      </mesh>

      {/* Concentric Emissive Neon Rings */}
      <mesh position={[ARCADE_CENTER[0], 0.025, ARCADE_CENTER[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[11.8, 12.2, 48]} />
        <meshBasicMaterial color="#00f0ff" toneMapped={false} />
      </mesh>
      <mesh position={[ARCADE_CENTER[0], 0.025, ARCADE_CENTER[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[23.8, 24.2, 48]} />
        <meshBasicMaterial color="#f000ff" toneMapped={false} />
      </mesh>
      <mesh position={[ARCADE_CENTER[0], 0.025, ARCADE_CENTER[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[35.8, 36.2, 48]} />
        <meshBasicMaterial color="#00f0ff" toneMapped={false} />
      </mesh>

      {/* Central Holo-Tower */}
      <CentralHoloTower />

      {/* =========================================================================
          3 ARCADE CABINETS (Solid props with Rapier colliders & interactive previews)
         ========================================================================= */}
      {ARCADE_CABINETS.map((cab) => (
        <ArcadeCabinetMesh key={cab.id} cab={cab} />
      ))}

      {/* =========================================================================
          3 PROJECT POD PADS (Solid props with Rapier colliders & floating holograms)
         ========================================================================= */}
      {PROJECT_PODS.map((pod) => (
        <ProjectPodMesh key={pod.id} pod={pod} />
      ))}

      {/* =========================================================================
          PERIMETER CYBER BUILDINGS (Finished Facades, Max height <= 42m, 0 white voids)
         ========================================================================= */}
      <CyberBuilding position={[-44, 0, -208]} size={[20, 42, 20]} neonColor="#00f0ff" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[-15, 0, -225]} size={[26, 42, 22]} neonColor="#f000ff" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[14, 0, -208]} size={[20, 40, 20]} neonColor="#00f0ff" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[24, 0, -182]} size={[18, 36, 18]} neonColor="#f000ff" facadeMat={facadeMat} trimMat={trimMat} />
      <CyberBuilding position={[-52, 0, -182]} size={[18, 38, 18]} neonColor="#00f0ff" facadeMat={facadeMat} trimMat={trimMat} />
    </group>
  );
}
