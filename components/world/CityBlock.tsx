"use client";

import { useMemo, useEffect, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider, CylinderCollider } from "@react-three/rapier";
import * as THREE from "three";

// Dimensions of the city block
export const BILLBOARD_POSITION: [number, number, number] = [0, 0, -9];

export interface BuildingDef {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  variant: 0 | 1 | 2; // 3 shared architectural styles
}

// Local buildings framing the avenue and the cross-street intersections
// Contiguous Z boundaries and 0.02m architectural recess on alternating facades to guarantee 0 Z-fighting
export const BUILDINGS: BuildingDef[] = [
  // West Avenue (Avenue sidewalk at x = -11, buildings span x from -21/-19 to -11)
  { x: -16, z: -13.75, w: 10, d: 8.5, h: 22, variant: 0 },
  { x: -15.02, z: -7.0, w: 8, d: 5.0, h: 18, variant: 1 },
  { x: -16, z: 0.0, w: 10, d: 9.0, h: 20, variant: 2 },
  { x: -15.02, z: 7.0, w: 8, d: 5.0, h: 18, variant: 1 },
  { x: -16, z: 13.75, w: 10, d: 8.5, h: 26, variant: 0 },

  // East Avenue (Avenue sidewalk at x = 11, buildings span x from 11 to 21/19)
  { x: 16, z: -13.75, w: 10, d: 8.5, h: 24, variant: 2 },
  { x: 15.02, z: -7.0, w: 8, d: 5.0, h: 18, variant: 1 },
  { x: 16, z: 0.0, w: 10, d: 9.0, h: 20, variant: 0 },
  { x: 15.02, z: 7.0, w: 8, d: 5.0, h: 18, variant: 1 },
  { x: 16, z: 13.75, w: 10, d: 8.5, h: 22, variant: 2 },

  // North & South Corners (Z from -26 to -18 and +18 to +26, meeting avenue buildings cleanly at z = ±18)
  { x: -17, z: -22, w: 12, d: 8, h: 26, variant: 0 },
  { x: 17, z: -22, w: 12, d: 8, h: 28, variant: 2 },
  { x: -17, z: 22, w: 12, d: 8, h: 24, variant: 1 },
  { x: 17, z: 22, w: 12, d: 8, h: 26, variant: 0 },

  // Across North Cross-Street
  { x: -22, z: -34, w: 16, d: 10, h: 32, variant: 2 },
  { x: 0, z: -40, w: 22, d: 12, h: 42, variant: 0 },
  { x: 22, z: -34, w: 16, d: 10, h: 34, variant: 1 },

  // Across South Cross-Street
  { x: -22, z: 34, w: 16, d: 10, h: 28, variant: 1 },
  { x: 0, z: 40, w: 22, d: 12, h: 38, variant: 2 },
  { x: 22, z: 34, w: 16, d: 10, h: 30, variant: 0 },
];

// Distant skyline silhouettes
const DISTANT_SKYLINE: { x: number; z: number; w: number; d: number; h: number }[] = [
  { x: -36, z: -55, w: 16, d: 16, h: 52 },
  { x: -16, z: -62, w: 20, d: 18, h: 64 },
  { x: 14, z: -58, w: 18, d: 16, h: 58 },
  { x: 38, z: -52, w: 16, d: 16, h: 48 },
  { x: -34, z: 54, w: 18, d: 16, h: 50 },
  { x: -12, z: 62, w: 20, d: 18, h: 60 },
  { x: 16, z: 58, w: 18, d: 16, h: 54 },
  { x: 36, z: 52, w: 16, d: 16, h: 46 },
  { x: -38, z: -24, w: 16, d: 20, h: 48 },
  { x: -44, z: 0, w: 18, d: 24, h: 62 },
  { x: -38, z: 24, w: 16, d: 20, h: 46 },
  { x: 38, z: -24, w: 16, d: 20, h: 50 },
  { x: 44, z: 0, w: 18, d: 24, h: 65 },
  { x: 38, z: 24, w: 16, d: 20, h: 44 },
];

// Helper for Canvas 2D rounded rectangles with universal fallback
function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  if (typeof ctx.roundRect === "function") {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  } else {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
}

