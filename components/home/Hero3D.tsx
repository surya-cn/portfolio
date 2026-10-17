"use client";

import { useRef, useEffect, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, Float, Edges } from "@react-three/drei";
import * as THREE from "three";

function Dodecahedron({ shouldReduceMotion }: { shouldReduceMotion: boolean }) {
  const meshRef = useRef<THREE.Mesh>(null);

  useFrame((state, delta) => {
    if (meshRef.current && !shouldReduceMotion) {
      meshRef.current.rotation.x += delta * 0.2;
      meshRef.current.rotation.y += delta * 0.3;
    }
  });

  return (
    <Float
      speed={shouldReduceMotion ? 0 : 2}
      rotationIntensity={shouldReduceMotion ? 0 : 1.5}
      floatIntensity={shouldReduceMotion ? 0 : 2}
    >
      <mesh ref={meshRef} position={[2.5, 0, 0]}>
        <dodecahedronGeometry args={[2.5]} />
        <meshBasicMaterial color="#050508" transparent opacity={0.8} />
        {/* Neon wireframe edges */}
        <Edges
          linewidth={2}
          threshold={15}
          color="#00ffcc" // accent-cyan
        />
        {/* Inner glow representation using a slightly smaller wireframe */}
        <Edges
          scale={0.98}
          linewidth={1}
          threshold={15}
          color="#8b5cf6" // accent-purple
        />
      </mesh>
    </Float>
  );
}

export default function Hero3D() {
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
    <div ref={containerRef} className="absolute inset-0 z-0 pointer-events-none mix-blend-screen">
      <Canvas
        frameloop={isInView ? "always" : "never"}
        camera={{ position: [0, 0, 8], fov: 45 }}
        gl={{ antialias: false, powerPreference: "low-power" }}
      >
        <fog attach="fog" args={["#050508", 5, 15]} />
        <Stars radius={50} depth={50} count={2000} factor={4} saturation={1} fade speed={shouldReduceMotion ? 0 : 1} />
        <Dodecahedron shouldReduceMotion={shouldReduceMotion} />
      </Canvas>
    </div>
  );
}
