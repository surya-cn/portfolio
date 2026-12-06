"use client";

import { useMemo, useEffect, useRef, forwardRef, Suspense } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider, CylinderCollider } from "@react-three/rapier";
import * as THREE from "three";
import { interactionManager } from "@/lib/world/interactionManager";
import { districtStore } from "@/lib/world/districtStore";
import { getYearsOfExperience, useContent } from "@/lib/content";
import { LampVisual, BinVisual, PlanterVisual, BenchVisual, BarrierVisual, TreeVisual } from "./cityProps";
import { useFacadeMaterials, useGroundMaterials, metricBoxGeometry, metricUv } from "./citySurfaces";

import {
  BILLBOARD_POSITION,
  WORLD_DISTRICTS,
  getCityWayfindingPosition,
} from "./worldConfig";
import SingleDistrictPortal from "./SingleDistrictPortal";
import { DISTRICT_REGISTRY } from "@/lib/world/districts";
import { SpawnWayfindingSign } from "./WorldSignposts";
import TravelKiosk from "./TravelKiosk";
import ArrivalLightBeam from "./ArrivalLightBeam";
import { PortalState } from "./portalState";
import { InteractionTarget } from "./CharacterController";
import {
  getCitySignTargets,
  checkSignProximity,
  toInteractionTarget,
} from "./signRegistry";
import { auditAndEnforceMinLuminance } from "./materialAuditor";
import { checkPortalBuildingOverlaps } from "./portalOverlapChecker";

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

  // Across North Cross-Street (road passes cleanly through center into Portal Plaza)
  { x: -22, z: -34, w: 16, d: 10, h: 32, variant: 2 },
  { x: -16, z: -44, w: 12, d: 12, h: 32, variant: 0 },
  { x: 16, z: -44, w: 12, d: 12, h: 32, variant: 1 },
  { x: 22, z: -34, w: 16, d: 10, h: 32, variant: 1 },

  // Across South Cross-Street
  { x: -22, z: 34, w: 16, d: 10, h: 28, variant: 1 },
  { x: 0, z: 40, w: 22, d: 12, h: 32, variant: 2 },
  { x: 22, z: 34, w: 16, d: 10, h: 30, variant: 0 },

  // Continuous Plaza Enclosure Ring (Heights 22 to 32m, finished facade)
  // Non-intersecting perimeter ring with guaranteed >= 0.5m clearance around all portal groups
  // 1. West Plaza Corner (Meets West Avenue building at z = -44)
  { x: -17, z: -49, w: 10, d: 8, h: 22, variant: 1 },
  // 2. West Flank (Wraps behind Tech Foundry alcove)
  { x: -22.5, z: -62, w: 13, d: 16, h: 26, variant: 2 },
  // 3. North-West (Between Tech Foundry and Arcade alcoves)
  { x: -14.5, z: -76, w: 11, d: 12, h: 24, variant: 0 },
  // 4. North Central Landmark Tower (Behind Arcade and Comms Tower)
  { x: 0, z: -79, w: 18, d: 14, h: 32, variant: 1 },
  // 5. North-East (Between Comms Tower and Green Valley alcoves)
  { x: 14.5, z: -76, w: 11, d: 12, h: 24, variant: 2 },
  // 6. East Flank (Wraps behind Green Valley alcove)
  { x: 22.5, z: -62, w: 13, d: 16, h: 26, variant: 0 },
  // 7. East Plaza Corner (Meets East Avenue building at z = -44)
  { x: 17, z: -49, w: 10, d: 8, h: 22, variant: 1 },
];

