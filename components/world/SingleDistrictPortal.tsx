"use client";

import { useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";
import { PortalState, normalizePortalState } from "./portalState";
import { DISTRICT_REGISTRY, getDistrict } from "@/lib/world/districts";
import { travelLogger } from "@/lib/world/travelLogger";

export interface SingleDistrictPortalProps {
  districtId: string; // The district this portal resides in
  position: [number, number, number];
  rotationY?: number;
  portalState: PortalState;
  targetDistrictId: string | null;
  uBoot?: number; // 0 (submerged) to 1 (fully elevated & online)
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onPortalEnter?: (targetDistrictId: string) => void;
  onPreload?: (targetDistrictId: string) => void;
  isArrivalLocked?: boolean;
}

// =========================================================================
// TEXTURE GENERATORS & CACHES FOR GROUND HATCH & DESTINATION SIGN
// =========================================================================

let CACHED_HAZARD_TEXTURE: THREE.Texture | null = null;
function getHazardStripeTexture(): THREE.Texture {
  if (!CACHED_HAZARD_TEXTURE) {
    if (typeof document === "undefined") return new THREE.Texture();
    const canvas = document.createElement("canvas");
    canvas.width = 512;
    canvas.height = 128;
    const ctx = canvas.getContext("2d");
    if (!ctx) return new THREE.Texture();

    // Dark slate base
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(0, 0, 512, 128);

    // Diagonal hazard stripes: yellow (#eab308) and black (#0f172a)
    const stripeWidth = 32;
    ctx.fillStyle = "#eab308";
    for (let x = -128; x < 512 + 128; x += stripeWidth * 2) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + stripeWidth, 0);
      ctx.lineTo(x + stripeWidth + 64, 128);
      ctx.lineTo(x + 64, 128);
      ctx.closePath();
      ctx.fill();
    }

    // Border trim
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 508, 124);

    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.repeat.set(2, 1);
    texture.anisotropy = 4;
    CACHED_HAZARD_TEXTURE = texture;
  }
  return CACHED_HAZARD_TEXTURE;
}

const DESTINATION_SIGN_CACHE = new Map<string, THREE.Texture>();
function getDestinationSignTexture(
  destinationName: string,
  destinationColor: string,
  isOnline: boolean
): THREE.Texture {
  const cacheKey = `${destinationName}-${destinationColor}-${isOnline}`;
  if (DESTINATION_SIGN_CACHE.has(cacheKey)) {
    return DESTINATION_SIGN_CACHE.get(cacheKey)!;
  }

  if (typeof document === "undefined") return new THREE.Texture();
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  // Dark obsidian panel background
  ctx.fillStyle = "#090d16";
  ctx.fillRect(0, 0, 512, 160);

  if (!destinationName) {
    // Blank/offline screen with no door label (WORLD_RULES.md item 3)
    ctx.strokeStyle = "#1e293b";
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 504, 152);

    ctx.fillStyle = "#334155";
    ctx.font = "bold 15px monospace";
    ctx.fillText("// TRANSIT GATEWAY // OFFLINE", 24, 34);

    ctx.fillStyle = "#475569";
    ctx.font = "bold 20px monospace";
    ctx.fillText("NO DESTINATION SELECTED", 24, 82);

    ctx.fillStyle = "#334155";
    ctx.font = "14px monospace";
    ctx.fillText("SELECT AT TRANSIT KIOSK", 24, 120);

    const texture = new THREE.CanvasTexture(canvas);
    texture.anisotropy = 8;
    DESTINATION_SIGN_CACHE.set(cacheKey, texture);
    return texture;
  }

  // High contrast border using destination color
  ctx.strokeStyle = destinationColor;
  ctx.lineWidth = 4;
  ctx.strokeRect(4, 4, 504, 152);

  // Header line
  ctx.fillStyle = destinationColor;
  ctx.font = "bold 15px monospace";
  ctx.fillText(`// TRANSIT GATEWAY // ${isOnline ? "ONLINE" : "STANDBY"}`, 24, 32);

  // Destination Name (Header type scale >= 28px)
  ctx.fillStyle = "#ffffff";
  ctx.font = "900 32px monospace, sans-serif";
  ctx.fillText(destinationName.toUpperCase(), 24, 76);

  // Status Badge / Instruction
  ctx.fillStyle = destinationColor;
  ctx.fillRect(24, 96, 180, 32);
  ctx.fillStyle = "#000000";
  ctx.font = "bold 14px monospace";
  ctx.fillText(isOnline ? "WALK THROUGH" : "BOOTING...", 34, 118);

  ctx.fillStyle = "#94a3b8";
  ctx.font = "14px monospace";
  ctx.fillText("DESTINATION SECTOR", 220, 118);

  const texture = new THREE.CanvasTexture(canvas);
  texture.anisotropy = 8;
  DESTINATION_SIGN_CACHE.set(cacheKey, texture);
  return texture;
}