// Helper: Generates a believable, muted architectural window texture
function createMutedWindowTexture(variantSeed: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 0, 128, 256);

  // Muted city window palette: warm white, soft yellow, pale blue/white, and unlit
  const palette = ["#fefce8", "#fef08a", "#e0f2fe", "#fde047", "#cbd5e1"];

  for (let y = 10; y < 240; y += 26) {
    for (let x = 10; x < 120; x += 24) {
      const rand = Math.sin(x * 12.9898 + y * 78.233 + variantSeed) * 43758.5453;
      const frac = rand - Math.floor(rand);

      if (frac > 0.35) {
        // Lit window from muted palette
        const colIdx = Math.floor(frac * palette.length) % palette.length;
        ctx.fillStyle = palette[colIdx];
      } else {
        // Unlit office/apartment window
        ctx.fillStyle = "#0f172a";
      }
      ctx.fillRect(x, y, 16, 17);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

// Pre-create shared building textures and materials
function useSharedBuildingAssets(dayFactor: number) {
  const assets = useMemo(() => {
    const tex0 = createMutedWindowTexture(101);
    const tex1 = createMutedWindowTexture(202);
    const tex2 = createMutedWindowTexture(303);

    const baseColors = ["#334155", "#1e293b", "#27272a"];

    const materials = [
      new THREE.MeshStandardMaterial({
        color: baseColors[0],
        map: tex0,
        roughness: 0.55,
        metalness: 0.15,
        emissiveMap: tex0,
        emissive: new THREE.Color("#fefce8"),
        emissiveIntensity: 0.2,
      }),
      new THREE.MeshStandardMaterial({
        color: baseColors[1],
        map: tex1,
        roughness: 0.55,
        metalness: 0.15,
        emissiveMap: tex1,
        emissive: new THREE.Color("#fefce8"),
        emissiveIntensity: 0.2,
      }),
      new THREE.MeshStandardMaterial({
        color: baseColors[2],
        map: tex2,
        roughness: 0.55,
        metalness: 0.15,
        emissiveMap: tex2,
        emissive: new THREE.Color("#fefce8"),
        emissiveIntensity: 0.2,
      }),
    ];

    const roofMaterial = new THREE.MeshStandardMaterial({
      color: "#1e293b",
      roughness: 0.8,
    });

    return { materials, roofMaterial };
  }, []);

  useEffect(() => {
    const intensity = (1 - dayFactor) * 0.42;
    assets.materials.forEach((m) => {
      m.emissiveIntensity = intensity;
    });
  }, [assets, dayFactor]);

  return assets;
}

// Shared building mesh using pre-created textures
function Building({
  def,
  assets,
}: {
  def: BuildingDef;
  assets: ReturnType<typeof useSharedBuildingAssets>;
}) {
  return (
    <RigidBody type="fixed" colliders="cuboid" position={[def.x, def.h / 2, def.z]}>
      <mesh material={assets.materials[def.variant]} castShadow receiveShadow>
        <boxGeometry args={[def.w, def.h, def.d]} />
      </mesh>
      {/* Roof rim: kept within building footprint in Z so it never pokes into neighboring walls */}
      <mesh position={[0, def.h / 2 + 0.15, 0]} material={assets.roofMaterial}>
        <boxGeometry args={[def.w + 0.1, 0.3, def.d - 0.04]} />
      </mesh>
    </RigidBody>
  );
}

// Procedural textures for street lamp glow sprite and ground light pool
function createLampGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255, 252, 240, 1.0)");
  grad.addColorStop(0.25, "rgba(254, 243, 199, 0.7)");
  grad.addColorStop(0.55, "rgba(251, 191, 36, 0.2)");
  grad.addColorStop(1, "rgba(245, 158, 11, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

function createWarmWhiteGroundPoolTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(255, 250, 240, 0.75)"); // Slightly warm white
  grad.addColorStop(0.35, "rgba(254, 245, 230, 0.35)");
  grad.addColorStop(0.7, "rgba(253, 240, 220, 0.1)");
  grad.addColorStop(1, "rgba(250, 235, 210, 0)"); // Fades completely to edge

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

// Street Lamp with Bulb Glow Sprite & Soft Warm-White Circular Pool (NO CONE MESHES)
function StreetLamp({
  position,
  rotationY = 0,
  dayFactor,
  glowTexture,
  groundTexture,
}: {
  position: [number, number, number];
  rotationY?: number;
  dayFactor: number;
  glowTexture: THREE.Texture;
  groundTexture: THREE.Texture;
}) {
  // Lamps off in full daytime (dayFactor >= 0.75), fade on at dusk
  const lampGlowOpacity = Math.max(0, (0.75 - dayFactor) / 0.75) * 0.9;
  const groundPoolOpacity = Math.max(0, (0.75 - dayFactor) / 0.75) * 0.45;

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Pole with Rapier cylinder collider */}
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[2.5, 0.12]} position={[0, 2.5, 0]} />
        <mesh position={[0, 2.5, 0]}>
          <cylinderGeometry args={[0.08, 0.1, 5, 8]} />
          <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
        </mesh>
      </RigidBody>

      {/* Lamp arm */}
      <mesh position={[0.4, 4.9, 0]} rotation={[0, 0, -Math.PI / 6]}>
        <cylinderGeometry args={[0.05, 0.05, 1, 8]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Lamp head housing */}
      <mesh position={[0.8, 5.1, 0]}>
        <boxGeometry args={[0.5, 0.15, 0.25]} />
        <meshStandardMaterial color="#334155" />
      </mesh>

      {/* Emissive Bulb */}
      <mesh position={[0.8, 5.0, 0]}>
        <boxGeometry args={[0.4, 0.05, 0.2]} />
        <meshStandardMaterial
          color="#fef08a"
          emissive="#fef08a"
          emissiveIntensity={lampGlowOpacity > 0 ? 1.8 : 0.05}
        />
      </mesh>

      {/* Soft Billboard Glow Sprite around each bulb (additive, small, scales down with distance) */}
      {lampGlowOpacity > 0.01 && (
        <sprite position={[0.8, 5.0, 0]} scale={[0.75, 0.75, 1]}>
          <spriteMaterial
            map={glowTexture}
            transparent
            opacity={lampGlowOpacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </sprite>
      )}

      {/* Soft Circular Ground Light Pool (slightly warm white, fades to nothing at edge, NO cone meshes) */}
      {groundPoolOpacity > 0.01 && (
        <mesh position={[0.8, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[4.4, 4.4]} />
          <meshBasicMaterial
            map={groundTexture}
            transparent
            opacity={groundPoolOpacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

// 8 Street Lamp world bulb positions
const STREET_LAMP_BULBS: [number, number, number][] = [
  // West lamps
  [-7.5, 5.2, -18.8],
  [-7.5, 5.2, -5.8],
  [-7.5, 5.2, 7.2],
  [-7.5, 5.2, 17.2],
  // East lamps
  [7.5, 5.2, -17.2],
  [7.5, 5.2, -4.2],
  [7.5, 5.2, 8.8],
  [7.5, 5.2, 18.8],
];

// Dynamic Real Point Lights: at most 2-3 lights nearest to the player, no shadows, off in daytime
function DynamicStreetLighting({
  playerPosRef,
  dayFactor,
}: {
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  dayFactor: number;
}) {
  const light1Ref = useRef<THREE.PointLight>(null);
  const light2Ref = useRef<THREE.PointLight>(null);
  const light3Ref = useRef<THREE.PointLight>(null);

  // Lamps off in full daytime (dayFactor >= 0.75), fade on at dusk
  const lightIntensity = Math.max(0, (0.75 - dayFactor) / 0.75) * 2.2;

  useFrame(() => {
    if (lightIntensity <= 0.01) {
      if (light1Ref.current) light1Ref.current.intensity = 0;
      if (light2Ref.current) light2Ref.current.intensity = 0;
      if (light3Ref.current) light3Ref.current.intensity = 0;
      return;
    }

    const pPos = playerPosRef?.current || new THREE.Vector3(0, 1.2, 0);

    // Sort lamps by 2D ground distance to player
    const sorted = [...STREET_LAMP_BULBS].sort((a, b) => {
      const distA = Math.hypot(a[0] - pPos.x, a[2] - pPos.z);
      const distB = Math.hypot(b[0] - pPos.x, b[2] - pPos.z);
      return distA - distB;
    });

    if (light1Ref.current) {
      light1Ref.current.position.set(sorted[0][0], sorted[0][1], sorted[0][2]);
      light1Ref.current.intensity = lightIntensity;
    }
    if (light2Ref.current) {
      light2Ref.current.position.set(sorted[1][0], sorted[1][1], sorted[1][2]);
      light2Ref.current.intensity = lightIntensity;
    }
    if (light3Ref.current) {
      light3Ref.current.position.set(sorted[2][0], sorted[2][1], sorted[2][2]);
      light3Ref.current.intensity = lightIntensity * 0.7;
    }
  });

  return (
    <>
      <pointLight
        ref={light1Ref}
        color="#fff7ed"
        intensity={0}
        distance={12}
        decay={2}
        castShadow={false}
      />
      <pointLight
        ref={light2Ref}
        color="#fff7ed"
        intensity={0}
        distance={12}
        decay={2}
        castShadow={false}
      />
      <pointLight
        ref={light3Ref}
        color="#fff7ed"
        intensity={0}
        distance={10}
        decay={2}
        castShadow={false}
      />
    </>
  );
}

// Soft radial bulb glow texture for billboard lamps
function createBulbGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, "rgba(255, 179, 71, 0.95)"); // #ffb347
  gradient.addColorStop(0.25, "rgba(255, 155, 55, 0.55)");
  gradient.addColorStop(0.6, "rgba(255, 140, 40, 0.18)");
  gradient.addColorStop(1.0, "rgba(255, 130, 30, 0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

// Soft warm wash gradient texture for top ~15% of billboard face (fades out completely well above text)
function createBillboardTopWashTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.clearRect(0, 0, 512, 256);

  // Left fixture downward wash (centered at u = 0.025 -> x = 13, y = 0)
  const gradLeft = ctx.createRadialGradient(16, 0, 0, 16, 0, 210);
  gradLeft.addColorStop(0, "rgba(255, 179, 71, 0.95)"); // #ffb347
  gradLeft.addColorStop(0.3, "rgba(255, 160, 50, 0.55)");
  gradLeft.addColorStop(0.65, "rgba(255, 140, 35, 0.16)");
  gradLeft.addColorStop(1.0, "rgba(255, 130, 25, 0.0)");

  ctx.fillStyle = gradLeft;
  ctx.fillRect(0, 0, 512, 256);

  // Right fixture downward wash (centered at u = 0.975 -> x = 496, y = 0)
  const gradRight = ctx.createRadialGradient(496, 0, 0, 496, 0, 210);
  gradRight.addColorStop(0, "rgba(255, 179, 71, 0.95)"); // #ffb347
  gradRight.addColorStop(0.3, "rgba(255, 160, 50, 0.55)");
  gradRight.addColorStop(0.65, "rgba(255, 140, 35, 0.16)");
  gradRight.addColorStop(1.0, "rgba(255, 130, 25, 0.0)");

  ctx.fillStyle = gradRight;
  ctx.fillRect(0, 0, 512, 256);

  // Gentle horizontal rim wash across the top 10%
  const rimGrad = ctx.createLinearGradient(0, 0, 0, 110);
  rimGrad.addColorStop(0, "rgba(255, 179, 71, 0.35)");
  rimGrad.addColorStop(1, "rgba(255, 150, 50, 0.0)");
  ctx.fillStyle = rimGrad;
  ctx.fillRect(0, 0, 512, 110);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

// Interactive Billboard with Unlit Material (Immune to dusk/fog) & 2 Far-End Warm Fixtures
function BillboardStructure({
  dayFactor,
}: {
  dayFactor: number;
}) {
  const isNight = dayFactor < 0.55;

  // 2x Resolution Crisp Billboard Texture with Inner Padding, Wrapped Tech Tags, and Keycap
  const billboardTexture = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = 2048;
    canvas.height = 1024;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    // 1. Deep tech emerald background gradient
    const grad = ctx.createLinearGradient(0, 0, 2048, 1024);
    grad.addColorStop(0, "#011c15");
    grad.addColorStop(0.5, "#064e3b");
    grad.addColorStop(1, "#011c15");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2048, 1024);

    // Subtle technological grid pattern
    ctx.strokeStyle = "rgba(16, 185, 129, 0.06)";
    ctx.lineWidth = 1;
    for (let gx = 0; gx < 2048; gx += 64) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, 1024);
      ctx.stroke();
    }
    for (let gy = 0; gy < 1024; gy += 64) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(2048, gy);
      ctx.stroke();
    }

    // 2. Glowing Outer Frame Border
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 14;
    ctx.strokeRect(26, 26, 1996, 972);

    // Corner bracket accents
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 6;
    // Top-left
    ctx.beginPath(); ctx.moveTo(20, 90); ctx.lineTo(20, 20); ctx.lineTo(90, 20); ctx.stroke();
    // Top-right
    ctx.beginPath(); ctx.moveTo(2028, 90); ctx.lineTo(2028, 20); ctx.lineTo(1958, 20); ctx.stroke();
    // Bottom-left
    ctx.beginPath(); ctx.moveTo(20, 934); ctx.lineTo(20, 1004); ctx.lineTo(90, 1004); ctx.stroke();
    // Bottom-right
    ctx.beginPath(); ctx.moveTo(2028, 934); ctx.lineTo(2028, 1004); ctx.lineTo(1958, 1004); ctx.stroke();

    // Inner content padding (120px)
    const contentX = 120;

    // 3. Header Tag
    ctx.fillStyle = "#34d399";
    ctx.font = "bold 32px monospace";
    ctx.fillText("// ARCHITECTURAL BIO-SYSTEM v2.6", contentX, 115);

    // 4. Large Name Title
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 112px sans-serif";
    ctx.fillText("SURYA CN", contentX, 235);

    // 5. Subtitle with fixed "FULL-STACK" hyphen (Single clean line with abundant margin)
    ctx.fillStyle = "#a7f3d0";
    ctx.font = "bold 44px monospace";
    ctx.fillText("FULL-STACK ARCHITECT & CREATIVE ENGINEER", contentX, 315);

    // 6. Tech Stack Badges (Auto-wrapping to stay strictly within frame)
    const badges = ["TypeScript", "Next.js", "React 19", "Three.js", "Rust", "Node.js", "TailwindCSS"];
    let bx = contentX;
    let by = 375;
    const badgeHeight = 58;
    ctx.font = "bold 30px monospace";

    badges.forEach((b) => {
      const textWidth = ctx.measureText(b).width;
      const badgeWidth = textWidth + 36;
      if (bx + badgeWidth > 1920) {
        bx = contentX;
        by += badgeHeight + 16;
      }

      drawRoundRect(ctx, bx, by, badgeWidth, badgeHeight, 10);
      ctx.fillStyle = "rgba(16, 185, 129, 0.22)";
      ctx.fill();
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = "#6ee7b7";
      ctx.fillText(b, bx + 18, by + 40);

      bx += badgeWidth + 20;
    });

    // 7. Key Metrics / Status Line
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 34px monospace";
    ctx.fillText("STATUS: ACTIVE // 5+ YRS PROD EXP // 99.98% RELIABILITY", contentX, 580);

    // 8. Interactive Call to Action Banner
    const bannerY = 660;
    const bannerH = 145;
    const bannerW = 1808;

    drawRoundRect(ctx, contentX, bannerY, bannerW, bannerH, 16);
    ctx.fillStyle = "rgba(16, 185, 129, 0.24)";
    ctx.fill();
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 3;
    ctx.stroke();

    // 3D Keycap for "E" Key
    const kw = 88;
    const kh = 88;
    const kx = contentX + 44;
    const ky = bannerY + Math.round((bannerH - kh) / 2);

    // Keycap bottom bevel/shadow
    drawRoundRect(ctx, kx, ky + 6, kw, kh, 14);
    ctx.fillStyle = "#011710";
    ctx.fill();

    // Keycap base
    drawRoundRect(ctx, kx, ky, kw, kh, 14);
    ctx.fillStyle = "#064e3b";
    ctx.fill();
    ctx.strokeStyle = "#10b981";
    ctx.lineWidth = 3;
    ctx.stroke();

    // Keycap top face
    drawRoundRect(ctx, kx + 5, ky + 5, kw - 10, kh - 14, 10);
    ctx.fillStyle = "#0f172a";
    ctx.fill();

    // Top bevel highlight line
    ctx.strokeStyle = "rgba(255, 255, 255, 0.3)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(kx + 12, ky + 8);
    ctx.lineTo(kx + kw - 12, ky + 8);
    ctx.stroke();

    // Keycap letter "E" (Bright crisp white, centered with shadow glow)
    ctx.save();
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 54px monospace, 'Courier New', sans-serif";
    ctx.fillStyle = "#ffffff";
    ctx.shadowColor = "#34d399";
    ctx.shadowBlur = 8;
    ctx.fillText("E", kx + kw / 2, ky + kh / 2 - 2);
    ctx.restore();

    // Banner CTA Text
    ctx.textAlign = "left";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 44px monospace";
    ctx.fillText("PRESS", kx + kw + 35, ky + kh / 2);

    ctx.fillStyle = "#6ee7b7";
    ctx.fillText("TO INSPECT DOSSIER", kx + kw + 195, ky + kh / 2);

    // Right status indicator
    ctx.fillStyle = "rgba(167, 243, 208, 0.75)";
    ctx.font = "bold 30px monospace";
    ctx.fillText("[ ESC TO CLOSE ]", contentX + bannerW - 320, ky + kh / 2);

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 16;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }, []);

  const billboardWashTexture = useMemo(() => createBillboardTopWashTexture(), []);
  const bulbGlowTexture = useMemo(() => createBulbGlowTexture(), []);

  // ONLY 2 fixtures: far left and far right ends of top edge
  const fixtureX = [-3.8, 3.8];

  return (
    <RigidBody type="fixed" colliders={false} position={BILLBOARD_POSITION}>
      {/* 2 Heavy Support Pillars placed BEHIND the board (z = -0.40) so the front face is 100% unobstructed */}
      <CylinderCollider args={[4.35, 0.25]} position={[-3.6, 4.35, -0.40]} />
      <CylinderCollider args={[4.35, 0.25]} position={[3.6, 4.35, -0.40]} />

      <mesh position={[-3.6, 4.35, -0.40]}>
        <cylinderGeometry args={[0.22, 0.25, 8.7, 16]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[3.6, 4.35, -0.40]}>
        <cylinderGeometry args={[0.22, 0.25, 8.7, 16]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Structural mounting brackets connecting poles to back of billboard frame */}
      <mesh position={[-3.6, 5.2, -0.25]}>
        <boxGeometry args={[0.18, 0.18, 0.32]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[3.6, 5.2, -0.25]}>
        <boxGeometry args={[0.18, 0.18, 0.32]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[-3.6, 7.8, -0.25]}>
        <boxGeometry args={[0.18, 0.18, 0.32]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[3.6, 7.8, -0.25]}>
        <boxGeometry args={[0.18, 0.18, 0.32]} />
        <meshStandardMaterial color="#334155" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Cross braces BEHIND the board (z = -0.40) between ground and lower board edge */}
      <mesh position={[0, 2.15, -0.40]} rotation={[0, 0, 0.537]}>
        <boxGeometry args={[0.12, 8.4, 0.12]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      <mesh position={[0, 2.15, -0.40]} rotation={[0, 0, -0.537]}>
        <boxGeometry args={[0.12, 8.4, 0.12]} />
        <meshStandardMaterial color="#475569" />
      </mesh>

      {/* Main Board Frame */}
      <mesh position={[0, 6.5, 0]}>
        <boxGeometry args={[8.4, 4.4, 0.35]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} metalness={0.5} />
      </mesh>

      {/* UNLIT BILLBOARD SCREEN FACE: toneMapped={false} and fog={false} (Immune to dusk/fog darkening, 100% unobstructed) */}
      <mesh position={[0, 6.5, 0.2]}>
        <planeGeometry args={[8, 4]} />
        <meshBasicMaterial
          map={billboardTexture}
          toneMapped={false}
          fog={false}
        />
      </mesh>

      {/* SOFT WARM WASH: Covers top ~15% of the board face only (0.60m height at y=8.20, fading to transparent well above text) */}
      <mesh position={[0, 8.20, 0.203]}>
        <planeGeometry args={[8, 0.60]} />
        <meshBasicMaterial
          map={billboardWashTexture}
          transparent
          opacity={Math.max(0.02, (1 - dayFactor) * 0.16)}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>

      {/* REAL LAMP FIXTURES: Exactly 2 fixtures bolted to top frame edge extending forward ~0.5m */}
      {fixtureX.map((fx, idx) => (
        <group key={`billboard-lamp-${idx}`} position={[fx, 8.7, 0]}>
          {/* Bolted Mounting Base Plate on top frame */}
          <mesh position={[0, 0.02, 0.06]}>
            <boxGeometry args={[0.18, 0.04, 0.22]} />
            <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
          </mesh>
          {/* Hex Bolts */}
          <mesh position={[-0.06, 0.045, -0.01]}>
            <cylinderGeometry args={[0.012, 0.012, 0.015, 6]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0.06, 0.045, -0.01]}>
            <cylinderGeometry args={[0.012, 0.012, 0.015, 6]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[-0.06, 0.045, 0.13]}>
            <cylinderGeometry args={[0.012, 0.012, 0.015, 6]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0.06, 0.045, 0.13]}>
            <cylinderGeometry args={[0.012, 0.012, 0.015, 6]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>

          {/* Short Metal Arm: extending forward about 0.5m */}
          <mesh position={[0, 0.06, 0.28]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.02, 0.02, 0.44, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.06, 0.50]}>
            <sphereGeometry args={[0.028, 12, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.25} />
          </mesh>
          {/* Downward Angled Section */}
          <mesh position={[0, -0.02, 0.54]} rotation={[0.45, 0, 0]}>
            <cylinderGeometry args={[0.018, 0.018, 0.16, 12]} />
            <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.25} />
          </mesh>

          {/* Dark Hooded Lamp Housing pointing downward toward board */}
          <group position={[0, -0.10, 0.58]} rotation={[-0.25, 0, 0]}>
            {/* Top dome */}
            <mesh position={[0, 0.04, 0]}>
              <cylinderGeometry args={[0.035, 0.06, 0.06, 16]} />
              <meshStandardMaterial color="#090d16" metalness={0.85} roughness={0.3} />
            </mesh>
            {/* Hooded shade/cowl */}
            <mesh position={[0, -0.02, 0]}>
              <cylinderGeometry args={[0.06, 0.13, 0.10, 16, 1, false]} />
              <meshStandardMaterial color="#090d16" metalness={0.85} roughness={0.3} />
            </mesh>

            {/* Warm Bulb (Emissive, #ffb347) */}
            <mesh position={[0, -0.04, 0]}>
              <sphereGeometry args={[0.035, 16, 16]} />
              <meshStandardMaterial
                color="#ffb347"
                emissive="#ffb347"
                emissiveIntensity={isNight ? 2.5 : 0.4}
              />
            </mesh>

            {/* Soft Radial Glow Sprite around Bulb */}
            <sprite position={[0, -0.04, 0]} scale={[0.32, 0.32, 1]}>
              <spriteMaterial
                map={bulbGlowTexture}
                transparent
                opacity={Math.max(0.03, (1 - dayFactor) * 0.85)}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </sprite>
          </group>
        </group>
      ))}
    </RigidBody>
  );
}

