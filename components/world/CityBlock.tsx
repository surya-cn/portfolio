"use client";

import { useMemo } from "react";
import { RigidBody, CuboidCollider, CylinderCollider } from "@react-three/rapier";
import * as THREE from "three";

// Dimensions of the city block
export const BILLBOARD_POSITION: [number, number, number] = [0, 0, -9];

export interface BuildingDef {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
  accentColor: string;
}

// Local buildings framing the avenue and the cross-street intersections
export const BUILDINGS: BuildingDef[] = [
  // --- WEST AVENUE BUILDINGS ---
  { x: -16, z: -14, w: 10, d: 10, h: 22, color: "#27272a", accentColor: "#10b981" },
  { x: -15, z: -7, w: 8, d: 5, h: 18, color: "#1f2937", accentColor: "#3b82f6" },
  { x: -16, z: 0, w: 10, d: 10, h: 20, color: "#262626", accentColor: "#06b6d4" },
  { x: -15, z: 7, w: 8, d: 5, h: 18, color: "#1e293b", accentColor: "#f59e0b" },
  { x: -16, z: 14, w: 10, d: 10, h: 26, color: "#27272a", accentColor: "#8b5cf6" },

  // --- EAST AVENUE BUILDINGS ---
  { x: 16, z: -14, w: 10, d: 10, h: 24, color: "#27272a", accentColor: "#f59e0b" },
  { x: 15, z: -7, w: 8, d: 5, h: 18, color: "#1f2937", accentColor: "#ec4899" },
  { x: 16, z: 0, w: 10, d: 10, h: 20, color: "#262626", accentColor: "#ef4444" },
  { x: 15, z: 7, w: 8, d: 5, h: 18, color: "#1e293b", accentColor: "#10b981" },
  { x: 16, z: 14, w: 10, d: 10, h: 22, color: "#27272a", accentColor: "#10b981" },

  // --- CORNER BUILDINGS FRAMING NORTH & SOUTH CROSS-STREETS ---
  { x: -17, z: -22, w: 12, d: 8, h: 26, color: "#18181b", accentColor: "#10b981" },
  { x: 17, z: -22, w: 12, d: 8, h: 28, color: "#18181b", accentColor: "#8b5cf6" },
  { x: -17, z: 22, w: 12, d: 8, h: 24, color: "#18181b", accentColor: "#06b6d4" },
  { x: 17, z: 22, w: 12, d: 8, h: 26, color: "#18181b", accentColor: "#f59e0b" },

  // --- BUILDINGS ACROSS NORTH CROSS-STREET ---
  { x: -22, z: -34, w: 16, d: 10, h: 32, color: "#1f2937", accentColor: "#06b6d4" },
  { x: 0, z: -40, w: 22, d: 12, h: 42, color: "#18181b", accentColor: "#10b981" },
  { x: 22, z: -34, w: 16, d: 10, h: 34, color: "#1e293b", accentColor: "#8b5cf6" },

  // --- BUILDINGS ACROSS SOUTH CROSS-STREET ---
  { x: -22, z: 34, w: 16, d: 10, h: 28, color: "#262626", accentColor: "#f59e0b" },
  { x: 0, z: 40, w: 22, d: 12, h: 38, color: "#1f2937", accentColor: "#06b6d4" },
  { x: 22, z: 34, w: 16, d: 10, h: 30, color: "#18181b", accentColor: "#10b981" },
];

