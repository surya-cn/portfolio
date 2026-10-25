"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { getArcadeRoadCenterAtZ } from "./worldConfig";

interface DynamicLightNode {
  pos: [number, number, number];
  color: string;
}

const WORLD_LIGHT_NODES: DynamicLightNode[] = [
  // City Lamps
  { pos: [-7.5, 4.4, -18], color: "#fff7ed" },
  { pos: [-7.5, 4.4, -5], color: "#fff7ed" },
  { pos: [-7.5, 4.4, 8], color: "#fff7ed" },
  { pos: [-7.5, 4.4, 18], color: "#fff7ed" },
  { pos: [7.5, 4.4, -18], color: "#fff7ed" },
  { pos: [7.5, 4.4, -5], color: "#fff7ed" },
  { pos: [7.5, 4.4, 8], color: "#fff7ed" },
  { pos: [7.5, 4.4, 18], color: "#fff7ed" },

  // Roadside Lamps
  { pos: [getArcadeRoadCenterAtZ(-35) - 6.8, 4.4, -35], color: "#fff7ed" },
  { pos: [getArcadeRoadCenterAtZ(-60) + 6.8, 4.4, -60], color: "#fff7ed" },
  { pos: [getArcadeRoadCenterAtZ(-85) - 6.8, 4.4, -85], color: "#fff7ed" },
  { pos: [getArcadeRoadCenterAtZ(-110) + 6.8, 4.4, -110], color: "#fff7ed" },
  { pos: [getArcadeRoadCenterAtZ(-135) - 6.8, 4.4, -135], color: "#fff7ed" },

  // Arcade Plaza Points
  { pos: [-15, 6.8, -155], color: "#00f0ff" }, // Entrance Gate Arch
  { pos: [-15, 4.0, -185], color: "#00f0ff" }, // Center Holo-Tower
  { pos: [-24, 2.4, -185], color: "#00f0ff" }, // Arcade Cabinets
  { pos: [-6, 2.4, -185], color: "#f000ff" },  // Project Pods
];

export default function DynamicWorldLighting({
  playerPosRef,
  dayFactor,
}: {
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  dayFactor: number;
}) {
  const light1Ref = useRef<THREE.PointLight>(null);
  const light2Ref = useRef<THREE.PointLight>(null);
  const light3Ref = useRef<THREE.PointLight>(null);

  // Lamps off in full daytime (dayFactor >= 0.75), fade on at dusk/night
  const lightIntensity = Math.max(0, (0.75 - dayFactor) / 0.75) * 2.2;

  useFrame(() => {
    if (lightIntensity <= 0.01) {
      if (light1Ref.current) light1Ref.current.intensity = 0;
      if (light2Ref.current) light2Ref.current.intensity = 0;
      if (light3Ref.current) light3Ref.current.intensity = 0;
      return;
    }

    const pPos = playerPosRef?.current || new THREE.Vector3(0, 1.2, 0);

    // Sort lamps by 2D ground distance to player
    const sorted = [...WORLD_LIGHT_NODES].sort((a, b) => {
      const distA = Math.hypot(a.pos[0] - pPos.x, a.pos[2] - pPos.z);
      const distB = Math.hypot(b.pos[0] - pPos.x, b.pos[2] - pPos.z);
      return distA - distB;
    });

    if (light1Ref.current) {
      light1Ref.current.position.set(sorted[0].pos[0], sorted[0].pos[1], sorted[0].pos[2]);
      light1Ref.current.color.set(sorted[0].color);
      light1Ref.current.intensity = lightIntensity;
    }
    if (light2Ref.current) {
      light2Ref.current.position.set(sorted[1].pos[0], sorted[1].pos[1], sorted[1].pos[2]);
      light2Ref.current.color.set(sorted[1].color);
      light2Ref.current.intensity = lightIntensity;
    }
    if (light3Ref.current) {
      light3Ref.current.position.set(sorted[2].pos[0], sorted[2].pos[1], sorted[2].pos[2]);
      light3Ref.current.color.set(sorted[2].color);
      light3Ref.current.intensity = lightIntensity * 0.7;
    }
  });

  return (
    <>
      <pointLight
        ref={light1Ref}
        color="#fff7ed"
        intensity={0}
        distance={14}
        decay={2}
        castShadow={false}
      />
      <pointLight
        ref={light2Ref}
        color="#fff7ed"
        intensity={0}
        distance={14}
        decay={2}
        castShadow={false}
      />
      <pointLight
        ref={light3Ref}
        color="#fff7ed"
        intensity={0}
        distance={12}
        decay={2}
        castShadow={false}
      />
    </>
  );
}
