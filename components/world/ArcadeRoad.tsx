"use client";

import { useMemo } from "react";
import { RigidBody, CuboidCollider, CylinderCollider } from "@react-three/rapier";
import * as THREE from "three";
import { getArcadeRoadCenterAtZ, ARCADE_ROAD_MILESTONES } from "./worldConfig";
import { RoadMilestoneMarker } from "./WorldSignposts";

// Shared materials for the road corridor
function useRoadMaterials(dayFactor: number) {
  const materials = useMemo(() => {
    const asphalt = new THREE.MeshStandardMaterial({
      color: "#222226",
      roughness: 0.85,
      metalness: 0.1,
    });
    const sidewalk = new THREE.MeshStandardMaterial({
      color: "#3f4651",
      roughness: 0.75,
      metalness: 0.1,
    });
    const buildingWall0 = new THREE.MeshStandardMaterial({
      color: "#1e293b",
      roughness: 0.6,
      metalness: 0.2,
    });
    const buildingWall1 = new THREE.MeshStandardMaterial({
      color: "#0f172a",
      roughness: 0.65,
      metalness: 0.25,
    });
    const buildingWall2 = new THREE.MeshStandardMaterial({
      color: "#334155",
      roughness: 0.55,
      metalness: 0.2,
    });
    const yellowLine = new THREE.MeshStandardMaterial({
      color: "#d97706",
      roughness: 0.7,
      emissive: "#b45309",
      emissiveIntensity: 0.2,
    });
    const neonTrimCyan = new THREE.MeshBasicMaterial({
      color: "#00f0ff",
      toneMapped: false,
    });
    const neonTrimMagenta = new THREE.MeshBasicMaterial({
      color: "#f000ff",
      toneMapped: false,
    });

    return {
      asphalt,
      sidewalk,
      buildingWall0,
      buildingWall1,
      buildingWall2,
      yellowLine,
      neonTrimCyan,
      neonTrimMagenta,
    };
  }, []);

  // Update dynamic brightness with dayFactor
  useMemo(() => {
    materials.asphalt.color.lerpColors(new THREE.Color("#18181b"), new THREE.Color("#38383e"), dayFactor);
    materials.sidewalk.color.lerpColors(new THREE.Color("#2d333b"), new THREE.Color("#64748b"), dayFactor);
    materials.yellowLine.emissiveIntensity = 0.05 + (1 - dayFactor) * 0.45;
  }, [dayFactor, materials]);

  return materials;
}

// Roadside Building Facade
function RoadsideBuilding({
  position,
  rotationY = 0,
  size,
  material,
  hasNeon = false,
  neonColor = "#00f0ff",
}: {
  position: [number, number, number];
  rotationY?: number;
  size: [number, number, number];
  material: THREE.Material;
  hasNeon?: boolean;
  neonColor?: string;
}) {
  const [w, h, d] = size;
  return (
    <RigidBody type="fixed" colliders="cuboid" position={[position[0], h / 2, position[2]]} rotation={[0, rotationY, 0]}>
      <mesh material={material} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      {/* Roof cap */}
      <mesh position={[0, h / 2 + 0.15, 0]}>
        <boxGeometry args={[w + 0.3, 0.3, d + 0.3]} />
        <meshStandardMaterial color="#0f172a" roughness={0.9} />
      </mesh>
      {/* Optional futuristic neon accent trim on building corner */}
      {hasNeon && (
        <mesh position={[w / 2 + 0.02, 0, 0]}>
          <planeGeometry args={[0.1, h - 2]} />
          <meshBasicMaterial color={neonColor} toneMapped={false} />
        </mesh>
      )}
    </RigidBody>
  );
}

// Roadside Street Lamp
function RoadsideLamp({
  position,
  rotationY = 0,
  dayFactor,
}: {
  position: [number, number, number];
  rotationY?: number;
  dayFactor: number;
}) {
  const lampGlowOpacity = Math.max(0, (0.75 - dayFactor) / 0.75);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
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

      {/* Head housing */}
      <mesh position={[0.8, 5.1, 0]}>
        <boxGeometry args={[0.5, 0.15, 0.25]} />
        <meshStandardMaterial color="#334155" />
      </mesh>

      {/* Emissive bulb (cyber tint closer to arcade) */}
      <mesh position={[0.8, 5.0, 0]}>
        <boxGeometry args={[0.4, 0.05, 0.2]} />
        <meshStandardMaterial
          color="#38bdf8"
          emissive="#38bdf8"
          emissiveIntensity={lampGlowOpacity > 0 ? 2.0 : 0.1}
        />
      </mesh>
    </group>
  );
}

