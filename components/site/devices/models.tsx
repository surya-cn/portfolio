"use client";

/**
 * Procedural 3D device models for the home-page scroll story.
 * Built in code (no downloaded models: no licensing or trademark-logo concerns),
 * normalised to ~2 units tall, studio-product materials. Each model is one <group> built from
 * <Part>s: on scroll the parts fly in from an exploded layout and lock together (see assembly.tsx).
 */

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";
import { RoundedBoxGeometry } from "three-stdlib";
import { Part } from "./assembly";

// ---------------------------------------------------------------------------
// Shared materials (created once per model instance, disposed with it)
// ---------------------------------------------------------------------------
function useMats(accent: string) {
  return useMemo(
    () => ({
      matteBlack: new THREE.MeshPhysicalMaterial({ color: "#16171a", roughness: 0.55, metalness: 0.05, clearcoat: 0.25, clearcoatRoughness: 0.6 }),
      glossBlack: new THREE.MeshPhysicalMaterial({ color: "#0c0d0f", roughness: 0.18, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 }),
      graphite: new THREE.MeshStandardMaterial({ color: "#24272d", roughness: 0.6, metalness: 0.2 }),
      board: new THREE.MeshStandardMaterial({ color: "#191c22", roughness: 0.75, metalness: 0.1 }),
      white: new THREE.MeshPhysicalMaterial({ color: "#ecedef", roughness: 0.42, metalness: 0, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
      aluminium: new THREE.MeshStandardMaterial({ color: "#a6acb3", roughness: 0.32, metalness: 0.95 }),
      titanium: new THREE.MeshStandardMaterial({ color: "#5d6168", roughness: 0.38, metalness: 0.9 }),
      glass: new THREE.MeshPhysicalMaterial({ color: "#c9d6e3", roughness: 0.04, metalness: 0, transparent: true, opacity: 0.16, clearcoat: 1, depthWrite: false }),
      accent: new THREE.MeshStandardMaterial({ color: "#000000", emissive: new THREE.Color(accent), emissiveIntensity: 2.2, toneMapped: false }),
      accentSoft: new THREE.MeshStandardMaterial({ color: "#000000", emissive: new THREE.Color(accent), emissiveIntensity: 0.9, toneMapped: false }),
      copper: new THREE.MeshStandardMaterial({ color: "#c77b4a", roughness: 0.35, metalness: 0.9 }),
      silver: new THREE.MeshStandardMaterial({ color: "#c4c8cd", roughness: 0.28, metalness: 0.85 }),
      battery: new THREE.MeshStandardMaterial({ color: "#3a3d43", roughness: 0.5, metalness: 0.4 }),
      pcb: new THREE.MeshStandardMaterial({ map: pcbTexture(), roughness: 0.6, metalness: 0.15 }),
      fins: new THREE.MeshStandardMaterial({ map: finTexture(), roughness: 0.35, metalness: 0.85, color: "#d8dce0" }),
    }),
    [accent]
  );
}

const rbox = (w: number, h: number, d: number, r: number, s = 4) => new RoundedBoxGeometry(w, h, d, s, r);

// ---------------------------------------------------------------------------
// Canvas textures for the gaming PC (procedural, no downloaded assets)
// ---------------------------------------------------------------------------
function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, srgb = true) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d")!);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** RGB fan face: rainbow ring, frosted hub glow, dark blades (spun as a whole) */
function rgbFanTexture() {
  return canvasTex(512, 512, (g) => {
    const cx = 256;
    g.clearRect(0, 0, 512, 512);
    // ring: conic rainbow with a soft bloom
    const conic = g.createConicGradient(0, cx, cx);
    ["#ff2d55", "#ff9f0a", "#ffd60a", "#30d158", "#64d2ff", "#0a84ff", "#bf5af2", "#ff2d55"].forEach((c, i, a) => conic.addColorStop(i / (a.length - 1), c));
    g.save();
    g.filter = "blur(10px)";
    g.strokeStyle = conic;
    g.lineWidth = 56;
    g.beginPath();
    g.arc(cx, cx, 196, 0, Math.PI * 2);
    g.stroke();
    g.restore();
    g.strokeStyle = conic;
    g.lineWidth = 30;
    g.beginPath();
    g.arc(cx, cx, 196, 0, Math.PI * 2);
    g.stroke();
    // inner diffuse glow
    const rad = g.createRadialGradient(cx, cx, 30, cx, cx, 190);
    rad.addColorStop(0, "rgba(255,255,255,0.95)");
    rad.addColorStop(0.25, "rgba(180,220,255,0.55)");
    rad.addColorStop(1, "rgba(120,80,255,0.12)");
    g.fillStyle = rad;
    g.beginPath();
    g.arc(cx, cx, 182, 0, Math.PI * 2);
    g.fill();
    // blades
    g.fillStyle = "rgba(10,10,14,0.55)";
    for (let i = 0; i < 9; i++) {
      g.save();
      g.translate(cx, cx);
      g.rotate((i / 9) * Math.PI * 2);
      g.beginPath();
      g.moveTo(40, -8);
      g.quadraticCurveTo(120, -70, 176, -24);
      g.quadraticCurveTo(120, -10, 40, 12);
      g.closePath();
      g.fill();
      g.restore();
    }
    // hub
    g.fillStyle = "#0d0e12";
    g.beginPath();
    g.arc(cx, cx, 46, 0, Math.PI * 2);
    g.fill();
  });
}

/** Front mesh panel: fine perforation over black */
function meshPanelTexture() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = "#fff";
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = "#000";
    for (let y = 2; y < 256; y += 6) for (let x = 2 + ((y / 6) % 2) * 3; x < 256; x += 6) g.fillRect(x, y, 3, 3);
  }, false);
}

