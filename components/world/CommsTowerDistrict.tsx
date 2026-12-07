"use client";

import { useMemo, useRef, useEffect, useState, forwardRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider, CylinderCollider } from "@react-three/rapier";
import * as THREE from "three";
import { InteractionTarget } from "./CharacterController";
import SingleDistrictPortal from "./SingleDistrictPortal";
import TravelKiosk from "./TravelKiosk";
import ArrivalLightBeam from "./ArrivalLightBeam";
import { PortalState } from "./portalState";
import { DISTRICT_REGISTRY } from "@/lib/world/districts";
import { interactionManager } from "@/lib/world/interactionManager";
import { districtStore } from "@/lib/world/districtStore";
import CommsTransmissionSequence from "./CommsTransmissionSequence";
import { commsTransmissionStore } from "@/lib/world/commsTransmissionStore";
import { RESUME_ROUTE } from "@/lib/routes";

// =========================================================================
// TEXTURE GENERATORS FOR POSTBOX & COMMS PROPS
// =========================================================================
let CACHED_POSTBOX_PLATE_TEX: THREE.Texture | null = null;
let CACHED_SERVER_TEX: THREE.Texture | null = null;
let CACHED_ROOF_FACADE_TEX: THREE.Texture | null = null;

function getPostboxPlateTexture(): THREE.Texture {
  if (!CACHED_POSTBOX_PLATE_TEX) {
    if (typeof document === "undefined") return new THREE.Texture();
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 256;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    // Dark brass plate background
    ctx.fillStyle = "#1e1b18";
    ctx.fillRect(0, 0, 512, 256);

    // Gold embossed double pinstripe
    ctx.strokeStyle = "#fbbf24";
    ctx.lineWidth = 6;
    ctx.strokeRect(8, 8, 496, 240);
    ctx.lineWidth = 2;
    ctx.strokeRect(16, 16, 480, 224);

    // Royal cyber insignia
    ctx.fillStyle = "#fbbf24";
    ctx.font = "900 22px monospace";
    ctx.textAlign = "center";
    ctx.fillText("ROYAL CYBER POST", 256, 56);

    ctx.fillStyle = "#fef08a";
    ctx.font = "bold 15px monospace";
    ctx.fillText("HYD RELAY // NODE 040", 256, 88);

    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(40, 108);
    ctx.lineTo(472, 108);
    ctx.stroke();

    ctx.fillStyle = "#38bdf8";
    ctx.font = "900 24px monospace";
    ctx.fillText("PRESS [E] TO DISPATCH", 256, 150);

    ctx.fillStyle = "#94a3b8";
    ctx.font = "bold 14px monospace";
    ctx.fillText("COLLECTIONS: CONTINUOUS UPLINK", 256, 188);
    ctx.fillText("ENCRYPTED TRANSMISSION • ZERO SPAM", 256, 212);

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 8;
    CACHED_POSTBOX_PLATE_TEX = tex;
  }
  return CACHED_POSTBOX_PLATE_TEX;
}

