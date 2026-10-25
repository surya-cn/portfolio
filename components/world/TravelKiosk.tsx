"use client";

import { useMemo } from "react";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";

export interface TravelKioskProps {
  position: [number, number, number];
  rotationY?: number;
  currentDistrictName?: string;
}

// Procedural vector schematic map texture for the interactive kiosk screen
function createKioskMapTexture() {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 384;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  // Dark slate cyber background (luminance >= 0.08)
  ctx.fillStyle = "#111827";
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
  ctx.fillText("// INTERACTIVE WAYPOINT MATRIX //", 256, 60);

  // Schematic transit routes and node circles
  // Nodes: City (center bottom), Arcade (top), Valley (right), Skills (left), Contact (top-right)
  const nodes = [
    { name: "CITY BLOCK", x: 256, y: 310, active: true, isCurrent: true, color: "#10b981" },
    { name: "PORTAL PLAZA", x: 256, y: 190, active: true, isCurrent: false, color: "#00f0ff" },
    { name: "ARCADE SECTOR", x: 190, y: 105, active: true, isCurrent: false, color: "#00f0ff" },
    { name: "COMMS TOWER", x: 320, y: 105, active: false, isCurrent: false, color: "#ec4899" },
    { name: "TECH FOUNDRY", x: 90, y: 190, active: false, isCurrent: false, color: "#a855f7" },
    { name: "GREEN VALLEY", x: 420, y: 190, active: false, isCurrent: false, color: "#22c55e" },
  ];

  // Connecting transit lines
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(0, 240, 255, 0.5)";
  // City to Plaza
  ctx.beginPath(); ctx.moveTo(256, 310); ctx.lineTo(256, 190); ctx.stroke();
  // Plaza to Arcade
  ctx.beginPath(); ctx.moveTo(256, 190); ctx.lineTo(190, 105); ctx.stroke();
  // Plaza to Comms
  ctx.strokeStyle = "rgba(100, 116, 139, 0.4)";
  ctx.beginPath(); ctx.moveTo(256, 190); ctx.lineTo(320, 105); ctx.stroke();
  // Plaza to Skills
  ctx.beginPath(); ctx.moveTo(256, 190); ctx.lineTo(90, 190); ctx.stroke();
  // Plaza to Valley
  ctx.beginPath(); ctx.moveTo(256, 190); ctx.lineTo(420, 190); ctx.stroke();

  // Draw node points
  nodes.forEach((n) => {
    // Outer ring
    ctx.fillStyle = n.active ? n.color : "#475569";
    ctx.beginPath();
    ctx.arc(n.x, n.y, 8, 0, Math.PI * 2);
    ctx.fill();

    // Pulse core
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(n.x, n.y, 3, 0, Math.PI * 2);
    ctx.fill();

    // Node label
    ctx.fillStyle = n.active ? "#ffffff" : "#94a3b8";
    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    ctx.fillText(n.name, n.x, n.y + 20);
  });

  // Call to action banner at bottom
  ctx.fillStyle = "rgba(14, 165, 233, 0.25)";
  ctx.fillRect(16, 348, 480, 26);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 1.5;
  ctx.strokeRect(16, 348, 480, 26);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "900 13px monospace";
  ctx.fillText("PRESS [E] TO OPEN TRAVEL MAP", 256, 365);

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
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = "#ffffff";
  ctx.font = "900 38px monospace, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("TRAVEL MAP", 256, 44);

  ctx.fillStyle = "#38bdf8";
  ctx.font = "bold 22px monospace";
  ctx.fillText("SECTOR TRANSIT // [E]", 256, 88);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

let CACHED_KIOSK_MAP_TEX: THREE.Texture | null = null;
let CACHED_KIOSK_NAMEPLATE_TEX: THREE.Texture | null = null;

function getKioskMapTexture(): THREE.Texture {
  if (!CACHED_KIOSK_MAP_TEX) {
    CACHED_KIOSK_MAP_TEX = createKioskMapTexture();
  }
  return CACHED_KIOSK_MAP_TEX;
}

function getKioskNameplateTexture(): THREE.Texture {
  if (!CACHED_KIOSK_NAMEPLATE_TEX) {
    CACHED_KIOSK_NAMEPLATE_TEX = createKioskNameplateTexture();
  }
  return CACHED_KIOSK_NAMEPLATE_TEX;
}

export default function TravelKiosk({
  position,
  rotationY = 0,
}: TravelKioskProps) {
  const mapTex = useMemo(() => getKioskMapTexture(), []);
  const nameplateTex = useMemo(() => getKioskNameplateTexture(), []);

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Heavy Base Plinth with Rapier cuboid collider */}
      <RigidBody type="fixed" colliders={false} position={[0, 0.6, 0]}>
        <CuboidCollider args={[0.45, 0.6, 0.35]} />

        {/* Base Footing */}
        <mesh position={[0, -0.52, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 0.16, 0.7]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
        </mesh>

        {/* Slanted Pedestal Column (angled 15 degrees back) */}
        <mesh position={[0, -0.05, -0.05]} rotation={[-0.25, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.5, 0.85, 0.28]} />
          <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.3} />
        </mesh>

        {/* Emissive vertical accent strips on column */}
        <mesh position={[-0.26, -0.05, -0.05]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[0.03, 0.82, 0.29]} />
          <meshBasicMaterial color="#00f0ff" toneMapped={false} />
        </mesh>
        <mesh position={[0.26, -0.05, -0.05]} rotation={[-0.25, 0, 0]}>
          <boxGeometry args={[0.03, 0.82, 0.29]} />
          <meshBasicMaterial color="#00f0ff" toneMapped={false} />
        </mesh>

        {/* Angled Console Head / Screen Bezel (Tilted 35 degrees from vertical for easy reading) */}
        <mesh position={[0, 0.46, 0.05]} rotation={[-0.6, 0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.92, 0.66, 0.12]} />
          <meshStandardMaterial color="#273244" metalness={0.9} roughness={0.25} />
        </mesh>

        {/* Interactive Holographic Map Screen Face */}
        <mesh position={[0, 0.46, 0.115]} rotation={[-0.6, 0, 0]}>
          <planeGeometry args={[0.86, 0.6]} />
          <meshBasicMaterial map={mapTex} toneMapped={false} />
        </mesh>

        {/* Screen Glass Glow / Rim Trim */}
        <mesh position={[0, 0.46, 0.118]} rotation={[-0.6, 0, 0]}>
          <ringGeometry args={[0.42, 0.44, 4]} />
          <meshBasicMaterial color="#38bdf8" toneMapped={false} />
        </mesh>

        {/* Overhead Nameplate Stand (Mounted firmly on top of console) */}
        <mesh position={[0, 0.82, -0.1]} rotation={[-0.15, 0, 0]}>
          <boxGeometry args={[0.74, 0.2, 0.08]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} />
        </mesh>
        <mesh position={[0, 0.82, -0.055]} rotation={[-0.15, 0, 0]}>
          <planeGeometry args={[0.72, 0.18]} />
          <meshBasicMaterial map={nameplateTex} toneMapped={false} fog={false} />
        </mesh>
        <mesh position={[0, 0.82, -0.145]} rotation={[-0.15, Math.PI, 0]}>
          <planeGeometry args={[0.72, 0.18]} />
          <meshBasicMaterial map={nameplateTex} toneMapped={false} fog={false} />
        </mesh>
      </RigidBody>
    </group>
  );
}
