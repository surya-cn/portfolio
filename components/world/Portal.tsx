"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";
import { PortalState } from "./portalState";

export interface PortalProps {
  id: string; // "arcade" | "valley" | "skills" | "contact" | "city"
  name: string;
  subtitle?: string;
  isActive: boolean; // active-capable vs dormant
  position: [number, number, number];
  rotationY?: number;
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onPortalEnter?: (districtId: string) => void;
  onPreload?: (districtId: string) => void;
  themeColor?: string;
  includeAlcove?: boolean;
  state?: PortalState;
  uBoot?: number; // 0.0 (OFF) to 1.0 (ONLINE)
  facadeMaterial?: THREE.Material;
}

// =========================================================================
// CUSTOM SWIRL & BOOT SHADER MATERIAL (Single uBoot Uniform 0 to 1)
// =========================================================================
const PORTAL_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTAL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uBoot; // 0.0 (OFF) to 1.0 (ONLINE)
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uCenterColor;
  uniform float uDayFactor;
  varying vec2 vUv;

  void main() {
    // Sized to exactly 3.0m x 4.2m opening.
    // Normalized coordinates centered at origin: [-1, 1]
    vec2 p = (vUv - 0.5) * 2.0;

    // Aspect ratio adjustment for circular vortex opening
    // opening width = 3.0, height = 4.2 -> aspect = 3.0 / 4.2 = 0.714285
    vec2 pos = vec2(p.x * 0.714285, p.y);
    float r = length(pos);
    float angle = atan(pos.y, pos.x);

    // 1. BASE DARK GLASS & FAINT SPECULAR SHEEN (Zero cream/beige disc; reads dark day & night)
    vec3 deepGlass = vec3(0.012, 0.018, 0.030); // Deep dark obsidian slate
    float sheenGrad = smoothstep(-0.8, 0.8, p.x * 0.6 + p.y * 0.4);
    float sheenSpec = pow(sheenGrad, 3.0) * 0.04;
    vec3 baseGlass = deepGlass + vec3(0.05, 0.08, 0.12) * sheenSpec;

    // Subtle amber standby wash strictly near top lintel where the amber bead is mounted
    float topAmberGlow = smoothstep(0.88, 1.0, vUv.y) * max(0.0, 1.0 - abs(p.x)) * (1.0 - uBoot) * (sin(uTime * 1.8) * 0.03 + 0.06);
    baseGlass += vec3(0.984, 0.749, 0.141) * topAmberGlow;

    // 2. SCAN LINE SWEEP (Sweeps top to bottom as uBoot goes 0.05 -> 0.60)
    float scanPos = 1.0 - smoothstep(0.05, 0.60, uBoot);
    float scanDist = abs(vUv.y - scanPos);
    float scanLine = smoothstep(0.055, 0.0, scanDist) * smoothstep(0.02, 0.15, uBoot) * (1.0 - smoothstep(0.60, 0.75, uBoot));
    vec3 scanCol = mix(vec3(0.984, 0.749, 0.141), uColorA, smoothstep(0.15, 0.45, uBoot)) * scanLine * 3.8;

    // 3. IRIS EXPANSION (Expands from center r=0 to r=0.72 as uBoot goes 0.15 -> 0.85)
    float maxIris = 0.72;
    float irisProgress = smoothstep(0.15, 0.85, uBoot);
    float currentIrisRadius = irisProgress * maxIris;
    float irisMask = 1.0 - smoothstep(max(0.0, currentIrisRadius - 0.04), currentIrisRadius + 0.01, r);
    if (irisProgress <= 0.001) irisMask = 0.0;

    // 4. DYNAMIC SWIRLING VORTEX SPIRAL (Inside the iris opening)
    float swirl = angle + r * 6.0 - uTime * 2.4;
    float spiralArms = sin(swirl * 3.0) * 0.5 + 0.5;
    float concentricRings = sin(r * 26.0 - uTime * 3.6) * 0.5 + 0.5;

    // Dual-tone color blend
    vec3 swirlCol = mix(uColorA, uColorB, spiralArms);
    swirlCol += concentricRings * 0.28 * uColorA;

    // Energetic core singularity
    float coreGlow = 1.0 - smoothstep(0.0, 0.24, r);
    swirlCol = mix(swirlCol, uCenterColor, coreGlow * 0.95);

    // Event-horizon rim highlight
    float rimGlow = smoothstep(0.55, 0.69, r);
    swirlCol += rimGlow * uColorB * 0.8;

    // Night/day emissive balance
    float dayBal = mix(1.85, 1.35, uDayFactor);
    swirlCol *= dayBal;

    // 5. SHORT BRIGHT FLASH (Near completion of boot, uBoot in [0.82, 0.96])
    float flash = smoothstep(0.82, 0.89, uBoot) * (1.0 - smoothstep(0.89, 0.98, uBoot));
    vec3 flashCol = vec3(1.0, 1.0, 1.0) * flash * 2.8;

    // Final color blend: base glass -> swirl through expanding iris + scanline + flash
    vec3 finalCol = mix(baseGlass, swirlCol, irisMask) + scanCol + flashCol;
    float finalAlpha = mix(0.98, 0.96, irisMask);

    gl_FragColor = vec4(finalCol, finalAlpha);
  }
