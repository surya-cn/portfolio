"use client";

import { useMemo } from "react";
import { RigidBody } from "@react-three/rapier";
import * as THREE from "three";

// Dimensions of the city block
export const BILLBOARD_POSITION: [number, number, number] = [0, 0, -9];

interface BuildingDef {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
  accentColor: string;
}

export const BUILDINGS: BuildingDef[] = [
  // West Avenue (Left side buildings)
  { x: -16, z: -14, w: 10, d: 10, h: 22, color: "#18181b", accentColor: "#10b981" },
  { x: -16, z: 0, w: 10, d: 10, h: 16, color: "#1c1917", accentColor: "#06b6d4" },
  { x: -16, z: 14, w: 10, d: 10, h: 26, color: "#171717", accentColor: "#8b5cf6" },

  // East Avenue (Right side buildings)
  { x: 16, z: -14, w: 10, d: 10, h: 24, color: "#18181b", accentColor: "#f59e0b" },
  { x: 16, z: 0, w: 10, d: 10, h: 18, color: "#1c1917", accentColor: "#ef4444" },
  { x: 16, z: 14, w: 10, d: 10, h: 20, color: "#171717", accentColor: "#10b981" },

  // North Block (Back buildings behind billboard)
  { x: -7, z: -25, w: 12, d: 8, h: 28, color: "#1c1917", accentColor: "#06b6d4" },
  { x: 7, z: -25, w: 12, d: 8, h: 32, color: "#18181b", accentColor: "#8b5cf6" },

  // South Block (Behind spawn)
  { x: -7, z: 25, w: 12, d: 8, h: 20, color: "#171717", accentColor: "#f59e0b" },
  { x: 7, z: 25, w: 12, d: 8, h: 24, color: "#18181b", accentColor: "#10b981" },
];