// Props (Benches, Planters, Barriers, Trees, Bins)
function JerseyBarrier({ position, rotationY = 0, dayFactor }: { position: [number, number, number]; rotationY?: number; dayFactor: number }) {
  const col = useMemo(() => {
    const cN = new THREE.Color("#334155");
    const cD = new THREE.Color("#64748b");
    return cN.lerp(cD, dayFactor).getStyle();
  }, [dayFactor]);

  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[1.1, 0.45, 0.3]} position={[0, 0.45, 0]} />
      <mesh position={[0, 0.22, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.2, 0.44, 0.6]} />
        <meshStandardMaterial color={col} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.58, 0]} castShadow>
        <boxGeometry args={[2.2, 0.32, 0.3]} />
        <meshStandardMaterial color={col} roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.42, 0.31]}>
        <planeGeometry args={[1.8, 0.22]} />
        <meshStandardMaterial color="#eab308" roughness={0.6} emissive="#ca8a04" emissiveIntensity={0.1 + (1 - dayFactor) * 0.35} />
      </mesh>
    </RigidBody>
  );
}

function ConstructionFence({ position, rotationY = 0, dayFactor }: { position: [number, number, number]; rotationY?: number; dayFactor: number }) {
  const beaconGlow = Math.max(0.2, (1 - dayFactor) * 1.5);
  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[1.15, 0.9, 0.2]} position={[0, 0.9, 0]} />
      <mesh position={[-1.1, 0.04, 0]}><boxGeometry args={[0.12, 0.08, 0.7]} /><meshStandardMaterial color="#3f3f46" metalness={0.8} /></mesh>
      <mesh position={[1.1, 0.04, 0]}><boxGeometry args={[0.12, 0.08, 0.7]} /><meshStandardMaterial color="#3f3f46" metalness={0.8} /></mesh>
      <mesh position={[-1.1, 0.85, 0]}><cylinderGeometry args={[0.03, 0.03, 1.6, 8]} /><meshStandardMaterial color="#52525b" metalness={0.8} /></mesh>
      <mesh position={[1.1, 0.85, 0]}><cylinderGeometry args={[0.03, 0.03, 1.6, 8]} /><meshStandardMaterial color="#52525b" metalness={0.8} /></mesh>
      <mesh position={[0, 1.6, 0]}><boxGeometry args={[2.3, 0.06, 0.05]} /><meshStandardMaterial color="#52525b" metalness={0.8} /></mesh>
      <mesh position={[0, 0.2, 0]}><boxGeometry args={[2.3, 0.06, 0.05]} /><meshStandardMaterial color="#52525b" metalness={0.8} /></mesh>
      <mesh position={[0, 0.9, 0]}><boxGeometry args={[2.2, 0.9, 0.04]} /><meshStandardMaterial color="#ea580c" roughness={0.6} emissive="#c2410c" emissiveIntensity={0.1 + (1 - dayFactor) * 0.4} /></mesh>
      <mesh position={[0.9, 1.8, 0]}><cylinderGeometry args={[0.08, 0.08, 0.22, 10]} /><meshStandardMaterial color="#f59e0b" emissive="#f59e0b" emissiveIntensity={beaconGlow} /></mesh>
    </RigidBody>
  );
}