// Distant skyline backdrop: varied silhouettes surrounding the block at 40-75m distance
const DISTANT_SKYLINE: BuildingDef[] = [
  { x: -36, z: -55, w: 16, d: 16, h: 52, color: "#0f172a", accentColor: "#06b6d4" },
  { x: -16, z: -62, w: 20, d: 18, h: 64, color: "#111827", accentColor: "#10b981" },
  { x: 14, z: -58, w: 18, d: 16, h: 58, color: "#0f172a", accentColor: "#8b5cf6" },
  { x: 38, z: -52, w: 16, d: 16, h: 48, color: "#111827", accentColor: "#f59e0b" },
  { x: -34, z: 54, w: 18, d: 16, h: 50, color: "#0f172a", accentColor: "#f59e0b" },
  { x: -12, z: 62, w: 20, d: 18, h: 60, color: "#111827", accentColor: "#06b6d4" },
  { x: 16, z: 58, w: 18, d: 16, h: 54, color: "#0f172a", accentColor: "#10b981" },
  { x: 36, z: 52, w: 16, d: 16, h: 46, color: "#111827", accentColor: "#8b5cf6" },
  { x: -38, z: -24, w: 16, d: 20, h: 48, color: "#0f172a", accentColor: "#8b5cf6" },
  { x: -44, z: 0, w: 18, d: 24, h: 62, color: "#111827", accentColor: "#10b981" },
  { x: -38, z: 24, w: 16, d: 20, h: 46, color: "#0f172a", accentColor: "#06b6d4" },
  { x: 38, z: -24, w: 16, d: 20, h: 50, color: "#0f172a", accentColor: "#06b6d4" },
  { x: 44, z: 0, w: 18, d: 24, h: 65, color: "#111827", accentColor: "#f59e0b" },
  { x: 38, z: 24, w: 16, d: 20, h: 44, color: "#0f172a", accentColor: "#10b981" },
];

function Building({ def, dayFactor }: { def: BuildingDef; dayFactor: number }) {
  const windowTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#334155";
      ctx.fillRect(0, 0, 128, 256);

      for (let y = 10; y < 240; y += 26) {
        for (let x = 10; x < 120; x += 24) {
          ctx.fillStyle = Math.random() > 0.3 ? "#fef08a" : def.accentColor;
          ctx.fillRect(x, y, 16, 17);
        }
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(Math.max(1, Math.round(def.w / 4)), Math.max(1, Math.round(def.h / 8)));
    return texture;
  }, [def]);

  const buildingColor = useMemo(() => {
    const cNight = new THREE.Color(def.color);
    const cDay = new THREE.Color("#475569");
    return cNight.lerp(cDay, dayFactor).getStyle();
  }, [def.color, dayFactor]);

  return (
    <RigidBody type="fixed" colliders="cuboid" position={[def.x, def.h / 2, def.z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[def.w, def.h, def.d]} />
        <meshStandardMaterial
          color={buildingColor}
          map={windowTexture}
          roughness={0.5}
          metalness={0.25}
          emissiveMap={windowTexture}
          emissive={def.accentColor}
          emissiveIntensity={(1 - dayFactor) * 0.45}
        />
      </mesh>
      {/* Roof rim */}
      <mesh position={[0, def.h / 2 + 0.15, 0]}>
        <boxGeometry args={[def.w + 0.4, 0.3, def.d + 0.4]} />
        <meshStandardMaterial color="#1e293b" roughness={0.8} />
      </mesh>
    </RigidBody>
  );
}

function DistantTower({ def, dayFactor }: { def: BuildingDef; dayFactor: number }) {
  const towerColor = useMemo(() => {
    const cNight = new THREE.Color("#090d16");
    const cDay = new THREE.Color("#2d3748");
    return cNight.lerp(cDay, dayFactor).getStyle();
  }, [dayFactor]);

  return (
    <group position={[def.x, def.h / 2, def.z]}>
      <mesh>
        <boxGeometry args={[def.w, def.h, def.d]} />
        <meshStandardMaterial color={towerColor} roughness={0.7} metalness={0.2} />
      </mesh>
      {/* Rooftop spire */}
      <mesh position={[0, def.h / 2 + 3, 0]}>
        <cylinderGeometry args={[0.1, 0.2, 6, 6]} />
        <meshBasicMaterial color={dayFactor < 0.5 ? "#f59e0b" : "#4a5568"} />
      </mesh>
    </group>
  );
}

// 1. Concrete Jersey Barrier with Rapier cuboid collider
function JerseyBarrier({
  position,
  rotationY = 0,
  dayFactor,
}: {
  position: [number, number, number];
  rotationY?: number;
  dayFactor: number;
}) {
  const concreteColor = useMemo(() => {
    const cNight = new THREE.Color("#334155");
    const cDay = new THREE.Color("#64748b");
    return cNight.lerp(cDay, dayFactor).getStyle();
  }, [dayFactor]);

  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[1.1, 0.45, 0.3]} position={[0, 0.45, 0]} />
      {/* Base */}
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.44, 0.6]} />
        <meshStandardMaterial color={concreteColor} roughness={0.9} />
      </mesh>
      {/* Tapered top */}
      <mesh position={[0, 0.58, 0]} castShadow>
        <boxGeometry args={[2.2, 0.32, 0.3]} />
        <meshStandardMaterial color={concreteColor} roughness={0.9} />
      </mesh>
      {/* Hazard Plate */}
      <mesh position={[0, 0.42, 0.31]}>
        <planeGeometry args={[1.8, 0.22]} />
        <meshStandardMaterial
          color="#eab308"
          roughness={0.6}
          emissive="#ca8a04"
          emissiveIntensity={0.1 + (1 - dayFactor) * 0.35}
        />
      </mesh>
    </RigidBody>
  );
}

