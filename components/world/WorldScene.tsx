"use client";

import { useState, useRef, Suspense, useEffect, useCallback, lazy } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Stars, Sky, AdaptiveDpr, PerformanceMonitor } from "@react-three/drei";
import type { Sky as SkyImpl } from "three-stdlib";
import { Physics } from "@react-three/rapier";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";

import CharacterController, { InteractionTarget } from "./CharacterController";
import WorldHUD from "./WorldHUD";
import WorldCompass from "./WorldCompass";
import WorldMinimap from "./WorldMinimap";
import InteractionOverlay from "./InteractionOverlay";
import FastTravelOverlay from "./FastTravelOverlay";
import PortalTransitionOverlay from "./PortalTransitionOverlay";
import DynamicWorldLighting from "./DynamicWorldLighting";
import BillboardOverlay from "./BillboardOverlay";
import WorldContextMenu from "./WorldContextMenu";
import SleepFadeOverlay from "./SleepFadeOverlay";
import WorldLoadingScreen from "./WorldLoadingScreen";
import DeviceBenchmarkPrompt from "./DeviceBenchmarkPrompt";
import { PerfHUD, PerfReporter } from "./PerfMonitor";
import { useTheme } from "@/components/layout/ThemeProvider";
import { WORLD_DISTRICTS, DistrictConfig, BILLBOARD_POSITION } from "./worldConfig";
import {
  PortalState,
  PortalFramingDef,
  PORTAL_FRAMING_CONFIG,
  getPortalWorldPosition,
} from "./portalState";

// Lazy-load district scene modules
const CityBlock = lazy(() => import("./CityBlock"));
const ArcadeDistrict = lazy(() => import("./ArcadeDistrict"));

// Helper to preload district chunks
const preloadDistrict = (districtId: string) => {
  if (districtId === "arcade") {
    import("./ArcadeDistrict");
  } else if (districtId === "city") {
    import("./CityBlock");
  }
};

// Render Info Collector exposing renderer stats to window for leak verification
function RenderInfoCollector() {
  const { gl } = useThree();
  useEffect(() => {
    (window as unknown as { __getRenderInfo?: () => unknown }).__getRenderInfo = () => {
      return {
        calls: gl.info.render.calls,
        triangles: gl.info.render.triangles,
        points: gl.info.render.points,
        lines: gl.info.render.lines,
        geometries: gl.info.memory.geometries,
        textures: gl.info.memory.textures,
      };
    };
  }, [gl]);
  return null;
}

// 3D Scene Frame Throttler (reduces background 3D update rate to 15 FPS when game window is open)
function FrameThrottler({ throttled }: { throttled: boolean }) {
  const lastRender = useRef(0);
  useFrame((state) => {
    if (!throttled) {
      state.gl.render(state.scene, state.camera);
      return;
    }
    const now = performance.now();
    // 15 FPS = ~66.6ms
    if (now - lastRender.current >= 66) {
      lastRender.current = now;
      state.gl.render(state.scene, state.camera);
    }
  }, 1);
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
  playerPosRef,
  currentDistrict,
}: {
  portalState: PortalState;
  setPortalState: (s: PortalState) => void;
  activePortalId: string | null;
  setActivePortalId: (id: string | null) => void;
  uBoot: number;
  setUBoot: React.Dispatch<React.SetStateAction<number>>;
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  currentDistrict: string;
}) {
  const onlineTimerRef = useRef(0);

  useFrame((_, delta) => {
    // 1. BOOTING: 1.8 seconds (uBoot goes 0 -> 1)
    if (portalState === "BOOTING") {
      setUBoot((prev) => {
        const next = Math.min(1.0, prev + delta / 1.8);
        if (next >= 1.0) {
          setPortalState("ONLINE");
          onlineTimerRef.current = 0;
        }
        return next;
      });
    }
    // 2. SHUTTING_DOWN: 1.0 second (uBoot goes 1 -> 0)
    else if (portalState === "SHUTTING_DOWN") {
      setUBoot((prev) => {
        const next = Math.max(0.0, prev - delta / 1.0);
        if (next <= 0.0) {
          setPortalState("OFF");
          setActivePortalId(null);
        }
        return next;
      });
    }
    // 3. ONLINE: auto-shutdown after 60s unused or when player > 30m away
    else if (portalState === "ONLINE" && activePortalId) {
      onlineTimerRef.current += delta;
      const portalPos = getPortalWorldPosition(currentDistrict, activePortalId);
      const p = playerPosRef.current;
      const dist = Math.hypot(p.x - portalPos[0], p.z - portalPos[2]);

      // Auto-shutdown check
      if (onlineTimerRef.current >= 60.0 || dist > 30.0) {
        setPortalState("SHUTTING_DOWN");
      }
    }

    // Expose live portal debug state to window for acceptance testing
    if (typeof window !== "undefined") {
      (window as unknown as { __portalState?: unknown }).__portalState = {
        portalState,
        activePortalId,
        uBoot,
        isOnline: portalState === "ONLINE",
        onlineTimer: onlineTimerRef.current,
      };
    }
  });

  return null;
}

