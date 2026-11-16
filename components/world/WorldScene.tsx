"use client";

import { useState, useRef, Suspense, useEffect, useCallback, lazy } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerformanceMonitor } from "@react-three/drei";
import StationaryStars from "./StationaryStars";
import NaturalSkyDome, { SKY_DISTRICT_CONFIGS } from "./NaturalSkyDome";
import { Physics } from "@react-three/rapier";
import * as THREE from "three";

import CharacterController, { InteractionTarget } from "./CharacterController";
import WorldHUD from "./WorldHUD";
import WorldMinimap from "./WorldMinimap";
import InteractionOverlay from "./InteractionOverlay";
import FastTravelOverlay from "./FastTravelOverlay";
import PortalTransitionOverlay from "./PortalTransitionOverlay";
import DynamicWorldLighting from "./DynamicWorldLighting";
import BillboardOverlay from "./BillboardOverlay";
import WorldContextMenu from "./WorldContextMenu";
import Target3DIndicator from "./Target3DIndicator";
import InputBlocker from "./InputBlocker";
import { inputLockStore } from "@/lib/world/inputLockStore";
import DebugInteractOverlay from "./DebugInteractOverlay";
import InteractDebugVisualizer from "./InteractDebugVisualizer";
import { interactionManager } from "@/lib/world/interactionManager";
import { useCurrentDistrict, districtStore } from "@/lib/world/districtStore";
import { travelLogger } from "@/lib/world/travelLogger";
import SleepFadeOverlay from "./SleepFadeOverlay";
import WorldLoadingScreen from "./WorldLoadingScreen";
import DeviceBenchmarkPrompt from "./DeviceBenchmarkPrompt";
import DebugStateOverlay from "./DebugStateOverlay";
import { RenderAuditController, RenderAuditOverlay } from "./RenderAudit";
import { PerfHUD, PerfReporter } from "./PerfMonitor";
import { WORLD_DISTRICTS, DistrictConfig } from "./worldConfig";
import {
  PortalState,
  PortalFramingDef,
  PORTAL_FRAMING_CONFIG,
  normalizePortalState,
} from "./portalState";

// Lazy-load district scene modules
const CityBlock = lazy(() => import("./CityBlock"));
const ArcadeDistrict = lazy(() => import("./ArcadeDistrict"));
const CommsTowerDistrict = lazy(() => import("./CommsTowerDistrict"));
const TechFoundryDistrict = lazy(() => import("./TechFoundryDistrict"));
const GreenValleyDistrict = lazy(() => import("./GreenValleyDistrict"));

// Helper to preload district chunks
const preloadDistrict = (districtId: string) => {
  if (districtId === "arcade") {
    import("./ArcadeDistrict");
  } else if (districtId === "city") {
    import("./CityBlock");
  } else if (districtId === "contact") {
    import("./CommsTowerDistrict");
  } else if (districtId === "skills") {
    import("./TechFoundryDistrict");
  } else if (districtId === "green-valley" || districtId === "valley") {
    import("./GreenValleyDistrict");
  }
};

// 3D Scene Frame Throttler (reduces background 3D update rate when game or modal window is open)
function FrameThrottler({ throttled }: { throttled: boolean }) {
  const { setFrameloop } = useThree();
  useEffect(() => {
    if (throttled) {
      setFrameloop("demand");
    } else {
      setFrameloop("always");
    }
  }, [throttled, setFrameloop]);
  return null;
}

// 3D Scene Portal State Machine Controller (Drives uBoot 0 -> 1 in 1.8s, shutdown in 1.0s, auto-shutdown after 60s or >30m)
function PortalStateMachineController({
  portalState,
  setPortalState,
  activePortalId,
  setActivePortalId,
  uBoot,
  setUBoot,
  setOnlineCountdown,
}: {
  portalState: PortalState;
  setPortalState: (s: PortalState) => void;
  activePortalId: string | null;
  setActivePortalId: (id: string | null) => void;
  uBoot: number;
  setUBoot: React.Dispatch<React.SetStateAction<number>>;
  setOnlineCountdown: React.Dispatch<React.SetStateAction<number>>;
}) {
  const onlineTimerRef = useRef(0);
  const risingTimerRef = useRef(0);
  const normState = normalizePortalState(portalState);

  useFrame((_, delta) => {
    // 1. RISING / BOOTING: 2.6 seconds (1.8s door rise, 0.8s swirl fade in)
    if (normState === "RISING") {
      risingTimerRef.current += delta;

      // 4-Second Watchdog for stuck rising
      if (risingTimerRef.current > 4.0) {
        console.warn("[Watchdog] Portal rising stuck for > 4.0s. Returning to OFFLINE.");
        setPortalState("OFFLINE");
        setActivePortalId(null);
        setUBoot(0);
        risingTimerRef.current = 0;
        return;
      }

      setUBoot((prev) => {
        const next = Math.min(1.0, prev + delta / 2.6);
        if (next >= 1.0) {
          setPortalState("ONLINE");
          onlineTimerRef.current = 0;
          risingTimerRef.current = 0;
          setOnlineCountdown(60);
        }
        return next;
      });
    }
    // 2. SINKING / SHUTTING_DOWN: 2.6 seconds (0.8s swirl fade out, 1.8s door sink)
    else if (normState === "SINKING") {
      setUBoot((prev) => {
        const next = Math.max(0.0, prev - delta / 2.6);
        if (next <= 0.0) {
          setPortalState("OFFLINE");
          setActivePortalId(null);
          onlineTimerRef.current = 0;
          risingTimerRef.current = 0;
          setOnlineCountdown(60);
        }
        return next;
      });
    }
    // 3. ONLINE: auto-shutdown after 60s unused
    else if (normState === "ONLINE" && activePortalId) {
      onlineTimerRef.current += delta;
      const remaining = Math.max(0, Math.ceil(60.0 - onlineTimerRef.current));
      setOnlineCountdown(remaining);

      // Auto-shutdown check
      if (onlineTimerRef.current >= 60.0) {
        setPortalState("SINKING");
      }
    } else {
      risingTimerRef.current = 0;
    }

    // Expose live portal debug state to window for acceptance testing (E2E only)
    if (
      typeof window !== "undefined" &&
      (process.env.NEXT_PUBLIC_E2E ||
        window.location.search.includes("debug") ||
        window.location.search.includes("e2e"))
    ) {
      (window as unknown as { __portalState?: unknown }).__portalState = {
        portalState,
        normState,
        activePortalId,
        uBoot,
        isOnline: normState === "ONLINE",
        isRising: normState === "RISING",
        isOffline: normState === "OFFLINE",
        isSinking: normState === "SINKING",
        onlineTimer: onlineTimerRef.current,
        countdownSeconds: Math.max(0, Math.ceil(60.0 - onlineTimerRef.current)),
      };
      (window as unknown as { __triggerPortalRetarget?: (targetId: string) => void }).__triggerPortalRetarget = (targetId: string) => {
        if (normState === "ONLINE") {
          setActivePortalId(targetId);
          onlineTimerRef.current = 0;
          setOnlineCountdown(60);
        }
      };
      (window as unknown as { __fastForwardPortalTimer?: (sec: number) => void }).__fastForwardPortalTimer = (sec: number) => {
        onlineTimerRef.current += sec;
      };
      (window as unknown as { __setPortalStateDirect?: (st: PortalState, targetId?: string) => void }).__setPortalStateDirect = (st: PortalState, targetId?: string) => {
        setPortalState(st);
        if (targetId !== undefined) setActivePortalId(targetId);
        if (st === "ONLINE") {
          setUBoot(1);
          onlineTimerRef.current = 0;
        } else if (st === "OFFLINE" || st === "OFF") {
          setUBoot(0);
          onlineTimerRef.current = 0;
          risingTimerRef.current = 0;
        } else if (st === "RISING") {
          setUBoot(0);
          risingTimerRef.current = 0;
        }
      };
      (window as unknown as { __triggerPortalRise?: (targetId: string) => void }).__triggerPortalRise = (targetId: string) => {
        setPortalState("RISING");
        setActivePortalId(targetId);
        setUBoot(0);
        risingTimerRef.current = 0;
      };
    }
  });

  return null;
}

