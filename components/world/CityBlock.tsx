"use client";

import { useMemo, useEffect } from "react";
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
export const BUILDINGS: BuildingDef[] = [
  // West Avenue
  { x: -16, z: -14, w: 10, d: 10, h: 22, variant: 0 },
  { x: -15, z: -7, w: 8, d: 5, h: 18, variant: 1 },
  { x: -16, z: 0, w: 10, d: 10, h: 20, variant: 2 },
  { x: -15, z: 7, w: 8, d: 5, h: 18, variant: 1 },
  { x: -16, z: 14, w: 10, d: 10, h: 26, variant: 0 },

  // East Avenue
  { x: 16, z: -14, w: 10, d: 10, h: 24, variant: 2 },
  { x: 15, z: -7, w: 8, d: 5, h: 18, variant: 1 },
  { x: 16, z: 0, w: 10, d: 10, h: 20, variant: 0 },
  { x: 15, z: 7, w: 8, d: 5, h: 18, variant: 1 },
  { x: 16, z: 14, w: 10, d: 10, h: 22, variant: 2 },

  // North & South Corners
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

// Helper: Generates a believable, muted architectural window texture (soft warm white, soft yellow, pale blue)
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

  // Update shared emissive intensity smoothly with dayFactor without re-allocating materials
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
      {/* Roof rim */}
      <mesh position={[0, def.h / 2 + 0.15, 0]} material={assets.roofMaterial}>
        <boxGeometry args={[def.w + 0.4, 0.3, def.d + 0.4]} />
      </mesh>
    </RigidBody>
  );
}

// Street Lamp with Emissive Bulb & Additive Light Cone/Pool (ZERO REAL LIGHTS)
function StreetLamp({
  position,
  rotationY = 0,
  dayFactor,
}: {
  position: [number, number, number];
  rotationY?: number;
  dayFactor: number;
}) {
  const isNight = dayFactor < 0.55;
  const glowOpacity = Math.max(0, (0.55 - dayFactor) / 0.55) * 0.22;
  const poolOpacity = Math.max(0, (0.55 - dayFactor) / 0.55) * 0.35;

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
          emissiveIntensity={isNight ? 1.8 : 0.05}
        />
      </mesh>

      {/* Additive Volumetric Light Cone Mesh (Fake Light - 0 GPU Lighting Overhead) */}
      {isNight && (
        <mesh position={[0.8, 2.6, 0]}>
          <cylinderGeometry args={[0.18, 1.6, 4.8, 12, 1, true]} />
          <meshBasicMaterial
            color="#fef08a"
            transparent
            opacity={glowOpacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
      )}

      {/* Ground light pool decal on sidewalk (Additive) */}
      {isNight && (
        <mesh position={[0.8, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[3.2, 3.2]} />
          <meshBasicMaterial
            color="#fef08a"
            transparent
            opacity={poolOpacity}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      )}
    </group>
  );
}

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

// Procedural vertical gradient beam texture (bright at fixture, transparent by 60% of length, soft cosine edges)
function createVolumetricBeamTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.clearRect(0, 0, 128, 256);
  const imgData = ctx.createImageData(128, 256);
  const data = imgData.data;

  // Fading to transparent by ~60% of the length (y = 154)
  const fadeLimit = 154;

  for (let y = 0; y < 256; y++) {
    let vFactor = 0;
    if (y < fadeLimit) {
      const t = y / fadeLimit;
      vFactor = Math.pow(1 - t, 1.8);
    }

    for (let x = 0; x < 128; x++) {
      const nx = (x - 64) / 64; // -1 to +1
      const hFactor = Math.max(0, Math.cos(nx * (Math.PI * 0.5)));

      const alpha = Math.round(vFactor * Math.pow(hFactor, 1.6) * 255);
      const idx = (y * 128 + x) * 4;
      data[idx] = 167; // R (#a7f3d0)
      data[idx + 1] = 243; // G
      data[idx + 2] = 208; // B
      data[idx + 3] = alpha;
    }
  }

  ctx.putImageData(imgData, 0, 0);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.ClampToEdgeWrapping;
  texture.wrapT = THREE.ClampToEdgeWrapping;
  return texture;
}

// Soft radial glow pool texture for road below billboard
function createSoftRoadGlowTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  const grad = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(52, 211, 153, 0.85)");
  grad.addColorStop(0.35, "rgba(16, 185, 129, 0.45)");
  grad.addColorStop(0.7, "rgba(5, 150, 105, 0.12)");
  grad.addColorStop(1, "rgba(5, 150, 105, 0)");

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const texture = new THREE.CanvasTexture(canvas);
  return texture;
}

