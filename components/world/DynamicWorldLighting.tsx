"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface DynamicLightNode {
  pos: [number, number, number];
  color: string;
}

const CITY_LIGHT_NODES: DynamicLightNode[] = [
  // Avenue Lamps
  { pos: [-7.5, 4.4, -18], color: "#fff7ed" },
  { pos: [-7.5, 4.4, -5], color: "#fff7ed" },
  { pos: [-7.5, 4.4, 8], color: "#fff7ed" },
  { pos: [-7.5, 4.4, 18], color: "#fff7ed" },
  { pos: [7.5, 4.4, -18], color: "#fff7ed" },
  { pos: [7.5, 4.4, -5], color: "#fff7ed" },
  { pos: [7.5, 4.4, 8], color: "#fff7ed" },
  { pos: [7.5, 4.4, 18], color: "#fff7ed" },

  // Portal Plaza Lamps & Gate
  { pos: [-7.5, 4.4, -50], color: "#fff7ed" },
  { pos: [7.5, 4.4, -50], color: "#fff7ed" },
  { pos: [0, 4.8, -67], color: "#00f0ff" }, // Arcade Portal Neon Swirl
  { pos: [0, 4.0, -56], color: "#a855f7" }, // Portal Plaza Center
];

const ARCADE_LIGHT_NODES: DynamicLightNode[] = [
  { pos: [0, 5.5, 0], color: "#00f0ff" },    // Center Holo-Tower
  { pos: [-12, 3.2, 0], color: "#00f0ff" },  // Arcade Cabinets
  { pos: [12, 3.2, 0], color: "#f000ff" },   // Project Pods
  { pos: [0, 5.0, 32], color: "#00f0ff" },   // Return Portal Swirl
  { pos: [0, 3.5, -28], color: "#38bdf8" },  // Plaza North Edge
];

export default function DynamicWorldLighting({
  playerPosRef,
  dayFactor,
  currentDistrict = "city",
}: {
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  dayFactor: number;
  currentDistrict?: string;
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
    const nodes = currentDistrict === "arcade" ? ARCADE_LIGHT_NODES : CITY_LIGHT_NODES;

    // Sort lamps by 2D ground distance to player
    const sorted = [...nodes].sort((a, b) => {
      const distA = Math.hypot(a.pos[0] - pPos.x, a.pos[2] - pPos.z);
      const distB = Math.hypot(b.pos[0] - pPos.x, b.pos[2] - pPos.z);
      return distA - distB;
    });

    if (light1Ref.current && sorted[0]) {
      light1Ref.current.position.set(sorted[0].pos[0], sorted[0].pos[1], sorted[0].pos[2]);
      light1Ref.current.color.set(sorted[0].color);
      light1Ref.current.intensity = lightIntensity;
    }
    if (light2Ref.current && sorted[1]) {
      light2Ref.current.position.set(sorted[1].pos[0], sorted[1].pos[1], sorted[1].pos[2]);
      light2Ref.current.color.set(sorted[1].color);
      light2Ref.current.intensity = lightIntensity;
    }
    if (light3Ref.current && sorted[2]) {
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
