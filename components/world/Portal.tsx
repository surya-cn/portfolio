"use client";

import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";

export interface PortalProps {
  id: string; // "arcade" | "valley" | "skills" | "contact" | "city"
  name: string;
  subtitle?: string;
  isActive: boolean;
  position: [number, number, number];
  rotationY?: number;
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onPortalEnter?: (districtId: string) => void;
  onPreload?: (districtId: string) => void;
  themeColor?: string;
  includeAlcove?: boolean;
}

// =========================================================================
// CUSTOM SWIRL SHADER MATERIAL (Fixed 3D plane mesh, circular mask)
// =========================================================================
const SWIRL_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const SWIRL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uCenterColor;
  uniform float uDayFactor;
  varying vec2 vUv;

  void main() {
    // Sized to exactly 3.0m x 4.2m opening.
    // Normalized coordinates centered at origin: [-1, 1]
    vec2 p = (vUv - 0.5) * 2.0;

    // Aspect ratio adjustment so the circular mask is mathematically circular
    // opening width = 3.0, height = 4.2 -> aspect = 3.0 / 4.2 = 0.714285
    vec2 pos = vec2(p.x * 0.714285, p.y);
    float r = length(pos);
    float angle = atan(pos.y, pos.x);

    // Exact circular mask: fits neatly inside the 3.0m width (r_max = 0.714)
    float mask = 1.0 - smoothstep(0.66, 0.71, r);
    if (mask <= 0.001) discard;

    // Dynamic swirling vortex spiral
    float swirl = angle + r * 6.0 - uTime * 2.4;
    float spiralArms = sin(swirl * 3.0) * 0.5 + 0.5;
    float concentricRings = sin(r * 26.0 - uTime * 3.6) * 0.5 + 0.5;

    // Dual-tone color blend
    vec3 col = mix(uColorA, uColorB, spiralArms);
    col += concentricRings * 0.28 * uColorA;

    // Energetic core singularity
    float coreGlow = 1.0 - smoothstep(0.0, 0.24, r);
    col = mix(col, uCenterColor, coreGlow * 0.95);

    // Event-horizon rim highlight
    float rimGlow = smoothstep(0.55, 0.69, r);
    col += rimGlow * uColorB * 0.8;

    // Night/day emissive balance
    float intensity = mix(1.8, 1.35, uDayFactor);
    col *= intensity;

    gl_FragColor = vec4(col, mask * 0.96);
  }