function UrbanPlanter({ position, rotationY = 0, dayFactor }: { position: [number, number, number]; rotationY?: number; dayFactor: number }) {
  const boxColor = useMemo(() => {
    const cN = new THREE.Color("#334155");
    const cD = new THREE.Color("#475569");
    return cN.lerp(cD, dayFactor).getStyle();
  }, [dayFactor]);

  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[0.7, 0.7, 0.7]} position={[0, 0.7, 0]} />
      <mesh position={[0, 0.35, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 0.7, 1.4]} />
        <meshStandardMaterial color={boxColor} roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.85, 0]} castShadow>
        <sphereGeometry args={[0.65, 10, 8]} />
        <meshStandardMaterial color="#166534" roughness={0.9} />
      </mesh>
    </RigidBody>
  );
}

function StreetTree({ position }: { position: [number, number, number] }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      {/* CylinderCollider on trunk only */}
      <CylinderCollider args={[1.8, 0.22]} position={[0, 1.8, 0]} />
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.8, 1.8]} />
        <meshStandardMaterial color="#334155" roughness={0.8} />
      </mesh>
      <mesh position={[0, 1.8, 0]} castShadow>
        <cylinderGeometry args={[0.14, 0.2, 3.6, 8]} />
        <meshStandardMaterial color="#451a03" roughness={0.9} />
      </mesh>
      {/* Canopy */}
      <mesh position={[0, 4.0, 0]} castShadow>
        <coneGeometry args={[1.6, 2.6, 8]} />
        <meshStandardMaterial color="#15803d" roughness={0.85} />
      </mesh>
      <mesh position={[0, 5.3, 0]} castShadow>
        <coneGeometry args={[1.2, 2.2, 8]} />
        <meshStandardMaterial color="#16a34a" roughness={0.85} />
      </mesh>
    </RigidBody>
  );
}