// Swirl & Boot GLSL Shader
const PORTAL_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const PORTAL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uBoot;
  uniform float uOpacity;
  uniform vec3 uColorA;
  uniform vec3 uColorB;
  uniform vec3 uCenterColor;
  uniform float uDayFactor;
  varying vec2 vUv;

  void main() {
    // Shader precision guard: time modulo 20*PI to prevent precision degradation and jitter over long sessions
    float t = mod(uTime, 62.831853);

    vec2 p = (vUv - 0.5) * 2.0;
    vec2 pos = vec2(p.x * 0.714285, p.y);
    float r = length(pos);
    float angle = atan(pos.y, pos.x);

    // Deep dark obsidian slate glass
    vec3 deepGlass = vec3(0.012, 0.018, 0.030);
    float sheenGrad = smoothstep(-0.8, 0.8, p.x * 0.6 + p.y * 0.4);
    float sheenSpec = pow(sheenGrad, 3.0) * 0.04;
    vec3 baseGlass = deepGlass + vec3(0.05, 0.08, 0.12) * sheenSpec;

    // Scan line sweep during boot
    float scanPos = 1.0 - smoothstep(0.05, 0.60, uBoot);
    float scanDist = abs(vUv.y - scanPos);
    float scanLine = smoothstep(0.055, 0.0, scanDist) * smoothstep(0.02, 0.15, uBoot) * (1.0 - smoothstep(0.60, 0.75, uBoot));
    vec3 scanCol = mix(vec3(0.984, 0.749, 0.141), uColorA, smoothstep(0.15, 0.45, uBoot)) * scanLine * 3.8;

    // Iris expansion
    float maxIris = 0.72;
    float irisProgress = smoothstep(0.15, 0.85, uBoot);
    float currentIrisRadius = irisProgress * maxIris;
    float irisMask = 1.0 - smoothstep(max(0.0, currentIrisRadius - 0.04), currentIrisRadius + 0.01, r);
    if (irisProgress <= 0.001) irisMask = 0.0;

    // Dynamic swirling vortex spiral
    float swirl = angle + r * 6.0 - t * 2.4;
    float spiralArms = sin(swirl * 3.0) * 0.5 + 0.5;
    float concentricRings = sin(r * 26.0 - t * 3.6) * 0.5 + 0.5;

    vec3 swirlCol = mix(uColorA, uColorB, spiralArms);
    swirlCol += concentricRings * 0.28 * uColorA;

    float coreGlow = 1.0 - smoothstep(0.0, 0.24, r);
    swirlCol = mix(swirlCol, uCenterColor, coreGlow * 0.95);

    float rimGlow = smoothstep(0.55, 0.69, r);
    swirlCol += rimGlow * uColorB * 0.8;

    float dayBal = mix(1.85, 1.35, uDayFactor);
    swirlCol *= dayBal;

    vec3 finalColor = mix(baseGlass + scanCol, swirlCol, irisMask);
    gl_FragColor = vec4(finalColor, uOpacity);
  }