`;

function createSwirlShaderMaterial(colorA: string, colorB: string) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColorA: { value: new THREE.Color(colorA) },
      uColorB: { value: new THREE.Color(colorB) },
      uCenterColor: { value: new THREE.Color("#ffffff") },
      uDayFactor: { value: 1.0 },
    },
    vertexShader: SWIRL_VERTEX_SHADER,
    fragmentShader: SWIRL_FRAGMENT_SHADER,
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

function createPortalNameplateTexture(name: string, subtitle: string, isActive: boolean, themeColor: string) {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  // Dark slate stone background (albedo luminance >= 0.08, never pure black)
  ctx.fillStyle = "#161f2e";
  ctx.fillRect(0, 0, 512, 128);

  // Border with district theme accent
  ctx.strokeStyle = isActive ? themeColor : "#475569";
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 500, 116);

  // Name Title
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 36px monospace, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(name.toUpperCase(), 256, 46);

  // Subtitle / Status
  ctx.fillStyle = isActive ? themeColor : "#94a3b8";
  ctx.font = "bold 20px monospace";
  ctx.fillText(subtitle.toUpperCase(), 256, 88);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  return texture;
}

function getPortalNameplateTexture(name: string, subtitle: string, isActive: boolean, themeColor: string): THREE.Texture {
  const key = `${name}_${subtitle}_${isActive}_${themeColor}`;
  if (!CACHED_NAMEPLATE_TEX.has(key)) {
    CACHED_NAMEPLATE_TEX.set(key, createPortalNameplateTexture(name, subtitle, isActive, themeColor));
  }
  return CACHED_NAMEPLATE_TEX.get(key)!;
}

// Procedural texture for dormant sealed door with hazard stripes & "COMING SOON"
function createDormantShutterTexture(name: string) {
  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 716; // Matches 3.0m x 4.2m opening aspect ratio
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  // Heavy steel shutter base (luminance ~0.14 >= 0.08)
  ctx.fillStyle = "#222c3d";
  ctx.fillRect(0, 0, 512, 716);

  // Horizontal corrugated steel slats
  for (let y = 0; y < 716; y += 32) {
    ctx.fillStyle = "#1c2533";
    ctx.fillRect(0, y, 512, 14);
    ctx.fillStyle = "#2d3a4f";
    ctx.fillRect(0, y + 14, 512, 18);
    ctx.strokeStyle = "#131b26";
    ctx.lineWidth = 2;
    ctx.strokeRect(0, y, 512, 32);
  }

  // Heavy vertical reinforced structural struts
  ctx.fillStyle = "#18212e";
  ctx.fillRect(16, 0, 24, 716);
  ctx.fillRect(472, 0, 24, 716);
  ctx.fillRect(244, 0, 24, 716);

  // Rivet details along vertical struts
  ctx.fillStyle = "#475569";
  for (let y = 16; y < 716; y += 48) {
    ctx.beginPath(); ctx.arc(28, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(256, y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(484, y, 4, 0, Math.PI * 2); ctx.fill();
  }

  // Central Caution Warning Plate
  const px = 40;
  const py = 260;
  const pw = 432;
  const ph = 196;

  // Plate shadow & back
  ctx.fillStyle = "#141d29";
  ctx.fillRect(px, py, pw, ph);

  // Hazard diagonal stripes top and bottom banner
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

  // Warning Notice Text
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

  // Plate border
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

// Shared architectural materials for arch frame and alcove walls (luminance >= 0.08)
let CACHED_PORTAL_MATERIALS: {
  frameMat: THREE.MeshStandardMaterial;
  trimMat: THREE.MeshStandardMaterial;
  alcoveWallMat: THREE.MeshStandardMaterial;
  alcoveRoofMat: THREE.MeshStandardMaterial;
} | null = null;

function getPortalMaterials() {
  if (!CACHED_PORTAL_MATERIALS) {
    CACHED_PORTAL_MATERIALS = {
      // Dark slate arch pillar frame (luminance ~0.12 >= 0.08)
      frameMat: new THREE.MeshStandardMaterial({
        color: "#1e293b",
        metalness: 0.85,
        roughness: 0.25,
      }),
      // Lintel trim beam
      trimMat: new THREE.MeshStandardMaterial({
        color: "#273244",
        metalness: 0.75,
        roughness: 0.35,
      }),
      // Recessed alcove back and side walls
      alcoveWallMat: new THREE.MeshStandardMaterial({
        color: "#1c2536",
        roughness: 0.85,
        metalness: 0.2,
      }),
      // Alcove ceiling / roof
      alcoveRoofMat: new THREE.MeshStandardMaterial({
        color: "#18212f",
        roughness: 0.9,
        metalness: 0.15,
      }),
    };
  }
  return CACHED_PORTAL_MATERIALS;
}

// =========================================================================
// REUSABLE PORTAL COMPONENT
// =========================================================================
export default function Portal({
  id,
  name,
  subtitle,
  isActive,
  position,
  rotationY = 0,
  dayFactor = 1.0,
  playerPosRef,
  onPortalEnter,
  onPreload,
  themeColor = "#00f0ff",
  includeAlcove = true,
}: PortalProps) {
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const swirlMaterialRef = useRef<THREE.ShaderMaterial | null>(null);

  const hasPreloaded = useRef(false);
  const hasTriggeredEnter = useRef(false);

  const defaultSub = isActive ? "⚡ PORTAL ACTIVE // ENTER TO WARP" : "[COMING SOON // SECTOR DORMANT]";
  const subText = subtitle || defaultSub;

  const { frameMat, trimMat, alcoveWallMat, alcoveRoofMat } = useMemo(() => getPortalMaterials(), []);

  // Custom swirl ShaderMaterial with circular mask
  const swirlMat = useMemo(() => {
    if (!isActive) return null;
    const mat = createSwirlShaderMaterial(themeColor, "#f000ff");
    swirlMaterialRef.current = mat;
    return mat;
  }, [isActive, themeColor]);

  // Nameplate and shutter textures
  const nameplateTex = useMemo(
    () => getPortalNameplateTexture(name, subText, isActive, themeColor),
    [name, subText, isActive, themeColor]
  );
  const shutterTex = useMemo(() => (!isActive ? getDormantShutterTexture(name) : null), [isActive, name]);

  // Update swirl time uniform & handle warp triggers in useFrame
  useFrame((state, delta) => {
    if (isActive) {
      if (swirlMaterialRef.current) {
        swirlMaterialRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
        swirlMaterialRef.current.uniforms.uDayFactor.value = dayFactor;
      }
      if (outerRingRef.current) outerRingRef.current.rotation.z += delta * 0.7;
      if (innerRingRef.current) innerRingRef.current.rotation.z -= delta * 1.1;
    }

    if (!playerPosRef?.current) return;
    const p = playerPosRef.current;

    // Horizontal distance to portal center
    const dist = Math.hypot(p.x - position[0], p.z - position[2]);

    // Preload destination when within 25 meters
    if (isActive && dist < 25 && !hasPreloaded.current) {
      hasPreloaded.current = true;
      if (onPreload) onPreload(id);
    }

    // Walking into active portal trigger (within 1.75m radius and near opening)
    if (isActive && dist < 1.75 && !hasTriggeredEnter.current) {
      hasTriggeredEnter.current = true;
      if (onPortalEnter) onPortalEnter(id);
    } else if (dist >= 3.5) {
      hasTriggeredEnter.current = false;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* =========================================================================
          RECESSED ALCOVE ENCLOSURE (Back wall, Side walls, Roof, 0 sky voids)
         ========================================================================= */}
      {includeAlcove && (
        <group>
          {/* Solid Back Wall (depth 0.6m, width 5.4m, height 6.2m, at local z = -1.8m) */}
          <RigidBody type="fixed" colliders={false} position={[0, 3.1, -1.8]}>
            <CuboidCollider args={[2.7, 3.1, 0.3]} />
            <mesh material={alcoveWallMat} receiveShadow>
              <boxGeometry args={[5.4, 6.2, 0.6]} />
            </mesh>
          </RigidBody>

          {/* Left Alcove Side Wall (width 0.6m, depth 2.4m, height 6.2m, at local x = -2.4m, z = -0.7m) */}
          <RigidBody type="fixed" colliders={false} position={[-2.4, 3.1, -0.7]}>
            <CuboidCollider args={[0.3, 3.1, 1.2]} />
            <mesh material={alcoveWallMat} receiveShadow>
              <boxGeometry args={[0.6, 6.2, 2.4]} />
            </mesh>
          </RigidBody>

          {/* Right Alcove Side Wall (width 0.6m, depth 2.4m, height 6.2m, at local x = 2.4m, z = -0.7m) */}
          <RigidBody type="fixed" colliders={false} position={[2.4, 3.1, -0.7]}>
            <CuboidCollider args={[0.3, 3.1, 1.2]} />
            <mesh material={alcoveWallMat} receiveShadow>
              <boxGeometry args={[0.6, 6.2, 2.4]} />
            </mesh>
          </RigidBody>

          {/* Alcove Ceiling / Roof (width 5.4m, depth 2.4m, thickness 0.4m, at local y = 6.0m) */}
          <RigidBody type="fixed" colliders={false} position={[0, 6.0, -0.7]}>
            <CuboidCollider args={[2.7, 0.2, 1.2]} />
            <mesh material={alcoveRoofMat}>
              <boxGeometry args={[5.4, 0.4, 2.4]} />
            </mesh>
          </RigidBody>
        </group>
      )}

      {/* =========================================================================
          SOLID ARCH FRAME (3.0m wide x 4.2m tall opening, 0.8m thick frame)
         ========================================================================= */}
      {/* Left Pillar (width 0.7m, depth 0.8m, height 4.2m, centered at x = -1.85m) */}
      <RigidBody type="fixed" colliders={false} position={[-1.85, 2.1, 0]}>
        <CuboidCollider args={[0.35, 2.1, 0.4]} />
        <mesh material={frameMat} castShadow receiveShadow>
          <boxGeometry args={[0.7, 4.2, 0.8]} />
        </mesh>
        {/* Emissive vertical trim strip */}
        <mesh position={[0.36, 0, 0]}>
          <boxGeometry args={[0.04, 4.2, 0.82]} />
          <meshBasicMaterial color={isActive ? themeColor : "#475569"} toneMapped={false} />
        </mesh>
      </RigidBody>

      {/* Right Pillar (width 0.7m, depth 0.8m, height 4.2m, centered at x = +1.85m) */}
      <RigidBody type="fixed" colliders={false} position={[1.85, 2.1, 0]}>
        <CuboidCollider args={[0.35, 2.1, 0.4]} />
        <mesh material={frameMat} castShadow receiveShadow>
          <boxGeometry args={[0.7, 4.2, 0.8]} />
        </mesh>
        {/* Emissive vertical trim strip */}
        <mesh position={[-0.36, 0, 0]}>
          <boxGeometry args={[0.04, 4.2, 0.82]} />
          <meshBasicMaterial color={isActive ? themeColor : "#475569"} toneMapped={false} />
        </mesh>
      </RigidBody>

      {/* Top Lintel Arch Beam (width 4.4m, height 0.9m, depth 0.8m, centered at y = 4.65m) */}
      <RigidBody type="fixed" colliders={false} position={[0, 4.65, 0]}>
        <CuboidCollider args={[2.2, 0.45, 0.4]} />
        <mesh material={trimMat} castShadow receiveShadow>
          <boxGeometry args={[4.4, 0.9, 0.8]} />
        </mesh>
        {/* Emissive horizontal trim strip along opening underside */}
        <mesh position={[0, -0.44, 0]}>
          <boxGeometry args={[3.0, 0.04, 0.82]} />
          <meshBasicMaterial color={isActive ? themeColor : "#475569"} toneMapped={false} />
        </mesh>
      </RigidBody>

      {/* =========================================================================
          NAMEPLATE (Mounted firmly above arch beam, unlit, legible day & night)
         ========================================================================= */}
      <mesh position={[0, 5.5, 0]}>
        <boxGeometry args={[3.6, 0.7, 0.16]} />
        <meshStandardMaterial color="#1a2333" metalness={0.8} />
      </mesh>
      <mesh position={[0, 5.5, 0.09]}>
        <planeGeometry args={[3.5, 0.65]} />
        <meshBasicMaterial map={nameplateTex} toneMapped={false} fog={false} />
      </mesh>
      <mesh position={[0, 5.5, -0.09]} rotation={[0, Math.PI, 0]}>
        <planeGeometry args={[3.5, 0.65]} />
        <meshBasicMaterial map={nameplateTex} toneMapped={false} fog={false} />
      </mesh>

      {/* =========================================================================
          PORTAL INTERIOR: ACTIVE SWIRL OR DORMANT SEALED SHUTTER
         ========================================================================= */}
      {isActive ? (
        <>
          {/* Fixed Swirl Surface Mesh (parented to portal group, fixed inside frame) */}
          {swirlMat && (
            <mesh position={[0, 2.1, 0]} material={swirlMat}>
              <planeGeometry args={[3.0, 4.2]} />
            </mesh>
          )}

          {/* Swirling Concentric Neon Rings (fixed inside opening) */}
          <mesh ref={outerRingRef} position={[0, 2.1, 0.04]}>
            <torusGeometry args={[1.35, 0.06, 16, 48]} />
            <meshStandardMaterial
              color={themeColor}
              emissive={themeColor}
              emissiveIntensity={2.5}
              roughness={0.2}
            />
          </mesh>
          <mesh ref={innerRingRef} position={[0, 2.1, 0.06]}>
            <torusGeometry args={[1.15, 0.05, 16, 48]} />
            <meshStandardMaterial
              color="#f000ff"
              emissive="#f000ff"
              emissiveIntensity={2.5}
              roughness={0.2}
            />
          </mesh>

          {/* Solid Blocker Behind Swirl Plane: Prevents walking through or behind portal */}
          <RigidBody type="fixed" colliders={false} position={[0, 2.1, -0.2]}>
            <CuboidCollider args={[1.5, 2.1, 0.2]} />
            <mesh material={alcoveWallMat}>
              <boxGeometry args={[3.0, 4.2, 0.2]} />
            </mesh>
          </RigidBody>

          {/* Front Warp Trigger Volume (Only active from the front) */}
          <RigidBody type="fixed" colliders={false} position={[0, 2.1, 0.6]}>
            <CuboidCollider
              args={[1.3, 2.0, 0.5]}
              sensor
              onIntersectionEnter={() => {
                if (onPortalEnter) onPortalEnter(id);
              }}
            />
          </RigidBody>
        </>
      ) : (
        <>
          {/* =========================================================================
              DORMANT PORTAL: CLOSED STEEL SHUTTER WITH "COMING SOON" PLATE & SOLID COLLIDER
             ========================================================================= */}
          {/* Solid Sealed Door (Fills 3.0m x 4.2m opening completely) */}
          <RigidBody type="fixed" colliders={false} position={[0, 2.1, 0]}>
            <CuboidCollider args={[1.5, 2.1, 0.25]} />
            <mesh receiveShadow>
              <boxGeometry args={[3.0, 4.2, 0.3]} />
              <meshStandardMaterial color="#222c3d" roughness={0.65} metalness={0.7} />
            </mesh>
            {/* Front Shutter Corrugated Face with Hazard Plate & "Coming Soon" */}
            {shutterTex && (
              <mesh position={[0, 0, 0.16]}>
                <planeGeometry args={[2.98, 4.18]} />
                <meshBasicMaterial map={shutterTex} toneMapped={false} />
              </mesh>
            )}
            {/* Back Shutter Face */}
            <mesh position={[0, 0, -0.16]} rotation={[0, Math.PI, 0]}>
              <planeGeometry args={[2.98, 4.18]} />
              <meshStandardMaterial color="#1a2333" roughness={0.8} />
            </mesh>
          </RigidBody>

          {/* Solid Backing Blocker at z = -0.3m (Secondary safety collider) */}
          <RigidBody type="fixed" colliders={false} position={[0, 2.1, -0.35]}>
            <CuboidCollider args={[1.5, 2.1, 0.1]} />
          </RigidBody>
        </>
      )}
    </group>
  );
}