// Distant skyline silhouettes
const DISTANT_SKYLINE: { x: number; z: number; w: number; d: number; h: number }[] = [
  { x: -36, z: -55, w: 16, d: 16, h: 42 },
  // These two previously stood inside the portal plaza (faces at x = -15 / +11, no colliders).
  // Now behind the plaza ring, clear of every plaza building.
  { x: -30, z: -90, w: 18, d: 18, h: 44 },
  { x: 30, z: -92, w: 18, d: 18, h: 42 },
  { x: 38, z: -52, w: 16, d: 16, h: 38 },
  { x: -34, z: 54, w: 18, d: 16, h: 40 },
  { x: -12, z: 62, w: 20, d: 18, h: 44 },
  { x: 16, z: 58, w: 18, d: 16, h: 42 },
  { x: 36, z: 52, w: 16, d: 16, h: 38 },
  { x: -38, z: -24, w: 16, d: 20, h: 40 },
  { x: -44, z: 0, w: 18, d: 24, h: 44 },
  { x: -38, z: 24, w: 16, d: 20, h: 38 },
  { x: 38, z: -24, w: 16, d: 20, h: 42 },
  { x: 44, z: 0, w: 18, d: 24, h: 44 },
  { x: 38, z: 24, w: 16, d: 20, h: 40 },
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

// Helper: Generates believable architectural window diffuse and emission textures
function createMutedWindowTextures(variantSeed: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  const emissiveCanvas = document.createElement("canvas");
  emissiveCanvas.width = 128;
  emissiveCanvas.height = 256;
  const eCtx = emissiveCanvas.getContext("2d");

  if (!ctx || !eCtx) return { map: new THREE.Texture(), emissiveMap: new THREE.Texture() };

  // Diffuse: Medium architectural stone tone (will be tinted by material.color with dayFactor)
  ctx.fillStyle = "#8898ac";
  ctx.fillRect(0, 0, 128, 256);

  // Emissive: Pure black background (walls emit ZERO light at night!)
  eCtx.fillStyle = "#000000";
  eCtx.fillRect(0, 0, 128, 256);

  // Muted city window palette: warm white, soft yellow, pale blue/white, and unlit
  const palette = ["#fefce8", "#fef08a", "#e0f2fe", "#fde047", "#cbd5e1"];

  for (let y = 10; y < 240; y += 26) {
    for (let x = 10; x < 120; x += 24) {
      const rand = Math.sin(x * 12.9898 + y * 78.233 + variantSeed) * 43758.5453;
      const frac = rand - Math.floor(rand);

      if (frac > 0.35) {
        // Lit window from muted palette
        const colIdx = Math.floor(frac * palette.length) % palette.length;
        const col = palette[colIdx];
        ctx.fillStyle = col;
        eCtx.fillStyle = col; // ONLY lit windows emit light!
      } else {
        // Unlit office/apartment window
        ctx.fillStyle = "#334155";
        eCtx.fillStyle = "#000000"; // Unlit window has zero emission
      }
      ctx.fillRect(x, y, 16, 17);
      eCtx.fillRect(x, y, 16, 17);
    }
  }

  const map = new THREE.CanvasTexture(canvas);
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = 8;
  map.generateMipmaps = true;
  map.minFilter = THREE.LinearMipmapLinearFilter;

  const emissiveMap = new THREE.CanvasTexture(emissiveCanvas);
  emissiveMap.wrapS = THREE.RepeatWrapping;
  emissiveMap.wrapT = THREE.RepeatWrapping;
  emissiveMap.anisotropy = 8;
  emissiveMap.generateMipmaps = true;
  emissiveMap.minFilter = THREE.LinearMipmapLinearFilter;

  return { map, emissiveMap };
}

let CACHED_BUILDING_ASSETS: {
  materials: THREE.MeshStandardMaterial[];
  roofMaterial: THREE.MeshStandardMaterial;
  baseGradientMaterial: THREE.MeshBasicMaterial;
} | null = null;

function getSharedBuildingAssets() {
  if (!CACHED_BUILDING_ASSETS) {
    const t0 = createMutedWindowTextures(101);
    const t1 = createMutedWindowTextures(202);
    const t2 = createMutedWindowTextures(303);

    const baseColors = ["#334155", "#2a3647", "#384556"];

    const materials = [
      new THREE.MeshStandardMaterial({
        color: baseColors[0],
        map: t0.map,
        roughness: 0.6,
        metalness: 0.15,
        emissiveMap: t0.emissiveMap,
        emissive: new THREE.Color("#ffffff"),
        emissiveIntensity: 0.35,
      }),
      new THREE.MeshStandardMaterial({
        color: baseColors[1],
        map: t1.map,
        roughness: 0.6,
        metalness: 0.15,
        emissiveMap: t1.emissiveMap,
        emissive: new THREE.Color("#ffffff"),
        emissiveIntensity: 0.35,
      }),
      new THREE.MeshStandardMaterial({
        color: baseColors[2],
        map: t2.map,
        roughness: 0.6,
        metalness: 0.15,
        emissiveMap: t2.emissiveMap,
        emissive: new THREE.Color("#ffffff"),
        emissiveIntensity: 0.35,
      }),
    ];

    const roofMaterial = new THREE.MeshStandardMaterial({
      color: "#1e293b",
      roughness: 0.8,
    });

    // Subtle dark gradient texture for building bases (plain mesh depth without shadow maps)
    const baseCanvas = document.createElement("canvas");
    baseCanvas.width = 16;
    baseCanvas.height = 64;
    const baseCtx = baseCanvas.getContext("2d");
    if (baseCtx) {
      const grad = baseCtx.createLinearGradient(0, 64, 0, 0); // bottom to top
      grad.addColorStop(0, "rgba(30, 41, 59, 0.25)");
      grad.addColorStop(0.35, "rgba(30, 41, 59, 0.12)");
      grad.addColorStop(0.7, "rgba(30, 41, 59, 0.04)");
      grad.addColorStop(1, "rgba(30, 41, 59, 0.0)");
      baseCtx.fillStyle = grad;
      baseCtx.fillRect(0, 0, 16, 64);
    }
    const baseGradientTexture = new THREE.CanvasTexture(baseCanvas);
    baseGradientTexture.wrapS = THREE.RepeatWrapping;
    baseGradientTexture.wrapT = THREE.ClampToEdgeWrapping;

    const baseGradientMaterial = new THREE.MeshBasicMaterial({
      map: baseGradientTexture,
      transparent: true,
      depthWrite: false,
    });

    CACHED_BUILDING_ASSETS = { materials, roofMaterial, baseGradientMaterial };
  }
  return CACHED_BUILDING_ASSETS;
}

// Pre-create shared building textures and materials
function useSharedBuildingAssets(dayFactor: number) {
  const assets = useMemo(() => getSharedBuildingAssets(), []);

  useEffect(() => {
    // Windows glow warmly at night, subtle glass tint in daytime
    const intensity = THREE.MathUtils.lerp(0.85, 0.08, dayFactor);
    assets.materials.forEach((m) => {
      m.emissiveIntensity = intensity;
    });
  }, [assets, dayFactor]);

  return assets;
}

// Shared building mesh using pre-created textures
// Building physics: explicit colliders matching the body, base strip and roof rim boxes.
// Kept separate from visuals so colliders exist immediately, even while textures stream in.
function BuildingCollider({ def }: { def: BuildingDef }) {
  return (
    <RigidBody type="fixed" colliders={false} position={[def.x, def.h / 2, def.z]}>
      <CuboidCollider args={[def.w / 2, def.h / 2, def.d / 2]} />
      <CuboidCollider args={[(def.w + 0.12) / 2, 0.22, (def.d + 0.12) / 2]} position={[0, -def.h / 2 + 0.22, 0]} />
      <CuboidCollider args={[(def.w + 0.1) / 2, 0.15, (def.d - 0.04) / 2]} position={[0, def.h / 2 + 0.15, 0]} />
    </RigidBody>
  );
}

// Subtle dark gradient strip at the base of buildings for grounded depth (shared by both looks)
function BuildingBaseStrip({ def, assets }: { def: BuildingDef; assets: ReturnType<typeof useSharedBuildingAssets> }) {
  return (
    <mesh position={[def.x, 0.22, def.z]} material={assets.baseGradientMaterial}>
      <boxGeometry args={[def.w + 0.12, 0.44, def.d + 0.12]} />
    </mesh>
  );
}

// Legacy flat look: Suspense fallback while the realistic textures load
function LegacyBuildingVisual({ def, assets }: { def: BuildingDef; assets: ReturnType<typeof useSharedBuildingAssets> }) {
  return (
    <group position={[def.x, def.h / 2, def.z]}>
      <mesh material={assets.materials[def.variant]} receiveShadow>
        <boxGeometry args={[def.w, def.h, def.d]} />
      </mesh>
      <mesh position={[0, def.h / 2 + 0.15, 0]} material={assets.roofMaterial}>
        <boxGeometry args={[def.w + 0.1, 0.3, def.d - 0.04]} />
      </mesh>
    </group>
  );
}

// Realistic look: CC0 PBR facades with shader windows, concrete roof rim. Geometry from BUILDINGS data.
function RealisticBuildings({ dayFactor }: { dayFactor: number }) {
  const facades = useFacadeMaterials(dayFactor);
  const ground = useGroundMaterials(dayFactor);
  const geoms = useMemo(
    () =>
      BUILDINGS.map((b) => ({
        body: metricBoxGeometry(b.w, b.h, b.d),
        rim: metricBoxGeometry(b.w + 0.1, 0.3, b.d - 0.04),
      })),
    []
  );
  const skyline = useMemo(() => DISTANT_SKYLINE.map((t) => metricBoxGeometry(t.w, t.h, t.d)), []);
  useEffect(
    () => () => {
      geoms.forEach((g) => { g.body.dispose(); g.rim.dispose(); });
      skyline.forEach((g) => g.dispose());
    },
    [geoms, skyline]
  );
  return (
    <>
      {BUILDINGS.map((b, i) => (
        <group key={`facade-${i}`} position={[b.x, b.h / 2, b.z]}>
          <mesh geometry={geoms[i].body} material={facades[b.variant]} receiveShadow />
          <mesh position={[0, b.h / 2 + 0.15, 0]} geometry={geoms[i].rim} material={ground.curb} />
        </group>
      ))}
      {/* Distant skyline towers share the same facade materials (no extra textures).
          renderOrder draws them after nearer opaque geometry: three sorts opaque objects by
          program before depth, so without this the mostly-hidden towers are fully shaded. */}
      {DISTANT_SKYLINE.map((t, i) => (
        <mesh key={`skyline-facade-${i}`} renderOrder={2} position={[t.x, t.h / 2, t.z]} geometry={skyline[i]} material={facades[i % facades.length]} />
      ))}
    </>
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
      {/* Pole collider (unchanged footprint) */}
      <RigidBody type="fixed" colliders={false}>
        <CylinderCollider args={[2.5, 0.12]} position={[0, 2.5, 0]} />
      </RigidBody>

      {/* Modern LED pole lamp: shared geometry + CC0 PBR painted-steel material */}
      <Suspense fallback={null}>
        <LampVisual dayFactor={dayFactor} lit={lampGlowOpacity > 0} />
      </Suspense>

      {/* Soft Billboard Glow Sprite under the LED lens (additive, small, scales down with distance) */}
      {lampGlowOpacity > 0.01 && (
        <sprite position={[0.82, 5.02, 0]} scale={[0.75, 0.75, 1]}>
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
        <mesh position={[0.82, 0.21, 0]} rotation={[-Math.PI / 2, 0, 0]}>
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

// Billboard texture is regenerated only when its content signature changes (e.g. a content
// edit or an E2E fixture switch); the previous texture is disposed on replacement.
let CACHED_BILLBOARD_TEXTURE: { key: string; texture: THREE.Texture } | null = null;

interface BillboardContent {
  name: string;
  title: string;
  skills: string[];
  hasExperience: boolean;
}

// Shrinks the font until the text fits maxWidth, then ellipsizes if it still overflows at minSize.
function fitText(
  ctx: CanvasRenderingContext2D,
  text: string,
  fontTemplate: (size: number) => string,
  maxSize: number,
  minSize: number,
  maxWidth: number
): string {
  let size = maxSize;
  ctx.font = fontTemplate(size);
  while (size > minSize && ctx.measureText(text).width > maxWidth) {
    size -= 2;
    ctx.font = fontTemplate(size);
  }
  if (ctx.measureText(text).width <= maxWidth) return text;
  let cut = text;
  while (cut.length > 1 && ctx.measureText(cut + "...").width > maxWidth) {
    cut = cut.slice(0, -1);
  }
  return cut.trimEnd() + "...";
}
let CACHED_BILLBOARD_WASH_TEX: THREE.Texture | null = null;
let CACHED_BULB_GLOW_TEX: THREE.Texture | null = null;
let CACHED_LAMP_GLOW_TEX: THREE.Texture | null = null;
let CACHED_WARM_POOL_TEX: THREE.Texture | null = null;

function getBillboardWashTexture(): THREE.Texture {
  if (!CACHED_BILLBOARD_WASH_TEX) {
    CACHED_BILLBOARD_WASH_TEX = createBillboardTopWashTexture();
  }
  return CACHED_BILLBOARD_WASH_TEX;
}

function getBulbGlowTexture(): THREE.Texture {
  if (!CACHED_BULB_GLOW_TEX) {
    CACHED_BULB_GLOW_TEX = createBulbGlowTexture();
  }
  return CACHED_BULB_GLOW_TEX;
}

function getLampGlowTexture(): THREE.Texture {
  if (!CACHED_LAMP_GLOW_TEX) {
    CACHED_LAMP_GLOW_TEX = createLampGlowTexture();
  }
  return CACHED_LAMP_GLOW_TEX;
}

function getWarmWhiteGroundPoolTexture(): THREE.Texture {
  if (!CACHED_WARM_POOL_TEX) {
    CACHED_WARM_POOL_TEX = createWarmWhiteGroundPoolTexture();
  }
  return CACHED_WARM_POOL_TEX;
}

function generateBillboardTexture(content: BillboardContent): THREE.Texture {
  if (typeof document === "undefined") return new THREE.Texture();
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
    ctx.fillText("// VERIFIED TECHNICAL DOSSIER", contentX, 115);

    const maxTextWidth = 2048 - contentX * 2;

    // 4. Large Name Title (shrinks to fit long names)
    ctx.fillStyle = "#ffffff";
    const nameText = fitText(ctx, content.name.toUpperCase(), (sz) => `900 ${sz}px sans-serif`, 112, 64, maxTextWidth);
    ctx.fillText(nameText, contentX, 235);

    // 5. Subtitle (shrinks to fit, then ellipsizes)
    ctx.fillStyle = "#a7f3d0";
    const titleText = fitText(ctx, content.title.toUpperCase(), (sz) => `bold ${sz}px monospace`, 40, 30, maxTextWidth);
    ctx.fillText(titleText, contentX, 315);

    // 6. Skill badges: at most 2 rows so they never collide with the status line.
    // Overflow collapses into a trailing "+N" badge. Zero skills leaves the row empty.
    const badgeHeight = 58;
    const badgeGap = 20;
    const rowGap = 16;
    const maxRows = 2;
    const rowRight = contentX + maxTextWidth;
    ctx.font = "bold 30px monospace";
    const badgeW = (label: string) => ctx.measureText(label).width + 36;

    const placed: { label: string; x: number; y: number; w: number }[] = [];
    let bx = contentX;
    let by = 375;
    let row = 0;
    for (let i = 0; i < content.skills.length; i++) {
      const label = content.skills[i];
      const w = Math.min(badgeW(label), maxTextWidth);
      if (bx + w > rowRight) {
        row++;
        if (row >= maxRows) break;
        bx = contentX;
        by += badgeHeight + rowGap;
      }
      placed.push({ label, x: bx, y: by, w });
      bx += w + badgeGap;
    }
    const hidden = content.skills.length - placed.length;
    if (hidden > 0) {
      // Make room for the "+N" badge on the last row, dropping badges from the end if needed
      let more = `+${hidden}`;
      while (placed.length > 0) {
        const last = placed[placed.length - 1];
        const lastRowY = last.y;
        const endX = last.x + last.w + badgeGap;
        if (endX + badgeW(more) <= rowRight) {
          placed.push({ label: more, x: endX, y: lastRowY, w: badgeW(more) });
          break;
        }
        placed.pop();
        more = `+${content.skills.length - placed.length}`;
      }
    }

    placed.forEach(({ label, x, y, w }) => {
      const b = fitText(ctx, label, (sz) => `bold ${sz}px monospace`, 30, 30, w - 36);
      const bx = x;
      const by = y;
      const badgeWidth = w;

      drawRoundRect(ctx, bx, by, badgeWidth, badgeHeight, 10);
      ctx.fillStyle = "rgba(16, 185, 129, 0.22)";
      ctx.fill();
      ctx.strokeStyle = "#10b981";
      ctx.lineWidth = 2.5;
      ctx.stroke();

      ctx.fillStyle = "#6ee7b7";
      ctx.fillText(b, bx + 18, by + 40);
    });

    // 7. Key Metrics / Status Line
    ctx.fillStyle = "#e2e8f0";
    ctx.font = "bold 34px monospace";
    const expSegment = content.hasExperience ? ` // ${getYearsOfExperience()} EXP` : "";
    ctx.fillText(`STATUS: ACTIVE${expSegment} // COMPLIANCE VERIFIED`, contentX, 580);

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
}

function getBillboardTexture(content: BillboardContent): THREE.Texture {
  const key = JSON.stringify(content);
  if (CACHED_BILLBOARD_TEXTURE?.key === key) return CACHED_BILLBOARD_TEXTURE.texture;
  const texture = generateBillboardTexture(content);
  CACHED_BILLBOARD_TEXTURE?.texture.dispose();
  CACHED_BILLBOARD_TEXTURE = { key, texture };
  return texture;
}

// Interactive Billboard with Unlit Material (Immune to dusk/fog) & 2 Far-End Warm Fixtures
const BillboardStructure = forwardRef<THREE.Group, { dayFactor: number }>(
  function BillboardStructure({ dayFactor }, ref) {
    const isNight = dayFactor < 0.55;

    const { personal, skills, experiences } = useContent();
    const billboardContent = useMemo<BillboardContent>(
      () => ({
        name: personal.name,
        title: personal.title,
        // Same as the original board: the first 7 skills across categories
        skills: skills.flatMap((c) => c.skills).slice(0, 7),
        hasExperience: experiences.length > 0,
      }),
      [personal.name, personal.title, skills, experiences.length]
    );
    const billboardTexture = useMemo(() => getBillboardTexture(billboardContent), [billboardContent]);
    const billboardWashTexture = useMemo(() => getBillboardWashTexture(), []);
    const bulbGlowTexture = useMemo(() => getBulbGlowTexture(), []);

    // ONLY 2 fixtures: far left and far right ends of top edge
    const fixtureX = [-3.8, 3.8];

    return (
      <group ref={ref} position={BILLBOARD_POSITION}>
        {/* Child anchor node on board face top-centre (facing approaching player from spawn at +Z) */}
        <group name="interaction-anchor" position={[0, 8.7, 0.2]} />
        <RigidBody type="fixed" colliders={false} position={[0, 0, 0]}>
          {/* 2 Heavy Support Pillars centered at z = 0 inside frame box */}
          <CylinderCollider args={[4.35, 0.25]} position={[-3.8, 4.35, 0]} />
          <CylinderCollider args={[4.35, 0.25]} position={[3.8, 4.35, 0]} />

          <mesh position={[-3.8, 4.35, 0]}>
            <cylinderGeometry args={[0.22, 0.25, 8.7, 16]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </mesh>
          <mesh position={[3.8, 4.35, 0]}>
            <cylinderGeometry args={[0.22, 0.25, 8.7, 16]} />
            <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
          </mesh>

          {/* Main Board Frame (luminance floor >= 0.18 compliant) */}
          <mesh position={[0, 6.5, 0]}>
            <boxGeometry args={[8.4, 4.4, 0.38]} />
            <meshStandardMaterial color="#3b4759" roughness={0.6} metalness={0.4} />
          </mesh>

          {/* NORTH SCREEN FACE: Renders towards spawn approach (-Z, unobstructed view from spawn at Z = -50) */}
          <mesh position={[0, 6.5, -0.191]} rotation={[0, Math.PI, 0]}>
            <planeGeometry args={[8, 4]} />
            <meshBasicMaterial
              map={billboardTexture}
              toneMapped={false}
              fog={false}
            />
          </mesh>

          {/* SOUTH SCREEN FACE: Renders towards town approach (+Z) */}
          <mesh position={[0, 6.5, 0.191]} rotation={[0, 0, 0]}>
            <planeGeometry args={[8, 4]} />
            <meshBasicMaterial
              map={billboardTexture}
              toneMapped={false}
              fog={false}
            />
          </mesh>

          {/* NORTH SOFT WARM WASH: Top ~15% on North face */}
          <mesh position={[0, 8.20, -0.193]} rotation={[0, Math.PI, 0]}>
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

          {/* SOUTH SOFT WARM WASH: Top ~15% on South face */}
          <mesh position={[0, 8.20, 0.193]} rotation={[0, 0, 0]}>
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

          {/* REAL LAMP FIXTURES: Overhanging North Face towards spawn approach */}
          {fixtureX.map((fx, idx) => (
            <group key={`billboard-lamp-n-${idx}`} position={[fx, 8.7, 0]}>
              <mesh position={[0, 0.02, -0.06]}>
                <boxGeometry args={[0.18, 0.04, 0.22]} />
                <meshStandardMaterial color="#334155" metalness={0.85} roughness={0.3} />
              </mesh>
              {/* Short Metal Arm extending towards -Z */}
              <mesh position={[0, 0.06, -0.28]} rotation={[-Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.02, 0.02, 0.44, 12]} />
                <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.25} />
              </mesh>
              <mesh position={[0, 0.06, -0.50]}>
                <sphereGeometry args={[0.028, 12, 12]} />
                <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.25} />
              </mesh>
              <mesh position={[0, -0.02, -0.54]} rotation={[-0.45, 0, 0]}>
                <cylinderGeometry args={[0.018, 0.018, 0.16, 12]} />
                <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.25} />
              </mesh>

              {/* Hooded Lamp Housing pointing downward toward North face */}
              <group position={[0, -0.10, -0.58]} rotation={[0.25, 0, 0]}>
                <mesh position={[0, 0.04, 0]}>
                  <cylinderGeometry args={[0.035, 0.06, 0.06, 16]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.3} />
                </mesh>
                <mesh position={[0, -0.02, 0]}>
                  <cylinderGeometry args={[0.06, 0.13, 0.10, 16, 1, false]} />
                  <meshStandardMaterial color="#1e293b" metalness={0.85} roughness={0.3} />
                </mesh>
                <mesh position={[0, -0.04, 0]}>
                  <sphereGeometry args={[0.035, 16, 16]} />
                  <meshStandardMaterial
                    color="#ffb347"
                    emissive="#ffb347"
                    emissiveIntensity={isNight ? 2.5 : 0.4}
                  />
                </mesh>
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
      </group>
    );
  }
);

// Props (Benches, Planters, Barriers, Trees, Bins)
function JerseyBarrier({ position, rotationY = 0, dayFactor }: { position: [number, number, number]; rotationY?: number; dayFactor: number }) {

  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[1.1, 0.45, 0.3]} position={[0, 0.45, 0]} />
      {/* Photoscanned concrete road barrier (Poly Haven CC0), scaled to the 2 m slot */}
      <Suspense fallback={null}>
        <BarrierVisual dayFactor={dayFactor} scale={1.25} />
      </Suspense>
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

  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[0.7, 0.7, 0.7]} position={[0, 0.7, 0]} />
      {/* Cast concrete planter (CC0 PBR) with a clipped shrub */}
      <Suspense fallback={null}>
        <PlanterVisual dayFactor={dayFactor} />
      </Suspense>
    </RigidBody>
  );
}

function StreetTree({ position, dayFactor = 1 }: { position: [number, number, number]; dayFactor?: number }) {
  // Shape variant derived from position: deterministic, data-driven variety
  const variant = Math.abs(Math.round(position[0] * 7 + position[2] * 3)) % 3;
  return (
    <RigidBody type="fixed" colliders={false} position={position}>
      {/* CylinderCollider on trunk only */}
      <CylinderCollider args={[1.8, 0.22]} position={[0, 1.8, 0]} />
      {/* Tree pit (soil) */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.8, 1.8]} />
        <meshStandardMaterial color="#3b3530" roughness={0.95} />
      </mesh>
      {/* Bark trunk + leaf-card crown (CC0 bark & photographed leaves) */}
      <Suspense fallback={null}>
        <TreeVisual variant={variant} dayFactor={dayFactor} />
      </Suspense>
    </RigidBody>
  );
}

function UrbanBench({ position, rotationY = 0, dayFactor = 1 }: { position: [number, number, number]; rotationY?: number; dayFactor?: number }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[0.9, 0.42, 0.32]} position={[0, 0.42, 0]} />
      {/* Modern slatted timber/steel street bench (Poly Haven CC0) */}
      <Suspense fallback={null}>
        <BenchVisual dayFactor={dayFactor} />
      </Suspense>
    </RigidBody>
  );
}