`;

function createPortalShaderMaterial(colorA: string, colorB: string) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uBoot: { value: 0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uCenterColor: { value: new THREE.Color("#ffffff") },
      uDayFactor: { value: 1.0 },
    },
    vertexShader: PORTAL_VERTEX_SHADER,
    fragmentShader: PORTAL_FRAGMENT_SHADER,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    side: THREE.DoubleSide,
  });
}

// =========================================================================
// TEXTURE CACHING (Guarantees zero memory leaks & high performance)
// =========================================================================
const CACHED_NAMEPLATE_TEX = new Map<string, THREE.Texture>();
const CACHED_SHUTTER_TEX = new Map<string, THREE.Texture>();
const CACHED_STANDBY_TEX = new Map<string, THREE.Texture>();

function createPortalNameplateTexture(
  name: string,
  state: PortalState,
  isActive: boolean,
  themeColor: string
) {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  // Dark slate stone background (albedo luminance >= 0.08)
  ctx.fillStyle = "#111827";
  ctx.fillRect(0, 0, 512, 128);

  const isOnline = isActive && state === "ONLINE";
  const isBooting = isActive && state === "BOOTING";
  const isShutting = isActive && state === "SHUTTING_DOWN";

  // Border with district theme or amber warning
  ctx.strokeStyle = isOnline ? themeColor : isBooting || isShutting ? "#fbbf24" : isActive ? "#334155" : "#475569";
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

  // Name Title
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 36px monospace, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name.toUpperCase(), 256, 46);

  // Subtitle / Status
  let subText = "[COMING SOON // SECTOR DORMANT]";
  if (isActive) {
    if (isOnline) subText = "⚡ PORTAL ONLINE // STEP THROUGH TO WARP";
    else if (isBooting) subText = "⚡ INITIALIZING TRANSIT MATRIX...";
    else if (isShutting) subText = "⚡ POWERING DOWN...";
    else subText = "[ STANDBY // OFFLINE ]";
  }

  ctx.fillStyle = isOnline ? themeColor : isBooting || isShutting ? "#fbbf24" : "#94a3b8";
  ctx.font = "bold 18px monospace";
  ctx.fillText(subText, 256, 88);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

function getPortalNameplateTexture(
  name: string,
  state: PortalState,
  isActive: boolean,
  themeColor: string
): THREE.Texture {
  const key = `${name}_${state}_${isActive}_${themeColor}`;
  if (!CACHED_NAMEPLATE_TEX.has(key)) {
    CACHED_NAMEPLATE_TEX.set(key, createPortalNameplateTexture(name, state, isActive, themeColor));
  }
  return CACHED_NAMEPLATE_TEX.get(key)!;
}

// Procedural texture for the amber STANDBY plate mounted on the arch
function createStandbyPlateTexture() {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#0b1220";
  ctx.fillRect(0, 0, 256, 64);

  ctx.strokeStyle = "#d97706";
  ctx.lineWidth = 3;
  ctx.strokeRect(3, 3, 250, 58);

  ctx.fillStyle = "#fbbf24";
  ctx.font = "900 24px monospace";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("● STANDBY", 128, 32);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

function getStandbyPlateTexture(): THREE.Texture {
  if (!CACHED_STANDBY_TEX.has("standby")) {
    CACHED_STANDBY_TEX.set("standby", createStandbyPlateTexture());
  }
  return CACHED_STANDBY_TEX.get("standby")!;
}

// Procedural texture for dormant sealed door with hazard stripes & "COMING SOON"
function createDormantShutterTexture(name: string) {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 716;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#222c3d";
  ctx.fillRect(0, 0, 512, 716);

  for (let y = 0; y < 716; y += 32) {
    ctx.fillStyle = "#1c2533";
    ctx.fillRect(0, y, 512, 14);
    ctx.fillStyle = "#2d3a4f";
    ctx.fillRect(0, y + 14, 512, 18);
    ctx.strokeStyle = "#131b26";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, y, 512, 32);
  }

  ctx.fillStyle = "#18212e";
  ctx.fillRect(16, 0, 24, 716);
  ctx.fillRect(472, 0, 24, 716);
  ctx.fillRect(244, 0, 24, 716);

  ctx.fillStyle = "#475569";
  for (let y = 16; y < 716; y += 48) {
    ctx.beginPath(); ctx.arc(28, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(256, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(484, y, 4, 0, Math.PI * 2); ctx.fill();
  }

  const px = 40;
  const py = 260;
  const pw = 432;
  const ph = 196;

  ctx.fillStyle = "#141d29";
  ctx.fillRect(px, py, pw, ph);

  const drawHazardStripes = (hx: number, hy: number, hw: number, hh: number) => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(hx, hy, hw, hh);
    ctx.clip();
    ctx.fillStyle = "#d97706";
    ctx.fillRect(hx, hy, hw, hh);
    ctx.fillStyle = "#1e293b";
    for (let x = hx - hh; x < hx + hw + hh; x += 24) {
      ctx.beginPath();
      ctx.moveTo(x, hy);
      ctx.lineTo(x + 14, hy);
      ctx.lineTo(x + 14 + hh, hy + hh);
      ctx.lineTo(x + hh, hy + hh);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  };

  drawHazardStripes(px, py, pw, 24);
  drawHazardStripes(px, py + ph - 24, pw, 24);

  ctx.fillStyle = "#f8fafc";
  ctx.font = "900 28px monospace, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("SECTOR DORMANT", 256, py + 66);

  ctx.fillStyle = "#f59e0b";
  ctx.font = "bold 20px monospace";
  ctx.fillText("[ ACCESS RESTRICTED ]", 256, py + 104);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "bold 18px monospace";
  ctx.fillText(`${name.toUpperCase()} // COMING SOON`, 256, py + 142);

  ctx.strokeStyle = "#f59e0b";
  ctx.lineWidth = 4;
  ctx.strokeRect(px, py, pw, ph);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

