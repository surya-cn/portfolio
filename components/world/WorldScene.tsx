"use client";

import { useState, useRef, Suspense, useEffect } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import {
  OrbitControls,
  Float,
  Stars,
  Html,
  Grid,
} from "@react-three/drei";
import { Physics, RigidBody, RapierRigidBody } from "@react-three/rapier";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";

import WorldHUD from "./WorldHUD";
import StationDetailsModal, { StationData } from "./StationDetailsModal";
import WorldLoadingScreen from "./WorldLoadingScreen";
import DeviceBenchmarkPrompt from "./DeviceBenchmarkPrompt";

const STATIONS: StationData[] = [
  {
    id: "anticheat",
    title: "Anti-Cheat Core",
    subtitle: "Electronic Arts // QA 2 Validation",
    icon: "shield",
    color: "#10b981", // Emerald
    description: [
      "Functionality & stability testing for Javelin, Electronic Arts' proprietary anti-cheat software.",
      "Comprehensive validation across FIFA / EA Sports FC on PC, validating driver-level interactions.",
      "Testing bypass resistance, driver security validation, and anti-tamper telemetry.",
      "PlayStation TRC/TCR compliance and platform certification testing.",
    ],
    specs: [
      { label: "Role", value: "QA 2 / Validation Tester" },
      { label: "Employer", value: "Electronic Arts" },
      { label: "System", value: "EA Javelin Anti-Cheat" },
      { label: "Platforms", value: "PC & PlayStation" },
    ],
    actionLabel: "View Career History",
    actionHref: "/classic/about",
  },
  {
    id: "projects",
    title: "Projects Lab",
    subtitle: "Full-Stack & Telemetry Systems",
    icon: "terminal",
    color: "#8b5cf6", // Purple
    description: [
      "ReflexNet: High-throughput packet loss & network telemetry analysis engine.",
      "Custom test automation frameworks in TypeScript, Playwright, and Node.js.",
      "Interactive 3D WebGL and game development toolings with real-time physics.",
      "Anti-cheat verification scripts and packet payload inspectors.",
    ],
    specs: [
      { label: "Featured", value: "ReflexNet" },
      { label: "Stack", value: "Next.js / Node / TS" },
      { label: "Testing", value: "Playwright / CI/CD" },
      { label: "Security", value: "Telemetry Analysis" },
    ],
    actionLabel: "Explore Projects",
    actionHref: "/classic/products",
  },
  {
    id: "skills",
    title: "Skills Arsenal",
    subtitle: "QA Methodologies & Languages",
    icon: "skills",
    color: "#f59e0b", // Amber
    description: [
      "Languages: TypeScript, JavaScript, Python, C++, SQL.",
      "Security & QA: Javelin Anti-Cheat, Reverse Engineering fundamentals, Memory Analysis, Wireshark, Postman.",
      "Platform Compliance: Sony PlayStation TRC/TCR, Microsoft XR, Nintendo Lotcheck.",
      "Web & Graphics: Next.js, React, Tailwind CSS, Three.js, WebGL Shaders.",
    ],
    specs: [
      { label: "Core Focus", value: "Game Security & QA" },
      { label: "Compliance", value: "Sony TRC / TCR" },
      { label: "Automation", value: "End-to-End Suites" },
      { label: "Experience", value: "6+ Years" },
    ],
    actionLabel: "View All Skills",
    actionHref: "/classic/about",
  },
  {
    id: "arcade",
    title: "Arcade & Games",
    subtitle: "Retro Runner & Curated Library",
    icon: "gamepad",
    color: "#ef4444", // Red
    description: [
      "Playable 8-bit Mario Runner with obstacle obstacles, high score tracking, and retro sounds.",
      "Curated library of 100+ video game reviews with custom status overlays and infinite carousel.",
      "Admin backend for logging gameplay milestones, ratings, and cartridge notes.",
      "Retro terminal easter eggs including cowsay, neofetch, break, and CRT shaders.",
    ],
    specs: [
      { label: "Game 1", value: "Mario Runner (8-bit)" },
      { label: "Game 2", value: "Reflex Game" },
      { label: "Catalog", value: "100+ Games Rated" },
      { label: "Backend", value: "Supabase / PostgreSQL" },
    ],
    actionLabel: "Launch Arcade",
    actionHref: "/classic/games",
  },
  {
    id: "contact",
    title: "Comms Beacon",
    subtitle: "Connect & Inquire",
    icon: "mail",
    color: "#06b6d4", // Cyan
    description: [
      "Available for discussions on game security, anti-cheat QA methodologies, and test automation.",
      "Connect via secure contact form or directly through LinkedIn and GitHub.",
      "Based in Hyderabad, India — working with global distributed engineering teams.",
    ],
    specs: [
      { label: "Location", value: "Hyderabad, India" },
      { label: "LinkedIn", value: "in/surya-c-n" },
      { label: "GitHub", value: "surya-cn" },
      { label: "Status", value: "Active at EA" },
    ],
    actionLabel: "Send Transmission",
    actionHref: "/classic/contact",
  },
];