/** Warm wood strip for the front trims */
function woodTexture() {
  return canvasTex(64, 512, (g) => {
    g.fillStyle = "#9a4a14";
    g.fillRect(0, 0, 64, 512);
    for (let i = 0; i < 70; i++) {
      const x = Math.random() * 64;
      g.strokeStyle = `rgba(${Math.random() > 0.5 ? "60,22,4" : "200,110,40"},${0.15 + Math.random() * 0.25})`;
      g.lineWidth = 0.6 + Math.random() * 1.8;
      g.beginPath();
      g.moveTo(x, 0);
      g.bezierCurveTo(x + Math.random() * 6 - 3, 170, x + Math.random() * 6 - 3, 340, x + Math.random() * 4 - 2, 512);
      g.stroke();
    }
  });
}

/** Motherboard: dark PCB with traces, slots and heatsinks */
function boardTexture() {
  return canvasTex(512, 512, (g) => {
    g.fillStyle = "#14161b";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(90,110,140,0.22)";
    g.lineWidth = 1;
    for (let i = 0; i < 60; i++) {
      const y = Math.random() * 512;
      const x = Math.random() * 300;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + 40 + Math.random() * 160, y);
      g.lineTo(x + 60 + Math.random() * 160, y + (Math.random() - 0.5) * 60);
      g.stroke();
    }
    g.fillStyle = "#2a2e36";
    g.fillRect(30, 300, 420, 22);
    g.fillRect(30, 380, 420, 22);
    g.fillStyle = "#3a3f49";
    g.fillRect(380, 40, 100, 160);
    g.fillStyle = "#c8ccd2";
    for (let i = 0; i < 6; i++) g.fillRect(70 + i * 34, 460, 22, 16);
  });
}

/** Green circuit board: traces, chips, a central SoC (console / controller / phone internals) */
function pcbTexture() {
  return canvasTex(512, 512, (g) => {
    g.fillStyle = "#1f5a3c";
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "rgba(190,230,170,0.25)";
    g.lineWidth = 1.2;
    for (let i = 0; i < 90; i++) {
      const x = Math.random() * 512;
      const y = Math.random() * 512;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (Math.random() - 0.5) * 160, y);
      g.lineTo(x + (Math.random() - 0.5) * 160, y + (Math.random() - 0.5) * 120);
      g.stroke();
    }
    g.fillStyle = "#c9a35a";
    for (let i = 0; i < 40; i++) g.fillRect(Math.random() * 500, Math.random() * 500, 6, 6);
    g.fillStyle = "#111317";
    for (let i = 0; i < 9; i++) g.fillRect(40 + Math.random() * 400, 40 + Math.random() * 400, 30 + Math.random() * 40, 20 + Math.random() * 30);
    g.fillStyle = "#b8bcc2";
    g.fillRect(196, 196, 120, 120);
    g.fillStyle = "#2a2d33";
    g.fillRect(216, 216, 80, 80);
  });
}

/** Vertical heatsink fins */
function finTexture() {
  return canvasTex(256, 64, (g) => {
    g.fillStyle = "#9da3aa";
    g.fillRect(0, 0, 256, 64);
    for (let x = 0; x < 256; x += 8) {
      g.fillStyle = "#e6e9ec";
      g.fillRect(x, 0, 3, 64);
      g.fillStyle = "#5c6168";
      g.fillRect(x + 5, 0, 2, 64);
    }
  });
}