// 2. Metal Construction Barricade with Rapier cuboid collider
function ConstructionFence({
  position,
  rotationY = 0,
  dayFactor,
}: {
  position: [number, number, number];
  rotationY?: number;
  dayFactor: number;
}) {
  const beaconGlow = Math.max(0.2, (1 - dayFactor) * 1.5);

  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[1.15, 0.9, 0.2]} position={[0, 0.9, 0]} />
      {/* Feet */}
      <mesh position={[-1.1, 0.04, 0]}>
        <boxGeometry args={[0.12, 0.08, 0.7]} />
        <meshStandardMaterial color="#3f3f46" metalness={0.8} />
      </mesh>
      <mesh position={[1.1, 0.04, 0]}>
        <boxGeometry args={[0.12, 0.08, 0.7]} />
        <meshStandardMaterial color="#3f3f46" metalness={0.8} />
      </mesh>
      {/* Posts */}
      <mesh position={[-1.1, 0.85, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.6, 8]} />
        <meshStandardMaterial color="#52525b" metalness={0.8} />
      </mesh>
      <mesh position={[1.1, 0.85, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.6, 8]} />
        <meshStandardMaterial color="#52525b" metalness={0.8} />
      </mesh>
      {/* Rails */}
      <mesh position={[0, 1.6, 0]}>
        <boxGeometry args={[2.3, 0.06, 0.05]} />
        <meshStandardMaterial color="#52525b" metalness={0.8} />
      </mesh>
      <mesh position={[0, 0.2, 0]}>
        <boxGeometry args={[2.3, 0.06, 0.05]} />
        <meshStandardMaterial color="#52525b" metalness={0.8} />
      </mesh>
      {/* Caution panel */}
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[2.2, 0.9, 0.04]} />
        <meshStandardMaterial
          color="#ea580c"
          roughness={0.6}
          emissive="#c2410c"
          emissiveIntensity={0.1 + (1 - dayFactor) * 0.4}
        />
      </mesh>
      {/* Amber Warning Beacon on top */}
      <mesh position={[0.9, 1.8, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.22, 10]} />
        <meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={beaconGlow} />
      </mesh>
    </RigidBody>
  );
}

// 3. Concrete Planter with Rapier cuboid collider
function UrbanPlanter({
  position,
  rotationY = 0,
  dayFactor,
}: {
  position: [number, number, number];
  rotationY?: number;
  dayFactor: number;
}) {
  const boxColor = useMemo(() => {
    const cNight = new THREE.Color("#334155");
    const cDay = new THREE.Color("#475569");
    return cNight.lerp(cDay, dayFactor).getStyle();
  }, [dayFactor]);

  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[0.7, 0.7, 0.7]} position={[0, 0.7, 0]} />
      {/* Planter box */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.7, 1.4]} />
        <meshStandardMaterial color={boxColor} roughness={0.85} />
      </mesh>
      {/* Shrub foliage */}
      <mesh position={[0, 0.85, 0]} castShadow>
        <sphereGeometry args={[0.65, 12, 10]} />
        <meshStandardMaterial color="#166534" roughness={0.9} />
      </mesh>
    </RigidBody>
  );
}