// Interactive 3D Station Monolith
function StationMesh({
  station,
  position,
  rotationY = 0,
  onSelect,
}: {
  station: StationData;
  position: [number, number, number];
  rotationY?: number;
  onSelect: (st: StationData) => void;
}) {
  const meshRef = useRef<THREE.Mesh>(null);
  const ringRef = useRef<THREE.Group>(null);
  const [hovered, setHovered] = useState(false);

  useFrame((_, delta) => {
    if (meshRef.current) {
      meshRef.current.rotation.y += delta * 0.4;
    }
    if (ringRef.current) {
      ringRef.current.rotation.x += delta * 0.5;
      ringRef.current.rotation.z += delta * 0.3;
    }
  });

  return (
    <group position={position} rotation={[0, rotationY, 0]}>
      {/* Base Pedestal (Physics obstacle) */}
      <RigidBody type="fixed" colliders="cuboid">
        <mesh position={[0, 0.4, 0]}>
          <cylinderGeometry args={[1.6, 1.9, 0.8, 16]} />
          <meshStandardMaterial
            color="#18181b"
            roughness={0.4}
            metalness={0.8}
          />
        </mesh>
        {/* Glowing ring around base */}
        <mesh position={[0, 0.82, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[1.3, 1.5, 32]} />
          <meshBasicMaterial color={station.color} side={THREE.DoubleSide} />
        </mesh>
      </RigidBody>

      {/* Floating 3D Core with click interaction */}
      <Float speed={2} rotationIntensity={0.5} floatIntensity={1}>
        <group position={[0, 2.4, 0]}>
          {/* Main Geometric Core */}
          <mesh
            ref={meshRef}
            onClick={(e) => {
              e.stopPropagation();
              onSelect(station);
            }}
            onPointerOver={(e) => {
              e.stopPropagation();
              setHovered(true);
              document.body.style.cursor = "pointer";
            }}
            onPointerOut={() => {
              setHovered(false);
              document.body.style.cursor = "auto";
            }}
            scale={hovered ? 1.2 : 1}
          >
            {station.icon === "shield" && <octahedronGeometry args={[0.9, 0]} />}
            {station.icon === "terminal" && <boxGeometry args={[1.1, 1.1, 1.1]} />}
            {station.icon === "skills" && <icosahedronGeometry args={[0.9, 0]} />}
            {station.icon === "gamepad" && <dodecahedronGeometry args={[0.9, 0]} />}
            {station.icon === "mail" && <tetrahedronGeometry args={[1.1, 0]} />}

            <meshStandardMaterial
              color={station.color}
              emissive={station.color}
              emissiveIntensity={hovered ? 1.5 : 0.6}
              roughness={0.2}
              metalness={0.9}
              wireframe={false}
            />
          </mesh>

          {/* Orbital Rings */}
          <group ref={ringRef}>
            <mesh rotation={[Math.PI / 3, 0, 0]}>
              <torusGeometry args={[1.4, 0.03, 16, 64]} />
              <meshBasicMaterial color={station.color} wireframe />
            </mesh>
          </group>

          {/* HTML Floating Label */}
          <Html position={[0, 1.6, 0]} center distanceFactor={14}>
            <div
              onClick={() => onSelect(station)}
              className={`px-3 py-1.5 rounded-lg border text-xs font-mono whitespace-nowrap cursor-pointer transition-all duration-200 select-none ${
                hovered
                  ? "bg-black text-white scale-110 shadow-lg border-white"
                  : "bg-black/80 text-zinc-300 border-zinc-700"
              }`}
              style={{
                borderColor: hovered ? "#ffffff" : station.color,
                boxShadow: hovered ? `0 0 15px ${station.color}` : "none",
              }}
            >
              <span className="font-bold mr-1" style={{ color: station.color }}>
                ●
              </span>
              <span>{station.title}</span>
            </div>
          </Html>
        </group>
      </Float>

      {/* Point light accent for this station */}
      <pointLight
        position={[0, 2.5, 0]}
        color={station.color}
        intensity={hovered ? 2.5 : 1.2}
        distance={7}
      />
    </group>
  );
}

// Interactive Physics Ball that can be pushed or clicked
function PhysicsProp({
  position,
  color,
}: {
  position: [number, number, number];
  color: string;
}) {
  const rigidRef = useRef<RapierRigidBody>(null);

  const handleClick = () => {
    if (rigidRef.current) {
      rigidRef.current.applyImpulse(
        {
          x: (Math.random() - 0.5) * 8,
          y: 6 + Math.random() * 4,
          z: (Math.random() - 0.5) * 8,
        },
        true
      );
    }
  };

  return (
    <RigidBody
      ref={rigidRef}
      position={position}
      restitution={0.8}
      friction={0.3}
      colliders="ball"
    >
      <mesh
        onClick={handleClick}
        onPointerOver={() => {
          document.body.style.cursor = "grab";
        }}
        onPointerOut={() => {
          document.body.style.cursor = "auto";
        }}
      >
        <sphereGeometry args={[0.45, 24, 24]} />
        <meshStandardMaterial
          color={color}
          roughness={0.3}
          metalness={0.7}
          emissive={color}
          emissiveIntensity={0.2}
        />
      </mesh>
    </RigidBody>
  );
}

export default function WorldScene() {
  const [selectedStation, setSelectedStation] = useState<StationData | null>(null);
  const [sceneReady, setSceneReady] = useState(false);

  useEffect(() => {
    // Record mode choice in localStorage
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
      {/* Drei Progress-based Loading Screen */}
      <WorldLoadingScreen manualFinished={sceneReady} />

      {/* Weak GPU / Mobile detection prompt */}
      <DeviceBenchmarkPrompt />

      {/* Top and Bottom Interactive HUD */}
      <WorldHUD
        stations={STATIONS}
        onSelectStation={(st) => setSelectedStation(st)}
        selectedStationId={selectedStation?.id}
      />

      {/* Selected Station Inspection Dossier Modal */}
      <StationDetailsModal
        station={selectedStation}
        onClose={() => setSelectedStation(null)}
      />

      {/* 3D R3F Canvas */}
      <Canvas
        shadows
        camera={{ position: [0, 8, 16], fov: 50 }}
        className="w-full h-full"
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance" }}
      >
        <color attach="background" args={["#08080a"]} />
        <fog attach="fog" args={["#08080a", 18, 42]} />

        {/* Ambient & Directional Lighting */}
        <ambientLight intensity={0.4} />
        <directionalLight
          position={[10, 15, 8]}
          intensity={1.2}
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <pointLight position={[0, 10, 0]} intensity={0.8} color="#ffffff" />

        {/* Ambient Sky Stars */}
        <Stars radius={60} depth={40} count={2500} factor={4} saturation={0} fade speed={1} />

        {/* Rapier Physics World */}
        <Suspense fallback={null}>
          <Physics gravity={[0, -9.81, 0]}>
            {/* Ground Collider & Mesh */}
            <RigidBody type="fixed" colliders="cuboid">
              <mesh position={[0, -0.25, 0]} receiveShadow>
                <boxGeometry args={[34, 0.5, 34]} />
                <meshStandardMaterial
                  color="#0f0f13"
                  roughness={0.8}
                  metalness={0.2}
                />
              </mesh>
            </RigidBody>

            {/* Subtle Cyber Grid on Floor */}
            <Grid
              position={[0, 0.01, 0]}
              args={[34, 34]}
              cellSize={1}
              cellThickness={0.7}
              cellColor="#10b981"
              sectionSize={5}
              sectionThickness={1.2}
              sectionColor="#06b6d4"
              fadeDistance={28}
              fadeStrength={1.5}
            />

            {/* Outer Boundary Lip (Stops physics props from falling off) */}
            <RigidBody type="fixed" colliders="cuboid">
              <mesh position={[0, 0.5, 17]}>
                <boxGeometry args={[34, 1, 0.5]} />
                <meshBasicMaterial visible={false} />
              </mesh>
              <mesh position={[0, 0.5, -17]}>
                <boxGeometry args={[34, 1, 0.5]} />
                <meshBasicMaterial visible={false} />
              </mesh>
              <mesh position={[17, 0.5, 0]}>
                <boxGeometry args={[0.5, 1, 34]} />
                <meshBasicMaterial visible={false} />
              </mesh>
              <mesh position={[-17, 0.5, 0]}>
                <boxGeometry args={[0.5, 1, 34]} />
                <meshBasicMaterial visible={false} />
              </mesh>
            </RigidBody>

            {/* Central Holographic Monolith */}
            <Float speed={1.5} rotationIntensity={0.2} floatIntensity={0.5}>
              <mesh position={[0, 2, 0]}>
                <cylinderGeometry args={[0.2, 0.2, 3.5, 16]} />
                <meshStandardMaterial
                  color="#10b981"
                  emissive="#10b981"
                  emissiveIntensity={0.8}
                  roughness={0.1}
                  metalness={0.9}
                />
              </mesh>
            </Float>

            {/* Central Pedestal */}
            <RigidBody type="fixed" colliders="cuboid">
              <mesh position={[0, 0.15, 0]}>
                <cylinderGeometry args={[2.5, 3, 0.3, 32]} />
                <meshStandardMaterial color="#1c1917" roughness={0.3} metalness={0.8} />
              </mesh>
            </RigidBody>

            {/* 5 Interactive Stations placed in an arc */}
            {/* 1: Anti-Cheat Core (Center Left) */}
            <StationMesh
              station={STATIONS[0]}
              position={[-6.5, 0, -2]}
              rotationY={0.3}
              onSelect={(st) => setSelectedStation(st)}
            />

            {/* 2: Projects Lab (Far Left / Front) */}
            <StationMesh
              station={STATIONS[1]}
              position={[-4.5, 0, 5]}
              rotationY={-0.3}
              onSelect={(st) => setSelectedStation(st)}
            />

            {/* 3: Skills Arsenal (Direct Center Back) */}
            <StationMesh
              station={STATIONS[2]}
              position={[0, 0, -7]}
              rotationY={0}
              onSelect={(st) => setSelectedStation(st)}
            />

            {/* 4: Arcade & Games (Center Right) */}
            <StationMesh
              station={STATIONS[3]}
              position={[6.5, 0, -2]}
              rotationY={-0.3}
              onSelect={(st) => setSelectedStation(st)}
            />

            {/* 5: Comms Beacon (Far Right / Front) */}
            <StationMesh
              station={STATIONS[4]}
              position={[4.5, 0, 5]}
              rotationY={0.3}
              onSelect={(st) => setSelectedStation(st)}
            />

            {/* Interactive Physics spheres to play with */}
            <PhysicsProp position={[-2, 6, 2]} color="#10b981" />
            <PhysicsProp position={[2, 7, 2]} color="#f59e0b" />
            <PhysicsProp position={[-1, 8, -2]} color="#8b5cf6" />
            <PhysicsProp position={[1.5, 9, -2]} color="#06b6d4" />
            <PhysicsProp position={[0, 10, 3]} color="#ef4444" />
          </Physics>
        </Suspense>

        {/* Orbit Camera Controls with restricted angles to keep scene crisp */}
        <OrbitControls
          makeDefault
          enableDamping
          dampingFactor={0.06}
          minDistance={6}
          maxDistance={24}
          maxPolarAngle={Math.PI / 2.1}
          minPolarAngle={Math.PI / 6}
          target={[0, 1.5, 0]}
        />

        {/* Post-Processing Effects */}
        <EffectComposer>
          <Bloom
            luminanceThreshold={0.55}
            luminanceSmoothing={0.3}
            intensity={0.7}
            height={300}
          />
          <Vignette eskil={false} offset={0.15} darkness={0.8} />
        </EffectComposer>
      </Canvas>
    </div>
  );
}