// Inner 3D component driving the dynamic Sky, Sun/Moon, Fog, and Lighting continuously
// Includes seamless mood crossfading between City and Arcade districts
function DayNightLighting({
  timeOfDayRef,
  onDayNightChange,
  isTimeFrozen,
  currentDistrict = "city",
  playerPosRef,
}: {
  timeOfDayRef: React.MutableRefObject<number>;
  onDayNightChange: (dayFactor: number, timeVal: number) => void;
  isTimeFrozen?: React.MutableRefObject<boolean>;
  currentDistrict?: string;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
}) {
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const skyRef = useRef<SkyImpl>(null);

  const lastUiUpdate = useRef(0);

  // Pre-allocated colors for smooth interpolation
  const daySunColor = useRef(new THREE.Color("#fffdf5"));
  const nightMoonColor = useRef(new THREE.Color("#93c5fd"));

  const dayHemiSky = useRef(new THREE.Color("#bae6fd"));
  const nightHemiSky = useRef(new THREE.Color("#08142c")); // Slate navy night bounce
  const duskHemiSky = useRef(new THREE.Color("#f59e0b"));  // Warm amber horizon bounce

  // Daytime fog color matched to horizon sky (#9fc0d8)
  const dayFogColor = useRef(new THREE.Color("#9fc0d8"));
  // Night fog: slate navy blue (#0b1426)
  const nightFogColor = useRef(new THREE.Color("#0b1426"));
  const duskFogColor = useRef(new THREE.Color("#d97706")); // Warm amber sunset fog
  const dawnFogColor = useRef(new THREE.Color("#b45309")); // Warm golden amber sunrise fog

  // Arcade District Mood Fog & Ambient
  const arcadeFogNight = useRef(new THREE.Color("#0c172d"));
  const arcadeFogDay = useRef(new THREE.Color("#9bc1e4"));
  const districtMoodFactor = useRef(currentDistrict === "arcade" ? 1.0 : 0.0);

  useFrame((state, delta) => {
    if (typeof window !== "undefined" && !(window as unknown as { __threeScene?: unknown }).__threeScene) {
      (window as unknown as { __threeScene: THREE.Scene }).__threeScene = state.scene;
    }
    // 1. Advance automatic drift: ~10 minutes (600s) per full cycle (unless frozen by ?freeze=true)
    if (!isTimeFrozen?.current) {
      timeOfDayRef.current = (timeOfDayRef.current + delta / 600) % 1.0;
    }
    const t = timeOfDayRef.current;
    const alpha = t * Math.PI * 2;

    // 2. Continuous dayFactor (0 to 1) with smooth sine ease across dusk and dawn
    const rawSin = Math.sin(alpha);
    const u = (rawSin + 1) / 2;
    // Cubic smoothstep ease
    const dayFactor = u * u * (3 - 2 * u);

    // 3. Dusk/Dawn twilight factor (peaks when sun is near horizon: |rawSin| < 0.6)
    const twilightFactor = Math.max(0, 1 - Math.pow(rawSin / 0.6, 2));
    const isDusk = Math.cos(alpha) < 0; // After noon heading into night

    // 4. Smooth Zone Mood Crossfade
    const targetMood = currentDistrict === "arcade" ? 1.0 : 0.0;
    districtMoodFactor.current = THREE.MathUtils.damp(
      districtMoodFactor.current,
      targetMood,
      1.5,
      delta
    );

    // 5. Directional Light (Sun / Moon) - ONLY shadow-casting light in scene
    // Shadows constrained to a tight ~14m box centered on the player for crisp character shadow
    const sunX = Math.cos(alpha) * 35;
    const sunY = rawSin >= 0 ? Math.max(rawSin * 45, 12) : Math.max(-rawSin * 45, 14);
    const sunZ = Math.sin(alpha) * 20;
    const sunDir = new THREE.Vector3(sunX, sunY, sunZ).normalize();

    if (dirLightRef.current) {
      if (playerPosRef?.current) {
        const p = playerPosRef.current;
        dirLightRef.current.target.position.set(p.x, p.y + 0.8, p.z);
        dirLightRef.current.target.updateMatrixWorld();

        dirLightRef.current.position.set(
          p.x + sunDir.x * 25,
          p.y + sunDir.y * 25,
          p.z + sunDir.z * 25
        );
      } else {
        dirLightRef.current.position.set(sunDir.x * 35, sunDir.y * 35, sunDir.z * 35);
      }

      // Base color between cool moon and warm daylight
      const lightCol = new THREE.Color().lerpColors(
        nightMoonColor.current,
        daySunColor.current,
        dayFactor
      );
      // Subtle natural warm solar tint during dusk and dawn only
      const warmSkyTint = isDusk ? new THREE.Color("#fde68a") : new THREE.Color("#fef3c7");
      lightCol.lerp(warmSkyTint, twilightFactor * 0.4);
      dirLightRef.current.color.copy(lightCol);

      // Balanced directional light intensity
      dirLightRef.current.intensity = THREE.MathUtils.lerp(0.85, 3.2, dayFactor);
    }

    // 6. Hemisphere Lighting (Ambient ground/sky bounce)
    if (hemiLightRef.current) {
      const nightAmbient = THREE.MathUtils.lerp(0.84, 1.15, districtMoodFactor.current);
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(nightAmbient, 2.15, dayFactor);

      const skyCol = new THREE.Color().lerpColors(
        nightHemiSky.current,
        dayHemiSky.current,
        dayFactor
      );
      skyCol.lerp(duskHemiSky.current, twilightFactor * 0.5);
      skyCol.lerp(new THREE.Color("#38bdf8"), districtMoodFactor.current * 0.4);
      hemiLightRef.current.color.copy(skyCol);

      // Ground bounce
      const groundCol = new THREE.Color().lerpColors(
        new THREE.Color("#2a3547"),
        new THREE.Color("#4a586e"),
        dayFactor
      );
      groundCol.lerp(new THREE.Color("#1a2b42"), districtMoodFactor.current * 0.5);
      hemiLightRef.current.groundColor.copy(groundCol);
    }

    // 7. Dynamic Camera Tone Mapping Exposure
    state.gl.toneMappingExposure = THREE.MathUtils.lerp(1.36, 2.05, dayFactor);

    // 8. Dynamic Fog & Background with Zone Mood Blending
    const baseFog = new THREE.Color().lerpColors(
      nightFogColor.current,
      dayFogColor.current,
      dayFactor
    );
    const twilightFog = isDusk ? duskFogColor.current : dawnFogColor.current;
    const currentFog = baseFog.clone().lerp(twilightFog, twilightFactor * 0.75);

    // Crossfade into Arcade cyber mood
    const arcadeBaseFog = new THREE.Color().lerpColors(
      arcadeFogNight.current,
      arcadeFogDay.current,
      dayFactor
    );
    const blendedFog = currentFog.lerp(arcadeBaseFog, districtMoodFactor.current * 0.85);

    state.gl.setClearColor(blendedFog, 1);
    state.scene.background = blendedFog;
    if (state.scene.fog instanceof THREE.Fog) {
      state.scene.fog.color = blendedFog;
      state.scene.fog.near = THREE.MathUtils.lerp(55, 95, dayFactor);
      state.scene.fog.far = THREE.MathUtils.lerp(160, 240, dayFactor);
    }

    // 9. Sky Scattering (Capped Rayleigh <= 1.4)
    if (skyRef.current && skyRef.current.material) {
      const shaderMat = skyRef.current.material as THREE.ShaderMaterial;
      if (shaderMat.uniforms) {
        if (shaderMat.uniforms.sunPosition) {
          shaderMat.uniforms.sunPosition.value.set(sunX, Math.max(sunY, -8), sunZ);
        }
        if (shaderMat.uniforms.turbidity) {
          shaderMat.uniforms.turbidity.value = THREE.MathUtils.lerp(
            4 + twilightFactor * 4,
            6,
            dayFactor
          );
        }
        if (shaderMat.uniforms.rayleigh) {
          shaderMat.uniforms.rayleigh.value = THREE.MathUtils.lerp(
            0.4 + twilightFactor * 0.8,
            1.2,
            dayFactor
          );
        }
      }
    }

    // 10. Throttled UI update (at most 10 times per second = 100ms interval)
    const now = state.clock.getElapsedTime();
    if (now - lastUiUpdate.current >= 0.1) {
      lastUiUpdate.current = now;
      onDayNightChange(dayFactor, t);
    }
  });

  return (
    <>
      {/* 1 Hemisphere Light (Sky & Ground bounce) */}
      <hemisphereLight ref={hemiLightRef} args={["#bae6fd", "#1e293b", 0.65]} />

      {/* Exactly 1 Directional Light (Sun/Moon) - 1024x1024 Shadow Map in Tight 14m Frustum Following Player */}
      <directionalLight
        ref={dirLightRef}
        position={[25, 45, 20]}
        intensity={1.3}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-7}
        shadow-camera-right={7}
        shadow-camera-top={7}
        shadow-camera-bottom={-7}
        shadow-camera-near={0.5}
        shadow-camera-far={60}
        shadow-bias={-0.0002}
      />

      {/* Procedural Sky Component */}
      <Sky
        ref={skyRef}
        distance={800}
        sunPosition={[20, 30, 20]}
        inclination={0.6}
        azimuth={0.25}
        turbidity={6}
        rayleigh={1.2}
      />

      {/* Stars (Faded in at night) */}
      <Stars radius={50} depth={30} count={1800} factor={4} saturation={0} fade speed={1} />
    </>
  );
}