// 4. Street Tree with Rapier CylinderCollider (TRUNK ONLY)
function StreetTree({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      {/* Collider strictly on the trunk */}
      <CylinderCollider args={[1.8, 0.22]} position={[0, 1.8, 0]} />
      {/* Tree Grate */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.8, 1.8]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </mesh>
      {/* Trunk */}
      <mesh position={[0, 1.8, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.2, 3.6, 8]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      {/* Lower Canopy (No collision) */}
      <mesh position={[0, 4.0, 0]} castShadow>
        <coneGeometry args={[1.6, 2.6, 8]} />
        <meshStandardMaterial color="#15803d" roughness={0.85} />
      </mesh>
      {/* Upper Canopy (No collision) */}
      <mesh position={[0, 5.3, 0]} castShadow>
        <coneGeometry args={[1.2, 2.2, 8]} />
        <meshStandardMaterial color="#16a34a" roughness={0.85} />
      </mesh>
    </RigidBody>
  );
}

// 5. Urban Bench with Rapier cuboid collider
function UrbanBench({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[0.9, 0.42, 0.32]} position={[0, 0.42, 0]} />
      {/* Wooden Seat Slats */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.06, 0.55]} />
        <meshStandardMaterial color="#78350f" roughness={0.7} />
      </mesh>
      {/* Backrest */}
      <mesh position={[0, 0.72, -0.24]} rotation={[0.1, 0, 0]} castShadow>
        <boxGeometry args={[1.8, 0.35, 0.05]} />
        <meshStandardMaterial color="#78350f" roughness={0.7} />
      </mesh>
      {/* Steel Frame Legs */}
      <mesh position={[-0.75, 0.22, 0]} castShadow>
        <boxGeometry args={[0.08, 0.44, 0.58]} />
        <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0.75, 0.22, 0]} castShadow>
        <boxGeometry args={[0.08, 0.44, 0.58]} />
        <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.3} />
      </mesh>
    </RigidBody>
  );
}

// 6. Street Trash & Recycling Bin with Rapier cuboid collider
function StreetBin({
  position,
  rotationY = 0,
}: {
  position: [number, number, number];
  rotationY?: number;
}) {
  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[0.28, 0.48, 0.28]} position={[0, 0.48, 0]} />
      {/* Bin Body */}
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.55, 0.9, 0.55]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
      </mesh>
      {/* Top Cap */}
      <mesh position={[0, 0.92, 0]}>
        <boxGeometry args={[0.58, 0.08, 0.58]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} />
      </mesh>
      {/* Green eco trim */}
      <mesh position={[0, 0.5, 0.28]}>
        <planeGeometry args={[0.3, 0.15]} />
        <meshStandardMaterial color="#10b981" emissive="#10b981" emissiveIntensity={0.5} />
      </mesh>
    </RigidBody>
  );
}

// 7. Parked Vehicle with Rapier cuboid collider
function ParkedVehicle({
  position,
  rotationY = 0,
  color = "#2563eb",
  isVan = false,
  dayFactor,
}: {
  position: [number, number, number];
  rotationY?: number;
  color?: string;
  isVan?: boolean;
  dayFactor: number;
}) {
  const lightGlow = Math.max(0.1, (1 - dayFactor) * 1.4);

  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      {/* Collider matching exact vehicle bounds */}
      <CuboidCollider
        args={isVan ? [1.02, 1.15, 2.32] : [1.02, 0.72, 2.12]}
        position={isVan ? [0, 1.15, 0] : [0, 0.72, 0]}
      />
      {/* Lower Chassis */}
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 0.45, isVan ? 4.6 : 4.2]} />
        <meshStandardMaterial color={color} metalness={0.5} roughness={0.3} />
      </mesh>
      {/* Upper Cabin */}
      <mesh position={[0, isVan ? 1.25 : 1.05, isVan ? -0.2 : -0.3]} castShadow>
        <boxGeometry args={[1.8, isVan ? 1.2 : 0.8, isVan ? 3.6 : 2.4]} />
        <meshStandardMaterial color={isVan ? color : "#0f172a"} metalness={0.6} roughness={0.25} />
      </mesh>
      {/* Windshield */}
      <mesh position={[0, isVan ? 1.25 : 1.08, isVan ? 1.62 : 0.8]} rotation={[0.3, 0, 0]}>
        <planeGeometry args={[1.6, 0.7]} />
        <meshStandardMaterial color="#1e293b" roughness={0.1} metalness={0.9} />
      </mesh>
      {/* Wheels */}
      {([-0.95, 0.95] as const).map((wx) =>
        ([-1.3, 1.3] as const).map((wz) => (
          <mesh
            key={`wheel-${wx}-${wz}`}
            position={[wx, 0.32, wz]}
            rotation={[0, 0, Math.PI / 2]}
            castShadow
          >
            <cylinderGeometry args={[0.32, 0.32, 0.28, 16]} />
            <meshStandardMaterial color="#18181b" roughness={0.8} />
          </mesh>
        ))
      )}
      {/* Headlights (glow at night) */}
      <mesh position={[-0.7, 0.5, isVan ? 2.32 : 2.12]}>
        <boxGeometry args={[0.3, 0.15, 0.05]} />
        <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={lightGlow} />
      </mesh>
      <mesh position={[0.7, 0.5, isVan ? 2.32 : 2.12]}>
        <boxGeometry args={[0.3, 0.15, 0.05]} />
        <meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={lightGlow} />
      </mesh>
      {/* Taillights */}
      <mesh position={[-0.7, 0.5, isVan ? -2.32 : -2.12]}>
        <boxGeometry args={[0.3, 0.15, 0.05]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={lightGlow * 0.8} />
      </mesh>
      <mesh position={[0.7, 0.5, isVan ? -2.32 : -2.12]}>
        <boxGeometry args={[0.3, 0.15, 0.05]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={lightGlow * 0.8} />
      </mesh>
    </RigidBody>
  );
}

