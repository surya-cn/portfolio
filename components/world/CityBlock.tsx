"use client";

import { useMemo } from "react";
import { RigidBody } from "@react-three/rapier";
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
  // North corners (leaves central street X in [-8, 8] open into the cross-street)
  { x: -17, z: -22, w: 12, d: 8, h: 26, color: "#18181b", accentColor: "#10b981" },
  { x: 17, z: -22, w: 12, d: 8, h: 28, color: "#18181b", accentColor: "#8b5cf6" },
  // South corners (leaves central street X in [-8, 8] open into the cross-street)
  { x: -17, z: 22, w: 12, d: 8, h: 24, color: "#18181b", accentColor: "#06b6d4" },
  { x: 17, z: 22, w: 12, d: 8, h: 26, color: "#18181b", accentColor: "#f59e0b" },

  // --- BUILDINGS ACROSS NORTH CROSS-STREET (Z = -34 to -42) ---
  { x: -22, z: -34, w: 16, d: 10, h: 32, color: "#1f2937", accentColor: "#06b6d4" },
  { x: 0, z: -40, w: 22, d: 12, h: 42, color: "#18181b", accentColor: "#10b981" }, // Set back across intersection
  { x: 22, z: -34, w: 16, d: 10, h: 34, color: "#1e293b", accentColor: "#8b5cf6" },

  // --- BUILDINGS ACROSS SOUTH CROSS-STREET (Z = 34 to 42) ---
  { x: -22, z: 34, w: 16, d: 10, h: 28, color: "#262626", accentColor: "#f59e0b" },
  { x: 0, z: 40, w: 22, d: 12, h: 38, color: "#1f2937", accentColor: "#06b6d4" }, // Set back across intersection
  { x: 22, z: 34, w: 16, d: 10, h: 30, color: "#18181b", accentColor: "#10b981" },
];

// Distant skyline backdrop: varied silhouettes surrounding the block at 40-75m distance
const DISTANT_SKYLINE: BuildingDef[] = [
  // North Skyline
  { x: -36, z: -55, w: 16, d: 16, h: 52, color: "#0f172a", accentColor: "#06b6d4" },
  { x: -16, z: -62, w: 20, d: 18, h: 64, color: "#111827", accentColor: "#10b981" },
  { x: 14, z: -58, w: 18, d: 16, h: 58, color: "#0f172a", accentColor: "#8b5cf6" },
  { x: 38, z: -52, w: 16, d: 16, h: 48, color: "#111827", accentColor: "#f59e0b" },

  // South Skyline
  { x: -34, z: 54, w: 18, d: 16, h: 50, color: "#0f172a", accentColor: "#f59e0b" },
  { x: -12, z: 62, w: 20, d: 18, h: 60, color: "#111827", accentColor: "#06b6d4" },
  { x: 16, z: 58, w: 18, d: 16, h: 54, color: "#0f172a", accentColor: "#10b981" },
  { x: 36, z: 52, w: 16, d: 16, h: 46, color: "#111827", accentColor: "#8b5cf6" },

  // West Skyline
  { x: -38, z: -24, w: 16, d: 20, h: 48, color: "#0f172a", accentColor: "#8b5cf6" },
  { x: -44, z: 0, w: 18, d: 24, h: 62, color: "#111827", accentColor: "#10b981" },
  { x: -38, z: 24, w: 16, d: 20, h: 46, color: "#0f172a", accentColor: "#06b6d4" },

  // East Skyline
  { x: 38, z: -24, w: 16, d: 20, h: 50, color: "#0f172a", accentColor: "#06b6d4" },
  { x: 44, z: 0, w: 18, d: 24, h: 65, color: "#111827", accentColor: "#f59e0b" },
  { x: 38, z: 24, w: 16, d: 20, h: 44, color: "#0f172a", accentColor: "#10b981" },
];

