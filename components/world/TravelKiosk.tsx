"use client";

import { useMemo, forwardRef } from "react";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";
import { getAllDistricts } from "@/lib/world/districts";

export interface TravelKioskProps {
  position: [number, number, number];
  rotationY?: number;
  currentDistrictName?: string;
}

// Procedural vector schematic map texture for the interactive kiosk screen
function createKioskMapTexture(currentDistrictId?: string) {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  // Dark slate cyber background (luminance >= 0.18)
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 512, 384);

  // Subtle grid lines
  ctx.strokeStyle = "rgba(56, 189, 248, 0.12)";
  ctx.lineWidth = 1;
  for (let x = 0; x < 512; x += 32) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, 384); ctx.stroke();
  }
  for (let y = 0; y < 384; y += 32) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(512, y); ctx.stroke();
  }

  // Header Title
  ctx.fillStyle = "#38bdf8";
  ctx.font = "900 24px monospace";
  ctx.textAlign = "center";
  ctx.fillText("DISTRICT TRANSIT NETWORK", 256, 38);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 13px monospace";
  ctx.fillText("// ANY-TO-ANY TRANSIT MATRIX //", 256, 60);

  // Derive nodes from the canonical registry
  const districts = getAllDistricts();
  // Layout nodes around center circle
  const centerX = 256;
  const centerY = 200;
  const radius = 110;

  // Connecting radial lines from center hub
  ctx.lineWidth = 2.5;
  districts.forEach((d, i) => {
    const angle = (i / districts.length) * Math.PI * 2 - Math.PI / 2;
    const nx = centerX + Math.cos(angle) * radius;
    const ny = centerY + Math.sin(angle) * radius;

    ctx.strokeStyle = d.isActive ? d.color : "#475569";
    ctx.beginPath();
    ctx.moveTo(centerX, centerY);
    ctx.lineTo(nx, ny);
    ctx.stroke();

    // Node outer dot
    ctx.fillStyle = d.isActive ? d.color : "#334155";
    ctx.beginPath();
    ctx.arc(nx, ny, 10, 0, Math.PI * 2);
    ctx.fill();

    // Inner core
    ctx.fillStyle = d.id === currentDistrictId ? "#ffffff" : d.isActive ? "#e2e8f0" : "#64748b";
    ctx.beginPath();
    ctx.arc(nx, ny, 4, 0, Math.PI * 2);
    ctx.fill();

    // Node label (Type scale >= 14px)
    ctx.fillStyle = d.id === currentDistrictId ? "#38bdf8" : d.isActive ? "#ffffff" : "#94a3b8";
    ctx.font = "bold 12px monospace";
    ctx.textAlign = "center";
    const labelY = ny > centerY ? ny + 20 : ny - 14;
    ctx.fillText(d.name.toUpperCase(), nx, labelY);
  });

  // Center Hub indicator
  ctx.fillStyle = "#00f0ff";
  ctx.beginPath();
  ctx.arc(centerX, centerY, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#090d16";
  ctx.beginPath();
  ctx.arc(centerX, centerY, 6, 0, Math.PI * 2);
  ctx.fill();

  // Call to action banner at bottom
  ctx.fillStyle = "rgba(14, 165, 233, 0.25)";
  ctx.fillRect(16, 342, 480, 30);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 342, 480, 30);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "900 15px monospace";
  ctx.fillText("[E] OPERATE TRANSIT KIOSK", 256, 362);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

// Procedural nameplate texture for top of kiosk stand
function createKioskNameplateTexture() {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = "#00f0ff";
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 120);

  ctx.fillStyle = "#00f0ff";
  ctx.font = "900 36px monospace";
  ctx.textAlign = "center";
  ctx.fillText("TRAVEL KIOSK", 256, 60);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 18px monospace";
  ctx.fillText("ANY-TO-ANY TRANSIT MATRIX", 256, 95);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

let CACHED_KIOSK_MAP_TEX: THREE.Texture | null = null;
let CACHED_KIOSK_NAME_TEX: THREE.Texture | null = null;

function getKioskMapTexture(currentDistrictId?: string): THREE.Texture {
  if (!CACHED_KIOSK_MAP_TEX) {
    CACHED_KIOSK_MAP_TEX = createKioskMapTexture(currentDistrictId);
  }
  return CACHED_KIOSK_MAP_TEX;
}

function getKioskNameplateTexture(): THREE.Texture {
  if (!CACHED_KIOSK_NAME_TEX) {
    CACHED_KIOSK_NAME_TEX = createKioskNameplateTexture();
  }
  return CACHED_KIOSK_NAME_TEX;
}

const TravelKiosk = forwardRef<THREE.Group, TravelKioskProps>(function TravelKiosk(
  { position, rotationY = 0, currentDistrictName }: TravelKioskProps,
  ref
) {
  const mapTexture = useMemo(() => getKioskMapTexture(currentDistrictName), [currentDistrictName]);
  const nameTexture = useMemo(() => getKioskNameplateTexture(), []);

  return (
    <group ref={ref} position={position} rotation={[0, rotationY, 0]}>
      {/* Explicit child anchor node at console center front */}
      <group name="interaction-anchor" position={[0, 1.4, 0.6]} />

      {/* Heavy base stand with physics collider (2x scale) */}
      <RigidBody type="fixed" colliders={false} position={[0, 1.8, 0]}>
        <CuboidCollider args={[1.4, 1.8, 0.9]} />
        <mesh position={[0, -0.8, 0]} receiveShadow>
          <boxGeometry args={[2.4, 1.8, 1.6]} />
          <meshStandardMaterial color="#475569" emissive="#1a2738" emissiveIntensity={0.25} metalness={0.25} roughness={0.5} />
        </mesh>
      </RigidBody>

      {/* Angled Console Top Section (2x scale) */}
      <mesh position={[0, 2.10, 0]} rotation={[-Math.PI / 6, 0, 0]} receiveShadow>
        <boxGeometry args={[2.6, 1.90, 0.4]} />
        <meshStandardMaterial color="#475569" emissive="#1a2738" emissiveIntensity={0.25} metalness={0.25} roughness={0.5} />
      </mesh>

      {/* Glowing Interactive Display Screen (2x scale) */}
      <mesh position={[0, 2.12, 0.16]} rotation={[-Math.PI / 6, 0, 0]}>
        <planeGeometry args={[2.30, 1.64]} />
        <meshBasicMaterial
          map={mapTexture}
          toneMapped={false}
          polygonOffset={true}
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Top Nameplate Bar (2x scale) */}
      <mesh position={[0, 3.10, -0.2]} receiveShadow>
        <boxGeometry args={[2.6, 0.50, 0.24]} />
        <meshStandardMaterial color="#54657a" emissive="#1a2738" emissiveIntensity={0.25} metalness={0.25} roughness={0.4} />
      </mesh>
      <mesh position={[0, 3.10, -0.07]}>
        <planeGeometry args={[2.44, 0.40]} />
        <meshBasicMaterial
          map={nameTexture}
          toneMapped={false}
          polygonOffset={true}
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Subtle Cyan Pedestal Ground Base Light Pool (2x scale) */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.4, 2.2, 32]} />
        <meshBasicMaterial
          color="#00f0ff"
          toneMapped={false}
          transparent
          opacity={0.3}
          depthWrite={false}
          polygonOffset={true}
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>
    </group>
  );
});

export default TravelKiosk;
