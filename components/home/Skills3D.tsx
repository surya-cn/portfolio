"use client";

import { useRef, useMemo, useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { SKILL_CATEGORIES } from "@/lib/data";

interface NodeProps {
  position: [number, number, number];
  skill: string;
  color: string;
  ringLevel: number;
  shouldReduceMotion: boolean;
}

function SkillNode({ position, skill, color, ringLevel, shouldReduceMotion }: NodeProps) {
  const ref = useRef<THREE.Mesh>(null);
  
  // Calculate true radius and initial angle
  const radius = useMemo(() => Math.sqrt(position[0] ** 2 + position[2] ** 2), [position]);
  const offset = useMemo(() => Math.atan2(position[2], position[0]), [position]);

  // Orbit animation (frozen when user prefers reduced motion)
  useFrame(({ clock }) => {
    if (ref.current) {
      if (shouldReduceMotion) {
        ref.current.position.x = Math.cos(offset) * radius;
        ref.current.position.z = Math.sin(offset) * radius;
        ref.current.position.y = 0;
      } else {
        const t = clock.getElapsedTime() * (0.2 / ringLevel) + offset;
        ref.current.position.x = Math.cos(t) * radius;
        ref.current.position.z = Math.sin(t) * radius;
        // Slight vertical bobbing
        ref.current.position.y = Math.sin(t * 2 + offset) * 0.5;
      }
    }
  });

  return (
    <mesh ref={ref} position={[position[0], 0, 0]}>
      <sphereGeometry args={[0.15, 16, 16]} />
      <meshBasicMaterial color={color} />
      <Html distanceFactor={10} zIndexRange={[100, 0]}>
        {/* Replaced per-node backdrop-blur with solid high-contrast background to eliminate fill-rate stutter */}
        <div className="bg-[var(--bg-primary)] border border-[var(--border)] px-2 py-1 rounded text-xs font-mono text-[var(--text-primary)] whitespace-nowrap shadow-[2px_2px_0_rgba(0,0,0,0.8)] select-none hover:border-[var(--accent-cyan)] transition-colors pointer-events-auto">
          {skill}
        </div>
      </Html>
    </mesh>
  );
}

function SkillRings({ shouldReduceMotion }: { shouldReduceMotion: boolean }) {
  const groupRef = useRef<THREE.Group>(null);
  
  // Rotate entire system slowly (frozen on reduced motion)
  useFrame((_, delta) => {
    if (groupRef.current) {
      if (!shouldReduceMotion) {
        groupRef.current.rotation.y += delta * 0.05;
      }
      groupRef.current.rotation.z = 0.2; // Tilt the orbit rings
    }
  });

  const nodes = useMemo(() => {
    const colors = ["#00ffcc", "#8b5cf6", "#ffaa00", "#ff3366", "#00ff88"];
    const result: React.ReactNode[] = [];
    SKILL_CATEGORIES.forEach((category, catIdx) => {
      const radius = 2.5 + category.ringLevel * 1.2;
      const color = colors[catIdx % colors.length];
      
      category.skills.forEach((skill, skillIdx) => {
        const angle = (skillIdx / category.skills.length) * Math.PI * 2;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        
        result.push(
          <SkillNode
            key={`${category.id}-${skill}`}
            position={[x, 0, z]}
            skill={skill}
            color={color}
            ringLevel={category.ringLevel}
            shouldReduceMotion={shouldReduceMotion}
          />
        );
      });
      
      // Ring path
      result.push(
        <mesh key={`ring-${category.id}`} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[radius - 0.02, radius + 0.02, 64]} />
          <meshBasicMaterial color={color} transparent opacity={0.1} side={THREE.DoubleSide} />
        </mesh>
      );
    });
    return result;
  }, [shouldReduceMotion]);

  return (
    <group ref={groupRef}>
      {/* Central Core */}
      <mesh>
        <sphereGeometry args={[1, 32, 32]} />
        <meshBasicMaterial color="#050508" wireframe />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.8, 16, 16]} />
        <meshBasicMaterial color="#00ff88" transparent opacity={0.5} />
      </mesh>
      
      {nodes}
    </group>
  );
}

export default function Skills3D() {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldReduceMotion, setShouldReduceMotion] = useState(false);
  const [isInView, setIsInView] = useState(true);

  useEffect(() => {
    const motionMedia = window.matchMedia("(prefers-reduced-motion: reduce)");
    setShouldReduceMotion(motionMedia.matches);

    const handler = (e: MediaQueryListEvent) => setShouldReduceMotion(e.matches);
    motionMedia.addEventListener?.("change", handler);

    // Pause WebGL rendering loop when scrolled off-screen
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(entry.isIntersecting);
      },
      { threshold: 0 }
    );

    if (containerRef.current) {
      observer.observe(containerRef.current);
    }

    return () => {
      observer.disconnect();
      motionMedia.removeEventListener?.("change", handler);
    };
  }, []);

  return (
    <div ref={containerRef} className="w-full h-[600px] relative z-0">
      <Canvas
        frameloop={isInView ? "always" : "never"}
        camera={{ position: [0, 5, 12], fov: 45 }}
        gl={{ antialias: false, powerPreference: "low-power" }}
      >
        <fog attach="fog" args={["#050508", 10, 25]} />
        <OrbitControls enableZoom={false} enablePan={false} autoRotate={isInView && !shouldReduceMotion} autoRotateSpeed={0.5} />
        <SkillRings shouldReduceMotion={shouldReduceMotion} />
      </Canvas>
    </div>
  );
}