function getServerRackTexture(): THREE.Texture {
  if (!CACHED_SERVER_TEX) {
    if (typeof document === "undefined") return new THREE.Texture();
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    ctx.fillStyle = "#0b1220";
    ctx.fillRect(0, 0, 256, 512);

    // Horizontal rack shelves with blinking LED grids
    for (let y = 16; y < 496; y += 38) {
      ctx.fillStyle = "#1e293b";
      ctx.fillRect(12, y, 232, 32);

      ctx.fillStyle = "#334155";
      ctx.fillRect(16, y + 4, 18, 24);

      // Status LEDs (green, cyan, amber)
      for (let x = 44; x < 230; x += 16) {
        const rand = (x * 13 + y * 7) % 10;
        ctx.fillStyle = rand < 6 ? "#10b981" : rand < 8 ? "#38bdf8" : "#fbbf24";
        ctx.fillRect(x, y + 10, 8, 8);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.anisotropy = 4;
    CACHED_SERVER_TEX = tex;
  }
  return CACHED_SERVER_TEX;
}

function getSkylineFacadeTexture(): THREE.Texture {
  if (!CACHED_ROOF_FACADE_TEX) {
    if (typeof document === "undefined") return new THREE.Texture();
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 512;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, 256, 512);

    // Lit office window grid
    for (let y = 12; y < 500; y += 28) {
      for (let x = 12; x < 244; x += 22) {
        const isLit = (x * 7 + y * 13) % 4 !== 0;
        ctx.fillStyle = isLit ? "#fef08a" : "#0f172a";
        ctx.fillRect(x, y, 14, 18);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(2, 4);
    CACHED_ROOF_FACADE_TEX = tex;
  }
  return CACHED_ROOF_FACADE_TEX;
}

// =========================================================================
// 3D MODEL: TRANSMISSION SPIRE LANDMARK (38m TALL)
// =========================================================================
function TransmissionSpire() {
  const beaconRef = useRef<THREE.Mesh>(null);
  const rackTex = useMemo(() => getServerRackTexture(), []);

  useFrame((state) => {
    if (beaconRef.current) {
      const commsState = commsTransmissionStore.getState();
      if (commsState.isActive) {
        const e = commsState.energy;
        const flash = commsState.flashIntensity;
        const mat = beaconRef.current.material as THREE.MeshBasicMaterial;
        mat.color.set(flash > 0.1 ? "#ffffff" : "#38bdf8");
        mat.opacity = Math.max(0.2, e + flash * 2.0);
        const s = 1.0 + flash * 2.5 + e * 0.5;
        beaconRef.current.scale.set(s, s, s);
      } else {
        const t = state.clock.getElapsedTime();
        // Double flash strobe rhythm every 2 seconds
        const cycle = t % 2.0;
        const flash = (cycle > 0.0 && cycle < 0.12) || (cycle > 0.24 && cycle < 0.36) ? 1.0 : 0.08;
        const mat = beaconRef.current.material as THREE.MeshBasicMaterial;
        mat.color.set("#ec4899");
        mat.opacity = Math.max(0.1, flash);
        beaconRef.current.scale.set(1, 1, 1);
      }
    }
  });

  return (
    <group position={[0, 0, -10]}>
      {/* 4 Base Pillar Colliders */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.5, 7, 0.5]} position={[-3.6, 7, -3.6]} />
        <CuboidCollider args={[0.5, 7, 0.5]} position={[3.6, 7, -3.6]} />
        <CuboidCollider args={[0.5, 7, 0.5]} position={[-3.6, 7, 3.6]} />
        <CuboidCollider args={[0.5, 7, 0.5]} position={[3.6, 7, 3.6]} />
        <CuboidCollider args={[2.5, 1.2, 2.5]} position={[0, 1.2, 0]} />
      </RigidBody>

      {/* Central Equipment Station (Stepped architectural station, L >= 0.18, textured telemetry panels) */}
      {/* 1. Base Stepped Foundation Plinth */}
      <mesh position={[0, 0.2, 0]} receiveShadow>
        <boxGeometry args={[5.2, 0.4, 5.2]} />
        <meshStandardMaterial color="#54657a" roughness={0.7} metalness={0.2} emissive="#1a2738" emissiveIntensity={0.5} />
      </mesh>
      {/* 2. Main Equipment Telemetry Housing */}
      <mesh position={[0, 1.35, 0]} receiveShadow>
        <boxGeometry args={[4.4, 1.9, 4.4]} />
        <meshStandardMaterial
          color="#607289"
          map={rackTex}
          roughness={0.4}
          metalness={0.2}
          emissive="#1a2636"
          emissiveIntensity={0.6}
        />
      </mesh>
      {/* 3. Upper Louver Vent Cap */}
      <mesh position={[0, 2.35, 0]}>
        <boxGeometry args={[4.6, 0.1, 4.6]} />
        <meshStandardMaterial color="#54657a" metalness={0.7} roughness={0.3} />
      </mesh>
      {/* 4. Cyan Luminous Telemetry Display Stripe facing approach (+Z side) */}
      <mesh position={[0, 1.8, 2.21]}>
        <boxGeometry args={[3.6, 0.08, 0.02]} />
        <meshBasicMaterial color="#38bdf8" toneMapped={false} />
      </mesh>
      {/* 5. Pink Hazard Trim Line */}
      <mesh position={[0, 0.45, 2.21]}>
        <boxGeometry args={[4.2, 0.05, 0.02]} />
        <meshBasicMaterial color="#ec4899" toneMapped={false} />
      </mesh>
      {/* Accent Conduit on Plinth Top */}
      <mesh position={[0, 2.42, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.6, 1.8, 32]} />
        <meshBasicMaterial color="#ec4899" toneMapped={false} />
      </mesh>

      {/* 4 Diagonal Lattice Pylons (Rising from y=0 to y=24) */}
      {[
        { x: -3.6, z: -3.6, rotZ: -0.12, rotX: 0.12 },
        { x: 3.6, z: -3.6, rotZ: 0.12, rotX: 0.12 },
        { x: -3.6, z: 3.6, rotZ: -0.12, rotX: -0.12 },
        { x: 3.6, z: 3.6, rotZ: 0.12, rotX: -0.12 },
      ].map((leg, idx) => (
        <group key={`pylon-leg-${idx}`} position={[leg.x, 0, leg.z]}>
          <mesh position={[leg.x > 0 ? -1.4 : 1.4, 12, leg.z > 0 ? -1.4 : 1.4]} rotation={[leg.rotX, 0, leg.rotZ]}>
            <cylinderGeometry args={[0.18, 0.32, 24.5, 8]} />
            <meshStandardMaterial color="#475569" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      ))}

      {/* Horizontal Structural Ring Platforms */}
      {[7, 14, 21, 26].map((h, i) => {
        const scale = 1 - (h / 32) * 0.65;
        return (
          <group key={`ring-${i}`} position={[0, h, 0]}>
            <mesh>
              <boxGeometry args={[7.2 * scale, 0.4, 7.2 * scale]} />
              <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
            </mesh>
            {/* Warning neon perimeter on lower rings */}
            <mesh position={[0, 0, 3.62 * scale]}>
              <boxGeometry args={[7.2 * scale, 0.08, 0.04]} />
              <meshBasicMaterial color="#ec4899" toneMapped={false} />
            </mesh>
          </group>
        );
      })}

      {/* Cross Lattice Struts */}
      {[3.5, 10.5, 17.5].map((my, i) => (
        <group key={`cross-${i}`} position={[0, my, 0]}>
          <mesh rotation={[0, 0, 0.78]}>
            <cylinderGeometry args={[0.06, 0.06, 5.5, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh rotation={[0, 0, -0.78]}>
            <cylinderGeometry args={[0.06, 0.06, 5.5, 6]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
        </group>
      ))}

      {/* Microwave Drum Dishes */}
      <group position={[-1.6, 15, 1.2]} rotation={[0, -0.5, 0]}>
        <mesh>
          <cylinderGeometry args={[1.1, 1.1, 0.6, 24]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>
      <group position={[1.8, 22, -0.8]} rotation={[0, 2.2, 0]}>
        <mesh>
          <cylinderGeometry args={[0.9, 0.9, 0.5, 24]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.6} roughness={0.3} />
        </mesh>
      </group>

      {/* Upper Central Spire Mast (y = 26 to 38) */}
      <mesh position={[0, 32, 0]}>
        <cylinderGeometry args={[0.12, 0.45, 12, 12]} />
        <meshStandardMaterial color="#cbd5e1" metalness={0.95} roughness={0.1} />
      </mesh>

      {/* Lightning Rod Tip (y = 38 to 41) */}
      <mesh position={[0, 39.5, 0]}>
        <cylinderGeometry args={[0.02, 0.08, 3.0, 8]} />
        <meshStandardMaterial color="#fef08a" metalness={0.95} roughness={0.1} />
      </mesh>

      {/* Blinking Top Beacon Strobe */}
      <mesh ref={beaconRef} position={[0, 38.2, 0]}>
        <sphereGeometry args={[0.35, 16, 16]} />
        <meshBasicMaterial color="#ec4899" transparent opacity={0.9} toneMapped={false} />
      </mesh>
    </group>
  );
}

// =========================================================================
// 3D MODEL: SMALL SLIDING DISPATCH CARD (Slides out of postbox aperture)
// =========================================================================
function PostboxDispatchCard({ isActive }: { isActive: boolean }) {
  const cardGroupRef = useRef<THREE.Group>(null);
  const animProgress = useRef(0);
  const [sendStatus, setSendStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");

  useEffect(() => {
    const handleStatus = (e: Event) => {
      const customEvent = e as CustomEvent<{ status: "idle" | "sending" | "sent" | "error" }>;
      if (customEvent.detail?.status) {
        setSendStatus(customEvent.detail.status);
      }
    };
    window.addEventListener("contact-send-status", handleStatus);
    return () => window.removeEventListener("contact-send-status", handleStatus);
  }, []);

  useFrame((_, delta) => {
    if (!cardGroupRef.current) return;
    const target = isActive && sendStatus !== "sent" ? 1.0 : 0.0;
    animProgress.current = THREE.MathUtils.damp(animProgress.current, target, 7, delta);

    // Eases smoothly out from aperture slot at [0, 1.36, 0.38] to [0, 1.25, 0.46]
    cardGroupRef.current.position.y = THREE.MathUtils.lerp(1.36, 1.25, animProgress.current);
    cardGroupRef.current.position.z = THREE.MathUtils.lerp(0.38, 0.46, animProgress.current);
    cardGroupRef.current.rotation.x = THREE.MathUtils.lerp(0, -0.12, animProgress.current);
    cardGroupRef.current.visible = animProgress.current > 0.005;
  });

  return (
    <group ref={cardGroupRef} position={[0, 1.36, 0.38]} visible={false}>
      {/* Small metallic dispatch card: 28cm wide, 16cm tall, 3mm thin (17cm above notice plate!) */}
      <mesh castShadow receiveShadow>
        <boxGeometry args={[0.28, 0.16, 0.003]} />
        <meshStandardMaterial
          color="#0f172a"
          metalness={0.8}
          roughness={0.25}
          emissive={sendStatus === "sending" ? "#38bdf8" : "#000000"}
          emissiveIntensity={sendStatus === "sending" ? 0.4 : 0}
        />
      </mesh>
      {/* Polished gold frame border */}
      <mesh position={[0, 0, 0.002]}>
        <planeGeometry args={[0.26, 0.14]} />
        <meshBasicMaterial color="#fbbf24" wireframe />
      </mesh>
    </group>
  );
}

// =========================================================================
// 3D MODEL: STREET POSTBOX AT TOWER BASE ([0, 0, -4.0])
// =========================================================================
const StreetPostbox = forwardRef<THREE.Group, { isPostboxActive?: boolean }>(
  function StreetPostbox({ isPostboxActive }, ref) {
    const plateTex = useMemo(() => getPostboxPlateTexture(), []);

    return (
      <group ref={ref} position={[0, 0, -4.0]}>
        {/* Explicit child anchor node on postbox face */}
        <group name="interaction-anchor" position={[0, 1.1, 0.45]} />
        {/* Rapier Physics Collider for Postbox Pillar */}
        <RigidBody type="fixed" colliders={false}>
          <CylinderCollider args={[0.8, 0.46]} position={[0, 0.8, 0]} />

        {/* 1. Base Stepped Foundation Plinth */}
        <mesh position={[0, 0.08, 0]} receiveShadow>
          <cylinderGeometry args={[0.54, 0.58, 0.16, 24]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.4} />
        </mesh>

        {/* 2. Main Cylindrical Pillar Body (Deep British / Cyber Carmine Red) */}
        <mesh position={[0, 0.82, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.42, 0.45, 1.32, 28]} />
          <meshStandardMaterial color="#991b1b" metalness={0.3} roughness={0.45} />
        </mesh>

        {/* 3. Gold Embellishment Rings */}
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.44, 0.44, 0.03, 28]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} />
        </mesh>
        <mesh position={[0, 1.44, 0]}>
          <cylinderGeometry args={[0.44, 0.44, 0.03, 28]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} />
        </mesh>

        {/* 4. Domed Top Cap */}
        <mesh position={[0, 1.54, 0]} castShadow>
          <sphereGeometry args={[0.43, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2]} />
          <meshStandardMaterial color="#7f1d1d" metalness={0.4} roughness={0.4} />
        </mesh>
        {/* Decorative Crown Finial */}
        <mesh position={[0, 1.74, 0]}>
          <sphereGeometry args={[0.07, 16, 16]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.15} />
        </mesh>

        {/* 5. Mail Drop Slot Aperture (Facing South at player approach) */}
        <group position={[0, 1.36, 0.415]}>
          {/* Black Recessed Slot Opening */}
          <mesh>
            <boxGeometry args={[0.34, 0.07, 0.04]} />
            <meshStandardMaterial color="#050811" roughness={0.9} />
          </mesh>
          {/* Weather Flap (Angled Brass Lip) */}
          <mesh position={[0, 0.04, 0.015]} rotation={[-0.3, 0, 0]}>
            <boxGeometry args={[0.36, 0.035, 0.015]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.25} />
          </mesh>
        </group>

        {/* Small Dispatch Card sliding smoothly out of the slot aperture */}
        <PostboxDispatchCard isActive={Boolean(isPostboxActive)} />

        {/* 6. Flat Backing Boss: Clears cylinder chord so plate is 100% flat and unobstructed, centered under slot */}
        <mesh position={[0, 0.92, 0.435]}>
          <boxGeometry args={[0.48, 0.28, 0.05]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Decorative Brass Frame around Notice Plate */}
        <mesh position={[0, 0.92, 0.460]}>
          <boxGeometry args={[0.45, 0.25, 0.006]} />
          <meshStandardMaterial color="#fbbf24" metalness={0.85} roughness={0.2} />
        </mesh>
        {/* Front Collection Notice Plate with polygonOffset to guarantee zero clipping */}
        <mesh position={[0, 0.92, 0.464]}>
          <planeGeometry args={[0.44, 0.24]} />
          <meshBasicMaterial
            map={plateTex}
            toneMapped={false}
            polygonOffset
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>
      </RigidBody>
    </group>
  );
});

// =========================================================================
// 3D MODEL: TELEMETRY EQUIPMENT CABINETS
// =========================================================================
/** The rooftop server racks; every one of them serves the resume (interact to download). */
const TELEMETRY_RACKS: { position: [number, number, number]; rotationY: number }[] = [
  { position: [-8.5, 0, -2], rotationY: 0.35 },
  { position: [-9.6, 0, -0.6], rotationY: 0.35 },
  { position: [8.5, 0, -2], rotationY: -0.35 },
  { position: [9.6, 0, -0.6], rotationY: -0.35 },
];

/** Opens the resume download (/resume redirects to the current link) without leaving the world. */
function downloadResume() {
  // no "noopener" feature here: with it window.open always returns null, hiding a blocked popup
  const tab = window.open(RESUME_ROUTE, "_blank");
  if (tab) tab.opener = null;
  else window.location.assign(RESUME_ROUTE);
}

const TelemetryRack = forwardRef<THREE.Group, { position: [number, number, number]; rotationY?: number }>(function TelemetryRack(
  { position, rotationY = 0 },
  ref
) {
  const rackTex = useMemo(() => getServerRackTexture(), []);

  return (
    <group ref={ref} position={position} rotation={[0, rotationY, 0]}>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, 1.25, 0]} castShadow receiveShadow>
          <boxGeometry args={[1.2, 2.5, 0.9]} />
          <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Front Rack Face with Glowing Server Texture */}
        <mesh position={[0, 1.25, 0.455]}>
          <planeGeometry args={[1.1, 2.38]} />
          <meshBasicMaterial map={rackTex} toneMapped={false} />
        </mesh>
        {/* Overhead status light */}
        <mesh position={[0, 2.52, 0.35]}>
          <sphereGeometry args={[0.04, 8, 8]} />
          <meshBasicMaterial color="#38bdf8" toneMapped={false} />
        </mesh>
      </RigidBody>
    </group>
  );
});

// =========================================================================
// 3D MODEL: SATELLITE DISH TERMINAL
// =========================================================================
function SatelliteDishTerminal({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, 0.25, 0]}>
          <cylinderGeometry args={[1.2, 1.3, 0.5, 16]} />
          <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
        </mesh>
        {/* Pedestal Shaft */}
        <mesh position={[0, 1.1, 0]}>
          <cylinderGeometry args={[0.14, 0.18, 1.4, 12]} />
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.2} />
        </mesh>
        {/* Parabolic Dish (Angled skyward at 40 deg towards south-west) */}
        <group position={[0, 1.9, 0]} rotation={[0.65, 0.8, 0]}>
          <mesh castShadow receiveShadow>
            <cylinderGeometry args={[1.5, 0.4, 0.35, 24, 1, true]} />
            <meshStandardMaterial color="#e2e8f0" metalness={0.5} roughness={0.35} side={THREE.DoubleSide} />
          </mesh>
          {/* Sub-reflector feed horn */}
          <mesh position={[0, 0.65, 0]}>
            <coneGeometry args={[0.12, 0.35, 12]} />
            <meshStandardMaterial color="#fbbf24" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
      </RigidBody>
    </group>
  );
}

