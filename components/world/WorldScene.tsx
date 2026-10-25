"use client";

import { useState, useRef, Suspense, useEffect, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, Sky, AdaptiveDpr, PerformanceMonitor } from "@react-three/drei";
import type { Sky as SkyImpl } from "three-stdlib";
import { Physics } from "@react-three/rapier";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";

import CityBlock from "./CityBlock";
import CharacterController from "./CharacterController";
import WorldHUD from "./WorldHUD";
import BillboardOverlay from "./BillboardOverlay";
import WorldContextMenu from "./WorldContextMenu";
import SleepFadeOverlay from "./SleepFadeOverlay";
import WorldLoadingScreen from "./WorldLoadingScreen";
import DeviceBenchmarkPrompt from "./DeviceBenchmarkPrompt";
import { PerfHUD, PerfReporter } from "./PerfMonitor";
import { useTheme } from "@/components/layout/ThemeProvider";

// Inner 3D component driving the dynamic Sky, Sun/Moon, Fog, and Lighting continuously
function DayNightLighting({
  timeOfDayRef,
  onDayNightChange,
}: {
  timeOfDayRef: React.MutableRefObject<number>;
  onDayNightChange: (dayFactor: number, timeVal: number) => void;
}) {
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const skyRef = useRef<SkyImpl>(null);

  const lastUiUpdate = useRef(0);

  // Pre-allocated colors for smooth interpolation (strictly warm orange/amber to deep navy blue; NO purple/pink/coral)
  const daySunColor = useRef(new THREE.Color("#fffdf5"));
  const nightMoonColor = useRef(new THREE.Color("#93c5fd"));
  const duskAmberColor = useRef(new THREE.Color("#f97316")); // Pure warm golden orange dusk
  const dawnAmberColor = useRef(new THREE.Color("#ea580c")); // Pure warm golden amber dawn (no pink/coral)

  const dayHemiSky = useRef(new THREE.Color("#bae6fd"));
  const nightHemiSky = useRef(new THREE.Color("#08142c")); // Slate navy night bounce
  const duskHemiSky = useRef(new THREE.Color("#f59e0b")); // Warm amber horizon bounce

  // Daytime fog color matched to horizon sky (#9fc0d8)
  const dayFogColor = useRef(new THREE.Color("#9fc0d8"));
  // Night fog: darker blue, not grey (#061024)
  const nightFogColor = useRef(new THREE.Color("#061024"));
  const duskFogColor = useRef(new THREE.Color("#d97706")); // Warm amber sunset fog (strictly no violet/magenta)
  const dawnFogColor = useRef(new THREE.Color("#b45309")); // Warm golden amber sunrise fog

  useFrame((state, delta) => {
    // 1. Advance automatic drift: ~10 minutes (600s) per full cycle
    timeOfDayRef.current = (timeOfDayRef.current + delta / 600) % 1.0;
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

    // 4. Directional Light (Sun / Moon) - ONLY shadow-casting light in scene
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

      // Base color between cool moon and warm daylight
      const lightCol = new THREE.Color().lerpColors(nightMoonColor.current, daySunColor.current, dayFactor);
      // Strictly warm amber/orange tint during dusk and dawn (NO pink/coral)
      const warmSkyTint = isDusk ? duskAmberColor.current : dawnAmberColor.current;
      lightCol.lerp(warmSkyTint, twilightFactor * 0.7);
      dirLightRef.current.color.copy(lightCol);

      // Night moon light raised to 0.65 for high street readability
      dirLightRef.current.intensity = THREE.MathUtils.lerp(0.65, 2.0, dayFactor);
    }

    // 5. Hemisphere Lighting (Ambient ground/sky bounce: replaces separate ambientLight)
    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(0.42, 0.85, dayFactor);
      const skyCol = new THREE.Color().lerpColors(nightHemiSky.current, dayHemiSky.current, dayFactor);
      skyCol.lerp(duskHemiSky.current, twilightFactor * 0.6);
      hemiLightRef.current.color.copy(skyCol);
    }

    // 6. Dynamic Camera Tone Mapping Exposure
    state.gl.toneMappingExposure = THREE.MathUtils.lerp(0.95, 1.15, dayFactor);

    // 7. Dynamic Fog & Background (Strictly warm amber dusk/dawn to deep navy blue night; NO purple)
    const baseFog = new THREE.Color().lerpColors(nightFogColor.current, dayFogColor.current, dayFactor);
    const twilightFog = isDusk ? duskFogColor.current : dawnFogColor.current;
    const currentFog = baseFog.clone().lerp(twilightFog, twilightFactor * 0.75);

    state.scene.background = currentFog;
    if (state.scene.fog instanceof THREE.Fog) {
      state.scene.fog.color = currentFog;
      // Daytime fog starts at 90m, ends at 220m; Night fog is closer (45m to 140m) but darker blue
      state.scene.fog.near = THREE.MathUtils.lerp(45, 90, dayFactor);
      state.scene.fog.far = THREE.MathUtils.lerp(140, 220, dayFactor);
    }

    // 8. Sky Scattering (Capped Rayleigh <= 1.4 to strictly prevent purple/magenta scattering at horizon)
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
          // Keep rayleigh low so sunlight scatters into golden amber, never purple/magenta
          shaderMat.uniforms.rayleigh.value = THREE.MathUtils.lerp(
            0.4 + twilightFactor * 0.8,
            1.2,
            dayFactor
          );
        }
      }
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
        distance={450000}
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
  const [timeOfDayState, setTimeOfDayState] = useState(0.25);
  const [dayFactorState, setDayFactorState] = useState(1.0);

  // Pixel ratio quality scaling
  const [dpr, setDpr] = useState(1.5);

  // Interaction states
  const [isBillboardOpen, setIsBillboardOpen] = useState(false);
  const [canInteractBillboard, setCanInteractBillboard] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  // Sleep sequence states
  const [isSleeping, setIsSleeping] = useState(false);
  const [isSitting, setIsSitting] = useState(false);
  const [targetIsDay, setTargetIsDay] = useState(false);

  // Debug flags (?debug=colliders, ?debug=perf)
  const [isDebugColliders, setIsDebugColliders] = useState(false);
  const [isDebugPerf, setIsDebugPerf] = useState(false);

  const { theme, setTheme } = useTheme();

  useEffect(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      const debugVal = params.get("debug");
      setIsDebugColliders(debugVal === "colliders" || params.has("colliders"));
      setIsDebugPerf(debugVal === "perf" || params.has("perf"));
    }

    try {
      localStorage.setItem("portfolio_last_mode", "world");
    } catch {
      // Ignore
    }

    // Set initial light theme for daytime start
    setTheme("light");

    const timer = setTimeout(() => {
      setSceneReady(true);
    }, 400);

    return () => clearTimeout(timer);
  }, [setTheme]);

  // Handle Day/Night sync throttled to 10Hz max: directly writes CSS variables to container DOM
  const handleDayNightChange = useCallback(
    (dayFactor: number, timeVal: number) => {
      // Direct DOM CSS variable update (avoids React re-rendering container styling)
      if (containerRef.current) {
        const rBg = Math.round(10 + (250 - 10) * dayFactor);
        const gBg = Math.round(12 + (248 - 12) * dayFactor);
        const bBg = Math.round(18 + (240 - 18) * dayFactor);
        const aBg = (0.88 + 0.04 * dayFactor).toFixed(2);
        const cardBg = `rgba(${rBg}, ${gBg}, ${bBg}, ${aBg})`;

        const rBd = Math.round(39 + (212 - 39) * dayFactor);
        const gBd = Math.round(39 + (212 - 39) * dayFactor);
        const bBd = Math.round(42 + (216 - 42) * dayFactor);
        const cardBorder = `rgba(${rBd}, ${gBd}, ${bBd}, 0.82)`;

        const rTx = Math.round(244 + (24 - 244) * dayFactor);
        const gTx = Math.round(244 + (24 - 244) * dayFactor);
        const bTx = Math.round(245 + (27 - 245) * dayFactor);
        const textPrimary = `rgba(${rTx}, ${gTx}, ${bTx}, 0.95)`;

        const rMu = Math.round(161 + (113 - 161) * dayFactor);
        const gMu = Math.round(161 + (113 - 161) * dayFactor);
        const bMu = Math.round(170 + (122 - 170) * dayFactor);
        const textMuted = `rgba(${rMu}, ${gMu}, ${bMu}, 0.9)`;

        const rAc = Math.round(16 + (5 - 16) * dayFactor);
        const gAc = Math.round(185 + (150 - 185) * dayFactor);
        const bAc = Math.round(129 + (105 - 129) * dayFactor);
        const accentColor = `rgb(${rAc}, ${gAc}, ${bAc})`;

        const style = containerRef.current.style;
        style.setProperty("--world-ui-bg", cardBg);
        style.setProperty("--world-ui-border", cardBorder);
        style.setProperty("--world-ui-text", textPrimary);
        style.setProperty("--world-ui-muted", textMuted);
        style.setProperty("--world-ui-accent", accentColor);
      }

      setDayFactorState(dayFactor);
      setTimeOfDayState(timeVal);

      // Only flip .light/.dark class when dayFactor crosses 0.5 threshold
      const desiredTheme = dayFactor >= 0.5 ? "light" : "dark";
      if (theme !== desiredTheme && !isSleeping) {
        setTheme(desiredTheme);
      }
    },
    [theme, setTheme, isSleeping]
  );

  // "Sleep" Sequence: Character sits, screen fades to black, timeOfDay advances, fade in
  const handleSleep = useCallback(() => {
    if (isSleeping) return;

    // 1. Lock controls and make character sit down
    setIsSleeping(true);
    setIsSitting(true);
    setIsBillboardOpen(false);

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

  // Direct "Switch Theme" action (jumps time immediately)
  const handleToggleTheme = useCallback(() => {
    if (isSleeping) return;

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
        timeOfDay={timeOfDayState}
        dayFactor={dayFactorState}
      />

      {/* About Dossier in-world overlay (smooth transition) */}
      <BillboardOverlay
        isOpen={isBillboardOpen}
        onClose={() => setIsBillboardOpen(false)}
        isNight={isNightBool}
        dayFactor={dayFactorState}
      />

      {/* Right-click Context Menu (with Sleep & Switch Theme) */}
      <WorldContextMenu
        onOpenBillboard={() => setIsBillboardOpen(true)}
        onSleep={handleSleep}
        onToggleTheme={handleToggleTheme}
        isNight={isNightBool}
        dayFactor={dayFactorState}
        isSleeping={isSleeping}
      />

      {/* Main 3D Canvas */}
      <Canvas
        shadows
        dpr={dpr}
        camera={{ position: [0, 3, 5], fov: 55 }}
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

        {/* Dynamic Day/Night Lighting, Sun/Moon, Sky, and Fog */}
        <DayNightLighting
          timeOfDayRef={timeOfDayRef}
          onDayNightChange={handleDayNightChange}
        />

        {/* Rapier Physics World (60Hz fixed step + interpolated visual bodies) */}
        <Suspense fallback={null}>
          <Physics
            timeStep={1 / 60}
            interpolate
            debug={isDebugColliders}
            gravity={[0, -9.81, 0]}
          >
            {/* City Block with Props, Colliders & Billboard */}
            <CityBlock
              isBillboardFocused={isBillboardOpen}
              dayFactor={dayFactorState}
            />

            {/* Third-Person Character Controller */}
            <CharacterController
              isBillboardOpen={isBillboardOpen}
              onToggleBillboard={setIsBillboardOpen}
              onProximityChange={setCanInteractBillboard}
              isSitting={isSitting}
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