`;

export default function SingleDistrictPortal({
  districtId,
  position,
  rotationY = 0,
  portalState,
  targetDistrictId,
  dayFactor = 1.0,
  playerPosRef,
  onPortalEnter,
  onPreload,
  isArrivalLocked = false,
}: SingleDistrictPortalProps) {
  // Strict destination check (WORLD_RULES.md item 3: NO default fallback)
  const hasValidSelection = Boolean(
    targetDistrictId && DISTRICT_REGISTRY[targetDistrictId]
  );
  const effectiveTargetId = hasValidSelection ? targetDistrictId : null;

  // A portal with no kiosk selection stays OFFLINE, never travels, shows no door label
  const normState = hasValidSelection
    ? normalizePortalState(portalState)
    : "OFFLINE";
  const isOnline = normState === "ONLINE";
  const isRising = normState === "RISING";
  const isOffline = normState === "OFFLINE";

  const destination = effectiveTargetId ? getDistrict(effectiveTargetId) : null;
  const targetColor = destination ? destination.color : "#475569";
  const targetSecondaryColor = destination
    ? destination.secondaryColor
    : "#334155";
  const targetCenterColor = destination ? destination.centerColor : "#1e293b";
  const targetName = destination ? destination.name : "";

  // Refs for smooth animation without React re-renders
  const elevatorRigRef = useRef<THREE.Group>(null);
  const leftHatchDoorRef = useRef<THREE.Group>(null);
  const rightHatchDoorRef = useRef<THREE.Group>(null);
  const swirlMeshRef = useRef<THREE.Mesh>(null);
  const swirlMatRef = useRef<THREE.ShaderMaterial | null>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const innerRingRef = useRef<THREE.Mesh>(null);
  const localElevationRef = useRef(isOnline ? 0.0 : -5.8);
  const localHatchOpenRef = useRef(isOnline ? 1.0 : 0.0);
  const stateTimerRef = useRef(0);
  const lastStateRef = useRef(normState);
  const hasTriggeredEnter = useRef(false);

  // Log door status on mount and state changes
  useEffect(() => {
    travelLogger.logPortalDoor({
      districtId,
      targetDistrictId: effectiveTargetId,
      label: targetName || "NONE",
      state: normState,
    });
  }, [districtId, effectiveTargetId, targetName, normState]);

  // Reset enter trigger latch when portal goes offline or arrival locked
  useEffect(() => {
    if (isOffline || isArrivalLocked) {
      hasTriggeredEnter.current = false;
    }
  }, [isOffline, isArrivalLocked]);

  // Hazard stripe and destination signboard textures
  const hazardTexture = useMemo(() => getHazardStripeTexture(), []);
  const signTexture = useMemo(
    () => getDestinationSignTexture(targetName, targetColor, isOnline),
    [targetName, targetColor, isOnline]
  );

  // 1. Dedicated Portal Frame Material (Arch pillars & lintel)
  const portalFrameMat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      name: "portal-frame-material",
      color: "#283447",
      emissive: new THREE.Color("#121824"),
      roughness: 0.35,
      metalness: 0.85,
    });
    (mat as unknown as { isPortalMaterial?: boolean }).isPortalMaterial = true;
    return mat;
  }, []);

  // 2. Dedicated Portal Panel Material (Hatch doors & sign trim)
  const portalPanelMat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      name: "portal-panel-material",
      color: "#222c3d",
      emissive: new THREE.Color("#101724"),
      roughness: 0.6,
      metalness: 0.5,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    (mat as unknown as { isPortalMaterial?: boolean }).isPortalMaterial = true;
    return mat;
  }, []);

  // 3. Dedicated Portal Backdrop Material (Deep rear bulkhead enclosure)
  const portalBackdropMat = useMemo(() => {
    const mat = new THREE.MeshStandardMaterial({
      name: "portal-backdrop-material",
      color: "#1e283b",
      emissive: new THREE.Color("#101726"),
      roughness: 0.85,
      metalness: 0.15,
    });
    (mat as unknown as { isPortalMaterial?: boolean }).isPortalMaterial = true;
    return mat;
  }, []);

  // 4. Dedicated Portal Swirl Shader Material
  const swirlMaterial = useMemo(() => {
    const mat = new THREE.ShaderMaterial({
      name: "portal-swirl-material",
      vertexShader: PORTAL_VERTEX_SHADER,
      fragmentShader: PORTAL_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uBoot: { value: isOnline ? 1.0 : 0.0 },
        uOpacity: { value: isOnline ? 1.0 : 0.0 },
        uColorA: { value: new THREE.Color(targetColor) },
        uColorB: { value: new THREE.Color(targetSecondaryColor) },
        uCenterColor: { value: new THREE.Color(targetCenterColor) },
        uDayFactor: { value: dayFactor },
      },
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
      toneMapped: false,
    });
    (mat as unknown as { isPortalMaterial?: boolean }).isPortalMaterial = true;
    return mat;
  }, [targetColor, targetSecondaryColor, targetCenterColor, dayFactor, isOnline]);

  swirlMatRef.current = swirlMaterial;

  // Preload target district chunk on boot or rising
  useMemo(() => {
    if ((isRising || isOnline) && targetDistrictId && onPreload) {
      onPreload(targetDistrictId);
    }
  }, [isRising, isOnline, targetDistrictId, onPreload]);

  // Frame animation loop: drives hatch slide, elevator vertical rise, and swirl reveal sequence
  useFrame((state, delta) => {
    const elapsed = state.clock.getElapsedTime();

    // Reset local state timer on state changes
    if (normState !== lastStateRef.current) {
      lastStateRef.current = normState;
      stateTimerRef.current = 0;
    }
    stateTimerRef.current += delta;
    const t = stateTimerRef.current;

    let doorElev = -5.8;
    let hatchOpen = 0.0;
    let swirlVisible = false;
    let swirlScale = 0.0;
    let swirlOpacity = 0.0;

    // =========================================================================
    // SEQUENCE 1: RISING / BOOTING
    // 0.0s - 1.8s: Door rises FIRST (hatch opens, frame & door rise ~1.8s) with NO swirl or glow disc (visible=false, scale 0)
    // 1.8s - 2.6s: Door stays elevated, swirl fades and scales in over ~0.8s, then ONLINE
    // =========================================================================
    if (normState === "RISING") {
      if (t <= 1.8) {
        // Stage 1: Door rises only. Swirl is strictly HIDDEN.
        const riseRatio = Math.min(1.0, t / 1.8);
        doorElev = -5.8 * (1.0 - riseRatio);
        hatchOpen = Math.min(1.0, t / 0.5); // Hatch opens quickly ahead of elevator
        swirlVisible = false;
        swirlScale = 0.0;
        swirlOpacity = 0.0;
      } else {
        // Stage 2: Rise has completed. Swirl scales and fades in over 0.8s.
        doorElev = 0.0;
        hatchOpen = 1.0;
        const swirlRatio = Math.min(1.0, (t - 1.8) / 0.8);
        swirlVisible = true;
        swirlScale = swirlRatio;
        swirlOpacity = swirlRatio;
      }
      localElevationRef.current = doorElev;
      localHatchOpenRef.current = hatchOpen;
    }
    // =========================================================================
    // SEQUENCE 2: ONLINE
    // Full elevation, full swirl active
    // =========================================================================
    else if (normState === "ONLINE") {
      doorElev = 0.0;
      hatchOpen = 1.0;
      swirlVisible = true;
      swirlScale = 1.0;
      swirlOpacity = 1.0;
      localElevationRef.current = 0.0;
      localHatchOpenRef.current = 1.0;
    }
    // =========================================================================
    // SEQUENCE 3: SINKING / SHUTDOWN
    // Reverse of rising: Swirl fades/scales out FIRST over ~0.8s, then door sinks over ~1.8s and hatch closes
    // =========================================================================
    else if (normState === "SINKING") {
      if (t <= 0.8) {
        // Stage 1: Swirl fades/scales out first. Door stays elevated.
        doorElev = 0.0;
        hatchOpen = 1.0;
        const fadeRatio = Math.max(0.0, 1.0 - t / 0.8);
        swirlVisible = fadeRatio > 0.001;
        swirlScale = fadeRatio;
        swirlOpacity = fadeRatio;
      } else {
        // Stage 2: Swirl is gone. Door sinks and hatch closes.
        swirlVisible = false;
        swirlScale = 0.0;
        swirlOpacity = 0.0;
        const sinkRatio = Math.min(1.0, (t - 0.8) / 1.8);
        doorElev = -5.8 * sinkRatio;
        hatchOpen = Math.max(0.0, 1.0 - (t - 1.6) / 0.8); // Hatch closes as elevator submerges
      }
      localElevationRef.current = doorElev;
      localHatchOpenRef.current = hatchOpen;
    }
    // =========================================================================
    // SEQUENCE 4: OFFLINE
    // Underground. If previously elevated upon mounting, smooth-sink down.
    // =========================================================================
    else {
      swirlVisible = false;
      swirlScale = 0.0;
      swirlOpacity = 0.0;

      if (localElevationRef.current > -5.7) {
        // Play smooth sink if door was elevated upon entering offline
        localElevationRef.current = THREE.MathUtils.damp(localElevationRef.current, -5.8, 3.5, delta);
        localHatchOpenRef.current = THREE.MathUtils.damp(localHatchOpenRef.current, 0.0, 3.0, delta);
      } else {
        localElevationRef.current = -5.8;
        localHatchOpenRef.current = 0.0;
      }
      doorElev = localElevationRef.current;
      hatchOpen = localHatchOpenRef.current;
    }

    // Apply transforms to Object3D meshes (0 React re-renders)
    if (elevatorRigRef.current) {
      elevatorRigRef.current.position.y = doorElev;
      elevatorRigRef.current.visible = doorElev > -5.7;
    }
    if (leftHatchDoorRef.current) {
      leftHatchDoorRef.current.position.x = -1.15 - hatchOpen * 2.2;
    }
    if (rightHatchDoorRef.current) {
      rightHatchDoorRef.current.position.x = 1.15 + hatchOpen * 2.2;
    }

    // Apply swirl visibility, scale, and shader uniforms
    if (swirlMeshRef.current) {
      swirlMeshRef.current.visible = swirlVisible;
      swirlMeshRef.current.scale.set(swirlScale, swirlScale, 1.0);
    }
    if (outerRingRef.current) {
      outerRingRef.current.visible = swirlVisible && swirlScale > 0.01;
      outerRingRef.current.scale.set(swirlScale, swirlScale, swirlScale);
      outerRingRef.current.rotation.z += delta * 0.7;
    }
    if (innerRingRef.current) {
      innerRingRef.current.visible = swirlVisible && swirlScale > 0.01;
      innerRingRef.current.scale.set(swirlScale, swirlScale, swirlScale);
      innerRingRef.current.rotation.z -= delta * 1.1;
    }

    if (swirlMatRef.current) {
      swirlMatRef.current.uniforms.uTime.value = elapsed;
      swirlMatRef.current.uniforms.uBoot.value = swirlScale;
      swirlMatRef.current.uniforms.uOpacity.value = swirlOpacity;
      swirlMatRef.current.uniforms.uDayFactor.value = dayFactor;
      swirlMatRef.current.uniforms.uColorA.value.set(targetColor);
      swirlMatRef.current.uniforms.uColorB.value.set(targetSecondaryColor);
      swirlMatRef.current.uniforms.uCenterColor.value.set(targetCenterColor);
    }

    // Expose live telemetry for acceptance test verification (E2E only)
    if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
      const win = window as unknown as { __portalRiseProgress?: Record<string, unknown> };
      if (!win.__portalRiseProgress) win.__portalRiseProgress = {};
      win.__portalRiseProgress[districtId] = {
        districtId,
        elevation: doorElev,
        hatchOpen,
        swirlVisible,
        swirlScale,
        swirlOpacity,
        stateTimer: t,
        normState,
      };
    }

    // Proximity / Entrance Trigger Evaluation
    const isDoorAccessible = (isOnline || (isRising && t >= 1.8)) && !isArrivalLocked;
    if (isDoorAccessible && onPortalEnter && playerPosRef?.current && effectiveTargetId) {
      const p = playerPosRef.current;
      const px = position[0];
      const py = position[1];
      const pz = position[2];

      const dx = p.x - px;
      const dz = p.z - pz;
      const cosR = Math.cos(-rotationY);
      const sinR = Math.sin(-rotationY);
      const localX = dx * cosR - dz * sinR;
      const localZ = dx * sinR + dz * cosR;
      const localY = p.y - py;

      // Doorway trigger volume: |localX| <= 1.2m, localY in [-0.2, 3.8], |localZ| <= 0.65m
      const inTrigger = Math.abs(localX) <= 1.2 && localY >= -0.2 && localY <= 3.8 && Math.abs(localZ) <= 0.65;

      if (inTrigger && !hasTriggeredEnter.current) {
        hasTriggeredEnter.current = true;
        travelLogger.logTrigger({
          event: "ENTER",
          districtId,
          targetDistrictId: effectiveTargetId,
          localPos: [localX, localY, localZ],
          playerPos: [p.x, p.y, p.z],
        });
        onPortalEnter(effectiveTargetId);
      } else if (!inTrigger && hasTriggeredEnter.current) {
        hasTriggeredEnter.current = false;
        travelLogger.logTrigger({
          event: "EXIT",
          districtId,
          targetDistrictId: effectiveTargetId,
          localPos: [localX, localY, localZ],
          playerPos: [p.x, p.y, p.z],
        });
      }
    }
  });

  return (
    <group
      name={`portal-group-${districtId}`}
      userData={{ isPortalGroup: true, portalId: districtId }}
      position={position}
      rotation={[0, rotationY, 0]}
    >
      {/* =========================================================================
          1. FLUSH GROUND HATCH ASSEMBLY (Solid walkable surface when closed)
         ========================================================================= */}
      {/* Solid Walkable Floor Collider when OFFLINE: 0 open pits, 0 fall risk */}
      {isOffline && (
        <RigidBody type="fixed" colliders={false} position={[0, -0.05, 0]}>
          <CuboidCollider args={[2.3, 0.1, 1.3]} />
        </RigidBody>
      )}

      {/* Ground Hatch Frame & Perimeter Hazard Border */}
      <mesh name="portal-hatch-frame" position={[0, 0.025, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4.8, 2.6]} />
        <meshStandardMaterial
          map={hazardTexture}
          roughness={0.8}
          metalness={0.4}
          polygonOffset={true}
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Left Hatch Sliding Door */}
      <group ref={leftHatchDoorRef} name="portal-hatch-left-group" position={[-1.15, 0.035, 0]}>
        <mesh name="portal-hatch-left-mesh" material={portalPanelMat} receiveShadow>
          <boxGeometry args={[2.25, 0.06, 2.35]} />
        </mesh>
        <mesh name="portal-hatch-left-plate" position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.2, 2.3]} />
          <meshStandardMaterial
            color="#1e293b"
            emissive="#101726"
            roughness={0.9}
            polygonOffset={true}
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>
      </group>

      {/* Right Hatch Sliding Door */}
      <group ref={rightHatchDoorRef} name="portal-hatch-right-group" position={[1.15, 0.035, 0]}>
        <mesh name="portal-hatch-right-mesh" material={portalPanelMat} receiveShadow>
          <boxGeometry args={[2.25, 0.06, 2.35]} />
        </mesh>
        <mesh name="portal-hatch-right-plate" position={[0, 0.035, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[2.2, 2.3]} />
          <meshStandardMaterial
            color="#1e293b"
            emissive="#101726"
            roughness={0.9}
            polygonOffset={true}
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>
      </group>

      {/* =========================================================================
          2. ELEVATOR PORTAL RIG (Rises from y = -5.8m to y = 0.0m upon activation)
         ========================================================================= */}
      <group ref={elevatorRigRef} name="portal-elevator-rig" position={[0, isOnline ? 0 : -5.8, 0]} visible={!isOffline}>
        {/* Arch Pillars with Rapier Colliders when portal is elevated */}
        {(isOnline || isRising) && (
          <RigidBody type="fixed" colliders={false}>
            {/* Left Pillar Collider */}
            <CuboidCollider args={[0.45, 2.5, 0.6]} position={[-1.85, 2.5, 0]} />
            {/* Right Pillar Collider */}
            <CuboidCollider args={[0.45, 2.5, 0.6]} position={[1.85, 2.5, 0]} />
            {/* Top Lintel Collider */}
            <CuboidCollider args={[2.3, 0.45, 0.6]} position={[0, 4.85, 0]} />
            {/* Doorway Sensor Collider */}
            <CuboidCollider
              sensor
              args={[1.2, 2.1, 0.65]}
              position={[0, 2.1, 0]}
              onIntersectionEnter={() => {
                const isAccessible =
                  (isOnline || (isRising && stateTimerRef.current >= 1.8)) &&
                  !isArrivalLocked;
                if (
                  isAccessible &&
                  onPortalEnter &&
                  effectiveTargetId &&
                  !hasTriggeredEnter.current
                ) {
                  hasTriggeredEnter.current = true;
                  travelLogger.logTrigger({
                    event: "ENTER",
                    districtId,
                    targetDistrictId: effectiveTargetId,
                    localPos: [0, 2.1, 0],
                    playerPos: playerPosRef?.current
                      ? [
                          playerPosRef.current.x,
                          playerPosRef.current.y,
                          playerPosRef.current.z,
                        ]
                      : [0, 0, 0],
                  });
                  onPortalEnter(effectiveTargetId);
                }
              }}
            />
          </RigidBody>
        )}

        {/* Heavy Industrial Arch Pillars */}
        <mesh name="portal-pillar-left" position={[-1.85, 2.4, 0]} material={portalFrameMat} receiveShadow>
          <boxGeometry args={[0.9, 4.8, 1.1]} />
        </mesh>
        <mesh name="portal-pillar-right" position={[1.85, 2.4, 0]} material={portalFrameMat} receiveShadow>
          <boxGeometry args={[0.9, 4.8, 1.1]} />
        </mesh>

        {/* Pillar Accent Light Ribs (Emissive portal glow within light budget) */}
        <mesh name="portal-accent-rib-left" position={[-1.85, 2.4, 0.56]}>
          <boxGeometry args={[0.1, 4.5, 0.04]} />
          <meshStandardMaterial
            color={targetColor}
            emissive={targetColor}
            emissiveIntensity={isOnline ? 2.5 : 0.2}
          />
        </mesh>
        <mesh name="portal-accent-rib-right" position={[1.85, 2.4, 0.56]}>
          <boxGeometry args={[0.1, 4.5, 0.04]} />
          <meshStandardMaterial
            color={targetColor}
            emissive={targetColor}
            emissiveIntensity={isOnline ? 2.5 : 0.2}
          />
        </mesh>

        {/* Top Lintel Arch Beam */}
        <mesh name="portal-top-lintel" position={[0, 4.8, 0]} material={portalFrameMat} receiveShadow>
          <boxGeometry args={[4.6, 0.8, 1.1]} />
        </mesh>

        {/* Destination Signboard Plate mounted on Lintel Face */}
        <mesh name="portal-sign-plate" position={[0, 4.8, 0.56]} material={portalPanelMat}>
          <boxGeometry args={[3.4, 0.65, 0.06]} />
        </mesh>
        <mesh name="portal-sign-screen" position={[0, 4.8, 0.60]}>
          <planeGeometry args={[3.36, 0.62]} />
          <meshBasicMaterial
            map={signTexture}
            toneMapped={false}
            polygonOffset={true}
            polygonOffsetFactor={-1}
            polygonOffsetUnits={-1}
          />
        </mesh>

        {/* Portal Doorway Surface (3.0m x 4.2m) with Swirling Vortex Shader */}
        <mesh ref={swirlMeshRef} name="portal-swirl-mesh" position={[0, 2.1, 0.0]} material={swirlMaterial} visible={false}>
          <planeGeometry args={[3.0, 4.2]} />
        </mesh>

        {/* Swirling Concentric Neon Torus Rings (depthWrite=false on the glow only) */}
        <mesh ref={outerRingRef} name="portal-outer-ring" position={[0, 2.1, 0.03]} visible={false}>
          <torusGeometry args={[1.35, 0.06, 16, 48]} />
          <meshStandardMaterial
            color={targetColor}
            emissive={targetColor}
            emissiveIntensity={2.5}
            roughness={0.2}
            transparent
            depthWrite={false}
          />
        </mesh>
        <mesh ref={innerRingRef} name="portal-inner-ring" position={[0, 2.1, 0.05]} visible={false}>
          <torusGeometry args={[1.15, 0.05, 16, 48]} />
          <meshStandardMaterial
            color={targetSecondaryColor}
            emissive={targetSecondaryColor}
            emissiveIntensity={2.5}
            roughness={0.2}
            transparent
            depthWrite={false}
          />
        </mesh>

        {/* =========================================================================
            3. SOLID ARCHITECTURAL BACKDROP (Zero view behind door, 0 sky voids)
           ========================================================================= */}
        <RigidBody type="fixed" colliders={false} position={[0, 2.8, -0.7]}>
          {(isOnline || isRising) && <CuboidCollider args={[2.7, 2.8, 0.6]} />}
          {/* Main Rear Bulkhead Block */}
          <mesh name="portal-rear-bulkhead" material={portalBackdropMat} receiveShadow>
            <boxGeometry args={[5.4, 5.6, 1.2]} />
          </mesh>
          {/* Solid Back Plate right behind the swirl mesh (0.15m behind door) */}
          <mesh name="portal-rear-backplate" position={[0, -0.7, 0.55]} material={portalBackdropMat}>
            <boxGeometry args={[3.1, 4.3, 0.15]} />
          </mesh>
        </RigidBody>
      </group>
    </group>
  );
}
