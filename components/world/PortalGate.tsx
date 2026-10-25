"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";

interface PortalGateProps {
  position: [number, number, number];
  rotationY?: number;
  districtId: string;
  name: string;
  subtitle?: string;
  isActive: boolean;
  dayFactor: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onPortalEnter?: (districtId: string) => void;
  onPreload?: (districtId: string) => void;
}

// Procedural swirling vortex texture for active portals
function createSwirlTexture() {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#000000";
  ctx.fillRect(0, 0, 256, 256);

  // Draw spiral arms with cyan and magenta gradient
  const cx = 128;
  const cy = 128;
  const maxR = 120;

  for (let arm = 0; arm < 4; arm++) {
    const baseAngle = (arm * Math.PI) / 2;
    for (let r = 8; r < maxR; r += 2) {
      const angle = baseAngle + r * 0.08;
      const x = cx + Math.cos(angle) * r;
      const y = cy + Math.sin(angle) * r;

      const alpha = Math.sin((r / maxR) * Math.PI) * 0.85;
      ctx.fillStyle = arm % 2 === 0 ? `rgba(0, 240, 255, ${alpha})` : `rgba(240, 0, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(x, y, 4 + r * 0.04, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Soft glowing center
  const centerGrad = ctx.createRadialGradient(cx, cy, 0, cx, cy, 50);
  centerGrad.addColorStop(0, "rgba(255, 255, 255, 1.0)");
  centerGrad.addColorStop(0.4, "rgba(0, 240, 255, 0.8)");
  centerGrad.addColorStop(1, "rgba(0, 0, 0, 0)");
  ctx.fillStyle = centerGrad;
  ctx.fillRect(0, 0, 256, 256);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Procedural glowing nameplate texture (unlit, legible day & night)
function createPortalNameplateTexture(name: string, subtitle: string, isActive: boolean) {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#030712";
  ctx.fillRect(0, 0, 512, 128);

  const borderColor = isActive ? "#00f0ff" : "#64748b";
  ctx.strokeStyle = borderColor;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 36px monospace, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name.toUpperCase(), 256, 46);

  ctx.fillStyle = isActive ? "#38bdf8" : "#94a3b8";
  ctx.font = "bold 20px monospace";
  ctx.fillText(subtitle.toUpperCase(), 256, 88);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

let CACHED_SWIRL_TEX: THREE.Texture | null = null;
const CACHED_NAMEPLATE_TEX = new Map<string, THREE.Texture>();

function getSwirlTexture(): THREE.Texture {
  if (!CACHED_SWIRL_TEX) {
    CACHED_SWIRL_TEX = createSwirlTexture();
  }
  return CACHED_SWIRL_TEX;
}

function getPortalNameplateTexture(name: string, subtitle: string, isActive: boolean): THREE.Texture {
  const key = `${name}_${subtitle}_${isActive}`;
  if (!CACHED_NAMEPLATE_TEX.has(key)) {
    CACHED_NAMEPLATE_TEX.set(key, createPortalNameplateTexture(name, subtitle, isActive));
  }
  return CACHED_NAMEPLATE_TEX.get(key)!;
}

export default function PortalGate({
  position,
  rotationY = 0,
  districtId,
  name,
  subtitle,
  isActive,
  playerPosRef,
  onPortalEnter,
  onPreload,
}: PortalGateProps) {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const swirlDiscRef = useRef<THREE.Mesh>(null);

  const hasPreloaded = useRef(false);
  const hasTriggeredEnter = useRef(false);

  const defaultSub = isActive ? "⚡ PORTAL ACTIVE // ENTER TO WARP" : "[COMING SOON // SECTOR DORMANT]";
  const subText = subtitle || defaultSub;

  const swirlTex = useMemo(() => (isActive ? getSwirlTexture() : null), [isActive]);
  const nameplateTex = useMemo(
    () => getPortalNameplateTexture(name, subText, isActive),
    [name, subText, isActive]
  );

  // Animate swirl & check trigger proximity in useFrame
  useFrame((_, delta) => {
    if (isActive) {
      if (outerRingRef.current) outerRingRef.current.rotation.z += delta * 0.8;
      if (innerRingRef.current) innerRingRef.current.rotation.z -= delta * 1.2;
      if (swirlDiscRef.current) swirlDiscRef.current.rotation.z += delta * 1.5;
    }

    if (!playerPosRef?.current) return;
    const p = playerPosRef.current;

    // Distance to this portal gate center
    const dist = Math.hypot(p.x - position[0], p.z - position[2]);

    // Preload destination when within 25 meters
    if (isActive && dist < 25 && !hasPreloaded.current) {
      hasPreloaded.current = true;
      if (onPreload) onPreload(districtId);
    }

    // Walking into active portal trigger (within 1.75m radius and near opening)
    if (isActive && dist < 1.75 && !hasTriggeredEnter.current) {
      hasTriggeredEnter.current = true;
      if (onPortalEnter) onPortalEnter(districtId);
    } else if (dist >= 3.5) {
      hasTriggeredEnter.current = false;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Heavy Structural Arch Pillars with Rapier Colliders */}
      {/* Left Pillar */}
      <RigidBody type="fixed" colliders={false} position={[-2.4, 0, 0]}>
        <CuboidCollider args={[0.35, 2.6, 0.45]} position={[0, 2.6, 0]} />
        <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 5.2, 0.9]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Neon vertical accent strip */}
        <mesh position={[0.36, 2.6, 0]}>
          <planeGeometry args={[0.08, 4.8]} />
          <meshBasicMaterial color={isActive ? "#00f0ff" : "#475569"} toneMapped={false} />
        </mesh>
      </RigidBody>

      {/* Right Pillar */}
      <RigidBody type="fixed" colliders={false} position={[2.4, 0, 0]}>
        <CuboidCollider args={[0.35, 2.6, 0.45]} position={[0, 2.6, 0]} />
        <mesh position={[0, 2.6, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.7, 5.2, 0.9]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
        </mesh>
        {/* Neon vertical accent strip */}
        <mesh position={[-0.36, 2.6, 0]}>
          <planeGeometry args={[0.08, 4.8]} />
          <meshBasicMaterial color={isActive ? "#00f0ff" : "#475569"} toneMapped={false} />
        </mesh>
      </RigidBody>

      {/* Top Lintel Beam */}
      <mesh position={[0, 4.9, 0]}>
        <boxGeometry args={[5.5, 0.6, 0.9]} />
        <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.3} />
      </mesh>

      {/* Glowing Emissive Nameplate (Above arch, unlit, legible day and night) */}
      <mesh position={[0, 5.7, 0.1]}>
        <boxGeometry args={[3.8, 0.9, 0.12]} />
        <meshStandardMaterial color="#090d16" metalness={0.8} />
      </mesh>
      <mesh position={[0, 5.7, 0.17]}>
        <planeGeometry args={[3.7, 0.82]} />
        <meshBasicMaterial map={nameplateTex} toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[0, 5.7, -0.17]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[3.7, 0.82]} />
        <meshBasicMaterial map={nameplateTex} toneMapped={false} fog={false} />
      </mesh>

      {/* PORTAL INTERIOR */}
      {isActive ? (
        <>
          {/* Swirling Outer Ring (Cyan) */}
          <mesh ref={outerRingRef} position={[0, 2.4, 0]}>
            <torusGeometry args={[1.8, 0.08, 16, 48]} />
            <meshStandardMaterial
              color="#00f0ff"
              emissive="#00f0ff"
              emissiveIntensity={2.5}
              roughness={0.2}
            />
          </mesh>

          {/* Swirling Inner Ring (Magenta) */}
          <mesh ref={innerRingRef} position={[0, 2.4, 0]}>
            <torusGeometry args={[1.5, 0.06, 16, 48]} />
            <meshStandardMaterial
              color="#f000ff"
              emissive="#f000ff"
              emissiveIntensity={2.5}
              roughness={0.2}
            />
          </mesh>

          {/* Swirling Vortex Center Disc */}
          {swirlTex && (
            <mesh ref={swirlDiscRef} position={[0, 2.4, 0]}>
              <circleGeometry args={[1.45, 32]} />
              <meshBasicMaterial
                map={swirlTex}
                transparent
                opacity={0.88}
                blending={THREE.AdditiveBlending}
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )}

          {/* Soft Radial Ambient Glow Sprite */}
          <sprite position={[0, 2.4, 0]} scale={[5.0, 5.0, 1]}>
            <spriteMaterial
              color="#00f0ff"
              transparent
              opacity={0.25}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
            />
          </sprite>

          {/* Rapier Sensor Trigger Volume */}
          <RigidBody type="fixed" colliders={false} position={[0, 2.4, 0]}>
            <CuboidCollider
              args={[1.5, 2.0, 0.7]}
              sensor
              onIntersectionEnter={() => {
                if (onPortalEnter) onPortalEnter(districtId);
              }}
            />
          </RigidBody>
        </>
      ) : (
        <>
          {/* Dormant / Inactive Gate: Dimmed grey ring + Solid Collider blocking entry */}
          <mesh position={[0, 2.4, 0]}>
            <torusGeometry args={[1.7, 0.08, 16, 32]} />
            <meshStandardMaterial color="#334155" roughness={0.7} />
          </mesh>

          {/* Solid Hazard Barrier blocking entry */}
          <RigidBody type="fixed" colliders="cuboid" position={[0, 2.4, 0]}>
            <mesh>
              <boxGeometry args={[3.8, 4.4, 0.4]} />
              <meshStandardMaterial color="#090d16" roughness={0.8} />
            </mesh>
            {/* Caution stripes panel */}
            <mesh position={[0, 0, 0.22]}>
              <planeGeometry args={[3.6, 4.2]} />
              <meshStandardMaterial color="#1e293b" roughness={0.8} />
            </mesh>
          </RigidBody>
        </>
      )}
    </group>
  );
}
