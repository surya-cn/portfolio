"use client";

import { useMemo, useEffect, useRef } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import { useFrame } from "@react-three/fiber";
import { QaStationDef } from "@/lib/world/qaCampusConfig";

// 1. Mobile Phone Ad Screen Canvas Texture (512x1024)
function createPhoneAdScreenTexture(color: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Background
  ctx.fillStyle = "#020617";
  ctx.fillRect(0, 0, 512, 1024);

  // Status Bar
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 0, 512, 48);
  ctx.font = "bold 20px monospace";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("09:41", 24, 32);
  ctx.textAlign = "right";
  ctx.fillText("5G UW  100%", 488, 32);
  ctx.textAlign = "left";

  // Header Banner
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(16, 64, 480, 72);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 64, 480, 72);
  ctx.font = "bold 20px 'JetBrains Mono', monospace";
  ctx.fillStyle = color;
  ctx.fillText("ADTECH SDK // TEST HARNESS", 32, 106);

  // Simulated Video Ad Creative Viewport
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(16, 156, 480, 310);
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 156, 480, 310);

  // Creative graphic background
  ctx.fillStyle = "#0369a1";
  ctx.fillRect(24, 164, 464, 240);

  // Play button graphic
  ctx.fillStyle = "#ffffff";
  ctx.beginPath();
  ctx.moveTo(235, 255);
  ctx.lineTo(235, 305);
  ctx.lineTo(285, 280);
  ctx.closePath();
  ctx.fill();

  ctx.font = "bold 17px sans-serif";
  ctx.fillStyle = "#ffffff";
  ctx.fillText("REWARDED VIDEO AD [VAST 4.2]", 36, 196);
  ctx.font = "13px monospace";
  ctx.fillStyle = "#bae6fd";
  ctx.fillText("DSP: BIDSTREAM EXCHANGE  |  eCPM: $4.20", 36, 222);

  // Ad progress bar
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(24, 416, 464, 8);
  ctx.fillStyle = color;
  ctx.fillRect(24, 416, 330, 8);

  ctx.font = "14px monospace";
  ctx.fillStyle = "#94a3b8";
  ctx.fillText("AD TIMER: 00:18 / 00:30", 36, 448);

  // Telemetry Cards
  const cards = [
    ["SDK STATUS", "ACTIVE (v7.4.2)", color],
    ["BID LATENCY", "18.4 ms [OPTIMAL]", "#38bdf8"],
    ["FRAME RATE", "60.0 FPS [STABLE]", "#10b981"],
    ["COMPRESSION", "GZIP ENABLED (6.1x)", "#a855f7"],
    ["TELEMETRY", "MRAID 3.0 READY", "#f59e0b"],
    ["MEM CACHE", "128 MB / 512 MB", "#38bdf8"],
  ];

  let cardY = 485;
  for (let i = 0; i < cards.length; i += 2) {
    const [t1, v1, c1] = cards[i];
    const [t2, v2, c2] = cards[i + 1];

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(16, cardY, 232, 76);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 1.5;
    ctx.strokeRect(16, cardY, 232, 76);
    ctx.font = "11px monospace";
    ctx.fillStyle = "#64748b";
    ctx.fillText(t1, 28, cardY + 26);
    ctx.font = "bold 14px 'JetBrains Mono', monospace";
    ctx.fillStyle = c1;
    ctx.fillText(v1, 28, cardY + 54);

    ctx.fillStyle = "#0f172a";
    ctx.fillRect(264, cardY, 232, 76);
    ctx.strokeRect(264, cardY, 232, 76);
    ctx.font = "11px monospace";
    ctx.fillStyle = "#64748b";
    ctx.fillText(t2, 276, cardY + 26);
    ctx.font = "bold 14px 'JetBrains Mono', monospace";
    ctx.fillStyle = c2;
    ctx.fillText(v2, 276, cardY + 54);

    cardY += 88;
  }

  // Interactive Conversion Button
  ctx.fillStyle = color;
  ctx.fillRect(16, 880, 480, 64);
  ctx.font = "bold 20px sans-serif";
  ctx.fillStyle = "#020617";
  ctx.textAlign = "center";
  ctx.fillText("VERIFY AD CONVERSION PIXEL", 256, 920);
  ctx.textAlign = "left";

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// 2. Hardware Network Analyzer Screen Canvas Texture (1024x512)
function createNetworkAnalyzerScreenTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  // Background
  ctx.fillStyle = "#022c22";
  ctx.fillRect(0, 0, 1024, 512);

  // Oscilloscope Grid Lines
  ctx.strokeStyle = "rgba(16, 185, 129, 0.22)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= 1024; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }
  for (let y = 0; y <= 512; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(1024, y);
    ctx.stroke();
  }

  // Header Bar
  ctx.fillStyle = "rgba(6, 78, 59, 0.85)";
  ctx.fillRect(0, 0, 1024, 48);
  ctx.font = "bold 19px 'JetBrains Mono', monospace";
  ctx.fillStyle = "#34d399";
  ctx.fillText("10G PACKET ANALYZER // HARDWARE SNIFFER TAP", 24, 32);
  ctx.textAlign = "right";
  ctx.fillText("FREQ: 2.4/5.8GHz | TCP FLOW: 100% OK", 1000, 32);
  ctx.textAlign = "left";

  // Simulated Waveform 1 (Cyan Packet Throughput)
  ctx.strokeStyle = "#38bdf8";
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let x = 0; x < 1024; x += 8) {
    const y = 175 + Math.sin(x * 0.04) * 45 + Math.cos(x * 0.09) * 25 + Math.sin(x * 0.015) * 35;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Simulated Waveform 2 (Emerald RF Signal Carrier)
  ctx.strokeStyle = "#10b981";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x < 1024; x += 6) {
    const y = 310 + Math.sin(x * 0.08) * 35 + Math.sin(x * 0.02) * 20;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Digital Readouts Panel at Bottom
  ctx.fillStyle = "rgba(2, 44, 34, 0.92)";
  ctx.fillRect(16, 400, 992, 94);
  ctx.strokeStyle = "#10b981";
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 400, 992, 94);

  ctx.font = "bold 16px 'JetBrains Mono', monospace";
  ctx.fillStyle = "#6ee7b7";
  ctx.fillText("RX: 9.42 Gbps   TX: 7.88 Gbps   PACKET LOSS: 0.000%   JITTER: 0.12ms   GZIP: 5.8x", 36, 436);
  ctx.fillStyle = "#38bdf8";
  ctx.fillText("TCP FLOW: 812 CONNS   SSL/TLS 1.3: 0 ERRORS   LATENCY (P99): 2.1ms   CAPTURE: ACTIVE", 36, 470);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface QaStationPropsProps {
  station: QaStationDef;
}