// Inner 3D component driving the dynamic Natural Sky Dome, Sun/Moon, Fog, and Lighting continuously
// Includes seamless mood crossfading between City and Arcade districts
function DayNightLighting({
  timeOfDayRef,
  onDayNightChange,
  isTimeFrozen,
  dayFactorOverrideRef,
  currentDistrict = "city",
  playerPosRef,
  renderDebugFlags,
  dayFactorState,
  isSleeping = false,
  onSleepComplete,
}: {
  timeOfDayRef: React.MutableRefObject<number>;
  onDayNightChange: (dayFactor: number, timeVal: number) => void;
  isTimeFrozen?: React.MutableRefObject<boolean>;
  dayFactorOverrideRef?: React.MutableRefObject<number | null>;
  currentDistrict?: string;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  renderDebugFlags?: {
    nofrustumcull: boolean;
    noshadows: boolean;
    nopost: boolean;
    lodoff: boolean;
    nofog: boolean;
  };
  dayFactorState: number;
  isSleeping?: boolean;
  onSleepComplete?: () => void;
}) {
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);

  const lastUiUpdate = useRef(0);

  // Direction and horizon vectors provided by NaturalSkyDome
  const sunDirRef = useRef(new THREE.Vector3(0, 1, 0));
  const moonDirRef = useRef(new THREE.Vector3(0, -1, 0));
  const horizonColorRef = useRef(new THREE.Color("#cbe0f4"));

  const handleHorizonComputed = useCallback(
    (horizon: THREE.Color, sunDir: THREE.Vector3, moonDir: THREE.Vector3) => {
      horizonColorRef.current.copy(horizon);
      sunDirRef.current.copy(sunDir);
      moonDirRef.current.copy(moonDir);
    },
    []
  );

  // Pre-allocated colors for smooth interpolation
  const daySunColor = useRef(new THREE.Color("#fffdf5"));
  const sunsetSunColor = useRef(new THREE.Color("#f97316"));
  const nightMoonColor = useRef(new THREE.Color("#93c5fd"));

  const dayHemiSky = useRef(new THREE.Color("#bae6fd"));
  const nightHemiSky = useRef(new THREE.Color("#82a4d4")); // Luminous cool celestial night bounce (visibility floor >= 0.18)
  const duskHemiSky = useRef(new THREE.Color("#f59e0b"));  // Warm amber horizon bounce

  // Ambient fill colors with visibility floor (guarantees >= 0.18 luminance everywhere)
  const nightAmbientColor = useRef(new THREE.Color("#8fa6c2")); // Cool moonlight ambient
  const dayAmbientColor = useRef(new THREE.Color("#a4b9d2"));   // Balanced daytime ambient
  const ambientColorScratch = useRef(new THREE.Color());

  // District Mood Factor (Arcade cyber mood vs standard)
  const districtMoodFactor = useRef(currentDistrict === "arcade" ? 1.0 : 0.0);

  // Pre-allocated scratch objects to eliminate per-frame GC allocations
  const lightDirScratch = useRef(new THREE.Vector3());
  const lightColScratch = useRef(new THREE.Color());
  const hemiSkyScratch = useRef(new THREE.Color());
  const arcadeSkyTint = useRef(new THREE.Color("#38bdf8"));
  const groundColScratch = useRef(new THREE.Color());
  const groundNightCol = useRef(new THREE.Color("#5b718c"));
  const groundDayCol = useRef(new THREE.Color("#8295ad"));
  const groundArcadeCol = useRef(new THREE.Color("#566e8c"));

  // Continuous 4.0s Sleep Timelapse Animation State
  const sleepAnimState = useRef<{
    wasSleeping: boolean;
    startTime: number;
    startDayFactor: number;
    targetDayFactor: number;
    startTimeVal: number;
    targetTimeVal: number;
  }>({
    wasSleeping: false,
    startTime: 0,
    startDayFactor: 1,
    targetDayFactor: 0,
    startTimeVal: 0.25,
    targetTimeVal: 0.75,
  });

  useFrame((state, delta) => {
    if (
      typeof window !== "undefined" &&
      (process.env.NEXT_PUBLIC_E2E ||
        window.location.search.includes("debug") ||
        window.location.search.includes("e2e"))
    ) {
      if (!(window as unknown as { __threeScene?: unknown }).__threeScene) {
        (window as unknown as { __threeScene: THREE.Scene }).__threeScene = state.scene;
      }
      if (!(window as unknown as { __THREE?: unknown }).__THREE) {
        (window as unknown as { __THREE: typeof THREE }).__THREE = THREE;
      }
      if (!(window as unknown as { __threeCamera?: unknown }).__threeCamera) {
        (window as unknown as { __threeCamera: THREE.Camera }).__threeCamera = state.camera;
      }
      if (!(window as unknown as { __threeRenderer?: unknown }).__threeRenderer) {
        (window as unknown as { __threeRenderer: THREE.WebGLRenderer }).__threeRenderer = state.gl;
      }
    }

    // 1. Advance automatic drift or continuous sleep timelapse
    let dayFactor = dayFactorState;
    let t = timeOfDayRef.current;

    if (isSleeping) {
      if (!sleepAnimState.current.wasSleeping) {
        sleepAnimState.current.wasSleeping = true;
        sleepAnimState.current.startTime = performance.now();
        sleepAnimState.current.startDayFactor = dayFactorState;
        const targetDay = dayFactorState < 0.5;
        sleepAnimState.current.targetDayFactor = targetDay ? 1.0 : 0.0;
        sleepAnimState.current.startTimeVal = timeOfDayRef.current;
        sleepAnimState.current.targetTimeVal = targetDay ? 0.25 : 0.75;
      }

      // Smooth cosine easing over 1600ms duration (smooth and responsive!)
      const elapsed = performance.now() - sleepAnimState.current.startTime;
      const progress = Math.min(1.0, elapsed / 1600);
      const ease = 0.5 - 0.5 * Math.cos(Math.PI * progress);
      dayFactor = THREE.MathUtils.lerp(
        sleepAnimState.current.startDayFactor,
        sleepAnimState.current.targetDayFactor,
        ease
      );
      t = THREE.MathUtils.lerp(
        sleepAnimState.current.startTimeVal,
        sleepAnimState.current.targetTimeVal,
        ease
      );

      timeOfDayRef.current = t;
      if (dayFactorOverrideRef) dayFactorOverrideRef.current = dayFactor;
      onDayNightChange(dayFactor, t);

      if (progress >= 1.0) {
        sleepAnimState.current.wasSleeping = false;
        if (dayFactorOverrideRef) dayFactorOverrideRef.current = null;
        if (onSleepComplete) onSleepComplete();
      }
    } else {
      sleepAnimState.current.wasSleeping = false;
      if (!isTimeFrozen?.current) {
        timeOfDayRef.current = (timeOfDayRef.current + delta / 600) % 1.0;
      }
      t = timeOfDayRef.current;
      const rawSin = Math.sin(t * Math.PI * 2);
      const u = (rawSin + 1) / 2;
      const computedDf = u * u * (3 - 2 * u);
      dayFactor =
        dayFactorOverrideRef?.current !== null && dayFactorOverrideRef?.current !== undefined
          ? dayFactorOverrideRef.current
          : computedDf;
    }

    // 2. Dusk/Dawn twilight factor (peaks when sun is on horizon at dayFactor ~ 0.5)
    const twilightDist = Math.abs(dayFactor - 0.5) / 0.22;
    const twilightFactor = Math.max(0.0, 1.0 - twilightDist);
    const smoothTwilight = twilightFactor * twilightFactor * (3.0 - 2.0 * twilightFactor);

    // 3. Smooth Zone Mood Crossfade
    const targetMood = currentDistrict === "arcade" ? 1.0 : 0.0;
    districtMoodFactor.current = THREE.MathUtils.damp(
      districtMoodFactor.current,
      targetMood,
      1.5,
      delta
    );

    // 4. Directional Light: Crossfade between Sun (day) and Moon (night)
    // Only 1 shadow-casting directional light in scene
    const sunWeight = THREE.MathUtils.smoothstep(dayFactor, 0.40, 0.60);
    lightDirScratch.current.copy(moonDirRef.current).lerp(sunDirRef.current, sunWeight).normalize();

    if (dirLightRef.current) {
      const p = playerPosRef?.current;
      const px = p ? p.x : 0;
      const py = p ? p.y : 0;
      const pz = p ? p.z : 0;

      // Snap shadow camera target to texel increments (frustum 14m / 1024) to prevent shadow edge shimmer
      const shadowTexelSize = 14 / 1024;
      const snappedX = Math.round(px / shadowTexelSize) * shadowTexelSize;
      const snappedZ = Math.round(pz / shadowTexelSize) * shadowTexelSize;

      dirLightRef.current.target.position.set(snappedX, py + 0.8, snappedZ);
      dirLightRef.current.target.updateMatrixWorld();

      const lightY = Math.max(14, Math.abs(lightDirScratch.current.y) * 36);
      dirLightRef.current.position.set(
        snappedX + lightDirScratch.current.x * 28,
        py + lightY,
        snappedZ + lightDirScratch.current.z * 28
      );

      // Light color smoothly transitions from cool moon to warm sunset to brilliant day
      lightColScratch.current.lerpColors(nightMoonColor.current, daySunColor.current, sunWeight);
      if (sunWeight > 0.05 && sunWeight < 0.95) {
        lightColScratch.current.lerp(sunsetSunColor.current, smoothTwilight * 0.45);
      }
      dirLightRef.current.color.copy(lightColScratch.current);

      // Balanced directional light intensity: soft moonlight at night, crisp sunlight at day
      dirLightRef.current.intensity = THREE.MathUtils.lerp(0.95, 2.50, sunWeight);
    }

    // 5. Ambient Light: Clear midnight ambient with natural daytime fill
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(0.68, 0.95, dayFactor);
      ambientColorScratch.current.lerpColors(
        nightAmbientColor.current,
        dayAmbientColor.current,
        dayFactor
      );
      ambientLightRef.current.color.copy(ambientColorScratch.current);
    }

    // 6. Hemisphere Lighting: Balanced sky & ground bounce
    if (hemiLightRef.current) {
      const nightHemiIntensity = THREE.MathUtils.lerp(1.15, 1.35, districtMoodFactor.current);
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(nightHemiIntensity, 1.85, dayFactor);

      hemiSkyScratch.current.lerpColors(
        nightHemiSky.current,
        dayHemiSky.current,
        dayFactor
      );
      hemiSkyScratch.current.lerp(duskHemiSky.current, smoothTwilight * 0.4);
      hemiSkyScratch.current.lerp(arcadeSkyTint.current, districtMoodFactor.current * 0.4);
      hemiLightRef.current.color.copy(hemiSkyScratch.current);

      // Ground bounce
      groundColScratch.current.lerpColors(
        groundNightCol.current,
        groundDayCol.current,
        dayFactor
      );
      groundColScratch.current.lerp(groundArcadeCol.current, districtMoodFactor.current * 0.5);
      hemiLightRef.current.groundColor.copy(groundColScratch.current);
    }

    // 7. Dynamic Camera Tone Mapping Exposure: Calibrated for ACESFilmicToneMapping (~1.42 - 1.55)
    state.gl.toneMappingExposure = THREE.MathUtils.lerp(1.42, 1.55, dayFactor);

    // 8. Dynamic Fog & Background Seam-Free Blend with Sky Horizon
    const distConfig = SKY_DISTRICT_CONFIGS[currentDistrict] || SKY_DISTRICT_CONFIGS.valley;
    state.gl.setClearColor(horizonColorRef.current, 1);
    state.scene.background = horizonColorRef.current;

    if (process.env.NEXT_PUBLIC_E2E && renderDebugFlags?.nofog) {
      if (state.scene.fog) state.scene.fog = null;
    } else if (state.scene.fog instanceof THREE.Fog) {
      state.scene.fog.color.copy(horizonColorRef.current);
      state.scene.fog.near = THREE.MathUtils.lerp(distConfig.fogNearNight, distConfig.fogNearDay, dayFactor);
      state.scene.fog.far = THREE.MathUtils.lerp(distConfig.fogFarNight, distConfig.fogFarDay, dayFactor);
    }

    // 9. Throttled UI update (at most 10 times per second = 100ms interval)
    const now = state.clock.getElapsedTime();
    if (now - lastUiUpdate.current >= 0.1) {
      lastUiUpdate.current = now;
      onDayNightChange(dayFactor, t);
    }
  });

  return (
    <>
      {/* 1 Ambient Light (Rig Visibility Floor) */}
      <ambientLight ref={ambientLightRef} intensity={1.15} color="#6882a8" />

      {/* 1 Hemisphere Light (Sky & Ground bounce) */}
      <hemisphereLight ref={hemiLightRef} args={["#bae6fd", "#5c708a", 2.8]} />

      {/* Exactly 1 Shadow Directional Light (Sun by day / Moon by night) */}
      <directionalLight
        ref={dirLightRef}
        position={[25, 45, 20]}
        intensity={2.2}
        castShadow={!renderDebugFlags?.noshadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={0.5}
        shadow-camera-far={60}
        shadow-bias={-0.0001}
        shadow-normalBias={0.02}
      />

      {/* Natural Sky Dome (Single draw call, direction-space sun/moon, 2-layer tileable clouds) */}
      <NaturalSkyDome
        dayFactor={dayFactorState}
        currentDistrict={currentDistrict}
        onHorizonComputed={handleHorizonComputed}
      />

      {/* Stationary Stars (Seed-fixed, camera position follower, fades in only below -6 deg) */}
      <StationaryStars dayFactor={dayFactorState} />
    </>
  );
}

