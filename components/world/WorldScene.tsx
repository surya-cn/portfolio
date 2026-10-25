"use client";

import { useState, useRef, Suspense, useEffect, useCallback } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, Sky, Environment } from "@react-three/drei";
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
import { useTheme } from "@/components/layout/ThemeProvider";

// Inner 3D component driving the dynamic Sky, Sun/Moon, Fog, and Lighting from timeOfDayRef
function DayNightLighting({
  timeOfDayRef,
  onDayNightChange,
  isNight,
}: {
  timeOfDayRef: React.MutableRefObject<number>;
  onDayNightChange: (isNight: boolean, timeVal: number) => void;
  isNight: boolean;
}) {
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const skyRef = useRef<SkyImpl>(null);

  const prevIsNight = useRef(false);
  const lastUiUpdate = useRef(0);

  // Pre-allocated colors
  const daySunColor = useRef(new THREE.Color("#fffbeb"));
  const nightMoonColor = useRef(new THREE.Color("#93c5fd"));
  const dayAmbientColor = useRef(new THREE.Color("#ffffff"));
  const nightAmbientColor = useRef(new THREE.Color("#1e1b4b"));
  const dayFogColor = useRef(new THREE.Color("#8fa0b5")); // Soft atmospheric sky fog
  const nightFogColor = useRef(new THREE.Color("#080812")); // Deep dark cyber night

  useFrame((state, delta) => {
    // 1. Advance automatic drift: ~10 minutes (600s) per full cycle
    timeOfDayRef.current = (timeOfDayRef.current + delta / 600) % 1.0;
    const t = timeOfDayRef.current;
    const alpha = t * Math.PI * 2;

    // 2. Day factor (1.0 at noon, 0.0 at midnight)
    const rawSin = Math.sin(alpha);
    const dayFactor = THREE.MathUtils.clamp(rawSin * 1.8 + 0.5, 0, 1);
    const isNight = dayFactor < 0.42;

    // 3. Directional Light (Sun during day, Moon at night)
    const sunX = Math.cos(alpha) * 45;
    const sunY = rawSin * 45;
    const sunZ = Math.sin(alpha) * 22;

    if (dirLightRef.current) {
      dirLightRef.current.position.set(sunX, Math.max(sunY, 8), sunZ);
      dirLightRef.current.intensity = THREE.MathUtils.lerp(0.25, 2.0, dayFactor);
      dirLightRef.current.color.lerpColors(nightMoonColor.current, daySunColor.current, dayFactor);
    }

    // 4. Ambient & Hemisphere Lighting (Provides bright, soft bounce light during daytime)
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(0.12, 0.65, dayFactor);
      ambientLightRef.current.color.lerpColors(
        nightAmbientColor.current,
        dayAmbientColor.current,
        dayFactor
      );
    }

    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(0.08, 0.85, dayFactor);
    }

    // Dynamic camera exposure (Clear, vibrant, non-blown-out)
    state.gl.toneMappingExposure = THREE.MathUtils.lerp(0.85, 1.15, dayFactor);

    // 5. Dynamic Fog and Background Color (Soft daytime fog preventing white void)
    const currentFog = new THREE.Color().lerpColors(
      nightFogColor.current,
      dayFogColor.current,
      dayFactor
    );
    state.scene.background = currentFog;
    if (state.scene.fog instanceof THREE.Fog) {
      state.scene.fog.color = currentFog;
      state.scene.fog.near = THREE.MathUtils.lerp(22, 32, dayFactor);
      state.scene.fog.far = THREE.MathUtils.lerp(58, 85, dayFactor);
    }

    // 6. Update Sky Uniforms
    if (skyRef.current && skyRef.current.material) {
      const shaderMat = skyRef.current.material as THREE.ShaderMaterial;
      if (shaderMat.uniforms && shaderMat.uniforms.sunPosition) {
        shaderMat.uniforms.sunPosition.value.set(sunX, sunY, sunZ);
      }
    }

    // 7. Throttled UI & Theme sync notification (every ~200ms or on day/night boundary)
    const now = state.clock.getElapsedTime();
    if (isNight !== prevIsNight.current || now - lastUiUpdate.current > 0.25) {
      prevIsNight.current = isNight;
      lastUiUpdate.current = now;
      onDayNightChange(isNight, t);
    }
  });

  return (
    <>
      {/* Ambient & Hemisphere Lighting */}
      <ambientLight ref={ambientLightRef} intensity={0.5} />
      <hemisphereLight ref={hemiLightRef} args={["#bae6fd", "#e2e8f0", 1.0]} />

      {/* Image-Based Lighting / HDRI Environment Map */}
      <Environment preset="city" environmentIntensity={isNight ? 0.05 : 0.65} />

      {/* Single Main Directional Light (Sun/Moon) - ONLY light that casts shadows */}
      <directionalLight
        ref={dirLightRef}
        position={[25, 45, 20]}
        intensity={1.3}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-30}
        shadow-camera-right={30}
        shadow-camera-top={30}
        shadow-camera-bottom={-30}
        shadow-bias={-0.0001}
      />

      {/* Sky Component */}
      <Sky
        ref={skyRef}
        distance={450000}
        sunPosition={[20, 30, 20]}
        inclination={0.6}
        azimuth={0.25}
        turbidity={8}
        rayleigh={2}
      />

      {/* Stars (Faded in at night) */}
      <Stars radius={50} depth={30} count={2200} factor={4} saturation={0} fade speed={1} />
    </>
  );
}