export default function QaStationProps({ station }: QaStationPropsProps) {
  const { palette, name, theme } = station;
  const signMeshRef = useRef<THREE.Mesh>(null);
  const signTexRef = useRef<THREE.CanvasTexture | null>(null);
  const ledMatRef = useRef<THREE.ShaderMaterial | null>(null);

  // Cached device textures
  const phoneTex = useMemo(() => {
    if (typeof document === "undefined") return null;
    return createPhoneAdScreenTexture(palette.color);
  }, [palette.color]);

  const analyzerTex = useMemo(() => {
    if (typeof document === "undefined") return null;
    return createNetworkAnalyzerScreenTexture();
  }, []);

  useEffect(() => {
    return () => {
      phoneTex?.dispose();
      analyzerTex?.dispose();
    };
  }, [phoneTex, analyzerTex]);

  // 1. Create Hanging Name Sign Texture (Event-driven once on mount)
  useEffect(() => {
    if (typeof document === "undefined") return;

    const canvas = document.createElement("canvas");
    canvas.width = 1024;
    canvas.height = 200;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Background
    ctx.fillStyle = "#091122";
    ctx.fillRect(0, 0, 1024, 200);

    // Domain Accent Border
    ctx.strokeStyle = palette.color;
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 1012, 188);

    // Accent Pill Left & Right
    ctx.fillStyle = palette.color;
    ctx.fillRect(16, 16, 12, 168);
    ctx.fillRect(1024 - 28, 16, 12, 168);

    // Top Badge (e.g. "[NETWORK LAB]")
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "bold 22px 'JetBrains Mono', monospace";
    ctx.fillStyle = palette.glow;
    ctx.fillText(`[ ${palette.badge} ]`, 512, 48);

    // Station Name (Huge bold, readable from 12m)
    let fontSize = 46;
    ctx.font = `bold ${fontSize}px sans-serif`;
    ctx.fillStyle = "#ffffff";

    while (ctx.measureText(name.toUpperCase()).width > 860 && fontSize > 28) {
      fontSize -= 2;
      ctx.font = `bold ${fontSize}px sans-serif`;
    }
    ctx.fillText(name.toUpperCase(), 512, 116);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    signTexRef.current = texture;

    if (signMeshRef.current) {
      const mat = signMeshRef.current.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.map = texture;
        mat.needsUpdate = true;
      }
    }

    return () => {
      texture.dispose();
    };
  }, [name, palette]);

  // 2. Blinking LED Shader Material (emissive only) for Network template
  const ledMaterial = useMemo(() => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uColor: { value: new THREE.Color(palette.color) },
      },
      vertexShader: `
        varying vec3 vPos;
        void main() {
          vPos = position;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uColor;
        varying vec3 vPos;

        void main() {
          // Semi-random blink based on position hash
          float hash = sin(vPos.y * 31.4 + vPos.x * 17.8);
          float blink = step(0.3, sin(uTime * 8.0 + hash * 12.0));
          vec3 col = mix(vec3(0.05, 0.1, 0.05), uColor * 2.2, blink);
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    ledMatRef.current = mat;
    return mat;
  }, [palette]);

  useFrame((state) => {
    if (ledMatRef.current) {
      ledMatRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
    }
  });

  // Merged Static Geometries for Network Template (reduces 35 draw calls down to 5)
  const networkMergedGeoms = useMemo(() => {
    if (theme !== "network") return null;

    // 1. Dark Slate Chassis & Tables (color #1e293b, metalness 0.8, roughness 0.25)
    const rack1 = new THREE.BoxGeometry(0.7, 2.5, 0.6);
    rack1.translate(-2.15, 1.25, -1.6);
    const rack2 = new THREE.BoxGeometry(0.7, 2.5, 0.6);
    rack2.translate(2.15, 1.25, -1.6);

    const tabletop = new THREE.BoxGeometry(2.3, 0.08, 0.9);
    tabletop.translate(0, 0.805, -0.9);
    const leg1 = new THREE.BoxGeometry(0.08, 0.78, 0.76);
    leg1.translate(-1.05, 0.39, -0.9);
    const leg2 = new THREE.BoxGeometry(0.08, 0.78, 0.76);
    leg2.translate(1.05, 0.39, -0.9);

    const analyzerEnc = new THREE.BoxGeometry(0.84, 0.40, 0.52);
    analyzerEnc.translate(-0.45, 1.05, -0.85);

    const cradleBase = new THREE.BoxGeometry(0.18, 0.04, 0.16);
    cradleBase.translate(0.55, 0.87, -0.76);

    const chassis = mergeGeometries([rack1, rack2, tabletop, leg1, leg2, analyzerEnc, cradleBase]);
    chassis.computeBoundingSphere();

    // 2. Hardware Trim & Metal Details (#94a3b8 / gold)
    const handleL = new THREE.BoxGeometry(0.02, 0.24, 0.02);
    handleL.translate(-0.83, 1.05, -0.56);
    const handleR = new THREE.BoxGeometry(0.02, 0.24, 0.02);
    handleR.translate(-0.07, 1.05, -0.56);
    const phoneBody = new THREE.BoxGeometry(0.22, 0.42, 0.02);
    phoneBody.rotateX(-0.35);
    phoneBody.translate(0.55, 0.99, -0.74);

    const metalTrim = mergeGeometries([handleL, handleR, phoneBody]);
    metalTrim.computeBoundingSphere();

    // 3. LED Panels (for ledMaterial)
    const ledRackL = new THREE.PlaneGeometry(0.12, 1.8);
    ledRackL.translate(-1.93, 1.25, -1.28);
    const ledRackR = new THREE.PlaneGeometry(0.12, 1.8);
    ledRackR.translate(1.93, 1.25, -1.28);
    const ledAnalyzer = new THREE.PlaneGeometry(0.14, 0.025);
    ledAnalyzer.translate(-0.27, 1.17, -0.584);

    const leds = mergeGeometries([ledRackL, ledRackR, ledAnalyzer]);
    leds.computeBoundingSphere();

    return { chassis, metalTrim, leds };
  }, [theme]);

  return (
    <group position={station.pos}>
      {/* Large Hanging Name Sign Face (Frame and suspension rods instanced in QaCampusInstancedProps) */}
      <group position={[0, 4.3, 1.2]}>
        <mesh ref={signMeshRef} position={[0, 0, 0.045]}>
          <planeGeometry args={[3.8, 0.72]} />
          <meshStandardMaterial
            color="#ffffff"
            emissive={palette.emissive}
            emissiveIntensity={0.35}
            roughness={0.2}
          />
        </mesh>
      </group>

      {/* ========================================================================= */}
      {/* THEME TEMPLATE PROPS                                                      */}
      {/* ========================================================================= */}
      {theme === "network" ? (
        /* NETWORK TEMPLATE: Merged Dual Server Racks, Workstation Table, Mobile Test Phone, Hardware Packet Analyzer & Cables */
        <group name="NetworkProps">
          {/* Server Rack & Table Colliders for Rapier Physics */}
          <RigidBody type="fixed" colliders={false} position={[-2.15, 1.25, -1.6]}>
            <CuboidCollider args={[0.35, 1.25, 0.3]} />
          </RigidBody>
          <RigidBody type="fixed" colliders={false} position={[2.15, 1.25, -1.6]}>
            <CuboidCollider args={[0.35, 1.25, 0.3]} />
          </RigidBody>
          <RigidBody type="fixed" colliders={false} position={[0, 0.425, -0.9]}>
            <CuboidCollider args={[1.15, 0.425, 0.45]} />
          </RigidBody>

          {/* Merged Dark Chassis (Server Racks, Workstation Table, Analyzer Case, Phone Cradle) */}
          {networkMergedGeoms?.chassis && (
            <mesh geometry={networkMergedGeoms.chassis} receiveShadow>
              <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.25} />
            </mesh>
          )}

          {/* Tabletop Glowing Emerald Accent Strip */}
          <mesh position={[0, 0.84, -0.44]}>
            <boxGeometry args={[2.3, 0.015, 0.015]} />
            <meshStandardMaterial color="#10b981" emissive="#059669" emissiveIntensity={0.8} roughness={0.2} />
          </mesh>

          {/* Merged Metal Trim (Handles, Smartphone Body) */}
          {networkMergedGeoms?.metalTrim && (
            <mesh geometry={networkMergedGeoms.metalTrim}>
              <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.15} />
            </mesh>
          )}

          {/* Merged Status LEDs Array (Racks + Analyzer) */}
          {networkMergedGeoms?.leds && (
            <mesh geometry={networkMergedGeoms.leds} material={ledMaterial} />
          )}

          {/* Smartphone Glowing Screen */}
          {phoneTex && (
            <mesh position={[0.55, 0.99, -0.73]} rotation={[-0.35, 0, 0]}>
              <planeGeometry args={[0.20, 0.40]} />
              <meshStandardMaterial
                map={phoneTex}
                emissive="#10b981"
                emissiveIntensity={0.35}
                roughness={0.15}
              />
            </mesh>
          )}

          {/* Front Oscilloscope / Packet Screen */}
          {analyzerTex && (
            <mesh position={[-0.59, 1.05, -0.584]}>
              <planeGeometry args={[0.46, 0.28]} />
              <meshStandardMaterial
                map={analyzerTex}
                emissive="#10b981"
                emissiveIntensity={0.45}
                roughness={0.1}
              />
            </mesh>
          )}

          {/* Patch Cables linking devices to racks */}
          <mesh position={[-1.25, 0.55, -1.25]} rotation={[0.4, 0.3, 0.8]}>
            <cylinderGeometry args={[0.025, 0.025, 1.8, 8]} />
            <meshStandardMaterial color="#10b981" roughness={0.3} emissive="#059669" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[1.25, 0.55, -1.25]} rotation={[0.4, -0.3, -0.8]}>
            <cylinderGeometry args={[0.025, 0.025, 1.8, 8]} />
            <meshStandardMaterial color="#38bdf8" roughness={0.3} emissive="#0284c7" emissiveIntensity={0.5} />
          </mesh>
          <mesh position={[0.05, 0.86, -0.80]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.012, 0.012, 0.9, 8]} />
            <meshStandardMaterial color="#f59e0b" roughness={0.3} emissive="#d97706" emissiveIntensity={0.4} />
          </mesh>
        </group>
      ) : (
        /* DEFAULT TEMPLATE: Colliders only (All visual props instanced in QaCampusInstancedProps) */
        <group name="DefaultProps">
          {/* Workstation Lab Desk Collider */}
          <group position={[0, 0.425, -0.9]}>
            <RigidBody type="fixed" colliders={false}>
              <CuboidCollider args={[1.3, 0.425, 0.45]} />
            </RigidBody>
          </group>

          {/* Lab Equipment Shelf Collider */}
          <group position={[-2.1, 1.0, -1.2]}>
            <RigidBody type="fixed" colliders={false}>
              <CuboidCollider args={[0.35, 1.0, 0.25]} />
            </RigidBody>
          </group>
        </group>
      )}
    </group>
  );
}
