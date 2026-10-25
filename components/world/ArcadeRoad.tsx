"use client";

import { useMemo, useEffect } from "react";
import { RigidBody, CuboidCollider, CylinderCollider } from "@react-three/rapier";
import * as THREE from "three";
import { getArcadeRoadCenterAtZ, ARCADE_ROAD_MILESTONES } from "./worldConfig";
import { RoadMilestoneMarker } from "./WorldSignposts";

// Helper: Generates crisp architectural window texture with anisotropy & mipmaps
function createRoadWindowTexture(variantSeed: number) {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 128, 256);

  const palette = ["#fefce8", "#fef08a", "#e0f2fe", "#cbd5e1"];

  for (let y = 10; y < 240; y += 26) {
    for (let x = 10; x < 120; x += 24) {
      const rand = Math.sin(x * 12.9898 + y * 78.233 + variantSeed) * 43758.5453;
      const frac = rand - Math.floor(rand);

      if (frac > 0.4) {
        const colIdx = Math.floor(frac * palette.length) % palette.length;
        ctx.fillStyle = palette[colIdx];
      } else {
        ctx.fillStyle = "#0f172a";
      }
      ctx.fillRect(x, y, 16, 17);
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

// Shared materials for the road corridor
function useRoadMaterials(dayFactor: number) {
  const assets = useMemo(() => {
    const tex0 = createRoadWindowTexture(401);
    const tex1 = createRoadWindowTexture(502);

    const asphalt = new THREE.MeshStandardMaterial({
      color: "#18181b",
      roughness: 0.88,
      metalness: 0.05,
    });
    const sidewalk = new THREE.MeshStandardMaterial({
      color: "#3f4651",
      roughness: 0.88,
      metalness: 0.04,
    });
    const facade0 = new THREE.MeshStandardMaterial({
      color: "#27272a",
      map: tex0,
      roughness: 0.65,
      metalness: 0.2,
      emissiveMap: tex0,
      emissive: new THREE.Color("#fefce8"),
      emissiveIntensity: 0.15,
    });
    const facade1 = new THREE.MeshStandardMaterial({
      color: "#1e293b",
      map: tex1,
      roughness: 0.65,
      metalness: 0.2,
      emissiveMap: tex1,
      emissive: new THREE.Color("#fefce8"),
      emissiveIntensity: 0.15,
    });
    const entranceBase = new THREE.MeshStandardMaterial({
      color: "#0f172a",
      roughness: 0.8,
      metalness: 0.3,
    });
    const roofTrim = new THREE.MeshStandardMaterial({
      color: "#18181b",
      roughness: 0.9,
    });
    const yellowLine = new THREE.MeshStandardMaterial({
      color: "#d97706",
      roughness: 0.7,
      emissive: "#b45309",
      emissiveIntensity: 0.15,
    });
    const skylineMat = new THREE.MeshStandardMaterial({
      color: "#0b1329",
      roughness: 0.9,
    });

    return {
      asphalt,
      sidewalk,
      facade0,
      facade1,
      entranceBase,
      roofTrim,
      yellowLine,
      skylineMat,
    };
  }, []);

  // Update dynamic brightness with dayFactor (strictly neutral tones, NO maroon tint)
  useEffect(() => {
    assets.asphalt.color.lerpColors(new THREE.Color("#18181b"), new THREE.Color("#2d333b"), dayFactor);
    assets.sidewalk.color.lerpColors(new THREE.Color("#2d333b"), new THREE.Color("#475569"), dayFactor);
    assets.yellowLine.emissiveIntensity = 0.05 + (1 - dayFactor) * 0.4;
    const windowGlow = (1 - dayFactor) * 0.35;
    assets.facade0.emissiveIntensity = windowGlow;
    assets.facade1.emissiveIntensity = windowGlow;
  }, [dayFactor, assets]);

  return assets;
}

// Finished Roadside Building with commercial entrance, window facade, roof trim, and HVAC
function RoadsideBuilding({
  position,
  rotationY = 0,
  size,
  facadeMaterial,
  assets,
}: {
  position: [number, number, number];
  rotationY?: number;
  size: [number, number, number];
  facadeMaterial: THREE.Material;
  assets: ReturnType<typeof useRoadMaterials>;
}) {
  const [w, h, d] = size;
  return (
    <RigidBody type="fixed" colliders="cuboid" position={[position[0], h / 2, position[2]]} rotation={[0, rotationY, 0]}>
      {/* Main Facade with window textures */}
      <mesh material={facadeMaterial} castShadow receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>

      {/* Ground Floor Commercial Entrance Base (Storey height 3.2m) */}
      <mesh position={[0, -h / 2 + 1.6, 0.04]} material={assets.entranceBase}>
        <boxGeometry args={[w + 0.06, 3.2, d + 0.06]} />
      </mesh>

      {/* Roof Parapet Trim */}
      <mesh position={[0, h / 2 + 0.18, 0]} material={assets.roofTrim}>
        <boxGeometry args={[w + 0.2, 0.36, d + 0.2]} />
      </mesh>

      {/* Rooftop HVAC Mechanical Unit */}
      <mesh position={[0, h / 2 + 0.75, 0]} material={assets.roofTrim}>
        <boxGeometry args={[w * 0.45, 0.8, d * 0.45]} />
      </mesh>
    </RigidBody>
  );
}

// Roadside Street Lamp (Total height 6.0m matching REFERENCE_SCALES)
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
        <CylinderCollider args={[2.7, 0.12]} position={[0, 2.7, 0]} />
        {/* Main Pole up to 5.4m */}
        <mesh position={[0, 2.7, 0]}>
          <cylinderGeometry args={[0.08, 0.1, 5.4, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
      </RigidBody>

      {/* Angled Lamp arm reaching 6.0m */}
      <mesh position={[0.4, 5.5, 0]} rotation={[0, 0, -Math.PI / 6]}>
        <cylinderGeometry args={[0.05, 0.05, 1.0, 8]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Lamp fixture housing at 5.9m */}
      <mesh position={[0.8, 5.8, 0]}>
        <boxGeometry args={[0.5, 0.15, 0.25]} />
        <meshStandardMaterial color="#334155" />
      </mesh>

      {/* Emissive bulb at 5.75m */}
      <mesh position={[0.8, 5.72, 0]}>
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

// Sidewalk Tree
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
  const assets = useRoadMaterials(dayFactor);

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
      const angleY = Math.atan2(dx, dz);

      list.push({ z0, z1, zMid, xMid, length: len, angleY });
    }

    return list;
  }, []);

  return (
    <group>
      {/* =========================================================================
          CONTIGUOUS WALKABLE GROUND & OVERLAPPING SLICES (Overlap >= 0.8m)
         ========================================================================= */}
      {segments.map((seg, i) => (
        <group key={`road-seg-${i}`} position={[seg.xMid, 0, seg.zMid]} rotation={[0, seg.angleY, 0]}>
          {/* Continuous Walkable Ground Physics Collider (Width 22m, Overlap 0.8m >= 0.5m) */}
          <RigidBody type="fixed" colliders="cuboid">
            <mesh position={[0, -0.5, 0]}>
              <boxGeometry args={[22, 1.0, seg.length + 0.8]} />
              <meshBasicMaterial visible={false} />
            </mesh>
          </RigidBody>

          {/* Main Asphalt Road Surface (width 12m, overlap 0.8m) */}
          <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={assets.asphalt} receiveShadow>
            <planeGeometry args={[12, seg.length + 0.8]} />
          </mesh>

          {/* Yellow Dashed Centerline */}
          <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} material={assets.yellowLine}>
            <planeGeometry args={[0.25, Math.min(3.5, seg.length * 0.4)]} />
          </mesh>

          {/* West / Left Sidewalk with Rapier Collider (width 4.0m, height 0.2m, meets building base with 0 gap) */}
          <RigidBody type="fixed" colliders="cuboid">
            <mesh position={[-8.0, 0.1, 0]} material={assets.sidewalk} receiveShadow>
              <boxGeometry args={[4.0, 0.2, seg.length + 0.8]} />
            </mesh>
          </RigidBody>

          {/* East / Right Sidewalk with Rapier Collider (width 4.0m, height 0.2m, meets building base with 0 gap) */}
          <RigidBody type="fixed" colliders="cuboid">
            <mesh position={[8.0, 0.1, 0]} material={assets.sidewalk} receiveShadow>
              <boxGeometry args={[4.0, 0.2, seg.length + 0.8]} />
            </mesh>
          </RigidBody>

          {/* Continuous Invisible Safety Walls outside the sidewalks along the whole route */}
          <RigidBody type="fixed" colliders={false}>
            <CuboidCollider args={[0.5, 4.0, (seg.length + 0.8) / 2]} position={[-10.2, 4.0, 0]} />
            <CuboidCollider args={[0.5, 4.0, (seg.length + 0.8) / 2]} position={[10.2, 4.0, 0]} />
          </RigidBody>
        </group>
      ))}

      {/* =========================================================================
          ROADSIDE BUILDINGS (Finished Facades, Window Textures, Storey Base, Trim)
          All buildings touch ground at y <= 0, no plain boxes, no stray vertical neon
         ========================================================================= */}
      {/* West Side Road Buildings */}
      <RoadsideBuilding position={[-18.5, 0, -28]} size={[13, 24, 12]} facadeMaterial={assets.facade0} assets={assets} />
      <RoadsideBuilding position={[-19.5, 0, -42]} size={[13, 28, 16]} facadeMaterial={assets.facade1} assets={assets} />
      <RoadsideBuilding position={[-21.5, 0, -60]} size={[15, 30, 18]} facadeMaterial={assets.facade0} assets={assets} />
      <RoadsideBuilding position={[-24.0, 0, -80]} size={[15, 26, 18]} facadeMaterial={assets.facade1} assets={assets} />
      <RoadsideBuilding position={[-26.5, 0, -100]} size={[16, 32, 20]} facadeMaterial={assets.facade0} assets={assets} />
      <RoadsideBuilding position={[-29.5, 0, -122]} size={[16, 28, 20]} facadeMaterial={assets.facade1} assets={assets} />
      <RoadsideBuilding position={[-32.5, 0, -142]} size={[16, 34, 18]} facadeMaterial={assets.facade0} assets={assets} />

      {/* East Side Road Buildings */}
      <RoadsideBuilding position={[18.5, 0, -28]} size={[13, 26, 12]} facadeMaterial={assets.facade1} assets={assets} />
      <RoadsideBuilding position={[19.5, 0, -42]} size={[13, 26, 16]} facadeMaterial={assets.facade0} assets={assets} />
      <RoadsideBuilding position={[17.5, 0, -60]} size={[15, 30, 18]} facadeMaterial={assets.facade1} assets={assets} />
      <RoadsideBuilding position={[14.5, 0, -80]} size={[15, 32, 18]} facadeMaterial={assets.facade0} assets={assets} />
      <RoadsideBuilding position={[11.5, 0, -100]} size={[16, 28, 20]} facadeMaterial={assets.facade1} assets={assets} />
      <RoadsideBuilding position={[8.5, 0, -122]} size={[16, 30, 20]} facadeMaterial={assets.facade0} assets={assets} />
      <RoadsideBuilding position={[5.5, 0, -142]} size={[16, 34, 18]} facadeMaterial={assets.facade1} assets={assets} />

      {/* =========================================================================
          CONTINUOUS SKYLINE BACKDROP (Guarantees 0 white void gaps at ground level)
          Touching ground at y <= 0, heights 34-44m (<= 45m max)
         ========================================================================= */}
      {/* West Continuous Backdrop Row */}
      <mesh position={[-36, 19, -32]} material={assets.skylineMat}>
        <boxGeometry args={[18, 38, 24]} />
      </mesh>
      <mesh position={[-38, 20, -58]} material={assets.skylineMat}>
        <boxGeometry args={[18, 40, 26]} />
      </mesh>
      <mesh position={[-42, 21, -86]} material={assets.skylineMat}>
        <boxGeometry args={[20, 42, 28]} />
      </mesh>
      <mesh position={[-45, 21, -114]} material={assets.skylineMat}>
        <boxGeometry args={[20, 42, 28]} />
      </mesh>
      <mesh position={[-48, 22, -142]} material={assets.skylineMat}>
        <boxGeometry args={[22, 44, 28]} />
      </mesh>

      {/* East Continuous Backdrop Row */}
      <mesh position={[36, 19, -32]} material={assets.skylineMat}>
        <boxGeometry args={[18, 38, 24]} />
      </mesh>
      <mesh position={[34, 20, -58]} material={assets.skylineMat}>
        <boxGeometry args={[18, 40, 26]} />
      </mesh>
      <mesh position={[30, 21, -86]} material={assets.skylineMat}>
        <boxGeometry args={[20, 42, 28]} />
      </mesh>
      <mesh position={[26, 21, -114]} material={assets.skylineMat}>
        <boxGeometry args={[20, 42, 28]} />
      </mesh>
      <mesh position={[22, 22, -142]} material={assets.skylineMat}>
        <boxGeometry args={[22, 44, 28]} />
      </mesh>

      {/* =========================================================================
          PROPS ALONG THE ROAD (Lamps at 6m, Trees, Milestones)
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
