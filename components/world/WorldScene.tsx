"use client";

import { useState, useRef, Suspense, useEffect, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, Sky, AdaptiveDpr, PerformanceMonitor } from "@react-three/drei";
import type { Sky as SkyImpl } from "three-stdlib";
import { Physics } from "@react-three/rapier";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";

import CityBlock from "./CityBlock";
import ArcadeRoad from "./ArcadeRoad";
import ArcadeDistrict, { ArcadeProxy } from "./ArcadeDistrict";
import CharacterController, { InteractionTarget } from "./CharacterController";
import WorldHUD from "./WorldHUD";
import WorldCompass from "./WorldCompass";
import WorldMinimap from "./WorldMinimap";
import InteractionOverlay from "./InteractionOverlay";
import DynamicWorldLighting from "./DynamicWorldLighting";
import {
  SpawnDirectionalSignpost,
  ArcadeGateSign,
  BlockedRoadGate,
} from "./WorldSignposts";
import BillboardOverlay from "./BillboardOverlay";
import WorldContextMenu from "./WorldContextMenu";
import SleepFadeOverlay from "./SleepFadeOverlay";
import WorldLoadingScreen from "./WorldLoadingScreen";
import DeviceBenchmarkPrompt from "./DeviceBenchmarkPrompt";
import { PerfHUD, PerfReporter } from "./PerfMonitor";
import { useTheme } from "@/components/layout/ThemeProvider";
import { WORLD_ZONES } from "./worldConfig";