function Building({ def, isNight = false }: { def: BuildingDef; isNight?: boolean }) {
  // Generates window grid textures adapted for day and night
  const windowTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = isNight ? def.color : "#334155";
      ctx.fillRect(0, 0, 128, 256);

      for (let y = 10; y < 240; y += 26) {
        for (let x = 10; x < 120; x += 24) {
          if (isNight) {
            // Night: glowing windows
            if (Math.random() > 0.3) {
              ctx.fillStyle = Math.random() > 0.35 ? "#fef08a" : def.accentColor;
            } else {
              ctx.fillStyle = "#1e293b";
            }
          } else {
            // Day: clean reflective glass windows
            ctx.fillStyle = Math.random() > 0.2 ? "#94a3b8" : "#64748b";
          }
          ctx.fillRect(x, y, 16, 17);
        }
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(Math.max(1, Math.round(def.w / 4)), Math.max(1, Math.round(def.h / 8)));
    return texture;
  }, [def, isNight]);

  return (
    <RigidBody type="fixed" colliders="cuboid" position={[def.x, def.h / 2, def.z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[def.w, def.h, def.d]} />
        <meshStandardMaterial
          color={isNight ? def.color : "#475569"}
          map={windowTexture}
          roughness={isNight ? 0.6 : 0.45}
          metalness={isNight ? 0.4 : 0.2}
        />
      </mesh>
      {/* Roof rim */}
      <mesh position={[0, def.h / 2 + 0.15, 0]}>
        <boxGeometry args={[def.w + 0.4, 0.3, def.d + 0.4]} />
        <meshStandardMaterial color={isNight ? "#09090b" : "#1e293b"} roughness={0.8} />
      </mesh>
    </RigidBody>
  );
}

// Distant skyline silhouette mesh (no physics colliders needed)
function DistantTower({ def, isNight = false }: { def: BuildingDef; isNight?: boolean }) {
  return (
    <group position={[def.x, def.h / 2, def.z]}>
      <mesh>
        <boxGeometry args={[def.w, def.h, def.d]} />
        <meshStandardMaterial
          color={isNight ? "#090d16" : "#2d3748"}
          roughness={0.7}
          metalness={0.2}
        />
      </mesh>
      {/* Rooftop spire / antenna */}
      <mesh position={[0, def.h / 2 + 3, 0]}>
        <cylinderGeometry args={[0.1, 0.2, 6, 6]} />
        <meshBasicMaterial color={isNight ? "#f59e0b" : "#4a5568"} />
      </mesh>
    </group>
  );
}

// Realistic Concrete Jersey Barrier with reflector plate
function JerseyBarrier({
  position,
  rotationY = 0,
  isNight = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  isNight?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Base */}
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.44, 0.6]} />
        <meshStandardMaterial color={isNight ? "#27272a" : "#64748b"} roughness={0.9} />
      </mesh>
      {/* Tapered top */}
      <mesh position={[0, 0.58, 0]} castShadow>
        <boxGeometry args={[2.2, 0.32, 0.3]} />
        <meshStandardMaterial color={isNight ? "#27272a" : "#64748b"} roughness={0.9} />
      </mesh>
      {/* Yellow / Black Hazard Stripe Plate */}
      <mesh position={[0, 0.42, 0.31]}>
        <planeGeometry args={[1.8, 0.22]} />
        <meshStandardMaterial
          color="#eab308"
          roughness={0.6}
          emissive="#ca8a04"
          emissiveIntensity={isNight ? 0.3 : 0.05}
        />
      </mesh>
    </group>
  );
}

// Metal Construction Barricade with Warning Sign & Flashing Beacon
function ConstructionFence({
  position,
  rotationY = 0,
  isNight = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  isNight?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Feet */}
      <mesh position={[-1.1, 0.04, 0]}>
        <boxGeometry args={[0.12, 0.08, 0.7]} />
        <meshStandardMaterial color="#3f3f46" metalness={0.8} />
      </mesh>
      <mesh position={[1.1, 0.04, 0]}>
        <boxGeometry args={[0.12, 0.08, 0.7]} />
        <meshStandardMaterial color="#3f3f46" metalness={0.8} />
      </mesh>
      {/* Upright posts */}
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
      {/* Striped caution barricade panel */}
      <mesh position={[0, 0.9, 0]}>
        <boxGeometry args={[2.2, 0.9, 0.04]} />
        <meshStandardMaterial
          color="#ea580c"
          roughness={0.6}
          emissive="#c2410c"
          emissiveIntensity={isNight ? 0.35 : 0.08}
        />
      </mesh>
      {/* Amber Warning Beacon on top */}
      <mesh position={[0.9, 1.8, 0]}>
        <cylinderGeometry args={[0.08, 0.08, 0.22, 10]} />
        <meshStandardMaterial
          color="#f59e0b"
          emissive="#f59e0b"
          emissiveIntensity={isNight ? 1.4 : 0.45}
        />
      </mesh>
    </group>
  );
}