// Interactive Billboard with 4 Top Lamp Fixtures, Light Cones, Ground Decal, and 1 Real Spotlight
function BillboardStructure({
  isFocused,
  dayFactor,
}: {
  isFocused?: boolean;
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

    // Inner content padding (100px)
    const contentX = 100;

    // 3. Header Tag
    ctx.fillStyle = "#34d399";
    ctx.font = "bold 32px monospace";
    ctx.fillText("// ARCHITECTURAL BIO-SYSTEM v2.6", contentX, 115);

    // 4. Large Name Title
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 110px sans-serif";
    ctx.fillText("SURYA CN", contentX, 230);

    // 5. Subtitle with fixed "FULL-STACK" hyphen
    ctx.fillStyle = "#a7f3d0";
    ctx.font = "bold 46px monospace";
    ctx.fillText("FULL-STACK ARCHITECT & CREATIVE ENGINEER", contentX, 310);

    // 6. Tech Stack Badges (Auto-wrapping to stay strictly within frame)
    const badges = ["TypeScript", "Next.js", "React 19", "Three.js", "Rust", "Node.js", "TailwindCSS"];
    let bx = contentX;
    let by = 370;
    const badgeHeight = 58;
    ctx.font = "bold 30px monospace";

    badges.forEach((b) => {
      const textWidth = ctx.measureText(b).width;
      const badgeWidth = textWidth + 36;
      if (bx + badgeWidth > 1948) {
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
    const bannerW = 1848;

    drawRoundRect(ctx, contentX, bannerY, bannerW, bannerH, 16);
    ctx.fillStyle = "rgba(16, 185, 129, 0.24)";
    ctx.fill();
    ctx.strokeStyle = "#34d399";
    ctx.lineWidth = 3;
    ctx.stroke();

    // 3D Keycap for "E" Key
    const kw = 92;
    const kh = 92;
    const kx = contentX + 50;
    const ky = bannerY + 26;

    // Keycap bottom bevel/shadow
    drawRoundRect(ctx, kx, ky + 8, kw, kh, 14);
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
    ctx.strokeStyle = "rgba(255, 255, 255, 0.25)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(kx + 12, ky + 8);
    ctx.lineTo(kx + kw - 12, ky + 8);
    ctx.stroke();

    // Keycap letter "E"
    ctx.fillStyle = "#34d399";
    ctx.font = "900 54px monospace";
    ctx.textAlign = "center";
    ctx.fillText("E", kx + kw / 2, ky + 63);

    // Banner CTA Text
    ctx.textAlign = "left";
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 44px monospace";
    ctx.fillText("PRESS", kx + kw + 35, bannerY + 86);

    ctx.fillStyle = "#6ee7b7";
    ctx.fillText("TO INSPECT DOSSIER", kx + kw + 195, bannerY + 86);

    // Right status indicator
    ctx.fillStyle = "rgba(167, 243, 208, 0.75)";
    ctx.font = "bold 30px monospace";
    ctx.fillText("[ ESC TO CLOSE ]", contentX + bannerW - 320, bannerY + 86);

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 16;
    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.needsUpdate = true;
    return texture;
  }, []);

  // Shared textures for volumetric beam and road glow
  const beamTexture = useMemo(() => createVolumetricBeamTexture(), []);
  const roadGlowTexture = useMemo(() => createSoftRoadGlowTexture(), []);

  const emissiveVal = THREE.MathUtils.lerp(1.35, isFocused ? 0.45 : 0.22, dayFactor);
  const spotIntensity = THREE.MathUtils.lerp(3.2, 0.9, dayFactor);

  // Volumetric beam opacity: 0.12 at night (0.08 to 0.15 range), 0.03 in daytime
  const beamOpacity = THREE.MathUtils.lerp(0.12, 0.03, dayFactor);
  const groundGlowOpacity = THREE.MathUtils.lerp(0.30, 0.06, dayFactor);

  // 4 Top Lamp Fixture positions along width of billboard
  const fixtureX = [-3.0, -1.0, 1.0, 3.0];

  return (
    <RigidBody type="fixed" colliders={false} position={BILLBOARD_POSITION}>
      {/* 2 Heavy Support Pillars with Rapier cylinder colliders */}
      <CylinderCollider args={[4.5, 0.22]} position={[-3.2, 4.5, 0]} />
      <CylinderCollider args={[4.5, 0.22]} position={[3.2, 4.5, 0]} />

      <mesh position={[-3.2, 4.5, 0]}>
        <cylinderGeometry args={[0.22, 0.25, 9, 12]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[3.2, 4.5, 0]}>
        <cylinderGeometry args={[0.22, 0.25, 9, 12]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* Cross braces */}
      <mesh position={[0, 3, -0.05]} rotation={[0, 0, Math.PI / 4]}>
        <boxGeometry args={[0.1, 4.2, 0.1]} />
        <meshStandardMaterial color="#475569" />
      </mesh>
      <mesh position={[0, 3, -0.05]} rotation={[0, 0, -Math.PI / 4]}>
        <boxGeometry args={[0.1, 4.2, 0.1]} />
        <meshStandardMaterial color="#475569" />
      </mesh>

      {/* Main Board Frame */}
      <mesh position={[0, 6.5, 0]}>
        <boxGeometry args={[8.4, 4.4, 0.35]} />
        <meshStandardMaterial color="#1e293b" roughness={0.7} metalness={0.5} />
      </mesh>

      {/* Illuminated Neon Billboard Screen Face (at Z = 0.2) */}
      <mesh position={[0, 6.5, 0.2]}>
        <planeGeometry args={[8, 4]} />
        <meshStandardMaterial
          map={billboardTexture}
          emissiveMap={billboardTexture}
          emissive="#10b981"
          emissiveIntensity={emissiveVal}
          roughness={0.3}
          metalness={0.1}
        />
      </mesh>

      {/* 4 VISIBLE TOP LAMP FIXTURES & SOFT VOLUMETRIC BEAMS */}
      {fixtureX.map((fx, idx) => (
        <group key={`billboard-lamp-${idx}`} position={[fx, 8.7, 0]}>
          {/* Extension Arm */}
          <mesh position={[0, 0.2, 0.45]} rotation={[0.3, 0, 0]}>
            <cylinderGeometry args={[0.04, 0.04, 0.9, 8]} />
            <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Angled Housing Hood */}
          <mesh position={[0, 0.34, 0.85]} rotation={[0.45, 0, 0]}>
            <boxGeometry args={[0.5, 0.18, 0.32]} />
            <meshStandardMaterial color="#0f172a" metalness={0.8} roughness={0.3} />
          </mesh>
          {/* Glowing Emissive Lens */}
          <mesh position={[0, 0.3, 0.86]} rotation={[0.45, 0, 0]}>
            <planeGeometry args={[0.44, 0.14]} />
            <meshStandardMaterial
              color="#a7f3d0"
              emissive="#a7f3d0"
              emissiveIntensity={isNight ? 1.8 : 0.4}
            />
          </mesh>
          {/* Soft Faint Volumetric Beam (Vertical gradient, fades by 60% length, Z >= 0.90 strictly in front of billboard face) */}
          <mesh position={[0, -1.4, 0.90]} rotation={[0.04, 0, 0]}>
            <cylinderGeometry args={[0.2, 0.75, 3.4, 16, 1, true]} />
            <meshBasicMaterial
              map={beamTexture}
              transparent
              opacity={beamOpacity}
              blending={THREE.AdditiveBlending}
              depthWrite={false}
              side={THREE.DoubleSide}
            />
          </mesh>
        </group>
      ))}

      {/* Faint Ambient Soft Glow Pool on Road Below */}
      <mesh position={[0, 0.03, 1.8]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[11, 5.2]} />
        <meshBasicMaterial
          map={roadGlowTexture}
          transparent
          opacity={groundGlowOpacity}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* EXACTLY ONE Real Spotlight on Billboard */}
      <spotLight
        position={[0, 9.4, 2.0]}
        target-position={[0, 6.5, 0]}
        color="#a7f3d0"
        intensity={spotIntensity}
        angle={Math.PI / 3.4}
        penumbra={0.7}
        distance={14}
        castShadow={false}
      />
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
  isBillboardFocused,
  dayFactor = 1.0,
}: {
  isBillboardFocused?: boolean;
  dayFactor?: number;
}) {
  const buildingAssets = useSharedBuildingAssets(dayFactor);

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

      {/* Street Lamps (ZERO REAL LIGHTS - Emissive Bulb + Light Cone + Sidewalk Pool) */}
      <StreetLamp position={[-7.5, 0.2, -18]} rotationY={Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[-7.5, 0.2, -5]} rotationY={Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[-7.5, 0.2, 8]} rotationY={Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[-7.5, 0.2, 18]} rotationY={Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[7.5, 0.2, -18]} rotationY={-Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[7.5, 0.2, -5]} rotationY={-Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[7.5, 0.2, 8]} rotationY={-Math.PI / 2} dayFactor={dayFactor} />
      <StreetLamp position={[7.5, 0.2, 18]} rotationY={-Math.PI / 2} dayFactor={dayFactor} />

      {/* Interactive Billboard Structure (4 Fixture lamps, soft cones, ground decal, 1 spotlight) */}
      <BillboardStructure isFocused={isBillboardFocused} dayFactor={dayFactor} />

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