function UrbanBench({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[0.9, 0.42, 0.32]} position={[0, 0.42, 0]} />
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.06, 0.55]} />
        <meshStandardMaterial color="#78350f" roughness={0.7} />
      </mesh>
      <mesh position={[0, 0.72, -0.24]} rotation={[0.1, 0, 0]} castShadow>
        <boxGeometry args={[1.8, 0.35, 0.05]} />
        <meshStandardMaterial color="#78350f" roughness={0.7} />
      </mesh>
      <mesh position={[-0.75, 0.22, 0]} castShadow>
        <boxGeometry args={[0.08, 0.44, 0.58]} />
        <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0.75, 0.22, 0]} castShadow>
        <boxGeometry args={[0.08, 0.44, 0.58]} />
        <meshStandardMaterial color="#18181b" metalness={0.8} roughness={0.3} />
      </mesh>
    </RigidBody>
  );
}

function StreetBin({ position, rotationY = 0 }: { position: [number, number, number]; rotationY?: number }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[0.28, 0.48, 0.28]} position={[0, 0.48, 0]} />
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <boxGeometry args={[0.55, 0.9, 0.55]} />
        <meshStandardMaterial color="#1e293b" metalness={0.6} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0.92, 0]}>
        <boxGeometry args={[0.58, 0.08, 0.58]} />
        <meshStandardMaterial color="#0f172a" metalness={0.8} />
      </mesh>
    </RigidBody>
  );
}