function getDormantShutterTexture(name: string): THREE.Texture {
  if (!CACHED_SHUTTER_TEX.has(name)) {
    CACHED_SHUTTER_TEX.set(name, createDormantShutterTexture(name));
  }
  return CACHED_SHUTTER_TEX.get(name)!;
}

// Shared architectural materials
let CACHED_PORTAL_MATERIALS: {
  frameMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  alcoveWallMat: THREE.MeshStandardMaterial;
  alcoveRoofMat: THREE.MeshStandardMaterial;
} | null = null;

function getPortalMaterials() {
  if (!CACHED_PORTAL_MATERIALS) {
    CACHED_PORTAL_MATERIALS = {
      frameMat: new THREE.MeshStandardMaterial({
        color: "#2e3c4f",
        metalness: 0.85,
        roughness: 0.25,
      }),
      trimMat: new THREE.MeshStandardMaterial({
        color: "#334155",
        metalness: 0.75,
        roughness: 0.35,
      }),
      alcoveWallMat: new THREE.MeshStandardMaterial({
        color: "#2e3c4f",
        roughness: 0.85,
        metalness: 0.2,
      }),
      alcoveRoofMat: new THREE.MeshStandardMaterial({
        color: "#2e3c4f",
        roughness: 0.9,
        metalness: 0.15,
      }),
    };
    (CACHED_PORTAL_MATERIALS.frameMat as unknown as { isFacadeMaterial?: boolean }).isFacadeMaterial = true;
    (CACHED_PORTAL_MATERIALS.trimMat as unknown as { isFacadeMaterial?: boolean }).isFacadeMaterial = true;
    (CACHED_PORTAL_MATERIALS.alcoveWallMat as unknown as { isFacadeMaterial?: boolean }).isFacadeMaterial = true;
    (CACHED_PORTAL_MATERIALS.alcoveRoofMat as unknown as { isFacadeMaterial?: boolean }).isFacadeMaterial = true;
  }
  return CACHED_PORTAL_MATERIALS;
}

