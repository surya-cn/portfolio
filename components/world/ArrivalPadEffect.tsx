"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface ArrivalPadEffectProps {
  position: [number, number, number];
  themeColor?: string;
}

export default function ArrivalPadEffect({
  position,
  themeColor = "#00f0ff",
}: ArrivalPadEffectProps) {
  const groupRef = useRef<THREE.Group>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const beamRef = useRef<THREE.Mesh>(null);
  const startTimeRef = useRef<number | null>(null);

  useFrame((state) => {
    if (startTimeRef.current === null) {
      startTimeRef.current = state.clock.getElapsedTime();
    }
    const elapsed = state.clock.getElapsedTime() - startTimeRef.current;
    const duration = 1.2;

    if (elapsed > duration) {
      if (groupRef.current) groupRef.current.visible = false;
      return;
    }

    const progress = Math.min(elapsed / duration, 1.0);
    const fade = Math.sin(progress * Math.PI); // Fades in and out

    // Expanding floor ring
    if (ringRef.current) {
      const scale = 0.5 + progress * 2.2;
      ringRef.current.scale.set(scale, scale, 1);
      const ringMat = ringRef.current.material as THREE.MeshBasicMaterial;
      if (ringMat) {
        ringMat.opacity = fade * 0.85;
      }
    }

    // Rising vertical teleport column
    if (beamRef.current) {
      const h = progress * 2.4;
      beamRef.current.scale.set(1 + progress * 0.3, h, 1 + progress * 0.3);
      beamRef.current.position.y = h / 2;
      const beamMat = beamRef.current.material as THREE.MeshBasicMaterial;
      if (beamMat) {
        beamMat.opacity = fade * 0.45;
      }
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Expanding Floor Ring */}
      <mesh ref={ringRef} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.04, 0]}>
        <ringGeometry args={[0.9, 1.25, 32]} />
        <meshBasicMaterial
          color={themeColor}
          transparent
          opacity={0.8}
          toneMapped={false}
          side={THREE.DoubleSide}
          depthWrite={false}
        />
      </mesh>

      {/* Rising Holographic Scan Column */}
      <mesh ref={beamRef} position={[0, 1.2, 0]}>
        <cylinderGeometry args={[1.1, 1.3, 1, 24, 1, true]} />
        <meshBasicMaterial
          color={themeColor}
          transparent
          opacity={0.4}
          toneMapped={false}
          side={THREE.DoubleSide}
          wireframe
          depthWrite={false}
        />
      </mesh>
    </group>
  );
}
