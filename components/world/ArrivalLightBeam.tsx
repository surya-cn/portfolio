"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface ArrivalLightBeamProps {
  position: [number, number, number];
  themeColor?: string;
  onComplete?: () => void;
}

// =========================================================================
// VERTICAL CYLINDRICAL BEAM ADDITIVE SHADER
// Cyan-white additive gradient, brightest at floor (v=0) and fading upward (v=1)
// =========================================================================
const BEAM_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vWorldPos;
  void main() {
    vUv = uv;
    vec4 worldPos = modelMatrix * vec4(position, 1.0);
    vWorldPos = worldPos.xyz;
    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`;

const BEAM_FRAGMENT_SHADER = /* glsl */ `
  uniform float uOpacity;
  uniform float uTime;
  uniform vec3 uColorBottom; // Cyan-white core
  uniform vec3 uColorTop;    // Cyan fade
  varying vec2 vUv;
  varying vec3 vWorldPos;

  void main() {
    // Height gradient: brightest at floor (vUv.y = 0), fading smoothly to 0 at top (vUv.y = 1)
    float heightFade = pow(1.0 - vUv.y, 1.8);

    // Subtle vertical scan energy lines
    float scanPattern = sin(vUv.y * 35.0 - uTime * 8.0) * 0.12 + 0.88;
    float verticalSheen = sin(vUv.x * 12.0 + uTime * 3.0) * 0.15 + 0.85;

    // Rim highlight on cylinder edges for volumetric cylinder feel
    vec3 col = mix(uColorBottom, uColorTop, vUv.y * 0.7) * scanPattern * verticalSheen;
    float alpha = heightFade * uOpacity * 0.82;

    gl_FragColor = vec4(col, alpha);
  }
`;

export default function ArrivalLightBeam({
  position,
  themeColor = "#22d3ee",
  onComplete,
}: ArrivalLightBeamProps) {
  const groupRef = useRef<THREE.Group>(null);
  const cylinderRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Mesh>(null);
  const particlesRef = useRef<THREE.Points>(null);
  const startTimeRef = useRef<number>(performance.now());

  // Set window beam center for automated alignment verification and provide trigger hook (E2E only)
  if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
    (window as unknown as { __arrivalBeamCenter?: [number, number] }).__arrivalBeamCenter = [
      position[0],
      position[2],
    ];
    (window as unknown as { __triggerArrivalEffect?: () => void }).__triggerArrivalEffect = () => {
      startTimeRef.current = performance.now();
      if (groupRef.current) groupRef.current.visible = true;
    };
  }

  // Cyan-white additive cylinder shader
  const beamMaterial = useMemo(() => {
    return new THREE.ShaderMaterial({
      uniforms: {
        uOpacity: { value: 1.0 },
        uTime: { value: 0 },
        uColorBottom: { value: new THREE.Color("#e0f2fe") }, // Brilliant white-cyan
        uColorTop: { value: new THREE.Color(themeColor) },    // Vibrant cyan
      },
      vertexShader: BEAM_VERTEX_SHADER,
      fragmentShader: BEAM_FRAGMENT_SHADER,
      transparent: true,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
  }, [themeColor]);

  // 60 Rising particles initialized inside cylinder radius ~0.9m
  const particleCount = 60;
  const particleData = useMemo(() => {
    const positions = new Float32Array(particleCount * 3);
    const speeds = new Float32Array(particleCount);
    const offsets = new Float32Array(particleCount);

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 0.85; // within 0.85m radius
      positions[i * 3 + 0] = Math.cos(angle) * r;
      positions[i * 3 + 1] = Math.random() * 6.5; // distributed height
      positions[i * 3 + 2] = Math.sin(angle) * r;
      speeds[i] = 3.5 + Math.random() * 3.0; // 3.5m/s to 6.5m/s rise speed
      offsets[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    return { geo, positions, speeds, offsets };
  }, []);

  const particleMat = useMemo(() => {
    return new THREE.PointsMaterial({
      color: new THREE.Color("#67e8f9"),
      size: 0.08,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
  }, []);

  useFrame((state) => {
    const elapsed = (performance.now() - startTimeRef.current) / 1000;
    const TOTAL_DURATION = 1.6;

    if (elapsed > TOTAL_DURATION) {
      if (groupRef.current) groupRef.current.visible = false;
      onComplete?.();
      return;
    }

    if (groupRef.current) groupRef.current.visible = true;

    // 1. Beam grows upward from 0 to 7m height in first 0.35s
    const growProgress = Math.min(1.0, elapsed / 0.35);
    const easedGrow = THREE.MathUtils.smoothstep(growProgress, 0, 1);

    // 2. Beam fades out from 1.1s to 1.6s
    const fadeOutProgress = elapsed > 1.1 ? Math.min(1.0, (elapsed - 1.1) / 0.5) : 0.0;
    const currentOpacity = (1.0 - fadeOutProgress) * Math.min(1.0, elapsed / 0.15);

    beamMaterial.uniforms.uTime.value = state.clock.getElapsedTime();
    beamMaterial.uniforms.uOpacity.value = currentOpacity;

    if (cylinderRef.current) {
      // Scale height from 0 to full 7.0m, keeping base anchored at floor y=0
      cylinderRef.current.scale.set(1.0, easedGrow, 1.0);
      cylinderRef.current.position.y = (7.0 * easedGrow) / 2;
    }

    // 3. Glowing Floor Ring at base
    if (ringRef.current) {
      const ringMat = ringRef.current.material as THREE.MeshBasicMaterial;
      if (ringMat) {
        ringMat.opacity = currentOpacity * 0.95;
      }
      const ringPulse = 1.0 + Math.sin(elapsed * 12.0) * 0.04;
      ringRef.current.scale.set(ringPulse, ringPulse, 1.0);
    }

    // 4. Rising Particles inside beam
    if (particlesRef.current) {
      const posAttr = particleData.geo.getAttribute("position") as THREE.BufferAttribute;
      const posArray = posAttr.array as Float32Array;

      for (let i = 0; i < particleCount; i++) {
        // Advance particle height
        posArray[i * 3 + 1] += particleData.speeds[i] * 0.016;
        if (posArray[i * 3 + 1] > 7.0 * easedGrow) {
          posArray[i * 3 + 1] = 0.05; // Reset to floor
        }
      }
      posAttr.needsUpdate = true;
      particleMat.opacity = currentOpacity * 0.85;
    }
  });

  return (
    <group ref={groupRef} position={position}>
      {/* Glowing Floor Ring at base (radius ~0.9m) */}
      <mesh
        ref={ringRef}
        position={[0, 0.02, 0]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <ringGeometry args={[0.75, 1.05, 48]} />
        <meshBasicMaterial
          color="#a5f3fc"
          transparent
          opacity={0.9}
          blending={THREE.AdditiveBlending}
          side={THREE.DoubleSide}
          depthWrite={false}
          toneMapped={false}
          polygonOffset={true}
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Vertical Cylindrical Beam: Radius 0.9m, Height 7.0m */}
      <mesh
        ref={cylinderRef}
        position={[0, 3.5, 0]}
        material={beamMaterial}
      >
        <cylinderGeometry args={[0.9, 0.9, 7.0, 32, 1, true]} />
      </mesh>

      {/* Up to 60 Rising Particles */}
      <points
        ref={particlesRef}
        geometry={particleData.geo}
        material={particleMat}
      />
    </group>
  );
}