// =========================================================================
// 3D MODEL: SKYLINE HORIZON PERIMETER BUILDINGS
// =========================================================================
function SkylineBuilding({
  position,
  size,
  facadeMat,
}: {
  position: [number, number, number];
  size: [number, number, number];
  facadeMat: THREE.Material;
}) {
  const [w, h, d] = size;
  return (
    <group position={[position[0], h / 2 - 12, position[2]]}>
      <mesh material={facadeMat} receiveShadow>
        <boxGeometry args={[w, h, d]} />
      </mesh>
      {/* Roof edge trim */}
      <mesh position={[0, h / 2 + 0.15, 0]}>
        <boxGeometry args={[w + 0.2, 0.3, d + 0.2]} />
        <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.4} />
      </mesh>
      {/* Red Obstruction Beacon on Roof Corner */}
      <mesh position={[w / 2 - 1, h / 2 + 1.2, d / 2 - 1]}>
        <cylinderGeometry args={[0.04, 0.08, 1.8, 8]} />
        <meshStandardMaterial color="#475569" metalness={0.8} />
      </mesh>
      <mesh position={[w / 2 - 1, h / 2 + 2.2, d / 2 - 1]}>
        <sphereGeometry args={[0.12, 8, 8]} />
        <meshBasicMaterial color="#ef4444" toneMapped={false} />
      </mesh>
    </group>
  );
}