// 8. Street Lamp with Rapier CylinderCollider on pole
function StreetLamp({
  position,
  rotationY = 0,
  dayFactor,
}: {
  position: [number, number, number];
  rotationY?: number;
  dayFactor: number;
}) {
  const isLampActive = dayFactor < 0.55;
  const lampIntensity = Math.max(0, (0.55 - dayFactor) / 0.55) * 3.0;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Pole with Rapier collider */}
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[2.5, 0.12]} position={[0, 2.5, 0]} />
        <mesh position={[0, 2.5, 0]}>
          <cylinderGeometry args={[0.08, 0.1, 5, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
      </RigidBody>
      {/* Lamp arm */}
      <mesh position={[0.4, 4.9, 0]} rotation={[0, 0, -Math.PI / 6]}>
        <cylinderGeometry args={[0.05, 0.05, 1, 8]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Lamp head */}
      <mesh position={[0.8, 5.1, 0]}>
        <boxGeometry args={[0.5, 0.15, 0.25]} />
        <meshStandardMaterial color="#334155" />
      </mesh>
      {/* Bulb */}
      <mesh position={[0.8, 5.0, 0]}>
        <boxGeometry args={[0.4, 0.05, 0.2]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#fef08a"
          emissiveIntensity={isLampActive ? 1.6 : 0.05}
        />
      </mesh>
      {isLampActive && (
        <pointLight
          position={[0.8, 4.8, 0]}
          color="#fde047"
          intensity={lampIntensity}
          distance={15}
          decay={2}
          castShadow={false}
        />
      )}
    </group>
  );
}

// 9. Interactive Billboard with Rapier colliders & Illuminated neon sign face at night
function BillboardStructure({
  isFocused,
  dayFactor,
}: {
  isFocused?: boolean;
  dayFactor: number;
}) {
  const billboardTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = "#090d16";
      ctx.fillRect(0, 0, 1024, 512);

      // Cyber Grid
      ctx.strokeStyle = "rgba(16, 185, 129, 0.18)";
      ctx.lineWidth = 1;
      for (let x = 0; x <= 1024; x += 32) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 512);
        ctx.stroke();
      }
      for (let y = 0; y <= 512; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(1024, y);
        ctx.stroke();
      }

      // Neon outer frame
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 8;
      ctx.strokeRect(16, 16, 992, 480);
      ctx.strokeStyle = "#06b6d4";
      ctx.lineWidth = 2;
      ctx.strokeRect(28, 28, 968, 456);

      // Header Tag
      ctx.fillStyle = "#10b981";
      ctx.font = "bold 24px monospace";
      ctx.fillText("[ SYSTEM ARCHIVE // QA LEAD DOSSIER ]", 50, 75);
      ctx.fillStyle = "#38bdf8";
      ctx.font = "bold 20px monospace";
      ctx.fillText("STATUS: VERIFIED // BUILD 1.0", 640, 75);

      // Main Name
      ctx.fillStyle = "#ffffff";
      ctx.font = "900 68px monospace";
      ctx.fillText("SURYA CN", 50, 165);

      // Subtitle
      ctx.fillStyle = "#10b981";
      ctx.font = "bold 32px monospace";
      ctx.fillText("CREATIVE QA & DEV LEAD", 50, 215);

      ctx.fillStyle = "#94a3b8";
      ctx.font = "24px monospace";
      ctx.fillText("Anti-Cheat Specialist • Automation • Full-Stack Systems", 50, 260);

      // Divider
      ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(50, 290);
      ctx.lineTo(974, 290);
      ctx.stroke();

      // Action Prompt Box
      ctx.fillStyle = "#064e3b";
      ctx.fillRect(50, 330, 480, 80);
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 4;
      ctx.strokeRect(50, 330, 480, 80);

      ctx.fillStyle = "#a7f3d0";
      ctx.font = "900 28px monospace";
      ctx.fillText("▶ PRESS [E] TO INSPECT", 75, 382);

      // Right Stats
      ctx.fillStyle = "#cbd5e1";
      ctx.font = "20px monospace";
      ctx.fillText("ELECTRONIC ARTS QA: VERIFIED", 570, 350);
      ctx.fillText("LOCATION: METROPOLIS BLOCK A-1", 570, 385);
      ctx.fillText("SECURITY PROTOCOL: NOMINAL", 570, 420);
    }
    const texture = new THREE.CanvasTexture(canvas);
    return texture;
  }, []);

  const emissiveVal = THREE.MathUtils.lerp(1.3, isFocused ? 0.45 : 0.2, dayFactor);
  const spotIntensity = THREE.MathUtils.lerp(4.5, 1.4, dayFactor);
  const ambientWash = THREE.MathUtils.lerp(3.2, 0.4, dayFactor);

  return (
    <RigidBody type="fixed" colliders={false} position={BILLBOARD_POSITION}>
      {/* Pillars colliders */}
      <CylinderCollider args={[3.0, 0.2]} position={[-3, 3, 0]} />
      <CylinderCollider args={[3.0, 0.2]} position={[3, 3, 0]} />
      {/* Board collider */}
      <CuboidCollider args={[4.2, 2.2, 0.25]} position={[0, 6.5, 0]} />

      {/* Two steel support pillars */}
      <mesh position={[-3, 3, 0]}>
        <cylinderGeometry args={[0.18, 0.2, 6, 12]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[3, 3, 0]}>
        <cylinderGeometry args={[0.18, 0.2, 6, 12]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Cross braces */}
      <mesh position={[0, 3, -0.05]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.1, 4.2, 0.1]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      <mesh position={[0, 3, -0.05]} rotation={[0, 0, -Math.PI / 4]}>
        <boxGeometry args={[0.1, 4.2, 0.1]} />
        <meshStandardMaterial color="#475569" />
      </mesh>

      {/* Main Billboard Frame */}
      <mesh position={[0, 6.5, 0]}>
        <boxGeometry args={[8.4, 4.4, 0.35]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} metalness={0.5} />
      </mesh>

      {/* Glowing Neon Sign Screen Face */}
      <mesh position={[0, 6.5, 0.2]}>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial
          map={billboardTexture}
          emissiveMap={billboardTexture}
          emissive="#10b981"
          emissiveIntensity={emissiveVal}
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>

      {/* Top Spotlight shining down on sign */}
      <spotLight
        position={[0, 9.5, 2.8]}
        target-position={[0, 6.5, 0]}
        color="#a7f3d0"
        intensity={spotIntensity}
        angle={Math.PI / 3}
        penumbra={0.5}
        distance={15}
        castShadow={false}
      />

      {/* Soft local ambient wash light in front of the billboard */}
      <pointLight
        position={[0, 6.2, 1.8]}
        color="#10b981"
        intensity={ambientWash}
        distance={14}
        decay={2}
        castShadow={false}
      />
    </RigidBody>
  );
}

