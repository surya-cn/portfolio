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

const CONTACT_LIGHT_NODES: DynamicLightNode[] = [
  { pos: [0, 12, -10], color: "#ec4899" },   // Transmission Tower Beacon
  { pos: [0, 2.8, -3.4], color: "#fff7ed" }, // Postbox inspection lamp
  { pos: [0, 3.5, 23.5], color: "#10b981" }, // Return Portal arch accent
];

const SKILLS_LIGHT_NODES: DynamicLightNode[] = [
  { pos: [0, 5.5, 0], color: "#a855f7" },    // Central Hologram Orb
  { pos: [0, 3.5, 25.5], color: "#10b981" }, // Return Portal arch accent
  { pos: [0, 2.5, 2.8], color: "#38bdf8" },  // Central Repository Console
  { pos: [-10, 3.0, 0], color: "#8b5cf6" },  // West forge stations
  { pos: [10, 3.0, 0], color: "#00ffcc" },   // East forge stations
];

const VALLEY_LIGHT_NODES: DynamicLightNode[] = [
  { pos: [0, 3.5, 35], color: "#22c55e" },    // Arrival pad beam / kiosk
  { pos: [0, 3.5, 41.5], color: "#22c55e" },  // Single Portal
  { pos: [-18, 2.0, -12], color: "#38bdf8" }, // Zen Pond lantern
  { pos: [24, 7.8, -20], color: "#4ade80" },  // Hilltop overlook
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

    const px = playerPosRef?.current ? playerPosRef.current.x : 0;
    const pz = playerPosRef?.current ? playerPosRef.current.z : 0;
    const nodes =
      currentDistrict === "green-valley" || currentDistrict === "valley"
        ? VALLEY_LIGHT_NODES
        : currentDistrict === "arcade"
        ? ARCADE_LIGHT_NODES
        : currentDistrict === "contact"
        ? CONTACT_LIGHT_NODES
        : currentDistrict === "skills"
        ? SKILLS_LIGHT_NODES
        : CITY_LIGHT_NODES;

    // Single-pass top 3 nearest lamps with 0 array/closure allocations per frame
    let n1: DynamicLightNode | null = null;
    let n2: DynamicLightNode | null = null;
    let n3: DynamicLightNode | null = null;
    let d1 = Infinity;
    let d2 = Infinity;
    let d3 = Infinity;

    for (let i = 0; i < nodes.length; i++) {
      const node = nodes[i];
      const dx = node.pos[0] - px;
      const dz = node.pos[2] - pz;
      const distSq = dx * dx + dz * dz;

      if (distSq < d1) {
        d3 = d2;
        n3 = n2;
        d2 = d1;
        n2 = n1;
        d1 = distSq;
        n1 = node;
      } else if (distSq < d2) {
        d3 = d2;
        n3 = n2;
        d2 = distSq;
        n2 = node;
      } else if (distSq < d3) {
        d3 = distSq;
        n3 = node;
      }
    }

    if (light1Ref.current && n1) {
      light1Ref.current.position.set(n1.pos[0], n1.pos[1], n1.pos[2]);
      light1Ref.current.color.set(n1.color);
      light1Ref.current.intensity = lightIntensity;
    }
    if (light2Ref.current && n2) {
      light2Ref.current.position.set(n2.pos[0], n2.pos[1], n2.pos[2]);
      light2Ref.current.color.set(n2.color);
      light2Ref.current.intensity = lightIntensity;
    }
    if (light3Ref.current && n3) {
      light3Ref.current.position.set(n3.pos[0], n3.pos[1], n3.pos[2]);
      light3Ref.current.color.set(n3.color);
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