function RenderDebugController({
  renderFlags,
}: {
  renderFlags: {
    nofrustumcull: boolean;
    noshadows: boolean;
    nopost: boolean;
    lodoff: boolean;
    nofog: boolean;
  };
}) {
  const { scene, gl, camera } = useThree();

  useFrame(() => {
    if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
      if (renderFlags.nofrustumcull) {
        scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.frustumCulled = false;
          }
        });
      }
      if (renderFlags.noshadows && gl.shadowMap.enabled) {
        gl.shadowMap.enabled = false;
      }
      if (renderFlags.nofog && scene.fog) {
        scene.fog = null;
      }

      if (!(window as unknown as { __getRenderInfo?: () => unknown }).__getRenderInfo) {
        (window as unknown as { __getRenderInfo: () => unknown }).__getRenderInfo = () => ({
          calls: gl.info.render.calls,
          triangles: gl.info.render.triangles,
          lines: gl.info.render.lines,
          points: gl.info.render.points,
        });
      }

      if (!(window as unknown as { __countVisibleInstancedMeshes?: () => unknown }).__countVisibleInstancedMeshes) {
        (window as unknown as { __countVisibleInstancedMeshes: () => { count: number; details: Record<string, boolean> } }).__countVisibleInstancedMeshes = () => {
          const frustum = new THREE.Frustum();
          const projScreenMatrix = new THREE.Matrix4();
          projScreenMatrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
          frustum.setFromProjectionMatrix(projScreenMatrix);

          let visibleCount = 0;
          const details: Record<string, boolean> = {};

          scene.traverse((obj) => {
            if ((obj as THREE.InstancedMesh).isInstancedMesh) {
              const mesh = obj as THREE.InstancedMesh;
              let isVisible = false;
              if (mesh.boundingSphere) {
                const sphere = mesh.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
                isVisible = frustum.intersectsSphere(sphere);
              } else if (mesh.geometry.boundingSphere) {
                const sphere = mesh.geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
                isVisible = frustum.intersectsSphere(sphere);
              }
              const key = mesh.name || `${mesh.parent?.name || "inst"}_${mesh.id}`;
              details[key] = isVisible;
              if (isVisible) visibleCount++;
            }
          });

          return { count: visibleCount, details };
        };
      }
    }
  });

  return null;
}