function Building({ def }: { def: BuildingDef }) {
  // Generates simple window grid textures
  const windowTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 128;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      ctx.fillStyle = def.color;
      ctx.fillRect(0, 0, 128, 256);
      ctx.fillStyle = Math.random() > 0.4 ? def.accentColor : "#3f3f46";
      for (let y = 12; y < 240; y += 28) {
        for (let x = 12; x < 120; x += 26) {
          if (Math.random() > 0.25) {
            ctx.fillStyle = Math.random() > 0.3 ? "#fef08a" : def.accentColor;
            ctx.fillRect(x, y, 16, 18);
          } else {
            ctx.fillStyle = "#27272a";
            ctx.fillRect(x, y, 16, 18);
          }
        }
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(def.w / 4, def.h / 8);
    return texture;
  }, [def]);

  return (
    <RigidBody type="fixed" colliders="cuboid" position={[def.x, def.h / 2, def.z]}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[def.w, def.h, def.d]} />
        <meshStandardMaterial
          color={def.color}
          map={windowTexture}
          roughness={0.6}
          metalness={0.4}
        />
      </mesh>
      {/* Roof rim */}
      <mesh position={[0, def.h / 2 + 0.15, 0]}>
        <boxGeometry args={[def.w + 0.4, 0.3, def.d + 0.4]} />
        <meshStandardMaterial color="#09090b" roughness={0.9} />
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
          <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.3} />
        </mesh>
      </RigidBody>
      {/* Lamp arm */}
      <mesh position={[0.4, 4.9, 0]} rotation={[0, 0, -Math.PI / 6]}>
        <cylinderGeometry args={[0.05, 0.05, 1, 8]} />
        <meshStandardMaterial color="#27272a" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Lamp head */}
      <mesh position={[0.8, 5.1, 0]}>
        <boxGeometry args={[0.5, 0.15, 0.25]} />
        <meshStandardMaterial color="#18181b" />
      </mesh>
      {/* Glowing bulb (on at night) */}
      <mesh position={[0.8, 5.0, 0]}>
        <boxGeometry args={[0.4, 0.05, 0.2]} />
        <meshBasicMaterial color={isNight ? "#fef08a" : "#52525b"} />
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
function BillboardStructure({ isFocused }: { isFocused?: boolean }) {
  return (
    <group position={BILLBOARD_POSITION}>
      {/* Two steel support pillars */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[-3, 3, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 6, 12]} />
          <meshStandardMaterial color="#3f3f46" metalness={0.8} roughness={0.3} />
        </mesh>
        <mesh position={[3, 3, 0]}>
          <cylinderGeometry args={[0.18, 0.2, 6, 12]} />
          <meshStandardMaterial color="#3f3f46" metalness={0.8} roughness={0.3} />
        </mesh>
      </RigidBody>

      {/* Cross braces */}
      <mesh position={[0, 3, -0.05]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.1, 4.2, 0.1]} />
        <meshStandardMaterial color="#27272a" />
      </mesh>
      <mesh position={[0, 3, -0.05]} rotation={[0, 0, -Math.PI / 4]}>
        <boxGeometry args={[0.1, 4.2, 0.1]} />
        <meshStandardMaterial color="#27272a" />
      </mesh>

      {/* Main Billboard Board (Physics collider) */}
      <RigidBody type="fixed" colliders="cuboid">
        {/* Frame */}
        <mesh position={[0, 6.5, 0]}>
          <boxGeometry args={[8.4, 4.4, 0.35]} />
          <meshStandardMaterial color="#09090b" roughness={0.8} metalness={0.5} />
        </mesh>
      </RigidBody>

      {/* Glowing Screen Face */}
      <mesh position={[0, 6.5, 0.2]}>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial
          color="#064e3b"
          emissive="#10b981"
          emissiveIntensity={isFocused ? 0.9 : 0.45}
          roughness={0.2}
          metalness={0.2}
        />
      </mesh>

      {/* Billboard Spotlight */}
      <spotLight
        position={[0, 9.5, 2.5]}
        target-position={[0, 6.5, 0]}
        color="#a7f3d0"
        intensity={3.5}
        angle={Math.PI / 3}
        penumbra={0.5}
        distance={15}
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
      {/* Main Ground Asphalt */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, -0.5, 0]} receiveShadow>
          <boxGeometry args={[60, 1, 60]} />
          <meshStandardMaterial color="#18181b" roughness={0.85} metalness={0.15} />
        </mesh>
      </RigidBody>

      {/* Roads (North-South Avenue & East-West Cross street) */}
      {/* North-South Road */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[14, 60]} />
        <meshStandardMaterial color="#111113" roughness={0.9} />
      </mesh>

      {/* Road Center Line (Dashed yellow line) */}
      {Array.from({ length: 14 }).map((_, i) => (
        <mesh key={`yellow-line-${i}`} position={[0, 0.03, -26 + i * 4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.25, 2.2]} />
          <meshStandardMaterial color="#fbbf24" roughness={0.5} emissive="#fbbf24" emissiveIntensity={0.2} />
        </mesh>
      ))}

      {/* Pedestrian Crosswalk near spawn / billboard */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={`crosswalk-${i}`} position={[-4.5 + i * 1.3, 0.03, -4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.7, 3]} />
          <meshStandardMaterial color="#f4f4f5" roughness={0.6} />
        </mesh>
      ))}

      {/* Sidewalks (West and East) with Curbs */}
      {/* West Sidewalk */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[-10.5, 0.1, 0]} receiveShadow>
          <boxGeometry args={[7, 0.2, 60]} />
          <meshStandardMaterial color="#27272a" roughness={0.7} />
        </mesh>
      </RigidBody>

      {/* East Sidewalk */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[10.5, 0.1, 0]} receiveShadow>
          <boxGeometry args={[7, 0.2, 60]} />
          <meshStandardMaterial color="#27272a" roughness={0.7} />
        </mesh>
      </RigidBody>

      {/* Buildings */}
      {BUILDINGS.map((b, idx) => (
        <Building key={`building-${idx}`} def={b} />
      ))}

      {/* Street Lamps (On at night, zero extra shadow overhead) */}
      <StreetLamp position={[-7.5, 0.2, -18]} rotationY={Math.PI / 2} isNight={isNight} />
      <StreetLamp position={[-7.5, 0.2, -5]} rotationY={Math.PI / 2} isNight={isNight} />
      <StreetLamp position={[-7.5, 0.2, 8]} rotationY={Math.PI / 2} isNight={isNight} />
      <StreetLamp position={[-7.5, 0.2, 21]} rotationY={Math.PI / 2} isNight={isNight} />

      <StreetLamp position={[7.5, 0.2, -18]} rotationY={-Math.PI / 2} isNight={isNight} />
      <StreetLamp position={[7.5, 0.2, -5]} rotationY={-Math.PI / 2} isNight={isNight} />
      <StreetLamp position={[7.5, 0.2, 8]} rotationY={-Math.PI / 2} isNight={isNight} />
      <StreetLamp position={[7.5, 0.2, 21]} rotationY={-Math.PI / 2} isNight={isNight} />

      {/* Interactive Billboard near spawn */}
      <BillboardStructure isFocused={isBillboardFocused} />
    </group>
  );
}
