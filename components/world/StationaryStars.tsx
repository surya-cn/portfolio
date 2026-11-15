"use client";

import { useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export interface StationaryStarsProps {
  dayFactor?: number;
  twinkle?: boolean;
  radius?: number;
  count?: number;
}

// Mulberry32 deterministic PRNG
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Generate deterministic celestial sphere shell points once
function generateStarData(count: number, radius: number, seed = 0x57a85) {
  const rand = mulberry32(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const sizes = new Float32Array(count);

  // Subtle natural star palette (white, faint blue, faint amber, soft cyan)
  const palette = [
    new THREE.Color("#ffffff"),
    new THREE.Color("#f0f9ff"),
    new THREE.Color("#e0f2fe"),
    new THREE.Color("#bae6fd"),
    new THREE.Color("#fef3c7"),
  ];

  for (let i = 0; i < count; i++) {
    // Archimedes' theorem spherical distribution:
    // y in [-0.15, 1.0] so stars populate celestial dome down to slightly below horizon
    const u = rand();
    const v = rand();
    const yNorm = -0.15 + 1.15 * u;
    const rXZ = Math.sqrt(Math.max(0, 1.0 - yNorm * yNorm));
    const theta = 2.0 * Math.PI * v;

    positions[i * 3 + 0] = radius * rXZ * Math.cos(theta);
    positions[i * 3 + 1] = radius * yNorm;
    positions[i * 3 + 2] = radius * rXZ * Math.sin(theta);

    const c = palette[Math.floor(rand() * palette.length)];
    colors[i * 3 + 0] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;

    // Fixed point sizes on screen: 1.8px to 3.2px
    sizes[i] = 1.8 + rand() * 1.4;
  }

  return { positions, colors, sizes };
}

export default function StationaryStars({
  dayFactor = 1.0,
  twinkle = false,
  radius = 235,
  count = 1200,
}: StationaryStarsProps) {
  const pointsRef = useRef<THREE.Points>(null);
  const materialRef = useRef<THREE.ShaderMaterial>(null);

  // 1. Generate geometry ONCE via seeded PRNG
  const { geometry, starMaterial } = useMemo(() => {
    const data = generateStarData(count, radius);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(data.positions, 3));
    geom.setAttribute("aColor", new THREE.BufferAttribute(data.colors, 3));
    geom.setAttribute("aSize", new THREE.BufferAttribute(data.sizes, 1));

    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uOpacity: { value: 0.0 },
        uTwinkle: { value: twinkle ? 1.0 : 0.0 },
      },
      vertexShader: /* glsl */ `
        attribute float aSize;
        attribute vec3 aColor;
        varying vec3 vColor;

        void main() {
          vColor = aColor;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_Position = projectionMatrix * mvPosition;
          gl_PointSize = aSize;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uOpacity;
        varying vec3 vColor;

        void main() {
          // Soft circular anti-aliased star point
          float dist = length(gl_PointCoord - vec2(0.5));
          if (dist > 0.5) discard;
          float alpha = smoothstep(0.5, 0.15, dist) * uOpacity;
          gl_FragColor = vec4(vColor, alpha);

          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      transparent: true,
      depthWrite: false,
      fog: false,
      blending: THREE.AdditiveBlending,
    });

    return { geometry: geom, starMaterial: mat };
  }, [count, radius, twinkle]);

  // 2. Smooth opacity fade derived from sun elevation (-6 deg threshold)
  useEffect(() => {
    if (!materialRef.current) return;

    // Sun elevation angle in degrees: dayFactor 0.5 = 0 deg, 1.0 = +61.2 deg, 0.0 = -61.2 deg
    const sunElevationDeg = (dayFactor - 0.5) * 122.4;

    // Stars fade in only once the sun is below -6 degrees (civil twilight threshold)
    if (sunElevationDeg >= -6.0) {
      materialRef.current.uniforms.uOpacity.value = 0.0;
      if (pointsRef.current) pointsRef.current.visible = false;
    } else {
      // Fade from 0.0 at -6 deg to 1.0 at -18 deg (astronomical twilight)
      const t = Math.max(0, Math.min(1, (-6.0 - sunElevationDeg) / 12.0));
      const smoothOpacity = t * t * (3.0 - 2.0 * t);
      materialRef.current.uniforms.uOpacity.value = smoothOpacity;
      if (pointsRef.current) pointsRef.current.visible = smoothOpacity > 0.001;
    }
  }, [dayFactor]);

  // 3. Follow camera POSITION only (never rotation)
  useFrame(({ camera }) => {
    if (pointsRef.current) {
      pointsRef.current.position.copy(camera.position);
      pointsRef.current.rotation.set(0, 0, 0);
    }
  });

  return (
    <points
      ref={pointsRef}
      name="stationary-stars-celestial"
      userData={{ justification: "Stationary stars celestial dome" }}
      geometry={geometry}
      material={starMaterial}
      renderOrder={-1}
      frustumCulled={false}
    >
      <primitive ref={materialRef} object={starMaterial} attach="material" />
    </points>
  );
}