export default function WorldScene() {
  // Global timeOfDay: start in daytime at 0.25 (12:00 PM High Noon)
  const timeOfDayRef = useRef(0.25);
  const [timeOfDayState, setTimeOfDayState] = useState(0.25);
  const [isNight, setIsNight] = useState(false);

  // Interaction states
  const [isBillboardOpen, setIsBillboardOpen] = useState(false);
  const [canInteractBillboard, setCanInteractBillboard] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  // Sleep sequence states
  const [isSleeping, setIsSleeping] = useState(false);
  const [isSitting, setIsSitting] = useState(false);
  const [targetIsDay, setTargetIsDay] = useState(false);

  const { theme, setTheme } = useTheme();

  useEffect(() => {
    // Record mode in localStorage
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

  // Handle Day/Night sync with site theme
  const handleDayNightChange = useCallback(
    (nightActive: boolean, timeVal: number) => {
      setIsNight(nightActive);
      setTimeOfDayState(timeVal);

      // Sync site theme to day/night (light when day, dark when night)
      const desiredTheme = nightActive ? "dark" : "light";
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

    // Determine target phase (opposite of current phase)
    const nextIsDay = isNight;
    setTargetIsDay(nextIsDay);

    // 2. Wait for sit animation, then advance time while faded black
    setTimeout(() => {
      // Advance time to opposite phase
      if (isNight) {
        // Jump to Daytime (High Noon: 0.25)
        timeOfDayRef.current = 0.25;
        setTimeOfDayState(0.25);
        setIsNight(false);
        setTheme("light");
      } else {
        // Jump to Nighttime (Midnight: 0.75)
        timeOfDayRef.current = 0.75;
        setTimeOfDayState(0.75);
        setIsNight(true);
        setTheme("dark");
      }

      // 3. Wait a moment in deep rest, then wake up & stand
      setTimeout(() => {
        setIsSitting(false);

        // 4. Fade back in & unlock controls
        setTimeout(() => {
          setIsSleeping(false);
        }, 800);
      }, 700);
    }, 900);
  }, [isSleeping, isNight, setTheme]);

  // Direct "Switch Theme" action (jumps time immediately without sleep sequence)
  const handleToggleTheme = useCallback(() => {
    if (isSleeping) return;

    if (isNight) {
      // Switch directly to Day
      timeOfDayRef.current = 0.25;
      setTimeOfDayState(0.25);
      setIsNight(false);
      setTheme("light");
    } else {
      // Switch directly to Night
      timeOfDayRef.current = 0.75;
      setTimeOfDayState(0.75);
      setIsNight(true);
      setTheme("dark");
    }
  }, [isSleeping, isNight, setTheme]);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden select-none">
      {/* Drei Loading Screen with Skip Button */}
      <WorldLoadingScreen manualFinished={sceneReady} />

      {/* Weak GPU / Mobile Device Advisory */}
      <DeviceBenchmarkPrompt />

      {/* Fullscreen Fade to Black during Sleep */}
      <SleepFadeOverlay isSleeping={isSleeping} targetIsDay={targetIsDay} />

      {/* Top HUD with persistent 'Switch to Classic Site', Time Display, and [E] prompt */}
      <WorldHUD
        canInteractBillboard={canInteractBillboard}
        isBillboardOpen={isBillboardOpen}
        onOpenBillboard={() => setIsBillboardOpen(true)}
        timeOfDay={timeOfDayState}
        isNight={isNight}
      />

      {/* About Dossier in-world overlay (theme-synchronized) */}
      <BillboardOverlay
        isOpen={isBillboardOpen}
        onClose={() => setIsBillboardOpen(false)}
        isNight={isNight}
      />

      {/* Right-click Context Menu (with Sleep & Switch Theme) */}
      <WorldContextMenu
        onOpenBillboard={() => setIsBillboardOpen(true)}
        onSleep={handleSleep}
        onToggleTheme={handleToggleTheme}
        isNight={isNight}
        isSleeping={isSleeping}
      />

      {/* Main 3D Canvas */}
      <Canvas
        shadows
        camera={{ position: [0, 3, 5], fov: 55 }}
        className="w-full h-full"
        gl={{
          antialias: true,
          alpha: false,
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.25,
          powerPreference: "high-performance",
        }}
      >
        <fog attach="fog" args={["#8fa0b5", 25, 85]} />

        {/* Dynamic Day/Night Lighting, Sun/Moon, Sky, and Fog */}
        <DayNightLighting
          timeOfDayRef={timeOfDayRef}
          onDayNightChange={handleDayNightChange}
          isNight={isNight}
        />

        {/* Rapier Physics World */}
        <Suspense fallback={null}>
          <Physics gravity={[0, -9.81, 0]}>
            {/* City Block with Street Lamps (on at night) & Billboard */}
            <CityBlock isBillboardFocused={isBillboardOpen} isNight={isNight} />

            {/* Third-Person Character with WASD + Orbit / GTA Auto-Follow + Wall Collision */}
            <CharacterController
              isBillboardOpen={isBillboardOpen}
              onToggleBillboard={setIsBillboardOpen}
              onProximityChange={setCanInteractBillboard}
              isSitting={isSitting}
            />
          </Physics>
        </Suspense>

        {/* Post-Processing Bloom & Vignette */}
        <EffectComposer>
          <Bloom
            luminanceThreshold={isNight ? 0.55 : 1.15}
            luminanceSmoothing={0.15}
            intensity={isNight ? 0.65 : 0.12}
            height={300}
          />
          <Vignette eskil={false} offset={0.12} darkness={isNight ? 0.85 : 0.25} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