// Modern Concrete Planter Box with Green Shrub
function UrbanPlanter({
  position,
  rotationY = 0,
  isNight = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  isNight?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Planter box */}
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.7, 1.4]} />
        <meshStandardMaterial color={isNight ? "#27272a" : "#475569"} roughness={0.85} />
      </mesh>
      {/* Shrub foliage */}
      <mesh position={[0, 0.85, 0]} castShadow>
        <sphereGeometry args={[0.65, 12, 10]} />
        <meshStandardMaterial color={isNight ? "#14532d" : "#166534"} roughness={0.9} />
      </mesh>
    </group>
  );
}

// Architectural Street Tree with Tree Grate
function StreetTree({
  position,
  isNight = false,
}: {
  position: [number, number, number];
  isNight?: boolean;
}) {
  return (
    <group position={position}>
      {/* Tree Grate */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.8, 1.8]} />
        <meshStandardMaterial color={isNight ? "#18181b" : "#334155"} roughness={0.8} />
      </mesh>
      {/* Trunk */}
      <mesh position={[0, 1.8, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.2, 3.6, 8]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      {/* Lower Canopy */}
      <mesh position={[0, 4.0, 0]} castShadow>
        <coneGeometry args={[1.6, 2.6, 8]} />
        <meshStandardMaterial color={isNight ? "#14532d" : "#15803d"} roughness={0.85} />
      </mesh>
      {/* Upper Canopy */}
      <mesh position={[0, 5.3, 0]} castShadow>
        <coneGeometry args={[1.2, 2.2, 8]} />
        <meshStandardMaterial color={isNight ? "#15803d" : "#16a34a"} roughness={0.85} />
      </mesh>
    </group>
  );
}

// Stylized Parked Vehicle (Delivery Van or City Sedan)
function ParkedVehicle({
  position,
  rotationY = 0,
  color = "#2563eb",
  isVan = false,
  isNight = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  color?: string;
  isVan?: boolean;
  isNight?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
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
      {/* Headlights */}
      <mesh position={[-0.7, 0.5, isVan ? 2.32 : 2.12]}>
        <boxGeometry args={[0.3, 0.15, 0.05]} />
        <meshStandardMaterial
          color={isNight ? "#fef08a" : "#cbd5e1"}
          emissive={isNight ? "#fef08a" : "#000000"}
          emissiveIntensity={isNight ? 0.8 : 0}
        />
      </mesh>
      <mesh position={[0.7, 0.5, isVan ? 2.32 : 2.12]}>
        <boxGeometry args={[0.3, 0.15, 0.05]} />
        <meshStandardMaterial
          color={isNight ? "#fef08a" : "#cbd5e1"}
          emissive={isNight ? "#fef08a" : "#000000"}
          emissiveIntensity={isNight ? 0.8 : 0}
        />
      </mesh>
      {/* Taillights */}
      <mesh position={[-0.7, 0.5, isVan ? -2.32 : -2.12]}>
        <boxGeometry args={[0.3, 0.15, 0.05]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={isNight ? 0.7 : 0.1} />
      </mesh>
      <mesh position={[0.7, 0.5, isVan ? -2.32 : -2.12]}>
        <boxGeometry args={[0.3, 0.15, 0.05]} />
        <meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={isNight ? 0.7 : 0.1} />
      </mesh>
    </group>
  );
}

function StreetLamp({
  position,
  rotationY = 0,
  isNight = false,
}: {
  position: [number, number, number];
  rotationY?: number;
  isNight?: boolean;
}) {
  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Pole */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, 2.5, 0]}>
          <cylinderGeometry args={[0.08, 0.1, 5, 8]} />
          <meshStandardMaterial
            color={isNight ? "#27272a" : "#475569"}
            metalness={0.8}
            roughness={0.3}
          />
        </mesh>
      </RigidBody>
      {/* Lamp arm */}
      <mesh position={[0.4, 4.9, 0]} rotation={[0, 0, -Math.PI / 6]}>
        <cylinderGeometry args={[0.05, 0.05, 1, 8]} />
        <meshStandardMaterial color={isNight ? "#27272a" : "#475569"} metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Lamp head */}
      <mesh position={[0.8, 5.1, 0]}>
        <boxGeometry args={[0.5, 0.15, 0.25]} />
        <meshStandardMaterial color={isNight ? "#18181b" : "#334155"} />
      </mesh>
      {/* Glowing bulb (on at night) */}
      <mesh position={[0.8, 5.0, 0]}>
        <boxGeometry args={[0.4, 0.05, 0.2]} />
        <meshBasicMaterial color={isNight ? "#fef08a" : "#64748b"} />
      </mesh>
      {isNight && (
        <pointLight
          position={[0.8, 4.8, 0]}
          color="#fde047"
          intensity={2.2}
          distance={14}
          decay={2}
          castShadow={false}
        />
      )}
    </group>
  );
}