/** Simple axial fan: frame ring, dark blades, hub. Faces +z. */
function AxialFan({ r, m, spinRef }: { r: number; m: ReturnType<typeof useMats>; spinRef?: (g: THREE.Group | null) => void }) {
  return (
    <group>
      <mesh material={m.matteBlack}>
        <torusGeometry args={[r, r * 0.08, 8, 40]} />
      </mesh>
      <group ref={spinRef}>
        {Array.from({ length: 7 }, (_, i) => (
          <mesh key={i} rotation={[0.35, 0, (i / 7) * Math.PI * 2]} position={[0, 0, 0]} material={m.graphite}>
            <boxGeometry args={[r * 0.28, r * 1.7, 0.01]} />
          </mesh>
        ))}
        <mesh rotation={[Math.PI / 2, 0, 0]} material={m.matteBlack}>
          <cylinderGeometry args={[r * 0.3, r * 0.3, 0.06, 24]} />
        </mesh>
      </group>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Gaming PC tower after the reference: black chassis, tempered-glass side (+x), mesh front (+z)
// with three RGB ring fans and warm wood trims, a lit interior (board, cooler, RAM, GPU, rear RGB
// fan) over a PSU shroud. Exploded: the glass, front panel and fans pull away and the components
// come out through the open side, as in a build guide.
// ---------------------------------------------------------------------------
export function PcTower({ accent }: { accent: string }) {
  const m = useMats(accent);
  const fans = useRef<THREE.Mesh[]>([]);
  useFrame((_, dt) => fans.current.forEach((f) => f && (f.rotation.z -= dt * 0.9)));
  const W = 0.95, H = 2.0, D = 1.9;
  const t = useMemo(() => {
    const fan = rgbFanTexture();
    const holes = meshPanelTexture();
    holes.wrapS = holes.wrapT = THREE.RepeatWrapping;
    holes.repeat.set(6, 12);
    const board = boardTexture();
    const wood = woodTexture();
    return {
      fan: new THREE.MeshBasicMaterial({ map: fan, transparent: true, toneMapped: false, depthWrite: false }),
      mesh: new THREE.MeshStandardMaterial({ color: "#0b0b0d", roughness: 0.7, metalness: 0.3, alphaMap: holes, transparent: true, opacity: 0.55, depthWrite: false }),
      board: new THREE.MeshStandardMaterial({ map: board, roughness: 0.8, metalness: 0.1, emissive: new THREE.Color("#0a1a40"), emissiveIntensity: 0.6 }),
      wood: new THREE.MeshStandardMaterial({ map: wood, roughness: 0.55, metalness: 0 }),
      interior: new THREE.MeshStandardMaterial({ color: "#05070d", roughness: 0.9, emissive: new THREE.Color("#0b2a6b"), emissiveIntensity: 0.35 }),
      blueLed: new THREE.MeshStandardMaterial({ color: "#000", emissive: new THREE.Color("#2f6bff"), emissiveIntensity: 2.4, toneMapped: false }),
      usb: new THREE.MeshStandardMaterial({ color: "#000", emissive: new THREE.Color("#1f6fff"), emissiveIntensity: 1.2, toneMapped: false }),
      coolerCap: new THREE.MeshStandardMaterial({ color: "#1d74d8", roughness: 0.35, metalness: 0.2 }),
      ramLed: new THREE.MeshStandardMaterial({ color: "#000", emissive: new THREE.Color("#b26bff"), emissiveIntensity: 1.8, toneMapped: false }),
    };
  }, []);
  const fanAt = (i: number) => (mesh: THREE.Mesh | null) => {
    if (mesh) fans.current[i] = mesh;
  };
  // Mirrored on x: the glass side is the case's left, as in the reference (front + left side in view)
  return (
    <group scale={[-1, 1, 1]}>
      {/* chassis: back wall, top, base, rear, shroud, feet (the frame everything locks into) */}
      <mesh geometry={rbox(0.04, H, D, 0.015)} position={[-W / 2 + 0.02, 0, 0]} material={m.matteBlack} />
      <mesh geometry={rbox(W, 0.05, D, 0.02)} position={[0, H / 2 - 0.025, 0]} material={m.matteBlack} />
      <mesh geometry={rbox(W, 0.12, D, 0.02)} position={[0, -H / 2 + 0.06, 0]} material={m.matteBlack} />
      <mesh geometry={rbox(W, H, 0.04, 0.015)} position={[0, 0, -D / 2 + 0.02]} material={m.matteBlack} />
      <mesh position={[-W / 2 + 0.045, 0.05, 0]} material={t.interior}>
        <boxGeometry args={[0.01, H - 0.2, D - 0.1]} />
      </mesh>
      <mesh position={[0.1, H / 2 - 0.06, 0]} material={t.blueLed}>
        <boxGeometry args={[0.5, 0.012, D - 0.2]} />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} position={[-0.25, -0.3 - i * 0.07, -D / 2 + 0.05]} material={m.graphite}>
          <boxGeometry args={[0.26, 0.045, 0.01]} />
        </mesh>
      ))}
      <mesh geometry={rbox(W - 0.06, 0.4, D - 0.08, 0.02)} position={[0, -H / 2 + 0.32, 0]} material={m.matteBlack} />
      <mesh geometry={rbox(W - 0.2, H - 0.16, 0.04, 0.012)} position={[0, 0.04, D / 2 - 0.04]} material={m.matteBlack} />
      {[-0.16, -0.1, -0.04].map((x) => (
        <mesh key={x} position={[x, -H / 2 + 0.06, D / 2 + 0.002]} material={t.usb}>
          <boxGeometry args={[0.04, 0.016, 0.004]} />
        </mesh>
      ))}
      {[
        [0.33, 0.8],
        [-0.33, 0.8],
        [0.33, -0.8],
        [-0.33, -0.8],
      ].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, -H / 2 - 0.03, z]} material={m.graphite}>
          <boxGeometry args={[0.18, 0.06, 0.16]} />
        </mesh>
      ))}

      {/* power supply: hidden under the shroud once fitted */}
      <Part offset={[1.0, -0.55, 0.5]} spin={[0, 0.5, 0]} order={0} pivot={[0, -0.7, -0.3]}>
        <mesh geometry={rbox(0.5, 0.3, 0.62, 0.02)} position={[0, -0.7, -0.3]} material={m.matteBlack} />
        <mesh position={[0.251, -0.7, -0.3]} rotation={[0, Math.PI / 2, 0]} material={m.graphite}>
          <circleGeometry args={[0.12, 32]} />
        </mesh>
      </Part>

      {/* motherboard */}
      <Part offset={[1.1, 0.35, 0.3]} spin={[0, 0, -0.25]} order={0.1} pivot={[-W / 2 + 0.06, 0.28, -0.18]}>
        <mesh position={[-W / 2 + 0.06, 0.28, -0.18]} material={t.board}>
          <boxGeometry args={[0.02, 1.2, 1.15]} />
        </mesh>
      </Part>
      {/* CPU cooler */}
      <Part offset={[1.0, 0.95, 0.35]} spin={[0.4, 0, 0.7]} order={0.35} pivot={[-0.26, 0.52, -0.25]}>
        <group position={[-0.26, 0.52, -0.25]} rotation={[0, 0, Math.PI / 2]}>
          <mesh material={m.aluminium}>
            <cylinderGeometry args={[0.2, 0.2, 0.18, 40]} />
          </mesh>
          <mesh position={[0, -0.1, 0]} material={m.graphite}>
            <cylinderGeometry args={[0.19, 0.19, 0.04, 40]} />
          </mesh>
          <mesh position={[0, -0.125, 0]} material={t.coolerCap}>
            <cylinderGeometry args={[0.075, 0.075, 0.012, 32]} />
          </mesh>
        </group>
      </Part>
      {/* RAM with RGB tops */}
      <Part offset={[1.2, 0.75, 0.75]} spin={[0, 0, 0.5]} order={0.4} pivot={[-0.38, 0.5, 0.17]}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={[-0.38, 0.5, 0.1 + i * 0.045]}>
            <mesh material={i % 2 ? m.graphite : m.matteBlack}>
              <boxGeometry args={[0.09, 0.4, 0.016]} />
            </mesh>
            <mesh position={[0.05, 0, 0]} material={t.ramLed}>
              <boxGeometry args={[0.01, 0.38, 0.012]} />
            </mesh>
          </group>
        ))}
      </Part>
      {/* graphics card */}
      <Part offset={[1.15, -0.45, 0.6]} spin={[0.35, 0.25, 0.25]} order={0.25} pivot={[-0.27, -0.13, -0.05]}>
        <mesh geometry={rbox(0.3, 0.17, 1.12, 0.02)} position={[-0.27, -0.13, -0.05]} material={m.matteBlack} />
        <mesh position={[-0.115, -0.13, -0.05]} material={m.aluminium}>
          <boxGeometry args={[0.006, 0.05, 1.02]} />
        </mesh>
      </Part>
      {/* rear RGB exhaust fan */}
      <Part offset={[0.25, 0.55, -0.95]} spin={[0.5, 0, 0]} order={0.2} pivot={[-0.06, 0.55, -D / 2 + 0.045]}>
        <mesh ref={fanAt(3)} position={[-0.06, 0.55, -D / 2 + 0.045]} material={t.fan} renderOrder={1}>
          <planeGeometry args={[0.5, 0.5]} />
        </mesh>
      </Part>

      {/* three front RGB fans */}
      <Part offset={[0.15, 0, 0.85]} spin={[0, 0.35, 0]} order={0.5} pivot={[0, 0.04, D / 2]}>
        {[0.56, 0, -0.56].map((y, i) => (
          <mesh key={y} ref={fanAt(i)} position={[0, y + 0.04, D / 2 - 0.012]} material={t.fan} renderOrder={1}>
            <planeGeometry args={[0.58, 0.58]} />
          </mesh>
        ))}
      </Part>
      {/* front mesh panel with wood trims */}
      <Part offset={[0.2, 0.05, 1.55]} spin={[0, 0.55, 0]} order={0.75} pivot={[0, 0.04, D / 2]}>
        <mesh position={[0, 0.04, D / 2 + 0.002]} material={t.mesh} renderOrder={2}>
          <planeGeometry args={[W - 0.2, H - 0.16]} />
        </mesh>
        {[1, -1].map((s) => (
          <mesh key={s} position={[s * (W / 2 - 0.05), 0.04, D / 2 - 0.02]} material={t.wood}>
            <boxGeometry args={[0.08, H - 0.16, 0.05]} />
          </mesh>
        ))}
        <mesh position={[0.12, -H / 2 + 0.06, D / 2 + 0.003]} material={m.graphite}>
          <boxGeometry args={[0.05, 0.05, 0.006]} />
        </mesh>
      </Part>
      {/* tempered glass side panel with corner screws, fitted last */}
      <Part offset={[1.35, 0.15, 0.45]} spin={[0, -0.35, 0.12]} order={0.9} pivot={[W / 2, 0, 0]}>
        <mesh position={[W / 2 - 0.006, 0.03, 0]} material={m.glass}>
          <boxGeometry args={[0.012, H - 0.14, D - 0.06]} />
        </mesh>
        {[
          [0.86, 0.88],
          [0.86, -0.88],
          [-0.78, 0.88],
          [-0.78, -0.88],
        ].map(([y, z]) => (
          <mesh key={`${y}${z}`} position={[W / 2 + 0.002, y, z]} rotation={[0, 0, Math.PI / 2]} material={m.graphite}>
            <cylinderGeometry args={[0.022, 0.022, 0.012, 16]} />
          </mesh>
        ))}
      </Part>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Generic gamepad (no brand iconography), face toward +z. Exploded: front shell with its buttons
