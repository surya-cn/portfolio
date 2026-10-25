"use client";

import { useState, useRef, Suspense, useEffect, useCallback, useMemo } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Stars, Sky } from "@react-three/drei";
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

// Inner 3D component driving the dynamic Sky, Sun/Moon, Fog, and Lighting continuously
function DayNightLighting({
  timeOfDayRef,
  onDayNightChange,
}: {
  timeOfDayRef: React.MutableRefObject<number>;
  onDayNightChange: (dayFactor: number, timeVal: number) => void;
}) {
  const dirLightRef = useRef<THREE.DirectionalLight>(null);
  const ambientLightRef = useRef<THREE.AmbientLight>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight>(null);
  const skyRef = useRef<SkyImpl>(null);

  const lastUiUpdate = useRef(0);

  // Pre-allocated colors for smooth interpolation
  const daySunColor = useRef(new THREE.Color("#fffdf5"));
  const nightMoonColor = useRef(new THREE.Color("#93c5fd"));
  const duskAmberColor = useRef(new THREE.Color("#fb923c")); // Warm golden dusk
  const dawnPinkColor = useRef(new THREE.Color("#f43f5e")); // Coral dawn

  const dayAmbientColor = useRef(new THREE.Color("#ffffff"));
  const nightAmbientColor = useRef(new THREE.Color("#1e293b")); // Readable night ambient
  const duskAmbientColor = useRef(new THREE.Color("#fdba74"));

  const dayHemiSky = useRef(new THREE.Color("#bae6fd"));
  const nightHemiSky = useRef(new THREE.Color("#38bdf8"));
  const duskHemiSky = useRef(new THREE.Color("#fb923c"));

  const dayFogColor = useRef(new THREE.Color("#8fa0b5"));
  const nightFogColor = useRef(new THREE.Color("#0f172a")); // Clear midnight slate
  const duskFogColor = useRef(new THREE.Color("#e879f9")); // Warm sunset violet/pink
  const dawnFogColor = useRef(new THREE.Color("#fb923c")); // Warm sunrise amber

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

    // 4. Directional Light (Sun / Moon)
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
      // Visibly blend warm orange/pink sunset glow during dusk and dawn
      const warmSkyTint = isDusk ? duskAmberColor.current : dawnPinkColor.current;
      lightCol.lerp(warmSkyTint, twilightFactor * 0.7);
      dirLightRef.current.color.copy(lightCol);

      // Night moon light raised to 0.65 for high readability!
      dirLightRef.current.intensity = THREE.MathUtils.lerp(0.65, 2.0, dayFactor);
    }

    // 5. Ambient Lighting (Raised to 0.32 at night so street, props, and character are clearly readable)
    if (ambientLightRef.current) {
      ambientLightRef.current.intensity = THREE.MathUtils.lerp(0.32, 0.65, dayFactor);
      const ambCol = new THREE.Color().lerpColors(nightAmbientColor.current, dayAmbientColor.current, dayFactor);
      ambCol.lerp(duskAmbientColor.current, twilightFactor * 0.45);
      ambientLightRef.current.color.copy(ambCol);
    }

    // 6. Hemisphere Lighting (Raised to 0.38 at night for soft bounce)
    if (hemiLightRef.current) {
      hemiLightRef.current.intensity = THREE.MathUtils.lerp(0.38, 0.80, dayFactor);
      const skyCol = new THREE.Color().lerpColors(nightHemiSky.current, dayHemiSky.current, dayFactor);
      skyCol.lerp(duskHemiSky.current, twilightFactor * 0.6);
      hemiLightRef.current.color.copy(skyCol);
    }

    // 7. Dynamic Camera Tone Mapping Exposure
    state.gl.toneMappingExposure = THREE.MathUtils.lerp(0.95, 1.15, dayFactor);

    // 8. Dynamic Fog & Background (Visible warm orange/pink sky & fog in dusk/dawn)
    const baseFog = new THREE.Color().lerpColors(nightFogColor.current, dayFogColor.current, dayFactor);
    const twilightFog = isDusk ? duskFogColor.current : dawnFogColor.current;
    const currentFog = baseFog.clone().lerp(twilightFog, twilightFactor * 0.75);

    state.scene.background = currentFog;
    if (state.scene.fog instanceof THREE.Fog) {
      state.scene.fog.color = currentFog;
      state.scene.fog.near = THREE.MathUtils.lerp(26, 34, dayFactor);
      state.scene.fog.far = THREE.MathUtils.lerp(65, 90, dayFactor);
    }

    // 9. Sky Scattering (Dusk & Dawn high Rayleigh scattering for warm orange/pink horizon)
    if (skyRef.current && skyRef.current.material) {
      const shaderMat = skyRef.current.material as THREE.ShaderMaterial;
      if (shaderMat.uniforms) {
        if (shaderMat.uniforms.sunPosition) {
          shaderMat.uniforms.sunPosition.value.set(sunX, Math.max(sunY, -8), sunZ);
        }
        if (shaderMat.uniforms.turbidity) {
          shaderMat.uniforms.turbidity.value = THREE.MathUtils.lerp(
            3 + twilightFactor * 12,
            6 + twilightFactor * 8,
            dayFactor
          );
        }
        if (shaderMat.uniforms.rayleigh) {
          shaderMat.uniforms.rayleigh.value = THREE.MathUtils.lerp(
            0.5 + twilightFactor * 5.0,
            1.5 + twilightFactor * 4.0,
            dayFactor
          );
        }
      }
    }

    // 10. Throttled UI update (notifies parent of continuous dayFactor)
    const now = state.clock.getElapsedTime();
    if (now - lastUiUpdate.current > 0.08) {
      lastUiUpdate.current = now;
      onDayNightChange(dayFactor, t);
    }
  });

  return (
    <>
      {/* Ambient & Hemisphere Lighting */}
      <ambientLight ref={ambientLightRef} intensity={0.5} />
      <hemisphereLight ref={hemiLightRef} args={["#bae6fd", "#e2e8f0", 0.6]} />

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
  const [dayFactorState, setDayFactorState] = useState(1.0);

  // Interaction states
  const [isBillboardOpen, setIsBillboardOpen] = useState(false);
  const [canInteractBillboard, setCanInteractBillboard] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  // Sleep sequence states
  const [isSleeping, setIsSleeping] = useState(false);
  const [isSitting, setIsSitting] = useState(false);
  const [targetIsDay, setTargetIsDay] = useState(false);

  // Debug colliders flag (?debug=colliders)
  const [isDebugColliders, setIsDebugColliders] = useState(false);

  const { theme, setTheme } = useTheme();

  useEffect(() => {
    // Check for ?debug=colliders in URL query
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      setIsDebugColliders(params.get("debug") === "colliders");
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

  // Handle Day/Night sync with continuous dayFactor and smooth class flip
  const handleDayNightChange = useCallback(
    (dayFactor: number, timeVal: number) => {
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

  // Interpolate CSS variables continuously from dayFactor
  const cssVars = useMemo(() => {
    const rBg = Math.round(10 + (250 - 10) * dayFactorState);
    const gBg = Math.round(12 + (248 - 12) * dayFactorState);
    const bBg = Math.round(18 + (240 - 18) * dayFactorState);
    const aBg = (0.88 + 0.04 * dayFactorState).toFixed(2);
    const cardBg = `rgba(${rBg}, ${gBg}, ${bBg}, ${aBg})`;

    const rBd = Math.round(39 + (212 - 39) * dayFactorState);
    const gBd = Math.round(39 + (212 - 39) * dayFactorState);
    const bBd = Math.round(42 + (216 - 42) * dayFactorState);
    const cardBorder = `rgba(${rBd}, ${gBd}, ${bBd}, 0.82)`;

    const rTx = Math.round(244 + (24 - 244) * dayFactorState);
    const gTx = Math.round(244 + (24 - 244) * dayFactorState);
    const bTx = Math.round(245 + (27 - 245) * dayFactorState);
    const textPrimary = `rgba(${rTx}, ${gTx}, ${bTx}, 0.95)`;

    const rMu = Math.round(161 + (113 - 161) * dayFactorState);
    const gMu = Math.round(161 + (113 - 161) * dayFactorState);
    const bMu = Math.round(170 + (122 - 170) * dayFactorState);
    const textMuted = `rgba(${rMu}, ${gMu}, ${bMu}, 0.9)`;

    const rAc = Math.round(16 + (5 - 16) * dayFactorState);
    const gAc = Math.round(185 + (150 - 185) * dayFactorState);
    const bAc = Math.round(129 + (105 - 129) * dayFactorState);
    const accentColor = `rgb(${rAc}, ${gAc}, ${bAc})`;

    return {
      "--world-ui-bg": cardBg,
      "--world-ui-border": cardBorder,
      "--world-ui-text": textPrimary,
      "--world-ui-muted": textMuted,
      "--world-ui-accent": accentColor,
    } as React.CSSProperties;
  }, [dayFactorState]);

  const isNightBool = dayFactorState < 0.5;

  return (
    <div
      className="relative w-full h-screen bg-black overflow-hidden select-none"
      style={cssVars}
    >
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
        <fog attach="fog" args={["#8fa0b5", 26, 85]} />

        {/* Dynamic Day/Night Lighting, Sun/Moon, Sky, and Fog */}
        <DayNightLighting
          timeOfDayRef={timeOfDayRef}
          onDayNightChange={handleDayNightChange}
        />

        {/* Rapier Physics World (with debug flag ?debug=colliders) */}
        <Suspense fallback={null}>
          <Physics debug={isDebugColliders} gravity={[0, -9.81, 0]}>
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

        {/* Post-Processing Bloom & Vignette (smoothly interpolated) */}
        <EffectComposer>
          <Bloom
            luminanceThreshold={THREE.MathUtils.lerp(0.55, 1.15, dayFactorState)}
            luminanceSmoothing={0.15}
            intensity={THREE.MathUtils.lerp(0.65, 0.12, dayFactorState)}
            height={300}
          />
          <Vignette
            eskil={false}
            offset={0.12}
            darkness={THREE.MathUtils.lerp(0.85, 0.25, dayFactorState)}
          />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
