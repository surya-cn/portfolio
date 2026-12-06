"use client";

import { useMemo, useEffect, forwardRef, Suspense } from "react";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three-stdlib";
import { getAllDistricts } from "@/lib/world/districts";
import { CITY_PROP_ASSETS, usePbrSet, usePropEnvMap, applyEnv } from "./cityProps";

export interface TravelKioskProps {
  position: [number, number, number];
  rotationY?: number;
  currentDistrictName?: string;
}

// Procedural vector schematic map texture for the interactive kiosk screen
function createKioskMapTexture(current?: string) {
  const isCurrent = (d: { id: string; name: string }) => !!current && (d.id === current || d.name === current);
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
    ctx.fillStyle = isCurrent(d) ? "#ffffff" : d.isActive ? "#e2e8f0" : "#64748b";
    ctx.beginPath();
    ctx.arc(nx, ny, 4, 0, Math.PI * 2);
    ctx.fill();

    // Node label (Type scale >= 14px)
    ctx.fillStyle = isCurrent(d) ? "#38bdf8" : d.isActive ? "#ffffff" : "#94a3b8";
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

const CACHED_KIOSK_MAP_TEX = new Map<string, THREE.Texture>();
let CACHED_KIOSK_NAME_TEX: THREE.Texture | null = null;

// Cached per district so each kiosk highlights its own "you are here" node
function getKioskMapTexture(current?: string): THREE.Texture {
  const key = current ?? "";
  let tex = CACHED_KIOSK_MAP_TEX.get(key);
  if (!tex) {
    tex = createKioskMapTexture(current);
    tex.colorSpace = THREE.SRGBColorSpace;
    CACHED_KIOSK_MAP_TEX.set(key, tex);
  }
  return tex;
}

function getKioskNameplateTexture(): THREE.Texture {
  if (!CACHED_KIOSK_NAME_TEX) {
    CACHED_KIOSK_NAME_TEX = createKioskNameplateTexture();
    CACHED_KIOSK_NAME_TEX.colorSpace = THREE.SRGBColorSpace;
  }
  return CACHED_KIOSK_NAME_TEX;
}

// ---------------------------------------------------------------------------
// Realistic digital wayfinding totem (shared by every district)
//   Slim powder-coated steel monolith on a cast-concrete plinth, brushed-aluminium bezel,
//   landscape glass screen at eye height (transit map glows behind reflective glass),
//   header panel with the nameplate. CC0 PBR detail maps; no new texture downloads.
// ---------------------------------------------------------------------------
const KIOSK = {
  bodyW: 1.6, bodyH: 2.55, bodyD: 0.34,
  plinthW: 1.9, plinthH: 0.14, plinthD: 0.62,
  screenW: 1.36, screenH: 1.02, screenY: 1.58,
  headerW: 1.36, headerH: 0.34, headerY: 2.3,
};

let KIOSK_GEOMETRY: { body: THREE.BufferGeometry; bezel: THREE.BufferGeometry; plinth: THREE.BufferGeometry } | null = null;
function getKioskGeometry() {
  if (KIOSK_GEOMETRY) return KIOSK_GEOMETRY;
  const body = new RoundedBoxGeometry(KIOSK.bodyW, KIOSK.bodyH, KIOSK.bodyD, 4, 0.06).translate(0, KIOSK.plinthH + KIOSK.bodyH / 2, 0);
  // Bezel frames: thin aluminium rims around screen and header, standing proud of the body
  const frameAround = (w: number, h: number, y: number) =>
    new RoundedBoxGeometry(w + 0.08, h + 0.08, 0.05, 2, 0.015).translate(0, y, KIOSK.bodyD / 2 + 0.012);
  const bezel = frameAround(KIOSK.screenW, KIOSK.screenH, KIOSK.screenY);
  const bezel2 = frameAround(KIOSK.headerW, KIOSK.headerH, KIOSK.headerY);
  const merged = new THREE.BufferGeometry();
  const bz = [bezel.toNonIndexed(), bezel2.toNonIndexed()];
  const pos = bz.flatMap((g) => Array.from(g.attributes.position.array as Float32Array));
  const nor = bz.flatMap((g) => Array.from(g.attributes.normal.array as Float32Array));
  const uv = bz.flatMap((g) => Array.from(g.attributes.uv.array as Float32Array));
  merged.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  merged.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  merged.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  merged.computeBoundingSphere();
  [bezel, bezel2, ...bz].forEach((g) => g.dispose());
  const plinth = new RoundedBoxGeometry(KIOSK.plinthW, KIOSK.plinthH, KIOSK.plinthD, 2, 0.03).translate(0, KIOSK.plinthH / 2, 0);
  KIOSK_GEOMETRY = { body, bezel: merged, plinth };
  return KIOSK_GEOMETRY;
}

const KIOSK_CONCRETE_REPEAT: [number, number] = [1, 0.5];

function KioskVisual({ mapTexture, nameTexture }: { mapTexture: THREE.Texture; nameTexture: THREE.Texture }) {
  const env = usePropEnvMap();
  const concrete = usePbrSet(CITY_PROP_ASSETS.concrete, KIOSK_CONCRETE_REPEAT);
  const geo = getKioskGeometry();
  const mats = useMemo(() => {
    const body = new THREE.MeshStandardMaterial({
      name: "kiosk_body_powdercoat",
      // Smooth powder coat (metal_plate's normal map is a diamond tread pattern; not used here)
      color: "#4a525e",
      roughness: 0.55,
      metalness: 0.4,
    });
    const bezel = new THREE.MeshStandardMaterial({ name: "kiosk_bezel_aluminium", color: "#b9c0c9", roughness: 0.32, metalness: 0.85 });
    const plinth = new THREE.MeshStandardMaterial({
      name: "kiosk_plinth_concrete",
      color: "#cfcac2",
      map: concrete.map,
      normalMap: concrete.normalMap,
      aoMap: concrete.arm,
      roughnessMap: concrete.arm,
      roughness: 1,
      metalness: 0,
    });
    // Glass screens: content as emission (always legible, not tone-mapped), glossy glass reflections on top
    const glass = (map: THREE.Texture, name: string) =>
      new THREE.MeshStandardMaterial({
        name,
        color: "#05070a",
        emissive: "#ffffff",
        emissiveMap: map,
        emissiveIntensity: 1.0,
        roughness: 0.06,
        metalness: 0.0,
        toneMapped: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
    return { body, bezel, plinth, screen: glass(mapTexture, "kiosk_screen_glass"), header: glass(nameTexture, "kiosk_header_glass") };
  }, [concrete, mapTexture, nameTexture]);
  useEffect(() => applyEnv([mats.body, mats.bezel, mats.plinth, mats.screen, mats.header], env, 1.0), [mats, env]);
  const faceZ = KIOSK.bodyD / 2 + 0.04;
  return (
    <>
      <mesh geometry={geo.plinth} material={mats.plinth} receiveShadow />
      <mesh geometry={geo.body} material={mats.body} receiveShadow />
      <mesh geometry={geo.bezel} material={mats.bezel} />
      <mesh position={[0, KIOSK.screenY, faceZ]} material={mats.screen}>
        <planeGeometry args={[KIOSK.screenW, KIOSK.screenH]} />
      </mesh>
      <mesh position={[0, KIOSK.headerY, faceZ]} material={mats.header}>
        <planeGeometry args={[KIOSK.headerW, KIOSK.headerH]} />
      </mesh>
    </>
  );
}

const TravelKiosk = forwardRef<THREE.Group, TravelKioskProps>(function TravelKiosk(
  { position, rotationY = 0, currentDistrictName }: TravelKioskProps,
  ref
) {
  const mapTexture = useMemo(() => getKioskMapTexture(currentDistrictName), [currentDistrictName]);
  const nameTexture = useMemo(() => getKioskNameplateTexture(), []);

  return (
    <group ref={ref} position={position} rotation={[0, rotationY, 0]}>
      {/* Explicit child anchor node at screen centre front */}
      <group name="interaction-anchor" position={[0, KIOSK.screenY - 0.18, 0.6]} />

      {/* Collider matches the totem body + plinth */}
      <RigidBody type="fixed" colliders={false} position={[0, (KIOSK.plinthH + KIOSK.bodyH) / 2, 0]}>
        <CuboidCollider args={[KIOSK.plinthW / 2, (KIOSK.plinthH + KIOSK.bodyH) / 2, KIOSK.plinthD / 2]} />
      </RigidBody>

      <Suspense fallback={null}>
        <KioskVisual mapTexture={mapTexture} nameTexture={nameTexture} />
      </Suspense>

      {/* Subtle cyan ground glow (transit identity cue) */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.25, 1.7, 48]} />
        <meshBasicMaterial
          color="#00f0ff"
          toneMapped={false}
          transparent
          opacity={0.22}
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