function DistantTower({ def, dayFactor }: { def: typeof DISTANT_SKYLINE[0]; dayFactor: number }) {
  const col = useMemo(() => {
    const cN = new THREE.Color("#090e17");
    const cD = new THREE.Color("#2d3748");
    return cN.lerp(cD, dayFactor).getStyle();
  }, [dayFactor]);

  return (
    <group position={[def.x, def.h / 2, def.z]}>
      <mesh>
        <boxGeometry args={[def.w, def.h, def.d]} />
        <meshStandardMaterial color={col} roughness={0.7} metalness={0.2} />
      </mesh>
      <mesh position={[0, def.h / 2 + 3, 0]}>
        <cylinderGeometry args={[0.1, 0.2, 6, 6]} />
        <meshBasicMaterial color={dayFactor < 0.5 ? "#f59e0b" : "#4a5568"} />
      </mesh>
    </group>
  );
}

export default function CityBlock({
  dayFactor = 1.0,
  playerPosRef,
}: {
  isBillboardFocused?: boolean;
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
}) {
  const buildingAssets = useSharedBuildingAssets(dayFactor);

  // Shared textures for street lamps
  const lampGlowTexture = useMemo(() => createLampGlowTexture(), []);
  const warmWhiteGroundPoolTexture = useMemo(() => createWarmWhiteGroundPoolTexture(), []);

  // Shared road, sidewalk and ground materials
  const groundMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#1e293b", roughness: 0.85, metalness: 0.15 }),
    []
  );
  const asphaltMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#27272a", roughness: 0.85, metalness: 0.05 }),
    []
  );
  const sidewalkMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#52525b", roughness: 0.85, metalness: 0.04 }),
    []
  );
  const crosswalkMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#a1a1aa", roughness: 0.8 }),
    []
  );

  // Interpolate asphalt and sidewalk brightness smoothly with dayFactor
  useEffect(() => {
    asphaltMaterial.color.lerpColors(new THREE.Color("#18181b"), new THREE.Color("#38383e"), dayFactor);
    sidewalkMaterial.color.lerpColors(new THREE.Color("#2d333b"), new THREE.Color("#64748b"), dayFactor);
  }, [dayFactor, asphaltMaterial, sidewalkMaterial]);

  return (
    <group>
      {/* Ground Base Collider */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, -0.5, 0]} material={groundMaterial} receiveShadow>
          <boxGeometry args={[110, 1, 110]} />
        </mesh>
      </RigidBody>

      {/* Main Avenue Road */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} material={asphaltMaterial} receiveShadow>
        <planeGeometry args={[14, 52]} />
      </mesh>

      {/* North Cross-Street Asphalt */}
      <mesh position={[0, 0.02, -27]} rotation={[-Math.PI / 2, 0, 0]} material={asphaltMaterial} receiveShadow>
        <planeGeometry args={[65, 8]} />
      </mesh>

      {/* South Cross-Street Asphalt */}
      <mesh position={[0, 0.02, 27]} rotation={[-Math.PI / 2, 0, 0]} material={asphaltMaterial} receiveShadow>
        <planeGeometry args={[65, 8]} />
      </mesh>

      {/* North End Plaza Pavers */}
      <mesh position={[0, 0.03, -21.5]} rotation={[-Math.PI / 2, 0, 0]} material={sidewalkMaterial} receiveShadow>
        <planeGeometry args={[14, 3.5]} />
      </mesh>

      {/* South End Plaza Pavers */}
      <mesh position={[0, 0.03, 21.5]} rotation={[-Math.PI / 2, 0, 0]} material={sidewalkMaterial} receiveShadow>
        <planeGeometry args={[14, 3.5]} />
      </mesh>

      {/* Dashed Yellow Line */}
      {Array.from({ length: 11 }).map((_, i) => (
        <mesh key={`yellow-line-${i}`} position={[0, 0.03, -20 + i * 4]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.25, 2.2]} />
          <meshStandardMaterial color="#d97706" roughness={0.7} emissive="#b45309" emissiveIntensity={0.05 + (1 - dayFactor) * 0.4} />
        </mesh>
      ))}

      {/* Pedestrian Crosswalks */}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={`crosswalk-${i}`} position={[-4.5 + i * 1.3, 0.03, -4]} rotation={[-Math.PI / 2, 0, 0]} material={crosswalkMaterial}>
          <planeGeometry args={[0.7, 3]} />
        </mesh>
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={`crosswalk-north-${i}`} position={[-4.5 + i * 1.3, 0.035, -23.5]} rotation={[-Math.PI / 2, 0, 0]} material={crosswalkMaterial}>
          <planeGeometry args={[0.7, 2.5]} />
        </mesh>
      ))}
      {Array.from({ length: 8 }).map((_, i) => (
        <mesh key={`crosswalk-south-${i}`} position={[-4.5 + i * 1.3, 0.035, 23.5]} rotation={[-Math.PI / 2, 0, 0]} material={crosswalkMaterial}>
          <planeGeometry args={[0.7, 2.5]} />
        </mesh>
      ))}

      {/* Sidewalks with fixed Rapier cuboid colliders */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[-10.5, 0.1, 0]} material={sidewalkMaterial} receiveShadow>
          <boxGeometry args={[7, 0.2, 50]} />
        </mesh>
      </RigidBody>
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[10.5, 0.1, 0]} material={sidewalkMaterial} receiveShadow>
          <boxGeometry args={[7, 0.2, 50]} />
        </mesh>
      </RigidBody>

      {/* Buildings using shared muted architectural materials */}
      {BUILDINGS.map((b, idx) => (
        <Building key={`building-${idx}`} def={b} assets={buildingAssets} />
      ))}

      {/* Distant Skyline Backdrop */}
      {DISTANT_SKYLINE.map((d, idx) => (
        <DistantTower key={`skyline-${idx}`} def={d} dayFactor={dayFactor} />
      ))}

      {/* 8 Street Lamps: NO cone meshes, soft billboard glow sprite + soft warm-white circular ground pool */}
      <StreetLamp position={[-7.5, 0.2, -18]} rotationY={Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[-7.5, 0.2, -5]} rotationY={Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[-7.5, 0.2, 8]} rotationY={Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[-7.5, 0.2, 18]} rotationY={Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[7.5, 0.2, -18]} rotationY={-Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[7.5, 0.2, -5]} rotationY={-Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[7.5, 0.2, 8]} rotationY={-Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[7.5, 0.2, 18]} rotationY={-Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />

      {/* Dynamic 2-3 Real Point Lights: Placed at lamps nearest to player, no shadows, off in daytime */}
      <DynamicStreetLighting playerPosRef={playerPosRef} dayFactor={dayFactor} />

      {/* Interactive Billboard Structure (Unlit face, 2 far-end fixtures, short warm beams) */}
      <BillboardStructure dayFactor={dayFactor} />

      {/* =========================================================================
          SOLID PROPS WITH RAPIER COLLIDERS
         ========================================================================= */}
      {/* North End Barriers & Props */}
      <JerseyBarrier position={[-2.5, 0, -22.4]} dayFactor={dayFactor} />
      <ConstructionFence position={[0, 0, -22.4]} dayFactor={dayFactor} />
      <JerseyBarrier position={[2.5, 0, -22.4]} dayFactor={dayFactor} />
      <ParkedVehicle position={[5.2, 0, -22.3]} rotationY={-0.12} color="#0284c7" isVan={true} dayFactor={dayFactor} />
      <UrbanPlanter position={[-5.5, 0, -22.2]} dayFactor={dayFactor} />
      <UrbanPlanter position={[8.2, 0.2, -22.0]} dayFactor={dayFactor} />
      <StreetTree position={[-8.5, 0.2, -20.5]} />
      <StreetTree position={[10.5, 0.2, -20.5]} />
      <UrbanBench position={[-9.2, 0.2, -15]} rotationY={Math.PI / 2} />
      <StreetBin position={[-8.2, 0.2, -13.5]} />

      {/* South End Barriers & Props */}
      <JerseyBarrier position={[-2.5, 0, 22.4]} rotationY={Math.PI} dayFactor={dayFactor} />
      <ConstructionFence position={[0, 0, 22.4]} rotationY={Math.PI} dayFactor={dayFactor} />
      <JerseyBarrier position={[2.5, 0, 22.4]} rotationY={Math.PI} dayFactor={dayFactor} />
      <ParkedVehicle position={[-5.2, 0, 22.3]} rotationY={Math.PI + 0.15} color="#3b82f6" isVan={false} dayFactor={dayFactor} />
      <UrbanPlanter position={[5.5, 0, 22.2]} dayFactor={dayFactor} />
      <UrbanPlanter position={[-8.2, 0.2, 22.0]} dayFactor={dayFactor} />
      <StreetTree position={[-10.5, 0.2, 20.5]} />
      <StreetTree position={[8.5, 0.2, 20.5]} />
      <UrbanBench position={[9.2, 0.2, 15]} rotationY={-Math.PI / 2} />
      <StreetBin position={[8.2, 0.2, 13.5]} />

      {/* Mid-Avenue Sidewalk Props */}
      <StreetTree position={[-9.5, 0.2, 2]} />
      <StreetTree position={[9.5, 0.2, -10]} />
      <UrbanBench position={[-9.5, 0.2, -3]} rotationY={Math.PI / 2} />
      <UrbanBench position={[9.5, 0.2, 3]} rotationY={-Math.PI / 2} />
      <UrbanPlanter position={[-9.5, 0.2, 7]} dayFactor={dayFactor} />
      <UrbanPlanter position={[9.5, 0.2, -6]} dayFactor={dayFactor} />
      <StreetBin position={[-9.2, 0.2, -1.8]} />
      <StreetBin position={[9.2, 0.2, 4.2]} />

      {/* Invisible Perimeter Walls */}
      <RigidBody type="fixed" colliders="cuboid" position={[0, 8, -23]}><mesh><boxGeometry args={[32, 16, 0.6]} /><meshBasicMaterial visible={false} /></mesh></RigidBody>
      <RigidBody type="fixed" colliders="cuboid" position={[0, 8, 23]}><mesh><boxGeometry args={[32, 16, 0.6]} /><meshBasicMaterial visible={false} /></mesh></RigidBody>
      <RigidBody type="fixed" colliders="cuboid" position={[-14, 8, 0]}><mesh><boxGeometry args={[0.6, 16, 48]} /><meshBasicMaterial visible={false} /></mesh></RigidBody>
      <RigidBody type="fixed" colliders="cuboid" position={[14, 8, 0]}><mesh><boxGeometry args={[0.6, 16, 48]} /><meshBasicMaterial visible={false} /></mesh></RigidBody>
    </group>
  );
}