// The Interactive Billboard near spawn
function BillboardStructure({ isFocused, isNight = false }: { isFocused?: boolean; isNight?: boolean }) {
  return (
    <group position={BILLBOARD_POSITION}>
      {/* Two steel support pillars */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[-3, 3, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 6, 12]} />
          <meshStandardMaterial color={isNight ? "#3f3f46" : "#64748b"} metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[3, 3, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 6, 12]} />
          <meshStandardMaterial color={isNight ? "#3f3f46" : "#64748b"} metalness={0.8} roughness={0.3} />
        </mesh>
      </RigidBody>

      {/* Cross braces */}
      <mesh position={[0, 3, -0.05]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.1, 4.2, 0.1]} />
        <meshStandardMaterial color={isNight ? "#27272a" : "#475569"} />
      </mesh>
      <mesh position={[0, 3, -0.05]} rotation={[0, 0, -Math.PI / 4]}>
        <boxGeometry args={[0.1, 4.2, 0.1]} />
        <meshStandardMaterial color={isNight ? "#27272a" : "#475569"} />
      </mesh>

      {/* Main Billboard Board (Physics collider) */}
      <RigidBody type="fixed" colliders="cuboid">
        {/* Frame */}
        <mesh position={[0, 6.5, 0]}>
          <boxGeometry args={[8.4, 4.4, 0.35]} />
          <meshStandardMaterial color={isNight ? "#09090b" : "#1e293b"} roughness={0.7} metalness={0.5} />
        </mesh>
      </RigidBody>

      {/* Glowing Screen Face */}
      <mesh position={[0, 6.5, 0.2]}>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial
          color={isNight ? "#064e3b" : "#ecfdf5"}
          emissive={isNight ? "#10b981" : "#059669"}
          emissiveIntensity={isNight ? (isFocused ? 0.9 : 0.45) : (isFocused ? 0.35 : 0.12)}
          roughness={0.2}
          metalness={0.2}
        />
      </mesh>

      {/* Billboard Spotlight */}
      <spotLight
        position={[0, 9.5, 2.5]}
        target-position={[0, 6.5, 0]}
        color={isNight ? "#a7f3d0" : "#ffffff"}
        intensity={isNight ? 3.5 : 1.5}
        angle={Math.PI / 3}
        penumbra={0.5}
        distance={15}
        castShadow={false}
      />
    </group>
  );
}

