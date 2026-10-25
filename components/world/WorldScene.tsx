"use client";

import { useState, Suspense, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { Stars, Sky } from "@react-three/drei";
import { Physics } from "@react-three/rapier";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";

import CityBlock from "./CityBlock";
import CharacterController from "./CharacterController";
import WorldHUD from "./WorldHUD";
import BillboardOverlay from "./BillboardOverlay";
import WorldContextMenu from "./WorldContextMenu";
import WorldLoadingScreen from "./WorldLoadingScreen";
import DeviceBenchmarkPrompt from "./DeviceBenchmarkPrompt";

export default function WorldScene() {
  const [isBillboardOpen, setIsBillboardOpen] = useState(false);
  const [canInteractBillboard, setCanInteractBillboard] = useState(false);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    // Record mode in localStorage
    try {
      localStorage.setItem("portfolio_last_mode", "world");
    } catch {
      // Ignore
    }

    const timer = setTimeout(() => {
      setSceneReady(true);
    }, 400);

    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden select-none">
      {/* Loading Screen with Drei Progress and Skip Button */}
      <WorldLoadingScreen manualFinished={sceneReady} />

      {/* Weak GPU / Mobile Device Advisory */}
      <DeviceBenchmarkPrompt />

      {/* Top HUD with persistent 'Switch to Classic Site' and [E] interaction prompt */}
      <WorldHUD
        canInteractBillboard={canInteractBillboard}
        isBillboardOpen={isBillboardOpen}
        onOpenBillboard={() => setIsBillboardOpen(true)}
      />

      {/* About Dossier in-world overlay when Billboard is inspected */}
      <BillboardOverlay
        isOpen={isBillboardOpen}
        onClose={() => setIsBillboardOpen(false)}
      />

      {/* Right-click Context Menu */}
      <WorldContextMenu onOpenBillboard={() => setIsBillboardOpen(true)} />

      {/* Main 3D Canvas */}
      <Canvas
        shadows
        camera={{ position: [0, 3, 5], fov: 55 }}
        className="w-full h-full"
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={["#0c0c12"]} />
        <fog attach="fog" args={["#0c0c12", 24, 60]} />

        {/* Ambient & City Street Sun/Moon Lighting */}
        <ambientLight intensity={0.45} />
        <directionalLight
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

        {/* Night / Twilight City Sky & Stars */}
        <Sky
          distance={450000}
          sunPosition={[20, -10, 40]}
          inclination={0.6}
          azimuth={0.25}
          turbidity={8}
          rayleigh={2}
        />
        <Stars radius={50} depth={30} count={2200} factor={4} saturation={0} fade speed={1} />

        {/* Rapier Physics World */}
        <Suspense fallback={null}>
          <Physics gravity={[0, -9.81, 0]}>
            {/* City Block: Roads, Buildings, Sidewalks, Lamps & Billboard */}
            <CityBlock isBillboardFocused={isBillboardOpen} />

            {/* Third-Person Character with WASD + Orbit / GTA Auto-Follow + Wall Collision */}
            <CharacterController
              isBillboardOpen={isBillboardOpen}
              onToggleBillboard={setIsBillboardOpen}
              onProximityChange={setCanInteractBillboard}
            />
          </Physics>
        </Suspense>

        {/* Post-Processing Bloom & Vignette */}
        <EffectComposer>
          <Bloom
            luminanceThreshold={0.5}
            luminanceSmoothing={0.3}
            intensity={0.65}
            height={300}
          />
          <Vignette eskil={false} offset={0.12} darkness={0.85} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