// =========================================================================
// MAIN COMMS TOWER DISTRICT COMPONENT
// =========================================================================
export default function CommsTowerDistrict({
  dayFactor = 1.0,
  playerPosRef,
  onPortalEnter,
  onPreloadDistrict,
  onInteractionTrigger,
  activeInteraction,
  portalState = "OFF",
  targetDistrictId = null,
  uBoot = 0,
  isArrivalLocked = false,
}: {
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onPortalEnter?: (districtId: string) => void;
  onPreloadDistrict?: (districtId: string) => void;
  onInteractionTrigger: (target: InteractionTarget | null) => void;
  activeInteraction?: InteractionTarget | null;
  onCloseInteraction: (reason?: "esc" | "gesture") => void;
  portalState?: PortalState;
  targetDistrictId?: string | null;
  uBoot?: number;
  isArrivalLocked?: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const kioskRef = useRef<THREE.Group>(null);
  const postboxRef = useRef<THREE.Group>(null);
  const rackRefs = useRef<(THREE.Group | null)[]>([]);

  // Skyline facade texture and material
  const facadeTex = useMemo(() => getSkylineFacadeTexture(), []);
  const facadeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#2a3648",
        map: facadeTex,
        roughness: 0.6,
        metalness: 0.3,
      }),
    [facadeTex]
  );

  // Deck pavers material
  const deckMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#243042",
        roughness: 0.55,
        metalness: 0.2,
      }),
    []
  );

  // Dedicated architectural bulkhead material for portal wing walls (no facade texture sharing)
  const bulkheadMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#222c3c",
        roughness: 0.8,
        metalness: 0.2,
      }),
    []
  );

  // Adjust materials based on dayFactor
  useEffect(() => {
    deckMat.color.lerpColors(new THREE.Color("#1c2534"), new THREE.Color("#37475d"), dayFactor);
    facadeMat.color.lerpColors(new THREE.Color("#1e2838"), new THREE.Color("#3e4e64"), dayFactor);
    bulkheadMat.color.lerpColors(new THREE.Color("#18202d"), new THREE.Color("#334154"), dayFactor);
  }, [dayFactor, deckMat, facadeMat, bulkheadMat]);

  // Register Comms Tower District interactables in central InteractionManager (WORLD_RULES.md Rule 8)
  useEffect(() => {
    districtStore.logMount("contact", 2);
    const unsubs: Array<() => void> = [];

    // 1. Postbox
    unsubs.push(
      interactionManager.register({
        id: "contact-postbox",
        districtId: "contact",
        kind: "postbox",
        title: "Comms Post Box",
        verb: "Send transmission",
        anchor: [0, 1.1, -3.55],
        objectRef: postboxRef,
        radius: 3.5,
        viewingZone: {
          type: "arc",
          faceNormal: [0, 1], // Facing South (+Z) towards the approach path from arrival pad
          minDist: 1.5,
          maxDist: 10.0,
          halfAngle: (60 * Math.PI) / 180,
          underRadius: 4.0,
        },
        priority: 5,
        floatingMarkerOffset: [0, 1.2, 0],
        cameraPos: [0, 1.45, -0.9],
        lookAt: [0, 1.15, -4.0],
        onInteract: () => {
          onInteractionTrigger({
            id: "contact-postbox",
            name: "POSTAL DISPATCH",
            type: "postbox",
            cameraPos: [0, 1.45, -0.9],
            lookAt: [0, 1.15, -4.0],
          });
        },
      })
    );

    // 2. Travel Kiosk
    unsubs.push(
      interactionManager.register({
        id: "comms-travel-kiosk",
        districtId: "contact",
        kind: "kiosk",
        title: "District Transit Kiosk",
        verb: "Open travel map",
        anchor: [
          DISTRICT_REGISTRY.contact.kioskPos[0],
          DISTRICT_REGISTRY.contact.kioskPos[1] + 0.3,
          DISTRICT_REGISTRY.contact.kioskPos[2],
        ],
        objectRef: kioskRef,
        radius: 4.8,
        onInteract: () => {
          onInteractionTrigger({
            id: "kiosk-contact",
            name: "TRAVEL MAP",
            type: "kiosk",
            cameraPos: [3.5, 1.4, 19.5],
            lookAt: [3.5, 1.2, 17.0],
          });
        },
      })
    );

    // 3. Server racks: each one downloads the resume
    TELEMETRY_RACKS.forEach((rack, i) => {
      const [x, , z] = rack.position;
      // the rack face points along its rotated +Z; stand the anchor just in front of it
      const fx = Math.sin(rack.rotationY);
      const fz = Math.cos(rack.rotationY);
      unsubs.push(
        interactionManager.register({
          id: `comms-resume-rack-${i}`,
          districtId: "contact",
          kind: "rack",
          title: "Resume Server",
          verb: "Download resume",
          anchor: [x + fx * 0.5, 1.4, z + fz * 0.5],
          objectRef: { get current() { return rackRefs.current[i] ?? null; } },
          radius: 2.6,
          priority: 3,
          floatingMarkerOffset: [0, 1.4, 0],
          onInteract: downloadResume,
        })
      );
    });

    return () => {
      districtStore.logUnmount("contact");
      unsubs.forEach((u) => u());
      interactionManager.unregisterDistrict("contact");
      commsTransmissionStore.completeCinematic();
    };
  }, [onInteractionTrigger]);

  return (
    <group ref={rootRef}>
      {/* =========================================================================
          GIANT BASE GROUND PLANE (Under rooftop, avoids 0 white voids)
         ========================================================================= */}
      <mesh position={[0, -12, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[800, 800]} />
        <meshStandardMaterial color="#1e293b" emissive="#0d1422" roughness={0.9} />
      </mesh>

      {/* =========================================================================
          54M x 54M ELEVATED ROOFTOP DECK & COLLIDERS
         ========================================================================= */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, -0.5, 0]} material={deckMat} receiveShadow>
          <boxGeometry args={[54, 1.0, 54]} />
        </mesh>
      </RigidBody>

      {/* Decorative Deck Surface Tiles & Conduits */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={deckMat} receiveShadow>
        <planeGeometry args={[53.8, 53.8]} />
      </mesh>

      {/* Radiant Pink & Cyan Floor Conduit Inlays */}
      <mesh position={[0, 0.025, 6]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[5.8, 6.1, 48]} />
        <meshBasicMaterial color="#ec4899" toneMapped={false} polygonOffset={true} polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      <mesh position={[0, 0.030, 6]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[11.8, 12.1, 48]} />
        <meshBasicMaterial color="#38bdf8" toneMapped={false} polygonOffset={true} polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>

      {/* =========================================================================
          CONTINUOUS IMPENETRABLE PERIMETER COLLIDERS & PARAPET WALLS
          Encloses the entire 54m x 54m deck: ZERO gaps, ZERO void falls.
         ========================================================================= */}
      {/* North Parapet & Tall Collider (Z = -27) */}
      <RigidBody type="fixed" colliders={false} position={[0, 3.5, -27]}>
        <CuboidCollider args={[27.5, 3.5, 0.5]} />
        <mesh position={[0, -2.8, 0]}>
          <boxGeometry args={[54.4, 1.4, 0.4]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>
      </RigidBody>

      {/* West Parapet & Tall Collider (X = -27) */}
      <RigidBody type="fixed" colliders={false} position={[-27, 3.5, 0]}>
        <CuboidCollider args={[0.5, 3.5, 27.5]} />
        <mesh position={[0, -2.8, 0]}>
          <boxGeometry args={[0.4, 1.4, 54.4]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>
      </RigidBody>

      {/* East Parapet & Tall Collider (X = 27) */}
      <RigidBody type="fixed" colliders={false} position={[27, 3.5, 0]}>
        <CuboidCollider args={[0.5, 3.5, 27.5]} />
        <mesh position={[0, -2.8, 0]}>
          <boxGeometry args={[0.4, 1.4, 54.4]} />
          <meshStandardMaterial color="#1e293b" metalness={0.7} roughness={0.3} />
        </mesh>
      </RigidBody>

      {/* South Parapet & Tall Collider (Z = 27, fully continuous across entire width - ZERO GAPS) */}
      <RigidBody type="fixed" colliders={false} position={[0, 3.5, 27]}>
        <CuboidCollider args={[27.5, 3.5, 0.5]} />
        {/* Left Parapet Section (Flanking portal pavilion from X = -27 to X = -2.4) */}
        <mesh position={[-14.7, -2.8, 0]}>
          <boxGeometry args={[24.6, 1.4, 0.4]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
        </mesh>
        {/* Right Parapet Section (Flanking portal pavilion from X = 2.4 to X = 27) */}
        <mesh position={[14.7, -2.8, 0]}>
          <boxGeometry args={[24.6, 1.4, 0.4]} />
          <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
        </mesh>
      </RigidBody>

      {/* =========================================================================
          LANDMARK: TRANSMISSION TOWER SPIRE AT [0, 0, -10]
         ========================================================================= */}
      <TransmissionSpire />
      <CommsTransmissionSequence dayFactor={dayFactor} />

      {/* =========================================================================
          STREET POSTBOX AT TOWER BASE ([0, 0, -4.0])
         ========================================================================= */}
      <StreetPostbox ref={postboxRef} isPostboxActive={activeInteraction?.id === "contact-postbox"} />

      {/* =========================================================================
          TELEMETRY RACKS & SATELLITE DISHES
         ========================================================================= */}
      {TELEMETRY_RACKS.map((rack, i) => (
        <TelemetryRack
          key={i}
          ref={(el) => {
            rackRefs.current[i] = el;
          }}
          position={rack.position}
          rotationY={rack.rotationY}
        />
      ))}

      <SatelliteDishTerminal position={[-14, 0, 4]} />
      <SatelliteDishTerminal position={[14, 0, 4]} />

      {/* Ventilation / HVAC Blower Unit */}
      <group position={[12, 0, 12]}>
        <RigidBody type="fixed" colliders="cuboid">
          <mesh position={[0, 0.8, 0]}>
            <boxGeometry args={[2.8, 1.6, 2.2]} />
            <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Fan grille */}
          <mesh position={[0, 1.62, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.5, 0.9, 24]} />
            <meshStandardMaterial color="#334155" roughness={0.6} metalness={0.4} />
          </mesh>
        </RigidBody>
      </group>

      {/* =========================================================================
          ARRIVAL BEAM & TRAVEL MAP KIOSK
         ========================================================================= */}
      <ArrivalLightBeam
        position={[
          DISTRICT_REGISTRY.contact.arrivalPoint[0],
          0,
          DISTRICT_REGISTRY.contact.arrivalPoint[2],
        ]}
        themeColor="#ec4899"
      />

      <TravelKiosk
        ref={kioskRef}
        position={DISTRICT_REGISTRY.contact.kioskPos}
        rotationY={DISTRICT_REGISTRY.contact.kioskFacing}
        currentDistrictName="Comms Tower"
      />

      {/* =========================================================================
          SINGLE DISTRICT PORTAL (Elevates out of flush ground hatch)
         ========================================================================= */}
      <SingleDistrictPortal
        districtId="contact"
        position={DISTRICT_REGISTRY.contact.portalPos}
        rotationY={DISTRICT_REGISTRY.contact.portalFacing}
        portalState={portalState}
        targetDistrictId={targetDistrictId}
        uBoot={uBoot}
        dayFactor={dayFactor}
        playerPosRef={playerPosRef}
        onPortalEnter={onPortalEnter}
        onPreload={onPreloadDistrict}
        isArrivalLocked={isArrivalLocked}
      />

      {/* =========================================================================
          PORTAL REAR BULKHEAD & WALL INTEGRATION
          Connects the Return Portal directly to the South perimeter back wall.
          Ensures players CANNOT walk behind the portal door or through the wall.
         ========================================================================= */}
      <group position={[0, 0, 0]}>
        {/* Heavy Collider & Solid Enclosure volume behind portal door */}
        <RigidBody type="fixed" colliders={false} position={[0, 3.5, 25.6]}>
          <CuboidCollider args={[2.7, 3.5, 1.6]} />
          {/* Solid Architectural Bulkhead Volume (distinct dark bulkhead, 0 facade window stripes) */}
          <mesh name="comms-portal-bulkhead-main" position={[0, -0.4, 0.6]} material={bulkheadMat} receiveShadow>
            <boxGeometry args={[5.4, 6.2, 1.6]} />
          </mesh>
          {/* Left Wing Wall connecting portal pillar to back wall */}
          <mesh name="comms-portal-bulkhead-left-wing" position={[-2.4, -0.4, -0.2]} material={bulkheadMat} receiveShadow>
            <boxGeometry args={[0.6, 6.2, 2.8]} />
          </mesh>
          {/* Right Wing Wall connecting portal pillar to back wall */}
          <mesh name="comms-portal-bulkhead-right-wing" position={[2.4, -0.4, -0.2]} material={bulkheadMat} receiveShadow>
            <boxGeometry args={[0.6, 6.2, 2.8]} />
          </mesh>
          {/* Lintel Canopy connecting portal arch top to back wall */}
          <mesh name="comms-portal-bulkhead-canopy" position={[0, 2.7, 0]}>
            <boxGeometry args={[5.4, 0.4, 3.0]} />
            <meshStandardMaterial color="#475569" metalness={0.7} roughness={0.3} />
          </mesh>
        </RigidBody>
      </group>

      {/* =========================================================================
          FINISHED SKYLINE FACADE BUILDINGS ON HORIZON (Encloses skyline, sky fully visible)
         ========================================================================= */}
      <SkylineBuilding position={[-38, 0, -38]} size={[24, 38, 20]} facadeMat={facadeMat} />
      <SkylineBuilding position={[0, 0, -44]} size={[28, 32, 18]} facadeMat={facadeMat} />
      <SkylineBuilding position={[38, 0, -38]} size={[24, 38, 20]} facadeMat={facadeMat} />

      <SkylineBuilding position={[-44, 0, 0]} size={[20, 34, 26]} facadeMat={facadeMat} />
      <SkylineBuilding position={[44, 0, 0]} size={[20, 36, 26]} facadeMat={facadeMat} />

      {/* Central South Skyscraper directly behind portal and South back wall */}
      <SkylineBuilding position={[0, 0, 36]} size={[36, 44, 18]} facadeMat={facadeMat} />
      <SkylineBuilding position={[-40, 0, 38]} size={[22, 30, 20]} facadeMat={facadeMat} />
      <SkylineBuilding position={[40, 0, 38]} size={[22, 32, 20]} facadeMat={facadeMat} />
    </group>
  );
}