// lifts off, sticks, board, battery and rumble motors float between the two shell halves.
// ---------------------------------------------------------------------------
function controllerOutline() {
  // Right half of the silhouette, then mirrored for a symmetric outline
  const s = new THREE.Shape();
  s.moveTo(0, 0.44);
  s.lineTo(0.5, 0.44);
  s.bezierCurveTo(0.84, 0.44, 0.98, 0.3, 1.03, 0.04);
  s.bezierCurveTo(1.1, -0.36, 1.06, -0.74, 0.88, -0.8);
  s.bezierCurveTo(0.72, -0.86, 0.6, -0.62, 0.52, -0.42);
  s.bezierCurveTo(0.46, -0.27, 0.3, -0.23, 0, -0.23);
  s.bezierCurveTo(-0.3, -0.23, -0.46, -0.27, -0.52, -0.42);
  s.bezierCurveTo(-0.6, -0.62, -0.72, -0.86, -0.88, -0.8);
  s.bezierCurveTo(-1.06, -0.74, -1.1, -0.36, -1.03, 0.04);
  s.bezierCurveTo(-0.98, 0.3, -0.84, 0.44, -0.5, 0.44);
  s.lineTo(0, 0.44);
  return s;
}

export function Controller({ accent }: { accent: string }) {
  const m = useMats(accent);
  // two shell halves that together match the original single body (z -0.2 .. 0.2)
  const [front, back] = useMemo(() => {
    const make = (z0: number) => {
      const g = new THREE.ExtrudeGeometry(controllerOutline(), { depth: 0.11, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.08, bevelSegments: 6, curveSegments: 48 });
      g.translate(0, 0, z0);
      g.computeVertexNormals();
      return g;
    };
    return [make(0), make(-0.11)];
  }, []);
  const stick = (x: number, y: number) => (
    <group position={[x, y, 0.2]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={m.graphite}>
        <cylinderGeometry args={[0.13, 0.13, 0.04, 40]} />
      </mesh>
      <mesh position={[0, 0, 0.06]} rotation={[Math.PI / 2, 0, 0]} material={m.glossBlack}>
        <cylinderGeometry args={[0.1, 0.11, 0.08, 40]} />
      </mesh>
      <mesh position={[0, 0, 0.1]} scale={[1, 1, 0.25]} material={m.matteBlack}>
        <sphereGeometry args={[0.1, 32, 16]} />
      </mesh>
    </group>
  );
  return (
    <group scale={1.05}>
      {/* back shell: the base everything locks onto */}
      <mesh geometry={back} material={m.matteBlack} />

      {/* main board */}
      <Part offset={[0, 0.35, 0.45]} spin={[0.3, 0, 0]} order={0} pivot={[0, 0.05, 0]}>
        <mesh position={[0, 0.05, 0]} material={m.pcb}>
          <boxGeometry args={[1.1, 0.45, 0.025]} />
        </mesh>
      </Part>
      {/* battery */}
      <Part offset={[0, -0.55, 0.4]} spin={[-0.3, 0, 0.2]} order={0.15} pivot={[0, -0.2, -0.02]}>
        <mesh geometry={rbox(0.5, 0.2, 0.07, 0.02)} position={[0, -0.2, -0.02]} material={m.battery} />
      </Part>
      {/* rumble motors */}
      {[-1, 1].map((sx) => (
        <Part key={sx} offset={[sx * 0.45, -0.4, 0.45]} spin={[0, 0, sx * 0.8]} order={0.25} pivot={[sx * 0.78, -0.45, 0]}>
          <mesh position={[sx * 0.78, -0.45, 0]} rotation={[Math.PI / 2, 0, 0]} material={m.silver}>
            <cylinderGeometry args={[0.09, 0.09, 0.1, 24]} />
          </mesh>
        </Part>
      ))}
      {/* bumpers */}
      <Part offset={[0, 0.45, -0.2]} spin={[0.4, 0, 0]} order={0.45} pivot={[0, 0.47, -0.02]}>
        {[-0.62, 0.62].map((x) => (
          <mesh key={x} geometry={rbox(0.42, 0.08, 0.2, 0.035)} position={[x, 0.47, -0.02]} rotation={[0, 0, x > 0 ? -0.12 : 0.12]} material={m.graphite} />
        ))}
      </Part>
      {/* front shell with d-pad, face and menu buttons, light bar */}
      <Part offset={[0, 0.1, 0.95]} spin={[0.35, 0, 0]} order={0.65} pivot={[0, 0, 0.1]}>
        <mesh geometry={front} material={m.matteBlack} />
        <group position={[-0.3, -0.2, 0.22]}>
          <mesh geometry={rbox(0.24, 0.075, 0.04, 0.015)} material={m.graphite} />
          <mesh geometry={rbox(0.075, 0.24, 0.04, 0.015)} material={m.graphite} />
        </group>
        {[[0, 0.11], [0.11, 0], [0, -0.11], [-0.11, 0]].map(([dx, dy], i) => (
          <mesh key={i} position={[0.55 + dx, 0.15 + dy, 0.22]} rotation={[Math.PI / 2, 0, 0]} material={m.glossBlack}>
            <cylinderGeometry args={[0.052, 0.052, 0.04, 32]} />
          </mesh>
        ))}
        {[-0.13, 0.13].map((x) => (
          <mesh key={x} position={[x, 0.18, 0.21]} rotation={[0, 0, Math.PI / 2]} material={m.graphite}>
            <capsuleGeometry args={[0.022, 0.05, 6, 12]} />
          </mesh>
        ))}
        <mesh position={[0, 0.36, 0.205]} material={m.accent}>
          <boxGeometry args={[0.22, 0.012, 0.01]} />
        </mesh>
      </Part>
      {/* thumbsticks, seated last */}
      <Part offset={[0, 0.2, 1.45]} spin={[0.6, 0, 0]} order={0.85} pivot={[-0.1, 0, 0.25]}>
        {stick(-0.5, 0.15)}
        {stick(0.3, -0.2)}
      </Part>
    </group>
  );
}

// ---------------------------------------------------------------------------
// PS5-style console: glossy black core between flared white side panels. Exploded after the
// reference: side panels off, then board, heatsink, fan, drive and power unit out of the core.
// ---------------------------------------------------------------------------
function wingShape() {
  const s = new THREE.Shape();
  s.moveTo(-0.52, -1.0);
  s.lineTo(0.52, -1.0);
  s.bezierCurveTo(0.58, -0.3, 0.62, 0.48, 0.76, 1.06);
  s.bezierCurveTo(0.3, 1.15, -0.3, 1.15, -0.76, 1.06);
  s.bezierCurveTo(-0.62, 0.48, -0.58, -0.3, -0.52, -1.0);
  return s;
}

export function Ps5Console({ accent }: { accent: string }) {
  const m = useMats(accent);
  const wing = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(wingShape(), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 40 });
    g.translate(0, 0, -0.0175);
    g.rotateY(Math.PI / 2); // shape plane (z,y) -> extrude along x
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <group scale={0.95}>
      {/* black core: the chassis the parts slot into */}
      <mesh geometry={rbox(0.3, 1.94, 1.1, 0.05)} material={m.glossBlack} />
      {[0.152, -0.152].map((x) => (
        <mesh key={x} position={[x, 0.02, 0.5]} material={m.accent}>
          <boxGeometry args={[0.008, 1.7, 0.012]} />
        </mesh>
      ))}

      {/* internals (hidden inside the core once assembled) */}
      <Part offset={[0.35, 0.25, -1.15]} spin={[0, 0.6, 0]} order={0} pivot={[0, 0.2, 0]}>
        <mesh position={[0, 0.2, 0]} rotation={[0, Math.PI / 2, 0]} material={m.pcb}>
          <boxGeometry args={[0.85, 1.1, 0.02]} />
        </mesh>
      </Part>
      <Part offset={[0.45, 0.85, -0.55]} spin={[0, 0.4, 0.3]} order={0.12} pivot={[0, 0.45, 0.1]}>
        <group position={[0, 0.45, 0.1]}>
          <mesh material={m.copper}>
            <boxGeometry args={[0.1, 0.4, 0.5]} />
          </mesh>
          <mesh position={[0.06, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={m.fins}>
            <planeGeometry args={[0.5, 0.4]} />
          </mesh>
        </group>
      </Part>
      <Part offset={[0.5, -0.45, -0.9]} spin={[0, 0.5, 0]} order={0.2} pivot={[0, -0.5, -0.2]}>
        <group position={[0, -0.5, -0.2]} rotation={[0, Math.PI / 2, 0]}>
          <AxialFan r={0.28} m={m} />
        </group>
      </Part>
      <Part offset={[0.4, 0.95, 0.75]} spin={[0, -0.4, 0]} order={0.28} pivot={[0, 0.65, 0.3]}>
        <mesh geometry={rbox(0.12, 0.42, 0.42, 0.015)} position={[0, 0.65, 0.3]} material={m.silver} />
      </Part>
      <Part offset={[0.4, -0.7, 0.75]} spin={[0, -0.3, 0.2]} order={0.36} pivot={[0, -0.55, 0.3]}>
        <group position={[0, -0.55, 0.3]}>
          <mesh geometry={rbox(0.14, 0.3, 0.36, 0.015)} material={m.silver} />
          <mesh position={[0.072, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={m.pcb}>
            <planeGeometry args={[0.3, 0.24]} />
          </mesh>
        </group>
      </Part>

      {/* white side panels clip on, then the stand */}
      <Part offset={[0.95, 0.05, 0.15]} spin={[0, 0, -0.18]} order={0.62} pivot={[0.2, 0, 0]}>
        <mesh geometry={wing} position={[0.2, 0, 0]} material={m.white} />
      </Part>
      <Part offset={[-0.95, 0.05, -0.15]} spin={[0, 0, 0.18]} order={0.72} pivot={[-0.2, 0, 0]}>
        <mesh geometry={wing} position={[-0.2, 0, 0]} material={m.white} />
      </Part>
      <Part offset={[0, -0.55, 0.2]} order={0.88} pivot={[0, -1.0, 0]}>
        <mesh position={[0, -1.0, 0]} material={m.matteBlack}>
          <cylinderGeometry args={[0.36, 0.4, 0.06, 48]} />
        </mesh>
      </Part>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Xbox Series X-style tower: matte black monolith, perforated top over a shallow dish, a thin top
// seam, a round power button and a vertical disc slot. Exploded after the reference: an aluminium
// frame holds the boards, heatsink, drive and power supply; the fan, shell and top grille close it.
// ---------------------------------------------------------------------------
function ventHolesTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#000";
  const step = 16;
  for (let row = 0, y = 8; y < 512; y += step * 0.87, row++) {
    for (let x = 8 + (row % 2) * (step / 2); x < 512; x += step) {
      g.beginPath();
      g.arc(x, y, 5.6, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  return t;
}

export function XboxSeriesX({ accent }: { accent: string }) {
  const m = useMats(accent);
  const fan = useRef<THREE.Group | null>(null);
  useFrame((_, dt) => {
    if (fan.current) fan.current.rotation.z += dt * 1.4;
  });
  const mats = useMemo(() => {
    const holes = ventHolesTexture();
    return {
      grille: new THREE.MeshStandardMaterial({ color: "#141518", roughness: 0.55, metalness: 0.15, alphaMap: holes, alphaTest: 0.5, side: THREE.DoubleSide }),
      dish: new THREE.MeshStandardMaterial({ color: "#050506", roughness: 0.9, emissive: new THREE.Color(accent), emissiveIntensity: 0.06 }),
      body: new THREE.MeshPhysicalMaterial({ color: "#1b1c1f", roughness: 0.72, metalness: 0.05, clearcoat: 0.1, clearcoatRoughness: 0.8 }),
    };
  }, [accent]);
  const S = 1.0, H = 2.0;
  const F = 0.86; // inner frame size
  const edges: [number, number, number, number, number, number][] = [];
  [-1, 1].forEach((a) =>
    [-1, 1].forEach((b) => {
      edges.push([a * F / 2, 0, b * F / 2, 0.025, H - 0.14, 0.025]); // uprights
      edges.push([a * F / 2, b * (H / 2 - 0.07), 0, 0.025, 0.025, F]); // depth rails
      edges.push([0, b * (H / 2 - 0.07), a * F / 2, F, 0.025, 0.025]); // width rails
    })
  );
  return (
    <group>
      {/* aluminium frame: the core everything mounts to */}
      {edges.map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]} material={m.aluminium}>
          <boxGeometry args={[w, h, d]} />
        </mesh>
      ))}

      {/* split motherboard (two boards) */}
      <Part offset={[0.55, 0.2, 0.95]} spin={[0, -0.5, 0]} order={0} pivot={[0.3, 0, 0]}>
        {[0.42, -0.42].map((y) => (
          <mesh key={y} position={[0.3, y, 0]} rotation={[0, Math.PI / 2, 0]} material={m.pcb}>
            <boxGeometry args={[0.78, 0.78, 0.02]} />
          </mesh>
        ))}
      </Part>
      {/* vapour-chamber heatsink */}
      <Part offset={[0.95, 0.15, 0.2]} spin={[0, -0.35, 0]} order={0.12} pivot={[0.05, 0.2, 0]}>
        <group position={[0.05, 0.2, 0]}>
          <mesh material={m.copper}>
            <boxGeometry args={[0.05, 1.1, 0.7]} />
          </mesh>
          <mesh position={[-0.14, 0, 0]} material={m.silver}>
            <boxGeometry args={[0.24, 1.1, 0.7]} />
          </mesh>
          <mesh position={[-0.262, 0, 0]} rotation={[0, -Math.PI / 2, 0]} material={m.fins}>
            <planeGeometry args={[0.7, 1.1]} />
          </mesh>
        </group>
      </Part>
      {/* disc drive and power supply */}
      <Part offset={[-0.35, -0.15, 1.05]} spin={[0, 0.4, 0]} order={0.22} pivot={[-0.15, -0.55, 0.15]}>
        <mesh geometry={rbox(0.5, 0.12, 0.55, 0.015)} position={[-0.15, -0.55, 0.15]} rotation={[0, 0, Math.PI / 2]} material={m.silver} />
      </Part>
      <Part offset={[-0.7, -0.35, 0.55]} spin={[0, 0.5, 0.2]} order={0.3} pivot={[-0.22, -0.6, -0.2]}>
        <mesh geometry={rbox(0.3, 0.3, 0.38, 0.02)} position={[-0.22, -0.6, -0.2]} material={m.graphite} />
      </Part>
      {/* top exhaust fan */}
      <Part offset={[0.15, 0.75, 0.35]} spin={[0.5, 0, 0]} order={0.4} pivot={[0, H / 2 - 0.2, 0]}>
        <group position={[0, H / 2 - 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <AxialFan r={0.38} m={m} spinRef={(g) => { fan.current = g; }} />
        </group>
      </Part>

      {/* outer shell with front details slides over the frame */}
      <Part offset={[-1.25, 0.1, -0.25]} spin={[0, 0.25, 0]} order={0.65} pivot={[0, 0, 0]}>
        <mesh geometry={rbox(S, H, S, 0.035, 5)} material={mats.body} />
        <mesh position={[0, H / 2 - 0.05, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.dish}>
          <planeGeometry args={[S - 0.06, S - 0.06]} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} rotation={[0, (i * Math.PI) / 2, 0]} position={[0, H / 2 - 0.1, 0]}>
            <mesh position={[0, 0, S / 2 + 0.001]} material={m.glossBlack}>
              <boxGeometry args={[S - 0.02, 0.006, 0.002]} />
            </mesh>
          </group>
        ))}
        <mesh position={[-0.36, H / 2 - 0.24, S / 2 + 0.002]} rotation={[Math.PI / 2, 0, 0]} material={m.graphite}>
          <cylinderGeometry args={[0.045, 0.045, 0.006, 32]} />
        </mesh>
        <mesh position={[-0.36, H / 2 - 0.24, S / 2 + 0.004]} material={m.white}>
          <torusGeometry args={[0.03, 0.006, 8, 32]} />
        </mesh>
        <mesh position={[0, -0.32, S / 2 + 0.002]} rotation={[Math.PI / 2, 0, 0]} material={m.graphite}>
          <cylinderGeometry args={[0.014, 0.014, 0.004, 16]} />
        </mesh>
        <mesh position={[0, -0.7, S / 2 + 0.002]} material={m.glossBlack}>
          <boxGeometry args={[0.012, 0.5, 0.004]} />
        </mesh>
        <mesh position={[0, -H / 2 - 0.02, 0]} material={m.matteBlack}>
          <boxGeometry args={[S - 0.12, 0.04, S - 0.12]} />
        </mesh>
      </Part>
      {/* perforated top grille drops on last */}
      <Part offset={[0, 0.85, 0]} spin={[0.25, 0, 0.15]} order={0.9} pivot={[0, H / 2, 0]}>
        <mesh position={[0, H / 2 + 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.grille}>
          <planeGeometry args={[S - 0.05, S - 0.05]} />
        </mesh>
      </Part>
    </group>
  );
}

// ---------------------------------------------------------------------------
// Smartphone with a live "network inspector" screen (AdTech chapter). Exploded: display at the
// front, logic board, battery and camera module off the mid-frame, back glass behind.
// ---------------------------------------------------------------------------
const SCREEN_ROWS: [string, string, string, string][] = [
  ["GET", "/v1/ads/config", "200", "gzip"],
  ["POST", "/telemetry/session", "204", "json"],
  ["GET", "/consent/status", "200", "gzip"],
  ["POST", "/analytics/events", "200", "json"],
  ["GET", "/v2/ads/waterfall", "200", "gzip"],
  ["POST", "/iap/receipt/verify", "200", "json"],
  ["GET", "/config/remote", "304", "—"],
  ["POST", "/attribution/install", "200", "json"],
];

function phoneScreenTexture(accent: string) {
  const W = 540, H = 1140;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  // rounded screen mask
  const r = 64;
  g.beginPath();
  g.moveTo(r, 0); g.lineTo(W - r, 0); g.quadraticCurveTo(W, 0, W, r); g.lineTo(W, H - r);
  g.quadraticCurveTo(W, H, W - r, H); g.lineTo(r, H); g.quadraticCurveTo(0, H, 0, H - r); g.lineTo(0, r); g.quadraticCurveTo(0, 0, r, 0);
  g.closePath();
  g.clip();
  g.fillStyle = "#0b0d12";
  g.fillRect(0, 0, W, H);
  g.fillStyle = "#e5e7eb";
  g.font = "600 34px ui-sans-serif, system-ui, sans-serif";
  g.fillText("Network", 40, 120);
  g.fillStyle = "#8b8b94";
  g.font = "400 22px ui-monospace, monospace";
  g.fillText("Capturing · proxy on · SSL decrypt", 40, 160);
  SCREEN_ROWS.forEach(([method, path, status, enc], i) => {
    const y = 220 + i * 100;
    g.fillStyle = i === 2 ? "rgba(255,255,255,0.07)" : "rgba(255,255,255,0.025)";
    g.fillRect(28, y - 44, W - 56, 82);
    g.fillStyle = method === "GET" ? accent : "#e5e7eb";
    g.font = "600 22px ui-monospace, monospace";
    g.fillText(method, 48, y);
    g.fillStyle = "#d4d4d8";
    g.font = "400 22px ui-monospace, monospace";
    g.fillText(path, 128, y);
    g.fillStyle = status.startsWith("2") ? "#4ade80" : "#a1a1aa";
    g.fillText(status, 48, y + 28);
    g.fillStyle = "#8b8b94";
    g.fillText(enc, 128, y + 28);
  });
  g.fillStyle = "rgba(255,255,255,0.06)";
  g.fillRect(28, 1010, W - 56, 90);
  g.fillStyle = "#e5e7eb";
  g.font = "500 22px ui-monospace, monospace";
  g.fillText("gdpr_applies: true", 52, 1048);
  g.fillText("coppa: false   ccpa: 1YNN", 52, 1080);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function Smartphone({ accent }: { accent: string }) {
  const m = useMats(accent);
  const screen = useMemo(
    () => new THREE.MeshBasicMaterial({ map: phoneScreenTexture(accent), transparent: true, toneMapped: false }),
    [accent]
  );
  return (
    <group scale={1.0}>
      {/* titanium mid-frame */}
      <mesh geometry={rbox(0.98, 2.04, 0.09, 0.14, 6)} material={m.titanium} />

      {/* internals (hidden in the frame once closed) */}
      <Part offset={[0.95, 0.55, 0.3]} spin={[0, -0.4, 0.15]} order={0} pivot={[0.1, 0.45, 0]}>
        <mesh geometry={rbox(0.6, 0.8, 0.02, 0.04)} position={[0.1, 0.45, 0]} material={m.pcb} />
      </Part>
      <Part offset={[0.95, -0.55, 0.35]} spin={[0, -0.4, -0.15]} order={0.12} pivot={[0, -0.45, 0]}>
        <mesh geometry={rbox(0.7, 0.9, 0.04, 0.04)} position={[0, -0.45, 0]} material={m.battery} />
      </Part>
      <Part offset={[0.65, 0.95, -0.25]} spin={[0.4, 0, 0]} order={0.22} pivot={[-0.22, 0.72, -0.02]}>
        {[[-0.09, 0.09], [0.09, 0.09], [-0.09, -0.09]].map(([x, y], i) => (
          <mesh key={i} position={[-0.22 + x, 0.72 + y, -0.02]} rotation={[Math.PI / 2, 0, 0]} material={m.silver}>
            <cylinderGeometry args={[0.06, 0.06, 0.05, 24]} />
          </mesh>
        ))}
      </Part>

      {/* back glass with the camera island */}
      <Part offset={[-0.45, 0.05, -1.0]} spin={[0, 0.5, 0]} order={0.55} pivot={[0, 0, -0.047]}>
        <mesh geometry={rbox(0.94, 2.0, 0.02, 0.12, 6)} position={[0, 0, -0.038]} material={m.glossBlack} />
        <group position={[-0.22, 0.72, -0.05]}>
          <mesh geometry={rbox(0.42, 0.42, 0.04, 0.09)} material={m.glossBlack} />
          {[[-0.09, 0.09], [0.09, 0.09], [-0.09, -0.09]].map(([x, y], i) => (
            <mesh key={i} position={[x, y, -0.03]} rotation={[Math.PI / 2, 0, 0]} material={m.graphite}>
              <cylinderGeometry args={[0.07, 0.07, 0.04, 32]} />
            </mesh>
          ))}
        </group>
      </Part>
      {/* display: front glass and the live screen, fitted last */}
      <Part offset={[0.35, 0.1, 1.1]} spin={[0, -0.45, 0]} order={0.8} pivot={[0, 0, 0.047]}>
        <mesh geometry={rbox(0.94, 2.0, 0.02, 0.12, 6)} position={[0, 0, 0.038]} material={m.glossBlack} />
        <mesh position={[0, 0, 0.0485]} material={screen}>
          <planeGeometry args={[0.88, 1.94]} />
        </mesh>
      </Part>
    </group>
  );
}