export default function CityBlock({
  isBillboardFocused,
  isNight = false,
}: {
  isBillboardFocused?: boolean;
  isNight?: boolean;
}) {
  return (
    <group>
      {/* Main Ground Base */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, -0.5, 0]} receiveShadow>
          <boxGeometry args={[110, 1, 110]} />
          <meshStandardMaterial
            color={isNight ? "#18181b" : "#334155"}
            roughness={0.85}
            metalness={0.15}
          />
        </mesh>
      </RigidBody>

      {/* Main Central Avenue Road Asphalt Surface */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 52]} />
        <meshStandardMaterial
          color={isNight ? "#121216" : "#363940"}
          roughness={isNight ? 0.9 : 0.85}
          metalness={isNight ? 0.1 : 0.05}
        />
      </mesh>

      {/* North Cross-Street Road Asphalt (Spans East-West across intersection) */}
      <mesh position={[0, 0.02, -27]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[65, 8]} />
        <meshStandardMaterial
          color={isNight ? "#121216" : "#363940"}
          roughness={isNight ? 0.9 : 0.85}
          metalness={isNight ? 0.1 : 0.05}
        />
      </mesh>

      {/* South Cross-Street Road Asphalt (Spans East-West across intersection) */}
      <mesh position={[0, 0.02, 27]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[65, 8]} />
        <meshStandardMaterial
          color={isNight ? "#121216" : "#363940"}
          roughness={isNight ? 0.9 : 0.85}
          metalness={isNight ? 0.1 : 0.05}
        />
      </mesh>

      {/* North End Pedestrian Plaza Pavers (Transition between avenue & cross-street) */}
      <mesh position={[0, 0.03, -21.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 3.5]} />
        <meshStandardMaterial
          color={isNight ? "#1f2937" : "#475569"}
          roughness={0.85}
        />
      </mesh>

      {/* South End Pedestrian Plaza Pavers (Transition between avenue & cross-street) */}
      <mesh position={[0, 0.03, 21.5]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 3.5]} />
        <meshStandardMaterial
          color={isNight ? "#1f2937" : "#475569"}
          roughness={0.85}
        />
      </mesh>

      {/* Road Center Line (Dashed yellow line) */}
      {Array.from({ length: 11 }).map((_, i) => (
        <mesh key={`yellow-line-${i}`} position={[0, 0.03, -20 + i * 4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.25, 2.2]} />
          <meshStandardMaterial
            color="#d97706"
            roughness={0.7}
            emissive="#b45309"
            emissiveIntensity={isNight ? 0.4 : 0.02}
          />
        </mesh>
      ))}

      {/* Pedestrian Crosswalk near spawn / billboard (Weathered concrete paint, not blown out) */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={`crosswalk-${i}`} position={[-4.5 + i * 1.3, 0.03, -4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.7, 3]} />
          <meshStandardMaterial
            color={isNight ? "#cbd5e1" : "#94a3b8"}
            roughness={0.8}
          />
        </mesh>
      ))}

      {/* North Crosswalk across avenue entrance */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={`crosswalk-north-${i}`} position={[-4.5 + i * 1.3, 0.035, -23.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.7, 2.5]} />
          <meshStandardMaterial
            color={isNight ? "#cbd5e1" : "#94a3b8"}
            roughness={0.8}
          />
        </mesh>
      ))}

      {/* South Crosswalk across avenue entrance */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={`crosswalk-south-${i}`} position={[-4.5 + i * 1.3, 0.035, 23.5]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.7, 2.5]} />
          <meshStandardMaterial
            color={isNight ? "#cbd5e1" : "#94a3b8"}
            roughness={0.8}
          />
        </mesh>
      ))}

      {/* Sidewalks (West and East) with Curbs - Natural concrete texture, non-blown-out */}
      {/* West Sidewalk */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[-10.5, 0.1, 0]} receiveShadow>
          <boxGeometry args={[7, 0.2, 50]} />
          <meshStandardMaterial
            color={isNight ? "#27272a" : "#566171"}
            roughness={isNight ? 0.7 : 0.85}
            metalness={isNight ? 0.1 : 0.04}
          />
        </mesh>
      </RigidBody>

      {/* East Sidewalk */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[10.5, 0.1, 0]} receiveShadow>
          <boxGeometry args={[7, 0.2, 50]} />
          <meshStandardMaterial
            color={isNight ? "#27272a" : "#566171"}
            roughness={isNight ? 0.7 : 0.85}
            metalness={isNight ? 0.1 : 0.04}
          />
        </mesh>
      </RigidBody>

      {/* Buildings framing the avenue and the cross-street intersection */}
      {BUILDINGS.map((b, idx) => (
        <Building key={`building-${idx}`} def={b} isNight={isNight} />
      ))}

      {/* Distant Skyline Backdrop Silhouettes (lightly fogged horizon in all 360 degrees) */}
      {DISTANT_SKYLINE.map((d, idx) => (
        <DistantTower key={`skyline-${idx}`} def={d} isNight={isNight} />
      ))}

      {/* Street Lamps (On at night, zero extra shadow overhead) */}
      <StreetLamp position={[-7.5, 0.2, -18]} rotationY={Math.PI / 2} isNight={isNight} />
      <StreetLamp position={[-7.5, 0.2, -5]} rotationY={Math.PI / 2} isNight={isNight} />
      <StreetLamp position={[-7.5, 0.2, 8]} rotationY={Math.PI / 2} isNight={isNight} />
      <StreetLamp position={[-7.5, 0.2, 18]} rotationY={Math.PI / 2} isNight={isNight} />

      <StreetLamp position={[7.5, 0.2, -18]} rotationY={-Math.PI / 2} isNight={isNight} />
      <StreetLamp position={[7.5, 0.2, -5]} rotationY={-Math.PI / 2} isNight={isNight} />
      <StreetLamp position={[7.5, 0.2, 8]} rotationY={-Math.PI / 2} isNight={isNight} />
      <StreetLamp position={[7.5, 0.2, 18]} rotationY={-Math.PI / 2} isNight={isNight} />

      {/* Interactive Billboard near spawn */}
      <BillboardStructure isFocused={isBillboardFocused} isNight={isNight} />

      {/* =========================================================================
          NATURAL IN-WORLD BARRIERS IN FRONT OF PERIMETER COLLIDERS
          Provides realistic in-world justification for street closure at Z = ±22.4
          (Jersey barriers, construction fences with flashing beacons, parked vehicles, planters, trees)
         ========================================================================= */}
      {/* North Barriers (Z = -22.4) */}
      <JerseyBarrier position={[-2.5, 0, -22.4]} isNight={isNight} />
      <ConstructionFence position={[0, 0, -22.4]} isNight={isNight} />
      <JerseyBarrier position={[2.5, 0, -22.4]} isNight={isNight} />
      <ParkedVehicle position={[5.2, 0, -22.3]} rotationY={-0.12} color="#0284c7" isVan={true} isNight={isNight} />
      <UrbanPlanter position={[-5.5, 0, -22.2]} isNight={isNight} />
      <UrbanPlanter position={[8.2, 0.2, -22.0]} isNight={isNight} />
      <StreetTree position={[-8.5, 0.2, -20.5]} isNight={isNight} />
      <StreetTree position={[10.5, 0.2, -20.5]} isNight={isNight} />

      {/* South Barriers (Z = 22.4) */}
      <JerseyBarrier position={[-2.5, 0, 22.4]} rotationY={Math.PI} isNight={isNight} />
      <ConstructionFence position={[0, 0, 22.4]} rotationY={Math.PI} isNight={isNight} />
      <JerseyBarrier position={[2.5, 0, 22.4]} rotationY={Math.PI} isNight={isNight} />
      <ParkedVehicle position={[-5.2, 0, 22.3]} rotationY={Math.PI + 0.15} color="#3b82f6" isVan={false} isNight={isNight} />
      <UrbanPlanter position={[5.5, 0, 22.2]} isNight={isNight} />
      <UrbanPlanter position={[-8.2, 0.2, 22.0]} isNight={isNight} />
      <StreetTree position={[-10.5, 0.2, 20.5]} isNight={isNight} />
      <StreetTree position={[8.5, 0.2, 20.5]} isNight={isNight} />

      {/* Mid-Avenue Street Trees on Sidewalks */}
      <StreetTree position={[-9.5, 0.2, 2]} isNight={isNight} />
      <StreetTree position={[9.5, 0.2, -10]} isNight={isNight} />

      {/* =========================================================================
          INVISIBLE RAPIER COLLIDER PERIMETER WALLS
          Encloses the entire playable area (streets and sidewalks: X in [-14, 14], Z in [-23, 23])
          Player can walk freely across the road and sidewalks, but can NEVER walk out
         ========================================================================= */}
      {/* North Perimeter Wall */}
      <RigidBody type="fixed" colliders="cuboid" position={[0, 8, -23]}>
        <mesh>
          <boxGeometry args={[32, 16, 0.6]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      </RigidBody>

      {/* South Perimeter Wall */}
      <RigidBody type="fixed" colliders="cuboid" position={[0, 8, 23]}>
        <mesh>
          <boxGeometry args={[32, 16, 0.6]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      </RigidBody>

      {/* West Perimeter Wall */}
      <RigidBody type="fixed" colliders="cuboid" position={[-14, 8, 0]}>
        <mesh>
          <boxGeometry args={[0.6, 16, 48]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      </RigidBody>

      {/* East Perimeter Wall */}
      <RigidBody type="fixed" colliders="cuboid" position={[14, 8, 0]}>
        <mesh>
          <boxGeometry args={[0.6, 16, 48]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      </RigidBody>
    </group>
  );
}