function StreetBin({ position, rotationY = 0, dayFactor = 1 }: { position: [number, number, number]; rotationY?: number; dayFactor?: number }) {
  return (
    <RigidBody type="fixed" colliders={false} position={position} rotation={[0, rotationY, 0]}>
      <CuboidCollider args={[0.28, 0.48, 0.28]} position={[0, 0.48, 0]} />
      {/* Painted steel street bin (CC0 PBR) */}
      <Suspense fallback={null}>
        <BinVisual dayFactor={dayFactor} />
      </Suspense>
    </RigidBody>
  );
}

// Legacy flat skyline body: Suspense fallback while facade textures load
function LegacyDistantTowerBody({ def, dayFactor }: { def: typeof DISTANT_SKYLINE[0]; dayFactor: number }) {
  const col = useMemo(() => {
    const cN = new THREE.Color("#182232");
    const cD = new THREE.Color("#2d3748");
    return cN.lerp(cD, dayFactor).getStyle();
  }, [dayFactor]);
  return (
    <mesh position={[def.x, def.h / 2, def.z]}>
      <boxGeometry args={[def.w, def.h, def.d]} />
      <meshStandardMaterial color={col} roughness={0.7} metalness={0.2} />
    </mesh>
  );
}

// Rooftop antenna with aviation light (body is rendered by RealisticBuildings / legacy fallback)
function DistantTower({ def, dayFactor }: { def: typeof DISTANT_SKYLINE[0]; dayFactor: number }) {
  return (
    <group position={[def.x, def.h / 2, def.z]}>
      <mesh position={[0, def.h / 2 + 3, 0]}>
        <cylinderGeometry args={[0.1, 0.2, 6, 6]} />
        <meshBasicMaterial color={dayFactor < 0.5 ? "#f59e0b" : "#4a5568"} />
      </mesh>
    </group>
  );
}