export default function WorldScene() {
  const containerRef = useRef<HTMLDivElement>(null);

  // Global timeOfDay: start in daytime at 0.25 (12:00 PM High Noon)
  const timeOfDayRef = useRef(0.25);
  const dayFactorOverrideRef = useRef<number | null>(null);
  const isTimeFrozen = useRef(false);
  const playerPosRef = useRef(new THREE.Vector3(0, 1.2, 0));
  const camYawRef = useRef(0);

  const [timeOfDayState, setTimeOfDayState] = useState(0.25);
  const [dayFactorState, setDayFactorState] = useState(1.0);

  // Pixel ratio quality scaling
  const [dpr, setDpr] = useState(1.5);

  // Scene Manager: Single Source of Truth for currentDistrict (Rule 5 & Lifecycle)
  const currentDistrict = useCurrentDistrict();

  // Portal State Machine (OFFLINE, RISING, ONLINE, SINKING)
  const [activePortalId, setActivePortalId] = useState<string | null>(null);
  const [portalState, setPortalState] = useState<PortalState>("OFFLINE");
  const [uBoot, setUBoot] = useState<number>(0);
  const [onlineCountdown, setOnlineCountdown] = useState<number>(60);
  const [isArrivalLocked, setIsArrivalLocked] = useState<boolean>(false);
  const [portalFramingTarget, setPortalFramingTarget] = useState<PortalFramingDef | null>(null);

  // Portal transition states
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [transitionTarget, setTransitionTarget] = useState<DistrictConfig | null>(null);
  const [transitionProgress, setTransitionProgress] = useState(0);

  // Interaction states
  const [isBillboardOpen, setIsBillboardOpen] = useState(false);
  const [isBillboardViewOnly, setIsBillboardViewOnly] = useState(false);
  const [viewDist, setViewDist] = useState<number | undefined>(undefined);
  const [canInteractBillboard, setCanInteractBillboard] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  // Native React props for character teleportation and watchdog recovery
  const [teleportTarget, setTeleportTarget] = useState<{ pos: [number, number, number]; facing: number; id: number } | null>(null);
  const [forceCompleteArrivalToken, setForceCompleteArrivalToken] = useState<number>(0);
  const isArrivalLockedRef = useRef<boolean>(false);

  // Custom Interaction states (Cabinets, Pods, Signs)
  const [activeInteraction, setActiveInteraction] = useState<InteractionTarget | null>(null);
  const [isFastTravelOpen, setIsFastTravelOpen] = useState(false);

  // Rule 4: Control Handover & Mode Memory (LOOK vs FREE)
  const previousModeRef = useRef<"LOOK" | "FREE">("FREE");

  // Keep previousModeRef updated during free play
  const handlePointerLockChange = useCallback(
    (locked: boolean) => {
      setIsPointerLocked(locked);
      const isAnyPanelOpen = Boolean(
        activeInteraction || isFastTravelOpen || isBillboardOpen || portalFramingTarget
      );
      if (!isAnyPanelOpen) {
        previousModeRef.current = locked ? "LOOK" : "FREE";
      }
    },
    [activeInteraction, isFastTravelOpen, isBillboardOpen, portalFramingTarget]
  );

  const handleCloseInteraction = useCallback((reason: "esc" | "gesture" = "gesture") => {
    setActiveInteraction(null);
    setIsFastTravelOpen(false);
    if (playerPosRef.current) {
      interactionManager.setPanelOpen(false, playerPosRef.current);
    } else {
      interactionManager.setPanelOpen(false);
    }

    if (reason === "gesture" && previousModeRef.current === "LOOK") {
      try {
        const canvas = document.querySelector("canvas");
        const res = canvas?.requestPointerLock() as unknown as Promise<void> | undefined;
        if (res && typeof res.catch === "function") {
          res.catch(() => {});
        }
      } catch {}
    }
    previousModeRef.current = "FREE";
  }, []);

  const handleToggleBillboard = useCallback(
    (open: boolean, reason: "esc" | "gesture" = "gesture") => {
      if (open) {
        const isLocked = Boolean(document.pointerLockElement);
        previousModeRef.current = isLocked ? "LOOK" : "FREE";
        if (isLocked && typeof document !== "undefined") {
          document.exitPointerLock();
        }
        setIsBillboardOpen(true);
        interactionManager.setPanelOpen(true);
      } else {
        setIsBillboardOpen(false);
        if (playerPosRef.current) {
          interactionManager.setPanelOpen(false, playerPosRef.current);
        } else {
          interactionManager.setPanelOpen(false);
        }
        if (reason === "gesture" && previousModeRef.current === "LOOK") {
          try {
            const canvas = document.querySelector("canvas");
            const res = canvas?.requestPointerLock() as unknown as Promise<void> | undefined;
            if (res && typeof res.catch === "function") {
              res.catch(() => {});
            }
          } catch {}
        }
        previousModeRef.current = "FREE";
      }
    },
    []
  );

  const handleCloseBillboard = useCallback((reason: "esc" | "gesture" = "gesture") => {
    handleToggleBillboard(false, reason);
  }, [handleToggleBillboard]);

  // Sleep sequence states
  const [isSleeping, setIsSleeping] = useState(false);
  const [isSitting, setIsSitting] = useState(false);
  const [targetIsDay, setTargetIsDay] = useState(false);

  // Debug flags (?debug=colliders, ?debug=perf, ?time=, ?freeze=true)
  const [isDebugColliders, setIsDebugColliders] = useState(false);
  const [isDebugPerf, setIsDebugPerf] = useState(false);
  const [isPointerLocked, setIsPointerLocked] = useState(false);
  const [renderDebugFlags, setRenderDebugFlags] = useState<{
    nofrustumcull: boolean;
    noshadows: boolean;
    nopost: boolean;
    lodoff: boolean;
    nofog: boolean;
  }>({
    nofrustumcull: false,
    noshadows: false,
    nopost: false,
    lodoff: false,
    nofog: false,
  });

  // Ensure DOM root maintains dark class and cleans up any stray light class
  useEffect(() => {
    document.documentElement.classList.remove("light");
    document.documentElement.classList.add("dark");
    return () => {
      document.documentElement.classList.remove("light");
      document.documentElement.classList.add("dark");
    };
  }, []);

  // Apply locked in-world UI palette CSS variables on mount (never changes with dayFactor)
  useEffect(() => {
    if (containerRef.current) {
      const style = containerRef.current.style;
      style.setProperty("--world-ui-bg", "rgba(11, 18, 32, 0.96)");
      style.setProperty("--world-ui-surface", "#131c2e");
      style.setProperty("--world-ui-border", "#263349");
      style.setProperty("--world-ui-text", "#f1f5f9");
      style.setProperty("--world-ui-muted", "#aab6cb");
      style.setProperty("--world-ui-accent", "#22d3ee");
      style.setProperty("--world-ui-warning", "#fbbf24");
      style.setProperty("--world-ui-text-shadow", "0 1px 2px rgba(0, 0, 0, 0.85)");
    }
  }, []);

  // Frame throttling state: reduces 3D scene update rate when interaction window is open
  const [isFrameThrottled, setIsFrameThrottled] = useState(false);
  useEffect(() => {
    if (activeInteraction) {
      const timer = setTimeout(() => {
        setIsFrameThrottled(true);
      }, 500);
      return () => clearTimeout(timer);
    } else {
      setIsFrameThrottled(false);
    }
  }, [activeInteraction]);

  // Global top-level Escape key handler: resets any scripted state to free play if nothing else handles it
  useEffect(() => {
    const handleGlobalEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        // 0. If input is locked globally (e.g. comms cinematic sequence), ignore Esc
        if (inputLockStore.isLocked()) {
          e.preventDefault();
          e.stopPropagation();
          return;
        }

        // If ReflexNet modal is open, let its local handler close it
        const easterEgg = document.querySelector('[data-easter-egg-modal="true"]');
        if (easterEgg) return;

        // 1. If interaction window (kiosk, sign, arcade game) is open, close it (stay FREE)
        if (activeInteraction) {
          e.preventDefault();
          e.stopPropagation();
          handleCloseInteraction("esc");
          return;
        }

        // 2. If billboard or fast travel overlay is open, close it (stay FREE)
        if (isBillboardOpen) {
          e.preventDefault();
          e.stopPropagation();
          handleToggleBillboard(false, "esc");
          return;
        }
        if (isFastTravelOpen) {
          e.preventDefault();
          e.stopPropagation();
          handleCloseInteraction("esc");
          return;
        }

        // 3. If portal is rising or online, reset portal to OFFLINE and cancel framing
        const normPortal = normalizePortalState(portalState);
        if (normPortal === "RISING" || normPortal === "ONLINE") {
          e.preventDefault();
          e.stopPropagation();
          setPortalState("OFFLINE");
          setActivePortalId(null);
          setUBoot(0);
          setPortalFramingTarget(null);
          return;
        }

        // 3b. If portal framing target (camera shot) is active, cancel framing
        if (portalFramingTarget) {
          e.preventDefault();
          e.stopPropagation();
          setPortalFramingTarget(null);
          return;
        }

        // 4. If sleeping or sitting, abort immediately and restore character freedom
        if (isSleeping || isSitting) {
          setIsSleeping(false);
          setIsSitting(false);
          return;
        }

        // 5. If transitioning, cancel transition
        if (isTransitioning) {
          setIsTransitioning(false);
          return;
        }

        // 6. Force-complete any stuck arrival animation or debug camera
        setForceCompleteArrivalToken((t) => t + 1);
        if (
      typeof window !== "undefined" &&
      (process.env.NEXT_PUBLIC_E2E ||
        window.location.search.includes("debug") ||
        window.location.search.includes("e2e"))
    ) {
          (window as unknown as { __forceCompleteArrival?: () => void }).__forceCompleteArrival?.();
          (window as unknown as { __clearDebugCamera?: () => void }).__clearDebugCamera?.();
        }
      }
    };

    window.addEventListener("keydown", handleGlobalEsc, { capture: true });
    return () => window.removeEventListener("keydown", handleGlobalEsc, { capture: true });
  }, [activeInteraction, isBillboardOpen, isFastTravelOpen, portalFramingTarget, portalState, isSleeping, isSitting, isTransitioning, handleCloseInteraction, handleToggleBillboard]);

  // Scripted State Watchdog:
  // 1. Any non-interactive phase (camera shots, portal boot, arrival, sleep) has a max duration of 4s -> force-complete or abort
  // 2. If locked with no visible window/animation for > 2s -> auto-reset to free state
  const [lastWatchdogEvent, setLastWatchdogEvent] = useState<{ time: string; reason: string } | null>(null);
  const stateStartTimeRef = useRef(Date.now());
  const currentPhaseRef = useRef<string>("FREE");

  useEffect(() => {
    let currentPhase = "FREE";
    if (portalFramingTarget) {
      currentPhase = "PORTAL_FRAMING";
    } else if (portalState === "BOOTING") {
      currentPhase = "PORTAL_BOOTING";
    } else if (isSleeping) {
      currentPhase = "SLEEPING";
    } else if (isTransitioning) {
      currentPhase = "TRANSITIONING";
    }

    if (currentPhase !== currentPhaseRef.current) {
      currentPhaseRef.current = currentPhase;
      stateStartTimeRef.current = Date.now();
    }
  }, [portalFramingTarget, portalState, isSleeping, isTransitioning]);

  useEffect(() => {
    const watchdogInterval = setInterval(() => {
      // If comms cinematic is running, it manages its own 20s hard timeout and 5s tab visibility fast-forward
      if (inputLockStore.isLocked()) {
        stateStartTimeRef.current = Date.now();
        return;
      }

      const elapsed = (Date.now() - stateStartTimeRef.current) / 1000;
      const phase = currentPhaseRef.current;
      const isArrivalLocked =
        isArrivalLockedRef.current ||
        Boolean(
          process.env.NEXT_PUBLIC_E2E &&
            typeof window !== "undefined" &&
            (window as unknown as { __isArrivalLocked?: boolean }).__isArrivalLocked
        );

      // 4-Second Watchdog for non-interactive phases (camera shots, portal boot, arrival, sleep)
      if ((phase !== "FREE" || isArrivalLocked) && elapsed > 4.0) {
        console.warn(`[Watchdog] Non-interactive phase '${phase !== "FREE" ? phase : "ARRIVAL"}' exceeded 4.0s (elapsed ${elapsed.toFixed(1)}s). Force-completing/aborting to free state.`);
        setLastWatchdogEvent({
          time: new Date().toLocaleTimeString(),
          reason: `Phase '${phase !== "FREE" ? phase : "ARRIVAL"}' exceeded 4.0s watchdog limit`,
        });

        if (portalFramingTarget) setPortalFramingTarget(null);
        if (portalState === "BOOTING" || portalState === "RISING") {
          setPortalState("OFFLINE");
          setActivePortalId(null);
          setUBoot(0);
        }
        if (isSleeping) setIsSleeping(false);
        if (isTransitioning) setIsTransitioning(false);
        setForceCompleteArrivalToken((t) => t + 1);
        if (
      typeof window !== "undefined" &&
      (process.env.NEXT_PUBLIC_E2E ||
        window.location.search.includes("debug") ||
        window.location.search.includes("e2e"))
    ) {
          (window as unknown as { __forceCompleteArrival?: () => void }).__forceCompleteArrival?.();
          (window as unknown as { __clearDebugCamera?: () => void }).__clearDebugCamera?.();
        }

        stateStartTimeRef.current = Date.now();
        currentPhaseRef.current = "FREE";
        return;
      }

      // 2-Second Lockout Auto-Reset:
      // Player is in a locked scripted state, but no modal or interaction window is visible
      const isWindowVisible = !!activeInteraction || isFastTravelOpen || isBillboardOpen;
      const isAnimationActive = !!portalFramingTarget || isSleeping || portalState === "BOOTING" || isTransitioning || isArrivalLocked;
      const isLockedWithoutWindow = !isWindowVisible && !isAnimationActive && !!activeInteraction;

      if (isLockedWithoutWindow && elapsed > 2.0) {
        console.warn(`[Watchdog] Player locked without visible window or animation for > 2.0s. Auto-resetting to free state.`);
        setLastWatchdogEvent({
          time: new Date().toLocaleTimeString(),
          reason: "Locked without visible window for > 2.0s",
        });

        setActiveInteraction(null);
        setPortalFramingTarget(null);
        stateStartTimeRef.current = Date.now();
      }
    }, 200);

    return () => clearInterval(watchdogInterval);
  }, [portalFramingTarget, portalState, isSleeping, isTransitioning, activeInteraction, isFastTravelOpen, isBillboardOpen]);

  // Expose simulated stuck state helper for testing safety net recovery (E2E only)
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      (process.env.NEXT_PUBLIC_E2E ||
        window.location.search.includes("debug") ||
        window.location.search.includes("e2e"))
    ) {
      (window as unknown as { __simulateStuckState?: (phase: string) => void }).__simulateStuckState = (phase: string) => {
        currentPhaseRef.current = phase;
        stateStartTimeRef.current = Date.now() - 3900;
        if (phase === "PORTAL_BOOTING") setPortalState("BOOTING");
        if (phase === "SLEEPING") setIsSleeping(true);
        if (phase === "PORTAL_FRAMING") {
          setPortalFramingTarget({ cameraPos: [0, 5, -50], lookAt: [0, 2, -60] });
        }
      };
      (window as unknown as { __resetWatchdogEvent?: () => void }).__resetWatchdogEvent = () => {
        setLastWatchdogEvent(null);
      };
      (window as unknown as { __setBillboardOpen?: (val: boolean) => void }).__setBillboardOpen = (val: boolean) => {
        setIsBillboardOpen(val);
      };
      (window as unknown as { __setFastTravelOpen?: (val: boolean) => void }).__setFastTravelOpen = (val: boolean) => {
        setIsFastTravelOpen(val);
      };
      (window as unknown as { __setDayFactor?: (df: number) => void }).__setDayFactor = (df: number) => {
        dayFactorOverrideRef.current = df;
        isTimeFrozen.current = true;
        setDayFactorState(df);
      };
    }
  }, []);

  // Handle Day/Night sync: updates dayFactor and timeOfDay without altering locked window palette
  const handleDayNightChange = useCallback(
    (dayFactor: number, timeVal: number) => {
      setDayFactorState(dayFactor);
      setTimeOfDayState(timeVal);
    },
    []
  );

  // Portal Transition Handler: locks controls, plays swirling vortex, swaps district, teleports
  const handlePortalTransition = useCallback(
    (targetDistrictId: string) => {
      if (isTransitioning) return;
      const targetConfig = WORLD_DISTRICTS[targetDistrictId];
      if (!targetConfig || !targetConfig.isActive) return;

      travelLogger.logTravelRequest({
        from: currentDistrict,
        to: targetDistrictId,
      });

      setIsTransitioning(true);
      setTransitionTarget(targetConfig);
      setTransitionProgress(15);
      setIsBillboardOpen(false);
      setActiveInteraction(null);
      setIsFastTravelOpen(false);
      interactionManager.setPanelOpen(false);

      // Preload target district chunk
      preloadDistrict(targetDistrictId);

      const startTime = performance.now();
      const minDuration = 650; // Minimum visible duration >= 600ms

      const intervalId = setInterval(() => {
        const elapsed = performance.now() - startTime;
        const p = Math.min(100, Math.round((elapsed / minDuration) * 100));
        setTransitionProgress(p);

        travelLogger.logLoadingScreen({
          progress: p,
          target: targetDistrictId,
        });

        if (elapsed >= minDuration) {
          clearInterval(intervalId);

          // 1. Reset portal state immediately so newly mounted district starts clean OFFLINE
          setActivePortalId(null);
          setPortalState("OFFLINE");
          setUBoot(0);
          setPortalFramingTarget(null);

          // 2. Swap the mounted district in the scene manager
          districtStore.setDistrict(targetDistrictId, "portal_transition");
          interactionManager.setPanelOpen(false);

          // 3. Sync URL query
          try {
            const url = new URL(window.location.href);
            url.searchParams.set("zone", targetDistrictId);
            window.history.replaceState(null, "", url.toString());
          } catch {
            // Ignore
          }

          // 4. Teleport character & camera behind player facing inward
          setTimeout(() => {
            const arrival = targetConfig.arrivalPoint;
            const facing = targetConfig.arrivalFacing;
            setTeleportTarget({ pos: arrival, facing, id: Date.now() });

            travelLogger.logDistrictMount({
              district: targetDistrictId,
              arrivalPoint: arrival,
              arrivalFacing: facing,
            });

            travelLogger.logArrivalPad({
              playerPos: arrival,
              playerFacing: facing,
              padPos: targetConfig.arrivalPoint,
              padFacing: targetConfig.arrivalFacing,
              angleDiff: Math.abs((facing - targetConfig.arrivalFacing) % (Math.PI * 2)),
              isFacingAway: true,
            });

            if (
      typeof window !== "undefined" &&
      (process.env.NEXT_PUBLIC_E2E ||
        window.location.search.includes("debug") ||
        window.location.search.includes("e2e"))
    ) {
              (window as unknown as { __teleportPlayer?: (pos: [number, number, number], f: number) => void }).__teleportPlayer?.(
                arrival,
                facing
              );
            }

            // Lock arrival trigger for 3s to prevent retrigger loops
            setIsArrivalLocked(true);
            isArrivalLockedRef.current = true;
            if (
      typeof window !== "undefined" &&
      (process.env.NEXT_PUBLIC_E2E ||
        window.location.search.includes("debug") ||
        window.location.search.includes("e2e"))
    ) {
              (window as unknown as { __isArrivalLocked?: boolean }).__isArrivalLocked = true;
            }
            setTimeout(() => {
              setIsArrivalLocked(false);
              isArrivalLockedRef.current = false;
              if (
      typeof window !== "undefined" &&
      (process.env.NEXT_PUBLIC_E2E ||
        window.location.search.includes("debug") ||
        window.location.search.includes("e2e"))
    ) {
                (window as unknown as { __isArrivalLocked?: boolean }).__isArrivalLocked = false;
              }
            }, 3000);

            // Settle and fade out transition overlay
            setTimeout(() => {
              setIsTransitioning(false);
            }, 250);
          }, 80);
        }
      }, 30);
    },
    [isTransitioning, currentDistrict]
  );

  // Open Portal from Kiosk: closes panel, starts boot, eases camera to frame portal for ~2s
  const handleOpenPortal = useCallback(
    (targetDistrictId: string) => {
      // 1. Close the kiosk panel and suppress kiosk prompt until player moves >= 3m away
      setIsFastTravelOpen(false);
      setActiveInteraction(null);
      interactionManager.setPanelOpen(false);

      const framingDef = PORTAL_FRAMING_CONFIG[currentDistrict] || null;
      const norm = normalizePortalState(portalState);

      // 2. If already ONLINE: re-target door label immediately without re-rising!
      if (norm === "ONLINE") {
        setActivePortalId(targetDistrictId);
        setOnlineCountdown(60);
        travelLogger.logPortalController({
          targetDistrictId,
          portalState: "ONLINE",
          uBoot: 1.0,
        });
        if (framingDef) {
          setPortalFramingTarget(framingDef);
          setTimeout(() => {
            setPortalFramingTarget(null);
          }, 2000);
        }
        return;
      }

      // 3. Start portal boot & rising animation (~1.8s)
      setActivePortalId(targetDistrictId);
      setPortalState("RISING");
      setUBoot(0);
      travelLogger.logPortalController({
        targetDistrictId,
        portalState: "RISING",
        uBoot: 0,
      });

      // 4. Frame portal for ~2.0s
      if (framingDef) {
        setPortalFramingTarget(framingDef);
        setTimeout(() => {
          setPortalFramingTarget(null);
        }, 2000);
      }
    },
    [portalState, currentDistrict]
  );

  // Skip camera cut immediately on any keypress (portal boot continues uninterrupted)
  const handleSkipPortalFraming = useCallback(() => {
    setPortalFramingTarget(null);
  }, []);

  // Custom Interaction Trigger (Handles Signs, Cabinets, Pods, and Kiosks)
  const handleTriggerInteraction = useCallback(
    (target: InteractionTarget | null) => {
      if (!target) {
        handleCloseInteraction();
        return;
      }
      // Rule 4: Whenever player loses control to an interaction, switch to FREE automatically
      const isLocked = Boolean(document.pointerLockElement);
      previousModeRef.current = isLocked ? "LOOK" : "FREE";
      if (isLocked && typeof document !== "undefined") {
        document.exitPointerLock();
      }
      setActiveInteraction(target);
      interactionManager.setPanelOpen(true);
      if (target.type === "postbox" && (process.env.NEXT_PUBLIC_E2E || (typeof window !== "undefined" && new URLSearchParams(window.location.search).has("debug")))) {
        console.log("[POSTBOX INTERACTION] Step 2: activeInteraction set -> camera easing to vantage", target.cameraPos, "looking at", target.lookAt);
      }
      if (target.type === "kiosk") {
        setIsFastTravelOpen(true);
      }
    },
    [handleCloseInteraction]
  );

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      (process.env.NEXT_PUBLIC_E2E ||
        window.location.search.includes("debug") ||
        window.location.search.includes("e2e"))
    ) {
      (window as unknown as { __triggerInteraction?: (target: InteractionTarget) => void }).__triggerInteraction = (target: InteractionTarget) => {
        handleTriggerInteraction(target);
      };
      (window as unknown as { __closeInteraction?: (reason: "esc" | "gesture") => void }).__closeInteraction = (reason) => {
        handleCloseInteraction(reason);
      };
      (window as unknown as { __getControlHandoverState?: () => { previousMode: string; isLocked: boolean; activeInteraction: boolean } }).__getControlHandoverState = () => ({
        previousMode: previousModeRef.current,
        isLocked: Boolean(document.pointerLockElement),
        activeInteraction: Boolean(activeInteraction || isFastTravelOpen || isBillboardOpen),
      });
    }
  }, [handleTriggerInteraction, handleCloseInteraction, activeInteraction, isFastTravelOpen, isBillboardOpen]);

  // Mount initialization: query params, time, zone
  useEffect(() => {
    let initialT = 0.25;

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const debugVal = params.get("debug");
      // Keep only ?debug=perf in production
      setIsDebugPerf(debugVal === "perf" || params.has("perf"));

      // All test-only URL parameters and debug hooks gated behind NEXT_PUBLIC_E2E or ?debug
      if (
        process.env.NEXT_PUBLIC_E2E ||
        params.has("debug") ||
        params.has("e2e") ||
        window.location.search.includes("debug")
      ) {
        setIsDebugColliders(debugVal === "colliders" || params.has("colliders"));

        // Bisect render debug flags (?debug=render, ?flags=nofrustumcull, etc.)
        const flagStr = [params.get("flags"), params.get("debug"), params.get("render")].filter(Boolean).join(",");
        const hasFlag = (name: string) => params.has(name) || flagStr.includes(name);

        const initialRenderFlags = {
          nofrustumcull: hasFlag("nofrustumcull"),
          noshadows: hasFlag("noshadows"),
          nopost: hasFlag("nopost"),
          lodoff: hasFlag("lodoff"),
          nofog: hasFlag("nofog"),
        };
        setRenderDebugFlags(initialRenderFlags);
        (window as unknown as { __lodOff?: boolean }).__lodOff = initialRenderFlags.lodoff;

        (window as unknown as { __setRenderDebugFlags?: (flags: Partial<typeof initialRenderFlags>) => void }).__setRenderDebugFlags = (flags) => {
          setRenderDebugFlags((prev) => {
            const next = { ...prev, ...flags };
            if (flags.lodoff !== undefined) {
              (window as unknown as { __lodOff?: boolean }).__lodOff = next.lodoff;
            }
            return next;
          });
        };
        (window as unknown as { __getRenderDebugFlags?: () => typeof initialRenderFlags }).__getRenderDebugFlags = () => renderDebugFlags;

        if (params.get("dpr") === "1" || params.has("dpr1")) {
          setDpr(1.0);
        }
        (window as unknown as { __setDpr?: (d: number) => void }).__setDpr = (d: number) => {
          setDpr(d);
        };

        // Check ?zone= or ?district= param
        const zoneParam = params.get("zone") || params.get("district");
        if (zoneParam && WORLD_DISTRICTS[zoneParam]?.isActive) {
          districtStore.setDistrict(zoneParam, "url_param");
          if (!params.has("pos")) {
            const arr = WORLD_DISTRICTS[zoneParam].arrivalPoint;
            playerPosRef.current.set(arr[0], arr[1], arr[2]);
            setTeleportTarget({ pos: arr, facing: WORLD_DISTRICTS[zoneParam].arrivalFacing, id: Date.now() });
          }
        }

        (window as unknown as { __setDistrict?: (d: string) => void }).__setDistrict = (d: string) => {
          if (WORLD_DISTRICTS[d]?.isActive) {
            districtStore.setDistrict(d, "e2e_setDistrict");
            const arr = WORLD_DISTRICTS[d].arrivalPoint;
            playerPosRef.current.set(arr[0], arr[1], arr[2]);
            setTeleportTarget({ pos: arr, facing: WORLD_DISTRICTS[d].arrivalFacing, id: Date.now() });
          }
        };

        (window as unknown as { __handlePortalTransition?: (d: string) => void }).__handlePortalTransition = (d: string) => {
          handlePortalTransition(d);
        };

        if (params.has("dayFactor")) {
          const df = parseFloat(params.get("dayFactor")!);
          if (!isNaN(df)) {
            dayFactorOverrideRef.current = df;
            setDayFactorState(df);
          }
        }
        if (params.has("time")) {
          const rawTime = params.get("time");
          let t = parseFloat(rawTime!);
          if (rawTime === "midnight" || rawTime === "night") t = 0.75;
          if (rawTime === "noon" || rawTime === "day") t = 0.25;
          if (!isNaN(t)) {
            initialT = t;
            timeOfDayRef.current = t;
            setTimeOfDayState(t);
            const rawSin = Math.sin(t * Math.PI * 2);
            const u = (rawSin + 1) / 2;
            const computedDf = u * u * (3 - 2 * u);
            if (!params.has("dayFactor")) {
              dayFactorOverrideRef.current = computedDf;
              setDayFactorState(computedDf);
            }
          }
        }
        if (params.has("freeze")) {
          isTimeFrozen.current = true;
        }
        if (params.has("billboard") || params.has("overlay")) {
          setIsBillboardOpen(true);
        }
        if (params.get("view") === "billboard") {
          setIsBillboardViewOnly(true);
        } else if (params.has("view")) {
          const v = parseFloat(params.get("view")!);
          if (!isNaN(v)) {
            setViewDist(v);
          }
        }
        if (params.has("dist")) {
          const d = parseFloat(params.get("dist")!);
          if (!isNaN(d)) {
            setViewDist(d);
          }
        }
        if (params.has("pos")) {
          const parts = params.get("pos")!.split(",").map(Number);
          if (parts.length === 3 && parts.every((n) => !isNaN(n))) {
            playerPosRef.current.set(parts[0], parts[1], parts[2]);
            setTeleportTarget({ pos: [parts[0], parts[1], parts[2]], facing: 0, id: Date.now() });
          }
        }
      }
    }

    const initialAlpha = initialT * Math.PI * 2;
    const initialRawSin = Math.sin(initialAlpha);
    const initialU = (initialRawSin + 1) / 2;
    const initialDayFactor = initialU * initialU * (3 - 2 * initialU);
    handleDayNightChange(initialDayFactor, initialT);

    try {
      localStorage.setItem("portfolio_last_mode", "world");
    } catch {
      // Ignore
    }

    if (typeof window !== "undefined") {
      (window as unknown as { __setDayFactor?: (df: number) => void }).__setDayFactor = (df: number) => {
        dayFactorOverrideRef.current = df;
        setDayFactorState(df);
        handleDayNightChange(df, timeOfDayRef.current);
      };
      (window as unknown as { __setTimeOfDay?: (t: number) => void }).__setTimeOfDay = (t: number) => {
        timeOfDayRef.current = t;
        setTimeOfDayState(t);
        const rawSin = Math.sin(t * Math.PI * 2);
        const u = (rawSin + 1) / 2;
        const df = u * u * (3 - 2 * u);
        dayFactorOverrideRef.current = df;
        setDayFactorState(df);
        handleDayNightChange(df, t);
      };
    }

    const timer = setTimeout(() => {
      setSceneReady(true);
    }, 400);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sleep Sequence: Character sits, continuous 4s dayFactor animation, no pop
  const handleSleep = useCallback(() => {
    if (isSleeping) return;

    setIsSleeping(true);
    setIsSitting(true);
    setIsBillboardOpen(false);
    setActiveInteraction(null);
    setIsFastTravelOpen(false);

    const nextIsDay = dayFactorState < 0.5;
    setTargetIsDay(nextIsDay);

    if (dayFactorOverrideRef.current !== null) {
      dayFactorOverrideRef.current = null;
    }
  }, [isSleeping, dayFactorState]);

  const handleSleepComplete = useCallback(() => {
    setIsSitting(false);
    setIsSleeping(false);
  }, []);

  const handleCancelSit = useCallback(() => {
    setIsSitting(false);
    setIsSleeping(false);
  }, []);

  // Watchdog ensuring character sit/sleep never permanently locks control (max 2.0s)
  useEffect(() => {
    if (isSitting || isSleeping) {
      const timer = setTimeout(() => {
        setIsSitting(false);
        setIsSleeping(false);
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [isSitting, isSleeping]);

  // Expose test automation interface for sleep transition
  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      (process.env.NEXT_PUBLIC_E2E ||
        window.location.search.includes("debug") ||
        window.location.search.includes("e2e"))
    ) {
      (window as unknown as { __triggerSleep?: () => void }).__triggerSleep = () => {
        handleSleep();
      };
    }
  }, [handleSleep]);

  const isNightBool = dayFactorState < 0.5;

  return (
    <div
      ref={containerRef}
      className="relative w-full h-screen bg-black overflow-hidden select-none"
    >
      {/* Drei Loading Screen with Skip Button */}
      <WorldLoadingScreen manualFinished={sceneReady} />

      {/* Weak GPU / Mobile Device Advisory */}
      <DeviceBenchmarkPrompt />

      {/* Fullscreen Fade to Black during Sleep */}
      <SleepFadeOverlay isSleeping={isSleeping} targetIsDay={targetIsDay} />

      {/* Fullscreen Swirling Portal Loading Transition Overlay */}
      <PortalTransitionOverlay
        isTransitioning={isTransitioning}
        destinationName={transitionTarget?.name || "DISTRICT"}
        destinationSubtitle={transitionTarget?.subtitle}
        progress={transitionProgress}
      />

      {/* Fast Travel Portal Console (Triggered from Kiosks) */}
      <FastTravelOverlay
        isOpen={isFastTravelOpen}
        onClose={() => {
          setIsFastTravelOpen(false);
          setActiveInteraction(null);
        }}
        currentDistrictId={currentDistrict}
        onOpenPortal={handleOpenPortal}
        activePortalId={activePortalId}
        portalState={portalState}
        countdownSeconds={onlineCountdown}
        dayFactor={dayFactorState}
      />

      {/* Performance Monitor Overlay (?debug=perf) */}
      <PerfHUD isDebugPerf={isDebugPerf} />

      {/* Top HUD with persistent 'Switch to Classic Site', Time Display, and [E] prompt (Shows ONLY nearest prompt) */}
      <WorldHUD
        canInteractBillboard={canInteractBillboard}
        isBillboardOpen={isBillboardOpen}
        onOpenBillboard={() => setIsBillboardOpen(true)}
        activeInteraction={activeInteraction}
        onCloseInteraction={() => {
          setActiveInteraction(null);
          setIsFastTravelOpen(false);
          if (playerPosRef.current) {
            interactionManager.setPanelOpen(false, playerPosRef.current);
          } else {
            interactionManager.setPanelOpen(false);
          }
        }}
        isCustomInteractionOpen={!!activeInteraction && activeInteraction.type !== "sign"}
        timeOfDay={timeOfDayState}
        dayFactor={dayFactorState}
        isPointerLocked={isPointerLocked}
        isScriptedCameraActive={!!portalFramingTarget || isTransitioning}
        onTriggerKeyE={() => {
          if (playerPosRef.current) {
            interactionManager.triggerInteraction(playerPosRef.current);
          }
        }}
      />

      {/* Dev-Only ?debug=interact Overlay */}
      <DebugInteractOverlay playerPosRef={playerPosRef} />

      {/* Bottom Right Minimap with M Toggle (Adapts per district, shows ONLINE marker when active) */}
      <WorldMinimap
        playerPosRef={playerPosRef}
        camYawRef={camYawRef}
        dayFactor={dayFactorState}
        currentDistrict={currentDistrict}
        isPortalOnline={portalState === "ONLINE"}
      />

      {/* Custom Interaction Overlay for Arcade Cabinets & Project Pods */}
      <InteractionOverlay
        target={activeInteraction}
        isOpen={!!activeInteraction && !isFastTravelOpen}
        onClose={handleCloseInteraction}
        dayFactor={dayFactorState}
      />

      {/* Central Full-screen Transparent Input Blocker during Cinematic Sequences */}
      <InputBlocker />

      {/* About Dossier in-world overlay */}
      <BillboardOverlay
        isOpen={isBillboardOpen}
        onClose={handleCloseBillboard}
        isNight={isNightBool}
        dayFactor={dayFactorState}
      />

      {/* Right-click Context Menu (Switch to Classic, Sleep) */}
      <WorldContextMenu
        onSleep={handleSleep}
        dayFactor={dayFactorState}
        isSleeping={isSleeping}
      />

      {/* Persistent Single 3D Canvas & Renderer (Reduces update rate when modal is open via FrameThrottler) */}
      <Canvas
        shadows={!renderDebugFlags.noshadows}
        frameloop="always"
        dpr={dpr}
        camera={{ position: [0, 3, 5], fov: 55, near: 0.1, far: 260 }}
        className="w-full h-full"
        gl={{
          antialias: true,
          alpha: false,
          preserveDrawingBuffer: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          powerPreference: "high-performance",
        }}
      >
        {/* Dynamic Performance Monitoring */}
        <PerformanceMonitor
          onIncline={() => setDpr(1.5)}
          onDecline={() => setDpr(1.0)}
        />

        {/* Live Performance Stats & Light Counter (?debug=perf) */}
        <PerfReporter isDebugPerf={isDebugPerf} />

        {/* 3D Scene update rate reduction when modal window is active */}
        <FrameThrottler throttled={isFrameThrottled} />

        {/* Dev-only render debug controller (?debug=render, E2E only) */}
        {process.env.NEXT_PUBLIC_E2E && (
          <>
            <RenderDebugController renderFlags={renderDebugFlags} />
            <RenderAuditController currentDistrict={currentDistrict} />
          </>
        )}

        <fog attach="fog" args={["#9fc0d8", 90, 240]} />

        {/* Dynamic Day/Night Lighting, Sun/Moon, Sky, and Fog with Mood Crossfade */}
        <DayNightLighting
          timeOfDayRef={timeOfDayRef}
          onDayNightChange={handleDayNightChange}
          isTimeFrozen={isTimeFrozen}
          dayFactorOverrideRef={dayFactorOverrideRef}
          currentDistrict={currentDistrict}
          playerPosRef={playerPosRef}
          renderDebugFlags={renderDebugFlags}
          dayFactorState={dayFactorState}
          isSleeping={isSleeping}
          onSleepComplete={handleSleepComplete}
        />

        {/* Dynamic Real Point Lights: at most 3 lights nearest to the player */}
        <DynamicWorldLighting
          playerPosRef={playerPosRef}
          dayFactor={dayFactorState}
          currentDistrict={currentDistrict}
        />

        {/* 3D Interaction Indicators: small pill marker above ONE active target */}
        <Target3DIndicator playerPosRef={playerPosRef} />

        {/* 3D Dev-Only Anchor & Radius Visualizer (?debug=interact) */}
        <InteractDebugVisualizer playerPosRef={playerPosRef} />

        {/* Portal State Machine Controller (Drives boot, shutdown, auto-timeout) */}
        <PortalStateMachineController
          portalState={portalState}
          setPortalState={setPortalState}
          activePortalId={activePortalId}
          setActivePortalId={setActivePortalId}
          uBoot={uBoot}
          setUBoot={setUBoot}
          setOnlineCountdown={setOnlineCountdown}
        />

        {/* Rapier Physics World: exactly one district mounted at a time */}
        <Suspense fallback={null}>
          <Physics
            timeStep={1 / 60}
            interpolate
            debug={isDebugColliders}
            gravity={[0, -9.81, 0]}
          >
            {/* Exactly ONE district is mounted in the scene graph */}
            {currentDistrict === "city" && (
              <CityBlock
                isBillboardFocused={isBillboardOpen || isBillboardViewOnly}
                dayFactor={dayFactorState}
                playerPosRef={playerPosRef}
                onPortalEnter={handlePortalTransition}
                onPreloadDistrict={preloadDistrict}
                onTriggerInteraction={handleTriggerInteraction}
                onToggleBillboard={handleToggleBillboard}
                portalState={portalState}
                activePortalId={activePortalId}
                uBoot={uBoot}
                isArrivalLocked={isArrivalLocked}
              />
            )}

            {currentDistrict === "arcade" && (
              <ArcadeDistrict
                dayFactor={dayFactorState}
                playerPosRef={playerPosRef}
                onPortalEnter={handlePortalTransition}
                onPreloadDistrict={preloadDistrict}
                onInteractionTrigger={handleTriggerInteraction}
                portalState={portalState}
                targetDistrictId={activePortalId}
                uBoot={uBoot}
                isArrivalLocked={isArrivalLocked}
              />
            )}

            {currentDistrict === "contact" && (
              <CommsTowerDistrict
                dayFactor={dayFactorState}
                playerPosRef={playerPosRef}
                onPortalEnter={handlePortalTransition}
                onPreloadDistrict={preloadDistrict}
                onInteractionTrigger={handleTriggerInteraction}
                activeInteraction={activeInteraction}
                onCloseInteraction={handleCloseInteraction}
                portalState={portalState}
                targetDistrictId={activePortalId}
                uBoot={uBoot}
                isArrivalLocked={isArrivalLocked}
              />
            )}

            {currentDistrict === "skills" && (
              <TechFoundryDistrict
                dayFactor={dayFactorState}
                playerPosRef={playerPosRef}
                onPortalEnter={handlePortalTransition}
                onPreloadDistrict={preloadDistrict}
                onInteractionTrigger={handleTriggerInteraction}
                activeInteraction={activeInteraction}
                onCloseInteraction={handleCloseInteraction}
                portalState={portalState}
                targetDistrictId={activePortalId}
                uBoot={uBoot}
                isArrivalLocked={isArrivalLocked}
              />
            )}

            {currentDistrict === "green-valley" && (
              <GreenValleyDistrict
                dayFactor={dayFactorState}
                playerPosRef={playerPosRef}
                onPortalEnter={handlePortalTransition}
                onPreloadDistrict={preloadDistrict}
                onInteractionTrigger={handleTriggerInteraction}
                activeInteraction={activeInteraction}
                onCloseInteraction={handleCloseInteraction}
                portalState={portalState}
                targetDistrictId={activePortalId}
                uBoot={uBoot}
                isArrivalLocked={isArrivalLocked}
              />
            )}

            {/* Third-Person Character Controller */}
            <CharacterController
              isBillboardOpen={isBillboardOpen || isBillboardViewOnly}
              onToggleBillboard={handleToggleBillboard}
              onProximityChange={setCanInteractBillboard}
              activeInteraction={activeInteraction}
              onTriggerInteraction={handleTriggerInteraction}
              onCloseInteraction={handleCloseInteraction}
              onFastTravel={handlePortalTransition}
              isSitting={isSitting}
              onCancelSit={handleCancelSit}
              playerPosRef={playerPosRef}
              camYawRef={camYawRef}
              viewDist={viewDist}
              currentDistrict={currentDistrict}
              portalFramingTarget={portalFramingTarget}
              onSkipPortalFraming={handleSkipPortalFraming}
              onPointerLockChange={handlePointerLockChange}
              isFastTravelOpen={isFastTravelOpen}
              isTransitioning={isTransitioning}
              teleportTarget={teleportTarget}
              forceCompleteArrivalToken={forceCompleteArrivalToken}
              onArrivalLockedChange={(locked) => {
                isArrivalLockedRef.current = locked;
              }}
            />
          </Physics>
        </Suspense>
      </Canvas>

      {/* Scripted State & Watchdog Debug Overlay (?debug=state, E2E only) */}
      {process.env.NEXT_PUBLIC_E2E && (
        <>
          <DebugStateOverlay
            activeInteraction={activeInteraction}
            portalState={portalState}
            portalFramingTarget={portalFramingTarget}
            isSleeping={isSleeping}
            isFrameThrottled={isFrameThrottled}
            cameraMode={portalFramingTarget ? "Portal Framing" : "Follow"}
            lastWatchdogEvent={lastWatchdogEvent}
          />
          <RenderAuditOverlay currentDistrict={currentDistrict} />
        </>
      )}
    </div>
  );
}