export default function WorldScene() {
  const containerRef = useRef<HTMLDivElement>(null);

  // Global timeOfDay: start in daytime at 0.25 (12:00 PM High Noon)
  const timeOfDayRef = useRef(0.25);
  const isTimeFrozen = useRef(false);
  const playerPosRef = useRef(new THREE.Vector3(0, 1.2, 0));
  const camYawRef = useRef(0);

  const [timeOfDayState, setTimeOfDayState] = useState(0.25);
  const [dayFactorState, setDayFactorState] = useState(1.0);

  // Pixel ratio quality scaling
  const [dpr, setDpr] = useState(1.5);

  // Scene Manager: exactly one active district mounted at a time (default "city")
  const [currentDistrict, setCurrentDistrict] = useState<string>("city");

  // Portal State Machine (OFF, BOOTING, ONLINE, SHUTTING_DOWN)
  const [activePortalId, setActivePortalId] = useState<string | null>(null);
  const [portalState, setPortalState] = useState<PortalState>("OFF");
  const [uBoot, setUBoot] = useState<number>(0);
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

  // Custom Interaction states (Cabinets, Pods, Signs)
  const [nearbyInteraction, setNearbyInteraction] = useState<InteractionTarget | null>(null);
  const [activeInteraction, setActiveInteraction] = useState<InteractionTarget | null>(null);
  const [isFastTravelOpen, setIsFastTravelOpen] = useState(false);

  // Sleep sequence states
  const [isSleeping, setIsSleeping] = useState(false);
  const [isSitting, setIsSitting] = useState(false);
  const [targetIsDay, setTargetIsDay] = useState(false);

  // Debug flags (?debug=colliders, ?debug=perf, ?time=, ?freeze=true)
  const [isDebugColliders, setIsDebugColliders] = useState(false);
  const [isDebugPerf, setIsDebugPerf] = useState(false);
  const [isPointerLocked, setIsPointerLocked] = useState(false);

  const { theme, setTheme } = useTheme();
  const themeRef = useRef(theme);
  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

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

  // Frame throttling state: reduces 3D scene update rate when game/interaction window is open
  const [isFrameThrottled, setIsFrameThrottled] = useState(false);
  useEffect(() => {
    if (activeInteraction) {
      const timer = setTimeout(() => {
        setIsFrameThrottled(true);
      }, 400);
      return () => clearTimeout(timer);
    } else {
      setIsFrameThrottled(false);
    }
  }, [activeInteraction]);

  // Handle Day/Night sync: updates dayFactor and timeOfDay without altering locked window palette
  const handleDayNightChange = useCallback(
    (dayFactor: number, timeVal: number) => {
      setDayFactorState(dayFactor);
      setTimeOfDayState(timeVal);

      // Only flip .light/.dark class when dayFactor crosses 0.5 threshold
      const desiredTheme = dayFactor >= 0.5 ? "light" : "dark";
      if (themeRef.current !== desiredTheme && !isSleeping) {
        themeRef.current = desiredTheme;
        setTheme(desiredTheme);
      }
    },
    [setTheme, isSleeping]
  );

  // Portal Transition Handler: locks controls, plays swirling vortex, swaps district, teleports
  const handlePortalTransition = useCallback(
    (targetDistrictId: string) => {
      if (isTransitioning) return;
      const targetConfig = WORLD_DISTRICTS[targetDistrictId];
      if (!targetConfig || !targetConfig.isActive) return;

      if (typeof document !== "undefined" && document.pointerLockElement) {
        document.exitPointerLock();
      }
      setIsTransitioning(true);
      setTransitionTarget(targetConfig);
      setTransitionProgress(15);
      setIsBillboardOpen(false);
      setActiveInteraction(null);
      setIsFastTravelOpen(false);

      // Preload target district chunk
      preloadDistrict(targetDistrictId);

      const startTime = performance.now();
      const minDuration = 650; // Minimum visible duration >= 600ms

      const intervalId = setInterval(() => {
        const elapsed = performance.now() - startTime;
        const p = Math.min(100, Math.round((elapsed / minDuration) * 100));
        setTransitionProgress(p);

        if (elapsed >= minDuration) {
          clearInterval(intervalId);

          // 1. Swap the mounted district in the scene manager
          setCurrentDistrict(targetDistrictId);

          // 2. Sync URL query
          try {
            const url = new URL(window.location.href);
            url.searchParams.set("zone", targetDistrictId);
            window.history.replaceState(null, "", url.toString());
          } catch {
            // Ignore
          }

          // 3. Teleport character & camera behind player facing inward
          setTimeout(() => {
            const arrival = targetConfig.arrivalPoint;
            const facing = targetConfig.arrivalFacing;
            (window as unknown as { __teleportPlayer?: (pos: [number, number, number], f: number) => void }).__teleportPlayer?.(
              arrival,
              facing
            );

            // Reset portals for newly arrived district: all portals start OFF, return kiosk opens return portal
            setActivePortalId(null);
            setPortalState("OFF");
            setUBoot(0);
            setPortalFramingTarget(null);

            // Settle and fade out transition overlay
            setTimeout(() => {
              setIsTransitioning(false);
            }, 250);
          }, 80);
        }
      }, 30);
    },
    [isTransitioning]
  );

  // Open Portal from Kiosk: closes panel, starts boot, eases camera to frame portal for ~2s
  const handleOpenPortal = useCallback(
    (targetDistrictId: string) => {
      // 1. Close the kiosk panel
      setIsFastTravelOpen(false);
      setActiveInteraction(null);

      const framingDef = PORTAL_FRAMING_CONFIG[currentDistrict]?.[targetDistrictId] || null;

      // 2. If already ONLINE: just frame it
      if (activePortalId === targetDistrictId && portalState === "ONLINE") {
        if (framingDef) {
          setPortalFramingTarget(framingDef);
          setTimeout(() => {
            setPortalFramingTarget(null);
          }, 2000);
        }
        return;
      }

      // 3. Start portal boot animation
      setActivePortalId(targetDistrictId);
      setPortalState("BOOTING");

      // 4. Frame portal for ~2.0s
      if (framingDef) {
        setPortalFramingTarget(framingDef);
        setTimeout(() => {
          setPortalFramingTarget(null);
        }, 2000);
      }
    },
    [activePortalId, portalState, currentDistrict]
  );

  // Skip camera cut immediately on any keypress (portal boot continues uninterrupted)
  const handleSkipPortalFraming = useCallback(() => {
    setPortalFramingTarget(null);
  }, []);

  // Custom Interaction Trigger (Handles Signs, Cabinets, Pods, and Kiosks)
  const handleTriggerInteraction = useCallback(
    (target: InteractionTarget) => {
      if (typeof document !== "undefined" && document.pointerLockElement) {
        document.exitPointerLock();
      }
      setActiveInteraction(target);
      if (target.type === "kiosk") {
        setIsFastTravelOpen(true);
      }
    },
    []
  );

  // Mount initialization: query params, time, zone
  useEffect(() => {
    let initialT = 0.25;

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const debugVal = params.get("debug");
      setIsDebugColliders(debugVal === "colliders" || params.has("colliders"));
      setIsDebugPerf(debugVal === "perf" || params.has("perf"));

      // Check ?zone= param
      const zoneParam = params.get("zone");
      if (zoneParam && WORLD_DISTRICTS[zoneParam]?.isActive) {
        setCurrentDistrict(zoneParam);
      }

      if (params.has("time")) {
        const t = parseFloat(params.get("time")!);
        if (!isNaN(t)) {
          initialT = t;
          timeOfDayRef.current = t;
          setTimeOfDayState(t);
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

    const timer = setTimeout(() => {
      setSceneReady(true);
    }, 400);

    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sleep Sequence: Character sits, screen fades to black, timeOfDay advances, fade in
  const handleSleep = useCallback(() => {
    if (isSleeping) return;

    setIsSleeping(true);
    setIsSitting(true);
    setIsBillboardOpen(false);
    setActiveInteraction(null);
    setIsFastTravelOpen(false);

    const nextIsDay = dayFactorState < 0.5;
    setTargetIsDay(nextIsDay);

    setTimeout(() => {
      if (dayFactorState < 0.5) {
        timeOfDayRef.current = 0.25;
        setTimeOfDayState(0.25);
        setDayFactorState(1.0);
        setTheme("light");
      } else {
        timeOfDayRef.current = 0.75;
        setTimeOfDayState(0.75);
        setDayFactorState(0.0);
        setTheme("dark");
      }

      setTimeout(() => {
        setIsSitting(false);
        setTimeout(() => {
          setIsSleeping(false);
        }, 800);
      }, 700);
    }, 900);
  }, [isSleeping, dayFactorState, setTheme]);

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
        dayFactor={dayFactorState}
      />

      {/* Performance Monitor Overlay (?debug=perf) */}
      <PerfHUD isDebugPerf={isDebugPerf} />

      {/* Top HUD with persistent 'Switch to Classic Site', Time Display, and [E] prompt (Shows ONLY nearest prompt) */}
      <WorldHUD
        canInteractBillboard={canInteractBillboard}
        isBillboardOpen={isBillboardOpen}
        onOpenBillboard={() => setIsBillboardOpen(true)}
        nearbyInteraction={nearbyInteraction}
        activeInteraction={activeInteraction}
        onTriggerInteraction={handleTriggerInteraction}
        onCloseInteraction={() => {
          setActiveInteraction(null);
          setIsFastTravelOpen(false);
        }}
        isCustomInteractionOpen={!!activeInteraction && activeInteraction.type !== "sign"}
        timeOfDay={timeOfDayState}
        dayFactor={dayFactorState}
        isPointerLocked={isPointerLocked}
        distToBillboard={
          currentDistrict === "city" && playerPosRef.current
            ? Math.hypot(
                playerPosRef.current.x - BILLBOARD_POSITION[0],
                playerPosRef.current.z - BILLBOARD_POSITION[2]
              )
            : 999
        }
        distToNearby={
          playerPosRef.current && nearbyInteraction?.cameraPos
            ? Math.hypot(
                playerPosRef.current.x - nearbyInteraction.cameraPos[0],
                playerPosRef.current.z - nearbyInteraction.cameraPos[2]
              )
            : 999
        }
      />

      {/* Top Centre Compass Strip (Adapts per district, shows ONLINE marker when active) */}
      <WorldCompass
        playerPosRef={playerPosRef}
        camYawRef={camYawRef}
        dayFactor={dayFactorState}
        currentDistrict={currentDistrict}
        isHidden={isBillboardOpen || !!activeInteraction || isFastTravelOpen || !!portalFramingTarget}
        isPortalOnline={portalState === "ONLINE"}
      />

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
        onClose={() => setActiveInteraction(null)}
        dayFactor={dayFactorState}
      />

      {/* About Dossier in-world overlay */}
      <BillboardOverlay
        isOpen={isBillboardOpen}
        onClose={() => setIsBillboardOpen(false)}
        isNight={isNightBool}
        dayFactor={dayFactorState}
      />

      {/* Right-click Context Menu (Terminal, Switch to Classic, Sleep) */}
      <WorldContextMenu
        onSleep={handleSleep}
        dayFactor={dayFactorState}
        isSleeping={isSleeping}
      />

      {/* Persistent Single 3D Canvas & Renderer (Reduces update rate when modal is open via FrameThrottler) */}
      <Canvas
        shadows
        frameloop="always"
        dpr={dpr}
        camera={{ position: [0, 3, 5], fov: 55, near: 0.3, far: 600 }}
        className="w-full h-full"
        gl={{
          antialias: true,
          alpha: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.05,
          powerPreference: "high-performance",
        }}
      >
        {/* Adaptive DPR & Dynamic Performance Monitoring */}
        <AdaptiveDpr pixelated />
        <PerformanceMonitor
          onIncline={() => setDpr(1.5)}
          onDecline={() => setDpr(1.0)}
        />

        {/* Live Performance Stats & Light Counter (?debug=perf) */}
        <PerfReporter isDebugPerf={isDebugPerf} />

        {/* Expose render & memory statistics to window for leak verification */}
        <RenderInfoCollector />

        {/* 3D Scene update rate reduction when modal window is active */}
        <FrameThrottler throttled={isFrameThrottled} />

        <fog attach="fog" args={["#9fc0d8", 90, 220]} />

        {/* Dynamic Day/Night Lighting, Sun/Moon, Sky, and Fog with Mood Crossfade */}
        <DayNightLighting
          timeOfDayRef={timeOfDayRef}
          onDayNightChange={handleDayNightChange}
          isTimeFrozen={isTimeFrozen}
          currentDistrict={currentDistrict}
          playerPosRef={playerPosRef}
        />

        {/* Dynamic Real Point Lights: at most 3 lights nearest to the player */}
        <DynamicWorldLighting
          playerPosRef={playerPosRef}
          dayFactor={dayFactorState}
          currentDistrict={currentDistrict}
        />

        {/* Portal State Machine Controller (Drives boot, shutdown, auto-timeout) */}
        <PortalStateMachineController
          portalState={portalState}
          setPortalState={setPortalState}
          activePortalId={activePortalId}
          setActivePortalId={setActivePortalId}
          uBoot={uBoot}
          setUBoot={setUBoot}
          playerPosRef={playerPosRef}
          currentDistrict={currentDistrict}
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
                onNearbyInteraction={setNearbyInteraction}
                portalState={activePortalId === "arcade" ? portalState : "OFF"}
                uBoot={activePortalId === "arcade" ? uBoot : 0}
              />
            )}

            {currentDistrict === "arcade" && (
              <ArcadeDistrict
                dayFactor={dayFactorState}
                playerPosRef={playerPosRef}
                onPortalEnter={handlePortalTransition}
                onPreloadDistrict={preloadDistrict}
                onInteractionTrigger={setNearbyInteraction}
                portalState={activePortalId === "city" ? portalState : "OFF"}
                uBoot={activePortalId === "city" ? uBoot : 0}
              />
            )}

            {/* Third-Person Character Controller */}
            <CharacterController
              isBillboardOpen={isBillboardOpen || isBillboardViewOnly}
              onToggleBillboard={setIsBillboardOpen}
              onProximityChange={setCanInteractBillboard}
              activeInteraction={activeInteraction}
              nearbyInteraction={nearbyInteraction}
              onTriggerInteraction={handleTriggerInteraction}
              onCloseInteraction={() => {
                setActiveInteraction(null);
                setIsFastTravelOpen(false);
              }}
              onFastTravel={handlePortalTransition}
              isSitting={isSitting}
              playerPosRef={playerPosRef}
              camYawRef={camYawRef}
              viewDist={viewDist}
              currentDistrict={currentDistrict}
              portalFramingTarget={portalFramingTarget}
              onSkipPortalFraming={handleSkipPortalFraming}
              onPointerLockChange={setIsPointerLocked}
              isFastTravelOpen={isFastTravelOpen}
              isTransitioning={isTransitioning}
            />
          </Physics>
        </Suspense>

        {/* Post-Processing Bloom at half resolution & Vignette */}
        <EffectComposer>
          <Bloom
            luminanceThreshold={0.8}
            luminanceSmoothing={0.15}
            intensity={0.35}
            height={240}
          />
          <Vignette
            eskil={false}
            offset={0.12}
            darkness={0.4}
          />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