export default function CityBlock({
  isBillboardFocused,
  dayFactor = 1.0,
}: {
  isBillboardFocused?: boolean;
  dayFactor?: number;
}) {
  // Continuous interpolated surface colors
  const groundColor = useMemo(() => {
    const cNight = new THREE.Color("#1c1f28");
    const cDay = new THREE.Color("#334155");
    return cNight.lerp(cDay, dayFactor).getStyle();
  }, [dayFactor]);

  const asphaltColor = useMemo(() => {
    const cNight = new THREE.Color("#181920");
    const cDay = new THREE.Color("#383b44");
    return cNight.lerp(cDay, dayFactor).getStyle();
  }, [dayFactor]);

  const sidewalkColor = useMemo(() => {
    const cNight = new THREE.Color("#2a2d34");
    const cDay = new THREE.Color("#5c6778");
    return cNight.lerp(cDay, dayFactor).getStyle();
  }, [dayFactor]);

  const crosswalkColor = useMemo(() => {
    const cNight = new THREE.Color("#8fa0b5");
    const cDay = new THREE.Color("#b0b8c4");
    return cNight.lerp(cDay, dayFactor).getStyle();
  }, [dayFactor]);

  return (
    <group>
      {/* Main Ground Base Collider */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, -0.5, 0]} receiveShadow>
          <boxGeometry args={[110, 1, 110]} />
          <meshStandardMaterial color={groundColor} roughness={0.85} metalness={0.15} />
        </mesh>
      </RigidBody>

      {/* Main Avenue Road Surface */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 52]} />
        <meshStandardMaterial color={asphaltColor} roughness={0.85} metalness={0.05} />
      </mesh>

      {/* North Cross-Street Asphalt */}
      <mesh position={[0, 0.02, -27]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[65, 8]} />
        <meshStandardMaterial color={asphaltColor} roughness={0.85} metalness={0.05} />
      </mesh>

      {/* South Cross-Street Asphalt */}
      <mesh position={[0, 0.02, 27]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[65, 8]} />
        <meshStandardMaterial color={asphaltColor} roughness={0.85} metalness={0.05} />
      </mesh>

      {/* North End Plaza Pavers */}
      <mesh position={[0, 0.03, -21.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 3.5]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.85} />
      </mesh>

      {/* South End Plaza Pavers */}
      <mesh position={[0, 0.03, 21.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 3.5]} />
        <meshStandardMaterial color={sidewalkColor} roughness={0.85} />
      </mesh>

      {/* Dashed yellow road lines */}
      {Array.from({ length: 11 }).map((_, i) => (
        <mesh key={`yellow-line-${i}`} position={[0, 0.03, -20 + i * 4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.25, 2.2]} />
          <meshStandardMaterial
            color="#d97706"
            roughness={0.7}
            emissive="#b45309"
            emissiveIntensity={0.05 + (1 - dayFactor) * 0.4}
          />
        </mesh>
      ))}

      {/* Pedestrian Crosswalk stripes */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={`crosswalk-${i}`} position={[-4.5 + i * 1.3, 0.03, -4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.7, 3]} />
          <meshStandardMaterial color={crosswalkColor} roughness={0.8} />
        </mesh>
      ))}

      {/* North Crosswalk stripes */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={`crosswalk-north-${i}`} position={[-4.5 + i * 1.3, 0.035, -23.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.7, 2.5]} />
          <meshStandardMaterial color={crosswalkColor} roughness={0.8} />
        </mesh>
      ))}

      {/* South Crosswalk stripes */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={`crosswalk-south-${i}`} position={[-4.5 + i * 1.3, 0.035, 23.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.7, 2.5]} />
          <meshStandardMaterial color={crosswalkColor} roughness={0.8} />
        </mesh>
      ))}

      {/* West Sidewalk (with fixed Rapier cuboid collider) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[-10.5, 0.1, 0]} receiveShadow>
          <boxGeometry args={[7, 0.2, 50]} />
          <meshStandardMaterial color={sidewalkColor} roughness={0.85} metalness={0.04} />
        </mesh>
      </RigidBody>

      {/* East Sidewalk (with fixed Rapier cuboid collider) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[10.5, 0.1, 0]} receiveShadow>
          <boxGeometry args={[7, 0.2, 50]} />
          <meshStandardMaterial color={sidewalkColor} roughness={0.85} metalness={0.04} />
        </mesh>
      </RigidBody>

      {/* Buildings framing avenue */}
      {BUILDINGS.map((b, idx) => (
        <Building key={`building-${idx}`} def={b} dayFactor={dayFactor} />
      ))}

      {/* Distant Skyline Backdrop */}
      {DISTANT_SKYLINE.map((d, idx) => (
        <DistantTower key={`skyline-${idx}`} def={d} dayFactor={dayFactor} />
      ))}

      {/* Street Lamps (with fixed pole colliders) */}
      <StreetLamp position={[-7.5, 0.2, -18]} rotationY={Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[-7.5, 0.2, -5]} rotationY={Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[-7.5, 0.2, 8]} rotationY={Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[-7.5, 0.2, 18]} rotationY={Math.PI / 2} dayFactor={dayFactor} />

      <StreetLamp position={[7.5, 0.2, -18]} rotationY={-Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[7.5, 0.2, -5]} rotationY={-Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[7.5, 0.2, 8]} rotationY={-Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[7.5, 0.2, 18]} rotationY={-Math.PI / 2} dayFactor={dayFactor} />

      {/* Interactive Billboard Structure (with fixed pillar & board colliders) */}
      <BillboardStructure isFocused={isBillboardFocused} dayFactor={dayFactor} />

      {/* =========================================================================
          EVERY SOLID PROP WITH INDEPENDENT RAPIER COLLIDERS
          (Benches, parked cars and vans, planters, barriers, trees, bins, lamps)
         ========================================================================= */}
      {/* North End Barriers & Props (Z = -22.4) */}
      <JerseyBarrier position={[-2.5, 0, -22.4]} dayFactor={dayFactor} />
      <ConstructionFence position={[0, 0, -22.4]} dayFactor={dayFactor} />
      <JerseyBarrier position={[2.5, 0, -22.4]} dayFactor={dayFactor} />
      <ParkedVehicle position={[5.2, 0, -22.3]} rotationY={-0.12} color="#0284c7" isVan={true} dayFactor={dayFactor} />
      <UrbanPlanter position={[-5.5, 0, -22.2]} dayFactor={dayFactor} />
      <UrbanPlanter position={[8.2, 0.2, -22.0]} dayFactor={dayFactor} />
      <StreetTree position={[-8.5, 0.2, -20.5]} />
      <StreetTree position={[10.5, 0.2, -20.5]} />
      <UrbanBench position={[-9.2, 0.2, -15]} rotationY={Math.PI / 2} />
      <StreetBin position={[-8.2, 0.2, -13.5]} />

      {/* South End Barriers & Props (Z = 22.4) */}
      <JerseyBarrier position={[-2.5, 0, 22.4]} rotationY={Math.PI} dayFactor={dayFactor} />
      <ConstructionFence position={[0, 0, 22.4]} rotationY={Math.PI} dayFactor={dayFactor} />
      <JerseyBarrier position={[2.5, 0, 22.4]} rotationY={Math.PI} dayFactor={dayFactor} />
      <ParkedVehicle position={[-5.2, 0, 22.3]} rotationY={Math.PI + 0.15} color="#3b82f6" isVan={false} dayFactor={dayFactor} />
      <UrbanPlanter position={[5.5, 0, 22.2]} dayFactor={dayFactor} />
      <UrbanPlanter position={[-8.2, 0.2, 22.0]} dayFactor={dayFactor} />
      <StreetTree position={[-10.5, 0.2, 20.5]} />
      <StreetTree position={[8.5, 0.2, 20.5]} />
      <UrbanBench position={[9.2, 0.2, 15]} rotationY={-Math.PI / 2} />
      <StreetBin position={[8.2, 0.2, 13.5]} />

      {/* Mid-Avenue Sidewalk Props (Benches, Trees, Planters, Bins) */}
      <StreetTree position={[-9.5, 0.2, 2]} />
      <StreetTree position={[9.5, 0.2, -10]} />
      <UrbanBench position={[-9.5, 0.2, -3]} rotationY={Math.PI / 2} />
      <UrbanBench position={[9.5, 0.2, 3]} rotationY={-Math.PI / 2} />
      <UrbanPlanter position={[-9.5, 0.2, 7]} dayFactor={dayFactor} />
      <UrbanPlanter position={[9.5, 0.2, -6]} dayFactor={dayFactor} />
      <StreetBin position={[-9.2, 0.2, -1.8]} />
      <StreetBin position={[9.2, 0.2, 4.2]} />

      {/* Invisible Rapier Perimeter Containment Walls */}
      <RigidBody type="fixed" colliders="cuboid" position={[0, 8, -23]}>
        <mesh>
          <boxGeometry args={[32, 16, 0.6]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" colliders="cuboid" position={[0, 8, 23]}>
        <mesh>
          <boxGeometry args={[32, 16, 0.6]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" colliders="cuboid" position={[-14, 8, 0]}>
        <mesh>
          <boxGeometry args={[0.6, 16, 48]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" colliders="cuboid" position={[14, 8, 0]}>
        <mesh>
          <boxGeometry args={[0.6, 16, 48]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      </RigidBody>
    </group>
  );
}