// Avenue sidewalk slabs (raised 0.2 m; side faces read as curbs)
const SIDEWALK_SLABS: { pos: [number, number, number]; size: [number, number, number] }[] = [
  { pos: [-10.5, 0.1, -11.5], size: [7, 0.2, 69] },
  { pos: [10.5, 0.1, -11.5], size: [7, 0.2, 69] },
];
// Flat asphalt and paver areas: [x, y, z, width(x), length(z)]
// These tile WITHOUT overlapping. Overlapping coplanar surfaces z-fight (visible flicker once
// textured), so the north cross-street is split either side of the avenue, the avenue stops
// where the south pavers start, and the pavers stop where the south cross-street starts.
const ROAD_PLANES: [number, number, number, number, number][] = [
  [0, 0.02, -13.125, 14, 65.75], //   Main Avenue (Z -46 to +19.75)
  [-19.75, 0.02, -27, 25.5, 8], //    North Cross-Street, west of the avenue (X -32.5 to -7)
  [19.75, 0.02, -27, 25.5, 8], //     North Cross-Street, east of the avenue (X 7 to 32.5)
  [0, 0.02, 27, 65, 8], //            South Cross-Street (Z 23 to 31)
];
const SOUTH_PAVERS: [number, number, number, number, number] = [0, 0.03, 21.375, 14, 3.25]; // Z 19.75 to 23
const PLAZA_CENTER: [number, number, number] = [0, 0.025, -56];
const PLAZA_RADIUS = 13.5;