// Vehicle Helper with fixed Rapier cuboid collider
function ParkedVehicle({
  position,
  rotationY = 0,
  color = "#2563eb",
  isVan = false,
  dayFactor,
}: {
  position: [number, number, number];
  rotationY?: number;
  color?: string;
  isVan?: boolean;
  dayFactor: number;
}) {
  const lightGlow = Math.max(0.1, (1 - dayFactor) * 1.4);
  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={isVan ? [1.02, 1.15, 2.32] : [1.02, 0.72, 2.12]} position={isVan ? [0, 1.15, 0] : [0, 0.72, 0]} />
      <mesh position={[0, 0.42, 0]} castShadow receiveShadow><boxGeometry args={[2.0, 0.45, isVan ? 4.6 : 4.2]} /><meshStandardMaterial color={color} metalness={0.5} roughness={0.3} /></mesh>
      <mesh position={[0, isVan ? 1.25 : 1.05, isVan ? -0.2 : -0.3]} castShadow><boxGeometry args={[1.8, isVan ? 1.2 : 0.8, isVan ? 3.6 : 2.4]} /><meshStandardMaterial color={isVan ? color : "#0f172a"} metalness={0.6} roughness={0.25} /></mesh>
      <mesh position={[0, isVan ? 1.25 : 1.08, isVan ? 1.62 : 0.8]} rotation={[0.3, 0, 0]}><planeGeometry args={[1.6, 0.7]} /><meshStandardMaterial color="#1e293b" roughness={0.1} metalness={0.9} /></mesh>
      {([-0.95, 0.95] as const).map((wx) => ([-1.3, 1.3] as const).map((wz) => (
        <mesh key={`wheel-${wx}-${wz}`} position={[wx, 0.32, wz]} rotation={[0, 0, Math.PI / 2]} castShadow><cylinderGeometry args={[0.32, 0.32, 0.28, 16]} /><meshStandardMaterial color="#18181b" roughness={0.8} /></mesh>
      )))}
      <mesh position={[-0.7, 0.5, isVan ? 2.32 : 2.12]}><boxGeometry args={[0.3, 0.15, 0.05]} /><meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={lightGlow} /></mesh>
      <mesh position={[0.7, 0.5, isVan ? 2.32 : 2.12]}><boxGeometry args={[0.3, 0.15, 0.05]} /><meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={lightGlow} /></mesh>
      <mesh position={[-0.7, 0.5, isVan ? -2.32 : -2.12]}><boxGeometry args={[0.3, 0.15, 0.05]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={lightGlow * 0.8} /></mesh>
      <mesh position={[0.7, 0.5, isVan ? -2.32 : -2.12]}><boxGeometry args={[0.3, 0.15, 0.05]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={lightGlow * 0.8} /></mesh>
    </RigidBody>
  );
}