// Tree on sidewalk
function RoadsideTree({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      <CylinderCollider args={[1.6, 0.2]} position={[0, 1.6, 0]} />
      <mesh position={[0, 1.4, 0]} castShadow>
        <cylinderGeometry args={[0.15, 0.22, 2.8, 8]} />
        <meshStandardMaterial color="#78350f" roughness={0.9} />
      </mesh>
      <mesh position={[0, 3.4, 0]} castShadow>
        <coneGeometry args={[1.5, 2.2, 7]} />
        <meshStandardMaterial color="#14532d" roughness={0.8} />
      </mesh>
      <mesh position={[0, 4.6, 0]} castShadow>
        <coneGeometry args={[1.1, 1.8, 7]} />
        <meshStandardMaterial color="#166534" roughness={0.8} />
      </mesh>
    </RigidBody>
  );
}

export default function ArcadeRoad({ dayFactor }: { dayFactor: number }) {
  const mats = useRoadMaterials(dayFactor);

  // Generate 13 contiguous road slices from z = -24 to z = -154 (every 10 meters)
  const segments = useMemo(() => {
    const list: {
      z0: number;
      z1: number;
      zMid: number;
      xMid: number;
      length: number;
      angleY: number;
    }[] = [];

    const zStart = -24;
    const zEnd = -154;
    const step = 10;

    for (let z = zStart; z > zEnd; z -= step) {
      const z0 = z;
      const z1 = Math.max(zEnd, z - step);
      const zMid = (z0 + z1) / 2;
      const x0 = getArcadeRoadCenterAtZ(z0);
      const x1 = getArcadeRoadCenterAtZ(z1);
      const xMid = (x0 + x1) / 2;

      const dx = x1 - x0;
      const dz = z1 - z0;
      const len = Math.hypot(dx, dz);
      const angleY = Math.atan2(dx, dz); // Segment orientation angle

      list.push({ z0, z1, zMid, xMid, length: len, angleY });
    }

    return list;
  }, []);

  return (
    <group>
      {/* =========================================================================
          CONTIGUOUS ROAD SURFACE & SIDEWALKS
         ========================================================================= */}
      {segments.map((seg, i) => (
        <group key={`road-seg-${i}`} position={[seg.xMid, 0, seg.zMid]} rotation={[0, seg.angleY, 0]}>
          {/* Roadbed Ground Physics Collider (covers 12m road surface + sidewalks) */}
          <RigidBody type="fixed" colliders="cuboid">
            <mesh position={[0, -0.5, 0]}>
              <boxGeometry args={[19.5, 1.0, seg.length + 0.2]} />
              <meshBasicMaterial visible={false} />
            </mesh>
          </RigidBody>

          {/* Main Asphalt Road Surface (width 12m, slight overlap 0.15m) */}
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.asphalt} receiveShadow>
            <planeGeometry args={[12, seg.length + 0.15]} />
          </mesh>

          {/* Yellow Dashed Centerline */}
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.yellowLine}>
            <planeGeometry args={[0.25, Math.min(3.5, seg.length * 0.4)]} />
          </mesh>

          {/* West / Left Sidewalk with Rapier Collider (width 3.5m, height 0.2m) */}
          <RigidBody type="fixed" colliders="cuboid">
            <mesh position={[-7.75, 0.1, 0]} material={mats.sidewalk} receiveShadow>
              <boxGeometry args={[3.5, 0.2, seg.length + 0.05]} />
            </mesh>
          </RigidBody>

          {/* East / Right Sidewalk with Rapier Collider */}
          <RigidBody type="fixed" colliders="cuboid">
            <mesh position={[7.75, 0.1, 0]} material={mats.sidewalk} receiveShadow>
              <boxGeometry args={[3.5, 0.2, seg.length + 0.05]} />
            </mesh>
          </RigidBody>

          {/* Invisible Outer Safety Walls (prevents walking off into the void) */}
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[0.5, 4, (seg.length + 0.1) / 2]} position={[-9.8, 4, 0]} />
            <CuboidCollider args={[0.5, 4, (seg.length + 0.1) / 2]} position={[9.8, 4, 0]} />
          </RigidBody>
        </group>
      ))}

      {/* =========================================================================
          ROADSIDE BUILDINGS & STRUCTURES (No White Voids!)
         ========================================================================= */}
      {/* West Side Road Buildings */}
      <RoadsideBuilding position={[-20, 0, -38]} size={[12, 28, 16]} material={mats.buildingWall0} />
      <RoadsideBuilding position={[-22, 0, -56]} size={[14, 32, 18]} material={mats.buildingWall1} hasNeon neonColor="#00f0ff" />
      <RoadsideBuilding position={[-25, 0, -75]} size={[14, 26, 18]} material={mats.buildingWall2} />
      <RoadsideBuilding position={[-28, 0, -96]} size={[16, 34, 20]} material={mats.buildingWall0} hasNeon neonColor="#f000ff" />
      <RoadsideBuilding position={[-31, 0, -118]} size={[16, 30, 20]} material={mats.buildingWall1} />
      <RoadsideBuilding position={[-33, 0, -138]} size={[16, 36, 20]} material={mats.buildingWall2} hasNeon neonColor="#00f0ff" />

      {/* East Side Road Buildings */}
      <RoadsideBuilding position={[20, 0, -38]} size={[12, 26, 16]} material={mats.buildingWall1} />
      <RoadsideBuilding position={[18, 0, -56]} size={[14, 30, 18]} material={mats.buildingWall2} hasNeon neonColor="#f000ff" />
      <RoadsideBuilding position={[15, 0, -75]} size={[14, 34, 18]} material={mats.buildingWall0} />
      <RoadsideBuilding position={[12, 0, -96]} size={[16, 28, 20]} material={mats.buildingWall1} hasNeon neonColor="#00f0ff" />
      <RoadsideBuilding position={[9, 0, -118]} size={[16, 32, 20]} material={mats.buildingWall2} />
      <RoadsideBuilding position={[6, 0, -138]} size={[16, 38, 20]} material={mats.buildingWall0} hasNeon neonColor="#f000ff" />

      {/* Distant Skyline Silhouettes framing the road vista */}
      <mesh position={[-42, 26, -90]}>
        <boxGeometry args={[18, 52, 18]} />
        <meshStandardMaterial color="#0b1329" roughness={0.8} />
      </mesh>
      <mesh position={[36, 28, -90]}>
        <boxGeometry args={[18, 56, 18]} />
        <meshStandardMaterial color="#0b1329" roughness={0.8} />
      </mesh>
      <mesh position={[-45, 32, -150]}>
        <boxGeometry args={[22, 64, 22]} />
        <meshStandardMaterial color="#070d1e" roughness={0.8} />
      </mesh>
      <mesh position={[28, 30, -150]}>
        <boxGeometry args={[22, 60, 22]} />
        <meshStandardMaterial color="#070d1e" roughness={0.8} />
      </mesh>

      {/* =========================================================================
          PROPS ALONG THE ROAD (Lamps, Trees, Milestones)
         ========================================================================= */}
      {/* Street Lamps (alternating sides every ~25m) */}
      <RoadsideLamp position={[getArcadeRoadCenterAtZ(-35) - 6.8, 0.2, -35]} rotationY={Math.PI / 2} dayFactor={dayFactor} />
      <RoadsideLamp position={[getArcadeRoadCenterAtZ(-60) + 6.8, 0.2, -60]} rotationY={-Math.PI / 2} dayFactor={dayFactor} />
      <RoadsideLamp position={[getArcadeRoadCenterAtZ(-85) - 6.8, 0.2, -85]} rotationY={Math.PI / 2} dayFactor={dayFactor} />
      <RoadsideLamp position={[getArcadeRoadCenterAtZ(-110) + 6.8, 0.2, -110]} rotationY={-Math.PI / 2} dayFactor={dayFactor} />
      <RoadsideLamp position={[getArcadeRoadCenterAtZ(-135) - 6.8, 0.2, -135]} rotationY={Math.PI / 2} dayFactor={dayFactor} />

      {/* Sidewalk Trees */}
      <RoadsideTree position={[getArcadeRoadCenterAtZ(-42) + 7.8, 0.2, -42]} />
      <RoadsideTree position={[getArcadeRoadCenterAtZ(-70) - 7.8, 0.2, -70]} />
      <RoadsideTree position={[getArcadeRoadCenterAtZ(-100) + 7.8, 0.2, -100]} />
      <RoadsideTree position={[getArcadeRoadCenterAtZ(-125) - 7.8, 0.2, -125]} />

      {/* 50m Milestone Markers */}
      {ARCADE_ROAD_MILESTONES.map((m, idx) => (
        <RoadMilestoneMarker key={`milestone-${idx}`} milestone={m} />
      ))}
    </group>
  );
}