function LegacyGround({ asphalt, sidewalk }: { asphalt: THREE.Material; sidewalk: THREE.Material }) {
  return (
    <>
      {ROAD_PLANES.map(([x, y, z, w, l], i) => (
        <mesh key={`road-legacy-${i}`} position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]} material={asphalt} receiveShadow>
          <planeGeometry args={[w, l]} />
        </mesh>
      ))}
      <mesh position={[SOUTH_PAVERS[0], SOUTH_PAVERS[1], SOUTH_PAVERS[2]]} rotation={[-Math.PI / 2, 0, 0]} material={sidewalk} receiveShadow>
        <planeGeometry args={[SOUTH_PAVERS[3], SOUTH_PAVERS[4]]} />
      </mesh>
      {SIDEWALK_SLABS.map((sw, i) => (
        <mesh key={`sidewalk-legacy-${i}`} position={sw.pos} material={sidewalk} receiveShadow>
          <boxGeometry args={sw.size} />
        </mesh>
      ))}
      <mesh position={PLAZA_CENTER} rotation={[-Math.PI / 2, 0, 0]} material={sidewalk} receiveShadow>
        <circleGeometry args={[PLAZA_RADIUS, 48]} />
      </mesh>
    </>
  );
}

function RealisticGround({ dayFactor }: { dayFactor: number }) {
  const m = useGroundMaterials(dayFactor);
  const geo = useMemo(
    () => ({
      roads: ROAD_PLANES.map(([, , , w, l]) => metricUv(new THREE.PlaneGeometry(w, l), w, l)),
      south: metricUv(new THREE.PlaneGeometry(SOUTH_PAVERS[3], SOUTH_PAVERS[4]), SOUTH_PAVERS[3], SOUTH_PAVERS[4]),
      sidewalks: SIDEWALK_SLABS.map((sw) => metricBoxGeometry(sw.size[0], sw.size[1], sw.size[2])),
      plaza: metricUv(new THREE.CircleGeometry(PLAZA_RADIUS, 48), PLAZA_RADIUS * 2, PLAZA_RADIUS * 2),
    }),
    []
  );
  useEffect(
    () => () => {
      [...geo.roads, geo.south, ...geo.sidewalks, geo.plaza].forEach((g) => g.dispose());
    },
    [geo]
  );
  // Box face order: +x, -x, +y (top), -y, +z, -z -> curb concrete on the sides, paving on top
  const slabMaterials = useMemo(() => [m.curb, m.curb, m.paving, m.paving, m.curb, m.curb], [m]);
  // The plaza circle overlaps the avenue's north end along a curve that can't be cut cleanly;
  // a stronger (negative) depth bias makes it always draw over the asphalt, no z-fighting.
  const plazaMaterial = useMemo(() => {
    const pm = m.paving.clone();
    pm.name = "city_plaza_paving";
    pm.polygonOffsetFactor = -1;
    pm.polygonOffsetUnits = -4;
    return pm;
  }, [m]);
  useEffect(() => {
    plazaMaterial.color.copy(m.paving.color);
    plazaMaterial.envMapIntensity = m.paving.envMapIntensity;
  }, [plazaMaterial, m, dayFactor]);
  return (
    <>
      {ROAD_PLANES.map(([x, y, z], i) => (
        <mesh key={`road-${i}`} position={[x, y, z]} rotation={[-Math.PI / 2, 0, 0]} geometry={geo.roads[i]} material={m.asphalt} receiveShadow />
      ))}
      <mesh position={[SOUTH_PAVERS[0], SOUTH_PAVERS[1], SOUTH_PAVERS[2]]} rotation={[-Math.PI / 2, 0, 0]} geometry={geo.south} material={m.paving} receiveShadow />
      {SIDEWALK_SLABS.map((sw, i) => (
        <mesh key={`sidewalk-${i}`} position={sw.pos} geometry={geo.sidewalks[i]} material={slabMaterials} receiveShadow />
      ))}
      <mesh position={PLAZA_CENTER} rotation={[-Math.PI / 2, 0, 0]} geometry={geo.plaza} material={plazaMaterial} receiveShadow />
    </>
  );
}