// =========================================================================
// REUSABLE PORTAL COMPONENT WITH STATE MACHINE & ANIMATION
// =========================================================================
export default function Portal({
  id,
  name,
  isActive,
  position,
  rotationY = 0,
  dayFactor = 1.0,
  playerPosRef,
  onPortalEnter,
  onPreload,
  themeColor = "#00f0ff",
  includeAlcove = true,
  state: portalState = "OFF",
  uBoot = 0,
}: PortalProps) {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const floorRingRef = useRef<THREE.Mesh>(null);
  const swirlMaterialRef = useRef<THREE.ShaderMaterial | null>(null);

  // Trim light strip mesh refs for the chase animation
  const leftTrimRef = useRef<THREE.MeshBasicMaterial>(null);
  const topTrimRef = useRef<THREE.MeshBasicMaterial>(null);
  const rightTrimRef = useRef<THREE.MeshBasicMaterial>(null);
  const standbyLightRef = useRef<THREE.MeshBasicMaterial>(null);

  const hasPreloaded = useRef(false);
  const hasTriggeredEnter = useRef(false);

  const { frameMat, trimMat, alcoveWallMat, alcoveRoofMat } = useMemo(() => getPortalMaterials(), []);

  // Portal Opening ShaderMaterial
  const swirlMat = useMemo(() => {
    if (!isActive) return null;
    const mat = createPortalShaderMaterial(themeColor, "#f000ff");
    swirlMaterialRef.current = mat;
    return mat;
  }, [isActive, themeColor]);

  // Textures
  const nameplateTex = useMemo(
    () => getPortalNameplateTexture(name, portalState, isActive, themeColor),
    [name, portalState, isActive, themeColor]
  );
  const shutterTex = useMemo(() => (!isActive ? getDormantShutterTexture(name) : null), [isActive, name]);
  const standbyTex = useMemo(() => getStandbyPlateTexture(), []);

  // Update swirl time uniform, chase animation, and triggers in useFrame
  useFrame((state, delta) => {
    const elapsed = state.clock.getElapsedTime();

    if (isActive) {
      if (swirlMaterialRef.current) {
        swirlMaterialRef.current.uniforms.uTime.value = elapsed;
        swirlMaterialRef.current.uniforms.uBoot.value = uBoot;
        swirlMaterialRef.current.uniforms.uDayFactor.value = dayFactor;
      }

      // Neon torus rings rotate and expand with iris
      if (outerRingRef.current) {
        outerRingRef.current.rotation.z += delta * 0.7;
        const ringScale = Math.max(0.001, uBoot);
        outerRingRef.current.scale.set(ringScale, ringScale, ringScale);
        outerRingRef.current.visible = uBoot > 0.15;
      }
      if (innerRingRef.current) {
        innerRingRef.current.rotation.z -= delta * 1.1;
        const ringScale = Math.max(0.001, uBoot);
        innerRingRef.current.scale.set(ringScale, ringScale, ringScale);
        innerRingRef.current.visible = uBoot > 0.15;
      }

      // 1. FRAME TRIM LIGHT CHASE ANIMATION:
      // Left pillar chase: uBoot in [0.05, 0.35]
      // Top arch chase:    uBoot in [0.35, 0.65]
      // Right pillar chase:uBoot in [0.65, 0.95]
      const themeCol = new THREE.Color(themeColor);
      const dimCol = new THREE.Color("#2e3c4f");

      if (leftTrimRef.current) {
        const pLeft = THREE.MathUtils.clamp((uBoot - 0.05) / 0.30, 0, 1);
        leftTrimRef.current.color.copy(dimCol).lerp(themeCol, pLeft);
      }
      if (topTrimRef.current) {
        const pTop = THREE.MathUtils.clamp((uBoot - 0.35) / 0.30, 0, 1);
        topTrimRef.current.color.copy(dimCol).lerp(themeCol, pTop);
      }
      if (rightTrimRef.current) {
        const pRight = THREE.MathUtils.clamp((uBoot - 0.65) / 0.30, 0, 1);
        rightTrimRef.current.color.copy(dimCol).lerp(themeCol, pRight);
      }

      // Standby beacon on arch lintel (amber pulse when OFF / fading as booting)
      if (standbyLightRef.current) {
        const pulse = Math.sin(elapsed * 1.8) * 0.3 + 0.7;
        const amberCol = new THREE.Color("#fbbf24").multiplyScalar(pulse * (1.0 - uBoot));
        standbyLightRef.current.color.copy(amberCol);
      }

      // 2. FLOOR RING PULSE (Floor energy wave near completion uBoot in [0.80, 1.0])
      if (floorRingRef.current) {
        if (uBoot >= 0.80) {
          const pRing = (uBoot - 0.80) / 0.20;
          floorRingRef.current.visible = true;
          const rScale = 0.8 + pRing * 1.8;
          floorRingRef.current.scale.set(rScale, rScale, 1);
          const fMat = floorRingRef.current.material as THREE.MeshBasicMaterial;
          if (fMat) {
            fMat.opacity = Math.sin(pRing * Math.PI) * 0.9;
          }
        } else {
          floorRingRef.current.visible = false;
        }
      }
    }

    if (!playerPosRef?.current) return;
    const p = playerPosRef.current;
    const dist = Math.hypot(p.x - position[0], p.z - position[2]);

    // Preload destination when within 25 meters (if portal is online or booting)
    if (isActive && dist < 25 && !hasPreloaded.current && portalState !== "OFF") {
      hasPreloaded.current = true;
      if (onPreload) onPreload(id);
    }

    // Walking into portal trigger: ONLY ACTIVE WHEN PORTAL IS ONLINE
    const isOnline = isActive && portalState === "ONLINE";
    if (isOnline && dist < 1.75 && !hasTriggeredEnter.current) {
      hasTriggeredEnter.current = true;
      if (onPortalEnter) onPortalEnter(id);
    } else if (dist >= 3.5) {
      hasTriggeredEnter.current = false;
    }
  });

  const isDormant = !isActive;

  return (
    <group
      name={`portal-group-${id}`}
      userData={{ isPortalGroup: true, portalId: id }}
      position={position}
      rotation={[0, rotationY, 0]}
    >
      {/* =========================================================================
          RECESSED ALCOVE ENCLOSURE (Back wall, Side walls, Roof, 0 sky voids)
         ========================================================================= */}
      {includeAlcove && (
        <group name={`portal-alcove-${id}`}>
          {/* Solid Back Wall */}
          <RigidBody type="fixed" colliders={false} position={[0, 3.1, -1.8]}>
            <CuboidCollider args={[2.7, 3.1, 0.3]} />
            <mesh
              name={`portal-alcove-back-${id}`}
              userData={{ isBuildingWall: true }}
              material={alcoveWallMat}
              receiveShadow
            >
              <boxGeometry args={[5.4, 6.2, 0.6]} />
            </mesh>
          </RigidBody>

          {/* Left Alcove Side Wall */}
          <RigidBody type="fixed" colliders={false} position={[-2.4, 3.1, -0.7]}>
            <CuboidCollider args={[0.3, 3.1, 1.2]} />
            <mesh
              name={`portal-alcove-left-${id}`}
              userData={{ isBuildingWall: true }}
              material={alcoveWallMat}
              receiveShadow
            >
              <boxGeometry args={[0.6, 6.2, 2.4]} />
            </mesh>
          </RigidBody>

          {/* Right Alcove Side Wall */}
          <RigidBody type="fixed" colliders={false} position={[2.4, 3.1, -0.7]}>
            <CuboidCollider args={[0.3, 3.1, 1.2]} />
            <mesh
              name={`portal-alcove-right-${id}`}
              userData={{ isBuildingWall: true }}
              material={alcoveWallMat}
              receiveShadow
            >
              <boxGeometry args={[0.6, 6.2, 2.4]} />
            </mesh>
          </RigidBody>

          {/* Alcove Ceiling / Roof */}
          <RigidBody type="fixed" colliders={false} position={[0, 6.0, -0.7]}>
            <CuboidCollider args={[2.7, 0.2, 1.2]} />
            <mesh name={`portal-alcove-roof-${id}`} material={alcoveRoofMat}>
              <boxGeometry args={[5.4, 0.4, 2.4]} />
            </mesh>
          </RigidBody>
        </group>
      )}

      {/* =========================================================================
          SOLID ARCH FRAME (3.0m wide x 4.2m tall opening, 0.8m thick frame)
         ========================================================================= */}
      {/* Left Pillar */}
      <RigidBody type="fixed" colliders={false} position={[-1.85, 2.1, 0]}>
        <CuboidCollider args={[0.35, 2.1, 0.4]} />
        <mesh material={frameMat} receiveShadow>
          <boxGeometry args={[0.7, 4.2, 0.8]} />
        </mesh>
        {/* Left vertical emissive trim with chase animation */}
        <mesh position={[0.36, 0, 0]}>
          <boxGeometry args={[0.04, 4.2, 0.82]} />
          <meshBasicMaterial
            ref={leftTrimRef}
            color={portalState === "ONLINE" ? themeColor : "#2e3c4f"}
            toneMapped={false}
          />
        </mesh>
      </RigidBody>

      {/* Right Pillar */}
      <RigidBody type="fixed" colliders={false} position={[1.85, 2.1, 0]}>
        <CuboidCollider args={[0.35, 2.1, 0.4]} />
        <mesh material={frameMat} receiveShadow>
          <boxGeometry args={[0.7, 4.2, 0.8]} />
        </mesh>
        {/* Right vertical emissive trim with chase animation */}
        <mesh position={[-0.36, 0, 0]}>
          <boxGeometry args={[0.04, 4.2, 0.82]} />
          <meshBasicMaterial
            ref={rightTrimRef}
            color={portalState === "ONLINE" ? themeColor : "#2e3c4f"}
            toneMapped={false}
          />
        </mesh>
      </RigidBody>

      {/* Top Lintel Arch Beam */}
      <RigidBody type="fixed" colliders={false} position={[0, 4.65, 0]}>
        <CuboidCollider args={[2.2, 0.45, 0.4]} />
        <mesh material={trimMat} receiveShadow>
          <boxGeometry args={[4.4, 0.9, 0.8]} />
        </mesh>
        {/* Top underside emissive trim strip with chase animation */}
        <mesh position={[0, -0.44, 0]}>
          <boxGeometry args={[3.0, 0.04, 0.82]} />
          <meshBasicMaterial
            ref={topTrimRef}
            color={portalState === "ONLINE" ? themeColor : "#2e3c4f"}
            toneMapped={false}
          />
        </mesh>
      </RigidBody>

      {/* =========================================================================
          NAMEPLATE (Mounted above arch beam, unlit, legible day & night)
         ========================================================================= */}
      <mesh position={[0, 5.5, 0]}>
        <boxGeometry args={[3.6, 0.7, 0.16]} />
        <meshStandardMaterial color="#2e3c4f" metalness={0.8} />
      </mesh>
      <mesh position={[0, 5.5, 0.09]}>
        <planeGeometry args={[3.5, 0.65]} />
        <meshBasicMaterial map={nameplateTex} toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[0, 5.5, -0.09]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[3.5, 0.65]} />
        <meshBasicMaterial map={nameplateTex} toneMapped={false} fog={false} />
      </mesh>

      {/* Standby Amber Beacon / Status Plate under Lintel */}
      {isActive && (
        <group position={[0, 4.15, 0.41]}>
          {/* Amber Status Pill Mesh */}
          <mesh>
            <planeGeometry args={[1.2, 0.28]} />
            <meshBasicMaterial
              map={standbyTex}
              toneMapped={false}
              transparent
              opacity={portalState === "ONLINE" ? 0 : 0.95}
            />
          </mesh>
          {/* Subtle Amber indicator light bead */}
          <mesh position={[0, 0.16, 0]}>
            <sphereGeometry args={[0.04, 16, 16]} />
            <meshBasicMaterial ref={standbyLightRef} color="#fbbf24" toneMapped={false} />
          </mesh>
        </group>
      )}

      {/* =========================================================================
          FLOOR ENERGY RING PULSE (Expanding on floor during final boot phase)
         ========================================================================= */}
      {isActive && (
        <mesh ref={floorRingRef} position={[0, 0.03, 0.6]} rotation={[-Math.PI / 2, 0, 0]} visible={false}>
          <ringGeometry args={[0.8, 1.25, 36]} />
          <meshBasicMaterial
            color={themeColor}
            transparent
            opacity={0}
            toneMapped={false}
            side={THREE.DoubleSide}
            depthWrite={false}
          />
        </mesh>
      )}

      {/* =========================================================================
          PORTAL INTERIOR: ACTIVE SHADER (OFF / BOOTING / ONLINE) OR DORMANT SHUTTER
         ========================================================================= */}
      {!isDormant ? (
        <>
          {/* Fixed Opening Surface Mesh (ShaderMaterial driven by uBoot 0 -> 1) */}
          {swirlMat && (
            <mesh name={`portal-swirl-${id}`} position={[0, 2.1, 0]} material={swirlMat}>
              <planeGeometry args={[3.0, 4.2]} />
            </mesh>
          )}

          {/* Swirling Concentric Neon Rings (revealed as uBoot expands iris) */}
          <mesh ref={outerRingRef} position={[0, 2.1, 0.04]} visible={false}>
            <torusGeometry args={[1.35, 0.06, 16, 48]} />
            <meshStandardMaterial
              color={themeColor}
              emissive={themeColor}
              emissiveIntensity={2.5}
              roughness={0.2}
            />
          </mesh>
          <mesh ref={innerRingRef} position={[0, 2.1, 0.06]} visible={false}>
            <torusGeometry args={[1.15, 0.05, 16, 48]} />
            <meshStandardMaterial
              color="#f000ff"
              emissive="#f000ff"
              emissiveIntensity={2.5}
              roughness={0.2}
            />
          </mesh>

          {/* Solid Blocker Behind Opening: Prevents walking through or behind portal */}
          <RigidBody type="fixed" colliders={false} position={[0, 2.1, -0.2]}>
            <CuboidCollider args={[1.5, 2.1, 0.2]} />
            <mesh name={`portal-blocker-wall-${id}`} material={alcoveWallMat}>
              <boxGeometry args={[3.0, 4.2, 0.2]} />
            </mesh>
          </RigidBody>

          {/* Front Warp Trigger Volume (Only triggers when portal is ONLINE) */}
          <RigidBody type="fixed" colliders={false} position={[0, 2.1, 0.6]}>
            <CuboidCollider
              args={[1.3, 2.0, 0.5]}
              sensor
              onIntersectionEnter={() => {
                if (portalState === "ONLINE" && onPortalEnter) {
                  onPortalEnter(id);
                }
              }}
            />
          </RigidBody>
        </>
      ) : (
        <>
          {/* =========================================================================
              DORMANT PORTAL: CLOSED STEEL SHUTTER WITH "COMING SOON" PLATE & SOLID COLLIDER
             ========================================================================= */}
          <RigidBody type="fixed" colliders={false} position={[0, 2.1, 0]}>
            <CuboidCollider args={[1.5, 2.1, 0.25]} />
            <mesh receiveShadow>
              <boxGeometry args={[3.0, 4.2, 0.3]} />
              <meshStandardMaterial color="#222c3d" roughness={0.65} metalness={0.7} />
            </mesh>
            {shutterTex && (
              <mesh position={[0, 0, 0.16]}>
                <planeGeometry args={[2.98, 4.18]} />
                <meshBasicMaterial map={shutterTex} toneMapped={false} />
              </mesh>
            )}
            <mesh position={[0, 0, -0.16]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[2.98, 4.18]} />
              <meshStandardMaterial color="#1a2333" roughness={0.8} />
            </mesh>
          </RigidBody>

          <RigidBody type="fixed" colliders={false} position={[0, 2.1, -0.35]}>
            <CuboidCollider args={[1.5, 2.1, 0.1]} />
          </RigidBody>
        </>
      )}
    </group>
  );
}
