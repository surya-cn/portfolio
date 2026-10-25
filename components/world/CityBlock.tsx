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

// Complete, gapless building layout enclosing the entire city block
export const BUILDINGS: BuildingDef[] = [
  // --- WEST AVENUE (Left side - continuous wall from Z = -25 to +25) ---
  { x: -16, z: -14, w: 10, d: 10, h: 22, color: "#27272a", accentColor: "#10b981" },
  { x: -15, z: -7, w: 8, d: 5, h: 18, color: "#1f2937", accentColor: "#3b82f6" }, // West Alley Infill 1
  { x: -16, z: 0, w: 10, d: 10, h: 18, color: "#262626", accentColor: "#06b6d4" },
  { x: -15, z: 7, w: 8, d: 5, h: 18, color: "#1e293b", accentColor: "#f59e0b" }, // West Alley Infill 2
  { x: -16, z: 14, w: 10, d: 10, h: 26, color: "#27272a", accentColor: "#8b5cf6" },
  { x: -15, z: -20, w: 8, d: 6, h: 24, color: "#18181b", accentColor: "#10b981" }, // West Corner North
  { x: -15, z: 20, w: 8, d: 6, h: 24, color: "#18181b", accentColor: "#06b6d4" }, // West Corner South

  // --- EAST AVENUE (Right side - continuous wall from Z = -25 to +25) ---
  { x: 16, z: -14, w: 10, d: 10, h: 24, color: "#27272a", accentColor: "#f59e0b" },
  { x: 15, z: -7, w: 8, d: 5, h: 18, color: "#1f2937", accentColor: "#ec4899" }, // East Alley Infill 1
  { x: 16, z: 0, w: 10, d: 10, h: 20, color: "#262626", accentColor: "#ef4444" },
  { x: 15, z: 7, w: 8, d: 5, h: 18, color: "#1e293b", accentColor: "#10b981" }, // East Alley Infill 2
  { x: 16, z: 14, w: 10, d: 10, h: 22, color: "#27272a", accentColor: "#10b981" },
  { x: 15, z: -20, w: 8, d: 6, h: 24, color: "#18181b", accentColor: "#8b5cf6" }, // East Corner North
  { x: 15, z: 20, w: 8, d: 6, h: 24, color: "#18181b", accentColor: "#f59e0b" }, // East Corner South

  // --- NORTH STREET END (Continuous grand facade closing street from X = -22 to +22) ---
  { x: -14, z: -25, w: 12, d: 8, h: 28, color: "#1f2937", accentColor: "#06b6d4" },
  { x: 0, z: -25, w: 16, d: 8, h: 32, color: "#18181b", accentColor: "#10b981" }, // North Grand Terminal (Seals road end)
  { x: 14, z: -25, w: 12, d: 8, h: 30, color: "#1e293b", accentColor: "#8b5cf6" },

  // --- SOUTH STREET END (Continuous grand facade closing street from X = -22 to +22) ---
  { x: -14, z: 25, w: 12, d: 8, h: 24, color: "#262626", accentColor: "#f59e0b" },
  { x: 0, z: 25, w: 16, d: 8, h: 30, color: "#1f2937", accentColor: "#06b6d4" }, // South Grand Plaza (Seals road end)
  { x: 14, z: 25, w: 12, d: 8, h: 26, color: "#18181b", accentColor: "#10b981" },

  // --- OUTER PERIMETER BACKDROP TOWERS (Tall skyline silhouettes, Z = ±34, X = ±26) ---
  { x: -26, z: 0, w: 14, d: 40, h: 42, color: "#111827", accentColor: "#06b6d4" },
  { x: 26, z: 0, w: 14, d: 40, h: 44, color: "#111827", accentColor: "#8b5cf6" },
  { x: 0, z: -35, w: 46, d: 12, h: 48, color: "#0f172a", accentColor: "#10b981" },
  { x: 0, z: 35, w: 46, d: 12, h: 45, color: "#0f172a", accentColor: "#f59e0b" },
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
    texture.repeat.set(def.w / 4, def.h / 8);
    return texture;
  }, [def, isNight]);

  return (
    <RigidBody type="fixed" colliders="cuboid" position={[def.x, def.h / 2, def.z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[def.w, def.h, def.d]} />
        <meshStandardMaterial
          color={isNight ? def.color : "#475569"}
          map={windowTexture}
          roughness={isNight ? 0.6 : 0.4}
          metalness={isNight ? 0.4 : 0.25}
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
          <boxGeometry args={[70, 1, 70]} />
          <meshStandardMaterial
            color={isNight ? "#18181b" : "#64748b"}
            roughness={0.8}
            metalness={0.15}
          />
        </mesh>
      </RigidBody>

      {/* Road Asphalt Surface (Clear, natural asphalt in daytime) */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 50]} />
        <meshStandardMaterial
          color={isNight ? "#121216" : "#45474c"}
          roughness={isNight ? 0.9 : 0.72}
          metalness={isNight ? 0.1 : 0.05}
        />
      </mesh>

      {/* Road Center Line (Dashed yellow line) */}
      {Array.from({ length: 12 }).map((_, i) => (
        <mesh key={`yellow-line-${i}`} position={[0, 0.03, -22 + i * 4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.25, 2.2]} />
          <meshStandardMaterial
            color="#fbbf24"
            roughness={0.4}
            emissive="#fbbf24"
            emissiveIntensity={isNight ? 0.4 : 0.05}
          />
        </mesh>
      ))}

      {/* Pedestrian Crosswalk near spawn / billboard */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={`crosswalk-${i}`} position={[-4.5 + i * 1.3, 0.03, -4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.7, 3]} />
          <meshStandardMaterial color={isNight ? "#e4e4e7" : "#ffffff"} roughness={0.5} />
        </mesh>
      ))}

      {/* Sidewalks (West and East) with Curbs - Light concrete in daytime */}
      {/* West Sidewalk */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[-10.5, 0.1, 0]} receiveShadow>
          <boxGeometry args={[7, 0.2, 50]} />
          <meshStandardMaterial
            color={isNight ? "#27272a" : "#cbd5e1"}
            roughness={isNight ? 0.7 : 0.6}
          />
        </mesh>
      </RigidBody>

      {/* East Sidewalk */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[10.5, 0.1, 0]} receiveShadow>
          <boxGeometry args={[7, 0.2, 50]} />
          <meshStandardMaterial
            color={isNight ? "#27272a" : "#cbd5e1"}
            roughness={isNight ? 0.7 : 0.6}
          />
        </mesh>
      </RigidBody>

      {/* Buildings & Continuous Facades */}
      {BUILDINGS.map((b, idx) => (
        <Building key={`building-${idx}`} def={b} isNight={isNight} />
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