// Inner 3D component driving the dynamic Sky, Sun/Moon, Fog, and Lighting continuously
// Includes seamless 3-second mood crossfading between City and Arcade districts
function DayNightLighting({
  timeOfDayRef,
  onDayNightChange,
  isTimeFrozen,
  playerPosRef,
}: {
  timeOfDayRef: React.MutableRefObject<number>;
  onDayNightChange: (dayFactor: number, timeVal: number) => void;
  isTimeFrozen?: React.MutableRefObject<boolean>;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
}) {
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const skyRef = useRef<SkyImpl>(null);

  const lastUiUpdate = useRef(0);

  // Pre-allocated colors for smooth interpolation (strictly warm orange/amber to deep navy blue; NO purple/pink/coral)
  const daySunColor = useRef(new THREE.Color("#fffdf5"));
  const nightMoonColor = useRef(new THREE.Color("#93c5fd"));

  const dayHemiSky = useRef(new THREE.Color("#bae6fd"));
  const nightHemiSky = useRef(new THREE.Color("#08142c")); // Slate navy night bounce
  const duskHemiSky = useRef(new THREE.Color("#f59e0b")); // Warm amber horizon bounce

  // Daytime fog color matched to horizon sky (#9fc0d8)
  const dayFogColor = useRef(new THREE.Color("#9fc0d8"));
  // Night fog: darker blue, not grey (#061024)
  const nightFogColor = useRef(new THREE.Color("#061024"));
  const duskFogColor = useRef(new THREE.Color("#d97706")); // Warm amber sunset fog
  const dawnFogColor = useRef(new THREE.Color("#b45309")); // Warm golden amber sunrise fog

  // Arcade District Mood Fog & Ambient
  const arcadeFogNight = useRef(new THREE.Color("#081021"));
  const arcadeFogDay = useRef(new THREE.Color("#182638"));
  const arcadeMoodFactor = useRef(0);

  useFrame((state, delta) => {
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

    // 4. Smooth 3-Second Zone Mood Crossfade
    const pPos = playerPosRef?.current;
    let targetArcadeMood = 0;
    if (pPos) {
      if (pPos.z < -140) {
        targetArcadeMood = 1.0;
      } else if (pPos.z > -70) {
        targetArcadeMood = 0.0;
      } else {
        targetArcadeMood = (-70 - pPos.z) / 70;
      }
    }
    // lambda = 1.0 gives ~3.0s exponential smooth transition
    arcadeMoodFactor.current = THREE.MathUtils.damp(
      arcadeMoodFactor.current,
      targetArcadeMood,
      1.0,
      delta
    );

    // 5. Directional Light (Sun / Moon) - ONLY shadow-casting light in scene
    const sunX = Math.cos(alpha) * 45;
    const sunY = rawSin * 45;
    const sunZ = Math.sin(alpha) * 22;

    if (dirLightRef.current) {
      if (sunY >= 0) {
        dirLightRef.current.position.set(sunX, Math.max(sunY, 8), sunZ);
      } else {
        // Moon rises from opposite side of the horizon
        dirLightRef.current.position.set(-sunX, Math.max(-sunY, 12), -sunZ);
      }

      // Base color between cool moon and warm daylight (pure neutral tones - NO mood crossfade on directional light, removing maroon tint!)
      const lightCol = new THREE.Color().lerpColors(
        nightMoonColor.current,
        daySunColor.current,
        dayFactor
      );
      // Subtle natural warm solar tint during dusk and dawn only (no oversaturated red/maroon)
      const warmSkyTint = isDusk ? new THREE.Color("#fde68a") : new THREE.Color("#fef3c7");
      lightCol.lerp(warmSkyTint, twilightFactor * 0.4);
      dirLightRef.current.color.copy(lightCol);

      // Balanced directional light intensity
      dirLightRef.current.intensity = THREE.MathUtils.lerp(0.65, 1.85, dayFactor);
    }

    // 6. Hemisphere Lighting (Ambient ground/sky bounce: elevated at night so character is clearly readable)
    if (hemiLightRef.current) {
      // Elevated night ambient, especially in Arcade plaza
      const nightAmbient = THREE.MathUtils.lerp(0.55, 0.78, arcadeMoodFactor.current);
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(nightAmbient, 0.88, dayFactor);

      const skyCol = new THREE.Color().lerpColors(
        nightHemiSky.current,
        dayHemiSky.current,
        dayFactor
      );
      skyCol.lerp(duskHemiSky.current, twilightFactor * 0.5);
      // Mood crossfade tints ambient bounce
      skyCol.lerp(new THREE.Color("#38bdf8"), arcadeMoodFactor.current * 0.4);
      hemiLightRef.current.color.copy(skyCol);

      // Ground bounce
      const groundCol = new THREE.Color().lerpColors(
        new THREE.Color("#181e2b"),
        new THREE.Color("#2a3240"),
        dayFactor
      );
      groundCol.lerp(new THREE.Color("#0c1b2e"), arcadeMoodFactor.current * 0.5);
      hemiLightRef.current.groundColor.copy(groundCol);
    }

    // 7. Dynamic Camera Tone Mapping Exposure
    state.gl.toneMappingExposure = THREE.MathUtils.lerp(0.95, 1.15, dayFactor);

    // 8. Dynamic Fog & Background with Zone Mood Blending (Fog matches horizon so far end of road is never pure white)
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
    const blendedFog = currentFog.lerp(arcadeBaseFog, arcadeMoodFactor.current * 0.85);

    state.gl.setClearColor(blendedFog, 1);
    state.scene.background = blendedFog;
    if (state.scene.fog instanceof THREE.Fog) {
      state.scene.fog.color = blendedFog;
      state.scene.fog.near = THREE.MathUtils.lerp(55, 95, dayFactor);
      state.scene.fog.far = THREE.MathUtils.lerp(160, 240, dayFactor);
    }

    // 9. Sky Scattering (Capped Rayleigh <= 1.4 to strictly prevent purple/magenta scattering at horizon)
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

      {/* Exactly 1 Directional Light (Sun/Moon) - 1024x1024 Shadow Map */}
      <directionalLight
        ref={dirLightRef}
        position={[25, 45, 20]}
        intensity={1.3}
        castShadow
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-bias={-0.0001}
      />

      {/* Procedural Sky Component (No runtime HDR download) */}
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

// Zone Streaming Hysteresis Watcher: loads within radius, unloads beyond 1.5x radius
function ZoneStreamingWatcher({
  playerPosRef,
  onZoneStreamingChange,
}: {
  playerPosRef: React.MutableRefObject<THREE.Vector3>;
  onZoneStreamingChange: (cityLoaded: boolean, arcadeLoaded: boolean) => void;
}) {
  const cityLoadedRef = useRef(true);
  const arcadeLoadedRef = useRef(false);
  const lastCheck = useRef(0);

  useFrame((state) => {
    const now = state.clock.getElapsedTime();
    if (now - lastCheck.current < 0.25) return;
    lastCheck.current = now;

    const p = playerPosRef.current;
    if (!p) return;

    const distCity = Math.hypot(p.x, p.z);
    const distArcade = Math.hypot(p.x - WORLD_ZONES.arcade.center[0], p.z - WORLD_ZONES.arcade.center[2]);

    let cityChanged = false;
    let arcadeChanged = false;

    // City hysteresis: load at <= 70m, unload at > 105m (1.5x)
    if (!cityLoadedRef.current && distCity <= 70) {
      cityLoadedRef.current = true;
      cityChanged = true;
    } else if (cityLoadedRef.current && distCity > 105) {
      cityLoadedRef.current = false;
      cityChanged = true;
    }

    // Arcade hysteresis: load at <= 85m, unload at > 127.5m (1.5x)
    if (!arcadeLoadedRef.current && distArcade <= 85) {
      arcadeLoadedRef.current = true;
      arcadeChanged = true;
    } else if (arcadeLoadedRef.current && distArcade > 127.5) {
      arcadeLoadedRef.current = false;
      arcadeChanged = true;
    }

    if (cityChanged || arcadeChanged) {
      onZoneStreamingChange(cityLoadedRef.current, arcadeLoadedRef.current);
    }
  });

  return null;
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

  // Zone streaming states
  const [isCityLoaded, setIsCityLoaded] = useState(true);
  const [isArcadeLoaded, setIsArcadeLoaded] = useState(false);

  const handleZoneStreamingChange = useCallback((city: boolean, arcade: boolean) => {
    setIsCityLoaded(city);
    setIsArcadeLoaded(arcade);
  }, []);

  // Interaction states
  const [isBillboardOpen, setIsBillboardOpen] = useState(false);
  const [isBillboardViewOnly, setIsBillboardViewOnly] = useState(false);
  const [viewDist, setViewDist] = useState<number | undefined>(undefined);
  const [canInteractBillboard, setCanInteractBillboard] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  // Arcade & Pod Custom Interaction states
  const [nearbyInteraction, setNearbyInteraction] = useState<InteractionTarget | null>(null);
  const [activeInteraction, setActiveInteraction] = useState<InteractionTarget | null>(null);

  // Sleep sequence states
  const [isSleeping, setIsSleeping] = useState(false);
  const [isSitting, setIsSitting] = useState(false);
  const [targetIsDay, setTargetIsDay] = useState(false);

  // Debug flags (?debug=colliders, ?debug=perf, ?time=, ?freeze=true)
  const [isDebugColliders, setIsDebugColliders] = useState(false);
  const [isDebugPerf, setIsDebugPerf] = useState(false);

  const { theme, setTheme } = useTheme();
  const themeRef = useRef(theme);
  useEffect(() => {
    themeRef.current = theme;
  }, [theme]);

  // Handle Day/Night sync throttled to 10Hz max: guaranteed >= 4.5:1 text contrast at every dayFactor
  const handleDayNightChange = useCallback(
    (dayFactor: number, timeVal: number) => {
      // Direct DOM CSS variable update with luminance-based contrast
      if (containerRef.current) {
        let cardBg: string;
        let cardBorder: string;
        let textPrimary: string;
        let textMuted: string;
        let accentColor: string;
        let textShadow: string;

        if (dayFactor < 0.5) {
          // Dark Phase (Night, Dusk into Night): High-opacity dark slate panel (0.92)
          const t = dayFactor / 0.5;
          const rBg = Math.round(12 + (28 - 12) * t);
          const gBg = Math.round(16 + (38 - 16) * t);
          const bBg = Math.round(28 + (54 - 28) * t);
          cardBg = `rgba(${rBg}, ${gBg}, ${bBg}, 0.92)`;
          cardBorder = "rgba(71, 85, 105, 0.90)";

          // Pure white text ensures >= 12:1 contrast ratio against dark panel
          textPrimary = "#ffffff";
          textMuted = "#cbd5e1";
          accentColor = "#34d399";
          textShadow = "0 1px 2px rgba(0, 0, 0, 0.85), 0 0 1px rgba(0, 0, 0, 0.7)";
        } else {
          // Light Phase (Day, Dusk down to midpoint): High-opacity light slate panel (0.94)
          const t = (dayFactor - 0.5) / 0.5;
          const rBg = Math.round(241 + (255 - 241) * t);
          const gBg = Math.round(245 + (255 - 245) * t);
          const bBg = Math.round(249 + (255 - 249) * t);
          cardBg = `rgba(${rBg}, ${gBg}, ${bBg}, 0.94)`;
          cardBorder = "rgba(203, 213, 225, 0.95)";

          // Near-black text ensures >= 16:1 contrast ratio against light panel
          textPrimary = "#09090b";
          textMuted = "#475569";
          accentColor = "#059669";
          textShadow = "0 1px 1px rgba(255, 255, 255, 0.8)";
        }

        const style = containerRef.current.style;
        style.setProperty("--world-ui-bg", cardBg);
        style.setProperty("--world-ui-border", cardBorder);
        style.setProperty("--world-ui-text", textPrimary);
        style.setProperty("--world-ui-muted", textMuted);
        style.setProperty("--world-ui-accent", accentColor);
        style.setProperty("--world-ui-text-shadow", textShadow);
      }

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

  useEffect(() => {
    let initialT = 0.25;

    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const debugVal = params.get("debug");
      setIsDebugColliders(debugVal === "colliders" || params.has("colliders"));
      setIsDebugPerf(debugVal === "perf" || params.has("perf"));

      // Optional direct time parameter for testing day/mid-dusk/night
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
          if (parts[2] < -100) {
            setIsArcadeLoaded(true);
            if (parts[2] < -130) setIsCityLoaded(false);
          }
        }
      }
    }

    // Immediately synchronize CSS variables and theme on mount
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

  // "Sleep" Sequence: Character sits, screen fades to black, timeOfDay advances, fade in
  const handleSleep = useCallback(() => {
    if (isSleeping) return;

    // 1. Lock controls and make character sit down
    setIsSleeping(true);
    setIsSitting(true);
    setIsBillboardOpen(false);
    setActiveInteraction(null);

    // Determine target phase
    const nextIsDay = dayFactorState < 0.5;
    setTargetIsDay(nextIsDay);

    // 2. Wait for sit animation, then advance time while faded black
    setTimeout(() => {
      if (dayFactorState < 0.5) {
        // Jump to Daytime (High Noon: 0.25)
        timeOfDayRef.current = 0.25;
        setTimeOfDayState(0.25);
        setDayFactorState(1.0);
        setTheme("light");
      } else {
        // Jump to Nighttime (Midnight: 0.75)
        timeOfDayRef.current = 0.75;
        setTimeOfDayState(0.75);
        setDayFactorState(0.0);
        setTheme("dark");
      }

      // 3. Wait in rest, then stand
      setTimeout(() => {
        setIsSitting(false);

        // 4. Fade back in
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

      {/* Performance Monitor Overlay (?debug=perf) */}
      <PerfHUD isDebugPerf={isDebugPerf} />

      {/* Top HUD with persistent 'Switch to Classic Site', Time Display, and [E] prompt */}
      <WorldHUD
        canInteractBillboard={canInteractBillboard}
        isBillboardOpen={isBillboardOpen}
        onOpenBillboard={() => setIsBillboardOpen(true)}
        nearbyInteraction={nearbyInteraction}
        onTriggerInteraction={setActiveInteraction}
        isCustomInteractionOpen={!!activeInteraction}
        timeOfDay={timeOfDayState}
        dayFactor={dayFactorState}
      />

      {/* Top Centre Compass Strip (Hidden while interaction is open) */}
      <WorldCompass
        playerPosRef={playerPosRef}
        camYawRef={camYawRef}
        dayFactor={dayFactorState}
        isHidden={isBillboardOpen || !!activeInteraction}
      />

      {/* Bottom Right Minimap with M Toggle */}
      <WorldMinimap
        playerPosRef={playerPosRef}
        camYawRef={camYawRef}
        dayFactor={dayFactorState}
      />

      {/* Custom Interaction Overlay for Arcade Cabinets & Project Pods */}
      <InteractionOverlay
        target={activeInteraction}
        isOpen={!!activeInteraction}
        onClose={() => setActiveInteraction(null)}
        dayFactor={dayFactorState}
      />

      {/* About Dossier in-world overlay (smooth transition) */}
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

      {/* Main 3D Canvas */}
      <Canvas
        shadows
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

        <fog attach="fog" args={["#9fc0d8", 90, 220]} />

        {/* Dynamic Day/Night Lighting, Sun/Moon, Sky, and Fog with 3s Mood Crossfade */}
        <DayNightLighting
          timeOfDayRef={timeOfDayRef}
          onDayNightChange={handleDayNightChange}
          isTimeFrozen={isTimeFrozen}
          playerPosRef={playerPosRef}
        />

        {/* Dynamic Real Point Lights: at most 3 lights nearest to the player across world */}
        <DynamicWorldLighting
          playerPosRef={playerPosRef}
          dayFactor={dayFactorState}
        />

        {/* Zone Streaming Hysteresis Watcher */}
        <ZoneStreamingWatcher
          playerPosRef={playerPosRef}
          onZoneStreamingChange={handleZoneStreamingChange}
        />

        {/* Rapier Physics World (60Hz fixed step + interpolated visual bodies) */}
        <Suspense fallback={null}>
          <Physics
            timeStep={1 / 60}
            interpolate
            debug={isDebugColliders}
            gravity={[0, -9.81, 0]}
          >
            {/* City Block with Props, Colliders, Billboard & Signposts (Streamed) */}
            <group visible={isCityLoaded}>
              <CityBlock
                isBillboardFocused={isBillboardOpen || isBillboardViewOnly}
                dayFactor={dayFactorState}
                playerPosRef={playerPosRef}
              />
              <SpawnDirectionalSignpost playerPosRef={playerPosRef} />
              <BlockedRoadGate
                position={[-18, 0, 0]}
                rotationY={Math.PI / 2}
                destinationName="Tech Foundry"
                distance={150}
              />
              <BlockedRoadGate
                position={[18, 0, 0]}
                rotationY={-Math.PI / 2}
                destinationName="Green Valley"
                distance={160}
              />
              <BlockedRoadGate
                position={[0, 0, 23.5]}
                rotationY={Math.PI}
                destinationName="Comms Tower"
                distance={150}
              />
            </group>

            {/* 150-200m Curving Road to Arcade District */}
            <ArcadeRoad dayFactor={dayFactorState} />

            {/* Large Overhead Gate Sign at Arcade Entrance */}
            <ArcadeGateSign />

            {/* Arcade District Shell (80m Plaza, Holo-Tower, Cabinets, Pods, Buildings) (Streamed) */}
            <group visible={isArcadeLoaded}>
              <ArcadeDistrict
                dayFactor={dayFactorState}
                playerPosRef={playerPosRef}
                onInteractionTrigger={setNearbyInteraction}
              />
            </group>

            {/* Low-detail unlit silhouette proxy of Arcade when distant (> 85m) */}
            <ArcadeProxy visible={!isArcadeLoaded} />

            {/* Third-Person Character Controller */}
            <CharacterController
              isBillboardOpen={isBillboardOpen || isBillboardViewOnly}
              onToggleBillboard={setIsBillboardOpen}
              onProximityChange={setCanInteractBillboard}
              activeInteraction={activeInteraction}
              nearbyInteraction={nearbyInteraction}
              onTriggerInteraction={setActiveInteraction}
              onCloseInteraction={() => setActiveInteraction(null)}
              isSitting={isSitting}
              playerPosRef={playerPosRef}
              camYawRef={camYawRef}
              viewDist={viewDist}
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