export default function CityBlock({
  dayFactor = 1.0,
  playerPosRef,
  onPortalEnter,
  onPreloadDistrict,
  onNearbyInteraction,
  onTriggerInteraction,
  onToggleBillboard,
  portalState = "OFF",
  activePortalId = null,
  uBoot = 0,
  isArrivalLocked = false,
}: {
  isBillboardFocused?: boolean;
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onPortalEnter?: (districtId: string) => void;
  onPreloadDistrict?: (districtId: string) => void;
  onNearbyInteraction?: (target: InteractionTarget | null) => void;
  onTriggerInteraction?: (target: InteractionTarget | null) => void;
  onToggleBillboard?: (open: boolean) => void;
  portalState?: PortalState;
  activePortalId?: string | null;
  uBoot?: number;
  isArrivalLocked?: boolean;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const kioskRef = useRef<THREE.Group>(null);
  const billboardRef = useRef<THREE.Group>(null);
  const wayfindingRef = useRef<THREE.Group>(null);

  // Register City District interactables in central InteractionManager (WORLD_RULES.md Rule 8)
  useEffect(() => {
    districtStore.logMount("city", 3);
    const unsubs: Array<() => void> = [];

    // 1. City Travel Kiosk at [4.5, 0.2, -50.0]
    unsubs.push(
      interactionManager.register({
        id: "city-travel-kiosk",
        districtId: "city",
        kind: "kiosk",
        title: "District Transit Kiosk",
        verb: "Open travel map",
        anchor: [4.5, 0.3, -50.0],
        objectRef: kioskRef,
        radius: 4.8,
        onInteract: () => {
          onTriggerInteraction?.({
            id: "kiosk-city",
            name: "TRAVEL MAP",
            type: "kiosk",
            cameraPos: [2.0, 1.4, -50.0],
            lookAt: [4.5, 1.2, -50.0],
          });
        },
      })
    );

    // 2. Career Billboard at [0, 0, -9] (reading side facing player approaching from spawn at +Z)
    unsubs.push(
      interactionManager.register({
        id: "city-career-billboard",
        districtId: "city",
        kind: "billboard",
        title: "Career Billboard",
        verb: "Inspect career board",
        anchor: [0, 8.7, -8.8],
        objectRef: billboardRef,
        radius: 4.8,
        viewingZone: {
          type: "arc",
          faceNormal: [0, 1], // Facing South (+Z) towards spawn approach
          minDist: 4.0,
          maxDist: 18.0,
          halfAngle: (50 * Math.PI) / 180, // ~50 degrees
          underRadius: 4.8, // still active directly under it
        },
        priority: 5,
        floatingMarkerOffset: [0, 0.35, 0], // Floats just above the top-centre of the board face
        cameraPos: [0, 5.0, -15.0],
        lookAt: [0, 6.5, -9.0],
        onInteract: () => {
          if (onToggleBillboard) {
            onToggleBillboard(true);
          } else {
            onTriggerInteraction?.({
              id: "city-career-billboard",
              name: "CAREER BILLBOARD",
              type: "billboard",
              cameraPos: [0, 5.0, -15.0],
              lookAt: [0, 6.5, -9.0],
            });
          }
        },
      })
    );

    // 3. Fast Travel Directory Sign at left footpath getCityWayfindingPosition() [-8.8, 0.2, -24.0]
    unsubs.push(
      interactionManager.register({
        id: "fast-travel-directory",
        districtId: "city",
        kind: "sign",
        title: "District Directory",
        verb: "Read directory",
        anchor: [-7.2, 1.2, -24.0],
        objectRef: wayfindingRef,
        radius: 3.5,
        viewingZone: {
          type: "arc",
          faceNormal: [1, 0], // Facing East (+X) towards the roadway
          minDist: 1.5,
          maxDist: 7.0,
          halfAngle: (60 * Math.PI) / 180,
          underRadius: 3.5,
        },
        priority: 1,
        cameraPos: [-5.6, 3.2, -24.0],
        lookAt: [-8.8, 3.2, -24.0],
        onInteract: () => {
          onTriggerInteraction?.({
            id: "fast-travel-directory",
            name: "DISTRICT DIRECTORY",
            type: "directory",
            description: "DISTRICT DIRECTORY // ALL DISTRICTS ACCESSIBLE AT TRANSIT KIOSK",
            plateCenter: [-8.8, 3.2, -24.0],
            cameraPos: [-5.6, 3.2, -24.0],
            lookAt: [-8.8, 3.2, -24.0],
          } as unknown as InteractionTarget);
        },
      })
    );

    return () => {
      districtStore.logUnmount("city");
      unsubs.forEach((u) => u());
      interactionManager.unregisterDistrict("city");
    };
  }, [onTriggerInteraction, onToggleBillboard]);
  const buildingAssets = useSharedBuildingAssets(dayFactor);

  // Shared textures for street lamps (Cached singletons to prevent memory leaks)
  const lampGlowTexture = useMemo(() => getLampGlowTexture(), []);
  const warmWhiteGroundPoolTexture = useMemo(() => getWarmWhiteGroundPoolTexture(), []);

  // Shared road, sidewalk and ground materials (authentic asphalt, concrete pavers, 0 pure black)
  const groundMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#222935",
        roughness: 0.95,
        metalness: 0.05,
      }),
    []
  );
  const asphaltMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#232a36",
        roughness: 0.88,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    []
  );
  const sidewalkMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#3e4856",
        roughness: 0.85,
        metalness: 0.04,
        polygonOffset: true,
        polygonOffsetFactor: 1,
        polygonOffsetUnits: 1,
      }),
    []
  );
  const crosswalkMaterial = useMemo(
    () => new THREE.MeshStandardMaterial({ color: "#8892b0", roughness: 0.88 }),
    []
  );

  // Run material luminance audit on mount to guarantee no surface is pure black (L >= 0.08)
  useEffect(() => {
    if (rootRef.current) {
      const res = auditAndEnforceMinLuminance(rootRef.current, 0.08, true);
      if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
        (window as unknown as { __materialAuditResult: unknown }).__materialAuditResult = res;
        (window as unknown as { __auditMaterialLuminance: () => unknown }).__auditMaterialLuminance = () => {
          return auditAndEnforceMinLuminance(rootRef.current!, 0.08, false);
        };
      }
      if (res.violations.length > 0) {
        console.warn(`[MaterialAuditor] Adjusted ${res.violations.length} materials below 0.08 luminance:`, res.violations);
      } else {
        console.log(`[MaterialAuditor] All ${res.totalMaterials} materials verified >= 0.08 luminance. Min found: ${res.minLuminanceFound}`);
      }
      // Run automatic portal vs building overlap check (guarantee >= 0.5m clearance)
      const overlapRes = checkPortalBuildingOverlaps(BUILDINGS, 0.5);
      if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
        (window as unknown as { __portalOverlapAuditResult: unknown }).__portalOverlapAuditResult = overlapRes;
        (window as unknown as { __checkPortalOverlaps: () => unknown }).__checkPortalOverlaps = () => {
          return checkPortalBuildingOverlaps(BUILDINGS, 0.5);
        };
      }
      if (!overlapRes.passed) {
        console.error(`[PortalOverlapChecker] Overlaps detected with portals (<0.5m clearance):`, overlapRes.overlaps);
      } else {
        console.log(`[PortalOverlapChecker] All portals verified >= 0.5m clearance. Min clearance: ${overlapRes.minClearanceFound.toFixed(3)}m`);
      }
    }
  }, []);

  // Interpolate asphalt and sidewalk brightness smoothly with dayFactor
  useEffect(() => {
    asphaltMaterial.color.lerpColors(new THREE.Color("#374558"), new THREE.Color("#4b5a6d"), dayFactor);
    sidewalkMaterial.color.lerpColors(new THREE.Color("#54657a"), new THREE.Color("#8092a8"), dayFactor);
    groundMaterial.color.lerpColors(new THREE.Color("#2f3d50"), new THREE.Color("#425268"), dayFactor);
  }, [dayFactor, asphaltMaterial, sidewalkMaterial, groundMaterial]);

  // Read-Sign proximity check in useFrame (within 3m and roughly in front)
  const lastSignCheck = useRef(0);
  useFrame((state) => {
    if (!onNearbyInteraction || !playerPosRef?.current) return;
    const now = state.clock.getElapsedTime();
    if (now - lastSignCheck.current < 0.15) return;
    lastSignCheck.current = now;

    const p = playerPosRef.current;
    const signTargets = getCitySignTargets(p);

    let foundTarget: InteractionTarget | null = null;
    let closestDist = 999;

    for (const sign of signTargets) {
      if (checkSignProximity(p, sign, 3.0, 0.15)) {
        const d = Math.hypot(p.x - sign.plateCenter[0], p.z - sign.plateCenter[2]);
        if (d < closestDist) {
          closestDist = d;
          foundTarget = toInteractionTarget(sign);
        }
      }
    }

    onNearbyInteraction(foundTarget);
  });

  return (
    <group ref={rootRef}>
      {/* =========================================================================
          GIANT DARK BASE GROUND PLANE (Extending past fog far, 0 white voids)
         ========================================================================= */}
      <mesh position={[0, -0.6, -20]} rotation={[-Math.PI / 2, 0, 0]} material={groundMaterial}>
        <planeGeometry args={[800, 800]} />
      </mesh>

      {/* =========================================================================
          CONTINUOUS WALKABLE COLLIDER SLAB UNDER AVENUE & PORTAL PLAZA
         ========================================================================= */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, -0.5, -20]}>
          <boxGeometry args={[110, 1, 140]} />
          <meshBasicMaterial visible={false} />
        </mesh>
      </RigidBody>

      {/* Roads, sidewalks, curbs and plaza paving: realistic CC0 PBR surfaces.
          The legacy flat look renders as the fallback while textures stream in. */}
      <Suspense
        fallback={
          <LegacyGround asphalt={asphaltMaterial} sidewalk={sidewalkMaterial} />
        }
      >
        <RealisticGround dayFactor={dayFactor} />
      </Suspense>

      {/* Dashed Yellow Line up to Portal Plaza */}
      {Array.from({ length: 16 }).map((_, i) => (
        <mesh key={`yellow-line-${i}`} position={[0, 0.03, -42 + i * 4]} rotation={[-Math.PI / 2, 0, 0]}>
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

      {/* Avenue Sidewalk colliders (visuals live in RealisticGround / LegacyGround) */}
      {SIDEWALK_SLABS.map((sw, i) => (
        <RigidBody key={`sidewalk-collider-${i}`} type="fixed" colliders={false} position={sw.pos}>
          <CuboidCollider args={[sw.size[0] / 2, sw.size[1] / 2, sw.size[2] / 2]} />
        </RigidBody>
      ))}

      {/* =========================================================================
          PORTAL PLAZA (Circular plaza at Z = -56, radius 13.5m)
         ========================================================================= */}
      {/* Circular Paver Floor: rendered by RealisticGround / LegacyGround */}

      {/* Glowing Plaza Center Neon Ring */}
      <mesh position={[0, 0.028, -56]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[4.8, 5.2, 48]} />
        <meshBasicMaterial color="#00f0ff" toneMapped={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>
      <mesh position={[0, 0.028, -56]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[8.8, 9.2, 48]} />
        <meshBasicMaterial color="#f000ff" toneMapped={false} polygonOffset polygonOffsetFactor={-1} polygonOffsetUnits={-1} />
      </mesh>

      {/* SINGLE DISTRICT PORTAL (Elevates out of flush ground hatch when target selected at kiosk) */}
      <SingleDistrictPortal
        districtId="city"
        position={DISTRICT_REGISTRY.city.portalPos}
        rotationY={DISTRICT_REGISTRY.city.portalFacing}
        portalState={portalState}
        targetDistrictId={activePortalId}
        uBoot={uBoot}
        dayFactor={dayFactor}
        playerPosRef={playerPosRef}
        onPortalEnter={onPortalEnter}
        onPreload={onPreloadDistrict}
        isArrivalLocked={isArrivalLocked}
      />

      {/* Vertical Cylindrical Light Beam Arrival Effect (Exact single arrivalPoint [0, 0, -50]) */}
      <ArrivalLightBeam
        position={[
          WORLD_DISTRICTS.city.arrivalPoint[0],
          0,
          WORLD_DISTRICTS.city.arrivalPoint[2],
        ]}
        themeColor="#22d3ee"
      />

      {/* Portal Plaza Street Lamps */}
      <StreetLamp position={[-7.5, 0.2, -50]} rotationY={Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[7.5, 0.2, -50]} rotationY={-Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />

      {/* Single Spawn Wayfinding Sign on left footpath facing oncoming roadway */}
      <SpawnWayfindingSign ref={wayfindingRef} position={getCityWayfindingPosition()} rotationY={Math.PI / 2} distanceText="32 M" />

      {/* Travel Map Kiosk in Portal Plaza (Spawn kiosk removed per requirements) */}
      <TravelKiosk ref={kioskRef} position={[4.5, 0.2, -50.0]} rotationY={-Math.PI / 2} currentDistrictName="Central Block" />

      {/* Buildings using shared muted architectural materials */}
      {BUILDINGS.map((b, idx) => (
        <BuildingCollider key={`building-collider-${idx}`} def={b} />
      ))}
      {/* Skyline towers are solid too: some reach the cross-street ends */}
      {DISTANT_SKYLINE.map((t, idx) => (
        <RigidBody key={`skyline-collider-${idx}`} type="fixed" colliders={false} position={[t.x, t.h / 2, t.z]}>
          <CuboidCollider args={[t.w / 2, t.h / 2, t.d / 2]} />
        </RigidBody>
      ))}
      {BUILDINGS.map((b, idx) => (
        <BuildingBaseStrip key={`building-base-${idx}`} def={b} assets={buildingAssets} />
      ))}
      <Suspense
        fallback={
          <>
            {BUILDINGS.map((b, idx) => (
              <LegacyBuildingVisual key={`building-legacy-${idx}`} def={b} assets={buildingAssets} />
            ))}
            {DISTANT_SKYLINE.map((d, idx) => (
              <LegacyDistantTowerBody key={`skyline-legacy-${idx}`} def={d} dayFactor={dayFactor} />
            ))}
          </>
        }
      >
        <RealisticBuildings dayFactor={dayFactor} />
      </Suspense>

      {/* Distant Skyline Backdrop */}
      {DISTANT_SKYLINE.map((d, idx) => (
        <DistantTower key={`skyline-${idx}`} def={d} dayFactor={dayFactor} />
      ))}

      {/* 8 Avenue Street Lamps */}
      <StreetLamp position={[-7.5, 0.2, -18]} rotationY={Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[-7.5, 0.2, -5]} rotationY={Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[-7.5, 0.2, 8]} rotationY={Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[-7.5, 0.2, 18]} rotationY={Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[7.5, 0.2, -18]} rotationY={-Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[7.5, 0.2, -5]} rotationY={-Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[7.5, 0.2, 8]} rotationY={-Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />
      <StreetLamp position={[7.5, 0.2, 18]} rotationY={-Math.PI / 2} dayFactor={dayFactor} glowTexture={lampGlowTexture} groundTexture={warmWhiteGroundPoolTexture} />

      {/* Interactive Billboard Structure (Unlit face, 2 far-end fixtures, short warm beams) */}
      <BillboardStructure ref={billboardRef} dayFactor={dayFactor} />

      {/* Solid Props */}
      <UrbanPlanter position={[-8.2, 0.2, -22.0]} dayFactor={dayFactor} />
      <UrbanPlanter position={[8.2, 0.2, -22.0]} dayFactor={dayFactor} />
      <StreetTree position={[-8.5, 0.2, -20.5]} dayFactor={dayFactor} />
      <StreetTree position={[9.0, 0.2, -20.5]} dayFactor={dayFactor} />
      <UrbanBench position={[-9.2, 0.2, -15]} rotationY={Math.PI / 2} dayFactor={dayFactor} />
      <StreetBin position={[-8.2, 0.2, -13.5]} dayFactor={dayFactor} />

      {/* South End Barriers & Props */}
      <JerseyBarrier position={[-2.5, 0, 22.4]} rotationY={Math.PI} dayFactor={dayFactor} />
      <ConstructionFence position={[0, 0, 22.4]} rotationY={Math.PI} dayFactor={dayFactor} />
      <JerseyBarrier position={[2.5, 0, 22.4]} rotationY={Math.PI} dayFactor={dayFactor} />
      <ParkedVehicle position={[-5.2, 0, 22.3]} rotationY={Math.PI + 0.15} color="#3b82f6" isVan={false} dayFactor={dayFactor} />
      <UrbanPlanter position={[5.5, 0, 22.2]} dayFactor={dayFactor} />
      <UrbanPlanter position={[-8.2, 0.2, 22.0]} dayFactor={dayFactor} />
      <StreetTree position={[-9.0, 0.2, 20.5]} dayFactor={dayFactor} />
      <StreetTree position={[8.5, 0.2, 20.5]} dayFactor={dayFactor} />
      <UrbanBench position={[9.2, 0.2, 15]} rotationY={-Math.PI / 2} dayFactor={dayFactor} />
      <StreetBin position={[8.2, 0.2, 13.5]} dayFactor={dayFactor} />

      {/* Mid-Avenue Sidewalk Props */}
      <StreetTree position={[-9.5, 0.2, 2]} dayFactor={dayFactor} />
      <StreetTree position={[9.5, 0.2, -10]} dayFactor={dayFactor} />
      <UrbanBench position={[-9.5, 0.2, -3]} rotationY={Math.PI / 2} dayFactor={dayFactor} />
      <UrbanBench position={[9.5, 0.2, 3]} rotationY={-Math.PI / 2} dayFactor={dayFactor} />
      <UrbanPlanter position={[-9.5, 0.2, 7]} dayFactor={dayFactor} />
      <UrbanPlanter position={[9.5, 0.2, -6]} dayFactor={dayFactor} />
      <StreetBin position={[-9.2, 0.2, -1.8]} dayFactor={dayFactor} />
      <StreetBin position={[9.2, 0.2, 4.2]} dayFactor={dayFactor} />

      {/* Invisible Perimeter Safety Walls */}
      <RigidBody type="fixed" colliders="cuboid" position={[-14, 8, -12]}><mesh><boxGeometry args={[0.6, 16, 70]} /><meshBasicMaterial visible={false} /></mesh></RigidBody>
      <RigidBody type="fixed" colliders="cuboid" position={[14, 8, -12]}><mesh><boxGeometry args={[0.6, 16, 70]} /><meshBasicMaterial visible={false} /></mesh></RigidBody>
      <RigidBody type="fixed" colliders="cuboid" position={[0, 8, 23]}><mesh><boxGeometry args={[32, 16, 0.6]} /><meshBasicMaterial visible={false} /></mesh></RigidBody>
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
      <mesh position={[0, 0.42, 0]} receiveShadow><boxGeometry args={[2.0, 0.45, isVan ? 4.6 : 4.2]} /><meshStandardMaterial color={color} metalness={0.5} roughness={0.3} /></mesh>
      <mesh position={[0, isVan ? 1.25 : 1.05, isVan ? -0.2 : -0.3]}><boxGeometry args={[1.8, isVan ? 1.2 : 0.8, isVan ? 3.6 : 2.4]} /><meshStandardMaterial color={isVan ? color : "#0f172a"} metalness={0.6} roughness={0.25} /></mesh>
      <mesh position={[0, isVan ? 1.25 : 1.08, isVan ? 1.62 : 0.8]} rotation={[0.3, 0, 0]}><planeGeometry args={[1.6, 0.7]} /><meshStandardMaterial color="#1e293b" roughness={0.1} metalness={0.9} /></mesh>
      {([-0.95, 0.95] as const).map((wx) => ([-1.3, 1.3] as const).map((wz) => (
        <mesh key={`wheel-${wx}-${wz}`} position={[wx, 0.32, wz]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.32, 0.32, 0.28, 16]} /><meshStandardMaterial color="#18181b" roughness={0.8} /></mesh>
      )))}
      <mesh position={[-0.7, 0.5, isVan ? 2.32 : 2.12]}><boxGeometry args={[0.3, 0.15, 0.05]} /><meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={lightGlow} /></mesh>
      <mesh position={[0.7, 0.5, isVan ? 2.32 : 2.12]}><boxGeometry args={[0.3, 0.15, 0.05]} /><meshStandardMaterial color="#fef08a" emissive="#fef08a" emissiveIntensity={lightGlow} /></mesh>
      <mesh position={[-0.7, 0.5, isVan ? -2.32 : -2.12]}><boxGeometry args={[0.3, 0.15, 0.05]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={lightGlow * 0.8} /></mesh>
      <mesh position={[0.7, 0.5, isVan ? -2.32 : -2.12]}><boxGeometry args={[0.3, 0.15, 0.05]} /><meshStandardMaterial color="#ef4444" emissive="#ef4444" emissiveIntensity={lightGlow * 0.8} /></mesh>
    </RigidBody>
  );
}
