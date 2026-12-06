"use client";

import { useEffect, useRef, useCallback } from "react";
import * as THREE from "three";
import { ThreeEvent } from "@react-three/fiber";
import { QaStationDef } from "@/lib/world/qaCampusConfig";
import { qaCampusStore, useQaCampus } from "@/lib/world/qaCampusStore";

export interface QaStationScreenProps {
  station: QaStationDef;
  dayFactor?: number;
}

const CANVAS_WIDTH = 1024;
const CANVAS_HEIGHT = 640;

export default function QaStationScreen({ station }: QaStationScreenProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textureRef = useRef<THREE.CanvasTexture | null>(null);

  const { isInspectMode, activeStationId, selectedSkillIndex, hoveredSkillIndex } = useQaCampus();
  const isThisStationActive = isInspectMode && activeStationId === station.id;

  const currentSelectedIdx = isThisStationActive ? selectedSkillIndex : 0;
  const currentHoveredIdx = isThisStationActive ? hoveredSkillIndex : null;

  // Draw Screen into 2D Canvas (Event-driven only)
  const drawScreen = useCallback(
    (selectedIdx: number, hoveredIdx: number | null) => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      const { palette, skills, theme, name } = station;
      const N = skills.length;

      // 1. Sleek Terminal Background
      ctx.fillStyle = "#0c1527";
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Subtle background scanline grid
      ctx.strokeStyle = "rgba(30, 41, 59, 0.4)";
      ctx.lineWidth = 1;
      for (let y = 0; y < CANVAS_HEIGHT; y += 32) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(CANVAS_WIDTH, y);
        ctx.stroke();
      }

      // 2. Header Bar
      const headerH = 88;
      ctx.fillStyle = "rgba(15, 23, 42, 0.95)";
      ctx.fillRect(0, 0, CANVAS_WIDTH, headerH);

      // Domain Accent Top Line & Bottom Line
      ctx.fillStyle = palette.color;
      ctx.fillRect(0, 0, CANVAS_WIDTH, 4);
      ctx.fillRect(0, headerH - 3, CANVAS_WIDTH, 3);

      // Header Text: Domain Name & Theme Badge
      ctx.textAlign = "left";
      ctx.textBaseline = "middle";
      ctx.font = "bold 28px 'JetBrains Mono', 'Fira Code', monospace";
      ctx.fillStyle = palette.glow;
      const headerTitle =
        theme === "network"
          ? `${name.toUpperCase()} // PACKET CAPTURE`
          : `${name.toUpperCase()} // LAB TERMINAL`;
      ctx.fillText(headerTitle, 28, headerH / 2);

      // Right Header Status Chip
      ctx.textAlign = "right";
      ctx.font = "bold 18px monospace";
      ctx.fillStyle = "#34d399";
      ctx.fillText("● SYSTEM ONLINE", CANVAS_WIDTH - 28, headerH / 2);

      // 3. Body: Skill Items or Empty State
      if (N === 0) {
        // Empty State: "No skills yet"
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.font = "bold 44px sans-serif";
        ctx.fillStyle = "#94a3b8";
        ctx.fillText("No skills yet", CANVAS_WIDTH / 2, (CANVAS_HEIGHT + headerH) / 2);

        ctx.font = "20px monospace";
        ctx.fillStyle = "#64748b";
        ctx.fillText("0 configured modules for this domain", CANVAS_WIDTH / 2, (CANVAS_HEIGHT + headerH) / 2 + 50);
      } else {
        const bodyTop = headerH + 16;
        const availableH = CANVAS_HEIGHT - bodyTop - 20;
        const rowH = Math.min(68, Math.max(46, Math.floor(availableH / N)));

        for (let i = 0; i < N; i++) {
          const skill = skills[i];
          const isSelected = i === selectedIdx;
          const isHovered = i === hoveredIdx;
          const rowY = bodyTop + i * rowH;
          const rowInnerH = rowH - 6;

          if (isSelected) {
            // Selected Row: Domain Color Vibrant Fill
            ctx.fillStyle = palette.color;
            ctx.beginPath();
            ctx.roundRect(24, rowY, CANVAS_WIDTH - 48, rowInnerH, 8);
            ctx.fill();

            ctx.strokeStyle = "#ffffff";
            ctx.lineWidth = 2.5;
            ctx.stroke();
          } else if (isHovered) {
            // Hovered Row
            ctx.fillStyle = "rgba(51, 65, 85, 0.85)";
            ctx.beginPath();
            ctx.roundRect(24, rowY, CANVAS_WIDTH - 48, rowInnerH, 8);
            ctx.fill();

            ctx.strokeStyle = palette.glow;
            ctx.lineWidth = 1.5;
            ctx.stroke();
          } else {
            // Standard Row: Alternating subtle slate
            ctx.fillStyle = i % 2 === 0 ? "rgba(30, 41, 59, 0.65)" : "rgba(15, 23, 42, 0.65)";
            ctx.beginPath();
            ctx.roundRect(24, rowY, CANVAS_WIDTH - 48, rowInnerH, 8);
            ctx.fill();

            ctx.strokeStyle = "rgba(71, 85, 105, 0.35)";
            ctx.lineWidth = 1;
            ctx.stroke();
          }

          const textMidY = rowY + rowInnerH / 2;

          if (theme === "network") {
            // Packet-capture style list
            // 1. Tag [PKT] (no index numbers on content lists)
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.font = "bold 18px monospace";
            ctx.fillStyle = isSelected ? "#052e16" : "#64748b";
            const pktTag = "[PKT]";
            ctx.fillText(pktTag, 42, textMidY);

            // 2. Protocol chip [STREAM]
            ctx.font = "bold 15px monospace";
            ctx.fillStyle = isSelected ? "#064e3b" : palette.glow;
            ctx.fillText("[STREAM/TCP]", 180, textMidY);

            // 3. Skill Name (Bold, high contrast, auto-fitted)
            ctx.fillStyle = isSelected ? "#022c22" : "#f8fafc";
            let fontSize = N <= 8 ? 26 : 22;
            ctx.font = `bold ${fontSize}px sans-serif`;

            // Auto-fit to prevent clipping
            const maxSkillW = 540;
            while (ctx.measureText(skill).width > maxSkillW && fontSize > 16) {
              fontSize -= 2;
              ctx.font = `bold ${fontSize}px sans-serif`;
            }
            ctx.fillText(skill, 330, textMidY);

            // 4. Status Tag [VERIFIED]
            ctx.textAlign = "right";
            ctx.font = "bold 16px monospace";
            ctx.fillStyle = isSelected ? "#064e3b" : "#34d399";
            ctx.fillText("[VERIFIED]", CANVAS_WIDTH - 48, textMidY);
          } else {
            // Generic Lab Terminal List
            // 1. Bullet marker (no index numbers on content lists)
            ctx.textAlign = "left";
            ctx.textBaseline = "middle";
            ctx.fillStyle = isSelected ? "#0f172a" : palette.glow;
            ctx.beginPath();
            ctx.arc(60, textMidY, 7, 0, Math.PI * 2);
            ctx.fill();

            // 2. Skill Name
            ctx.fillStyle = isSelected ? "#0f172a" : "#f8fafc";
            let fontSize = N <= 8 ? 28 : 22;
            ctx.font = `bold ${fontSize}px sans-serif`;
            const maxSkillW = 700;
            while (ctx.measureText(skill).width > maxSkillW && fontSize > 16) {
              fontSize -= 2;
              ctx.font = `bold ${fontSize}px sans-serif`;
            }
            ctx.fillText(skill, 100, textMidY);

            // 3. Status Tag
            ctx.textAlign = "right";
            ctx.font = "bold 16px monospace";
            ctx.fillStyle = isSelected ? "#0f172a" : "#94a3b8";
            ctx.fillText("[READY]", CANVAS_WIDTH - 48, textMidY);
          }
        }
      }

      if (textureRef.current) {
        textureRef.current.needsUpdate = true;
      }
    },
    [station]
  );

  // Initialize Canvas & Texture once on mount
  useEffect(() => {
    if (typeof document === "undefined") return;

    const canvas = document.createElement("canvas");
    canvas.width = CANVAS_WIDTH;
    canvas.height = CANVAS_HEIGHT;
    canvasRef.current = canvas;

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearFilter;
    texture.magFilter = THREE.LinearFilter;
    textureRef.current = texture;

    if (meshRef.current) {
      const mat = meshRef.current.material as THREE.MeshStandardMaterial;
      if (mat) {
        mat.map = texture;
        mat.needsUpdate = true;
      }
    }

    // Initial draw
    drawScreen(0, null);

    // Expose for E2E testing
    if (process.env.NEXT_PUBLIC_E2E && typeof window !== "undefined") {
      const globalScreens = (
        window as unknown as { __qaCampusScreens?: Record<string, unknown> }
      ).__qaCampusScreens || {};
      globalScreens[station.id] = {
        canvas,
        skills: station.skills,
        theme: station.theme,
        name: station.name,
      };
      (window as unknown as { __qaCampusScreens?: Record<string, unknown> }).__qaCampusScreens =
        globalScreens;
    }

    return () => {
      texture.dispose();
    };
  }, [station, drawScreen]);

  // Redraw ONLY when selection or hover state changes (strictly event-driven)
  useEffect(() => {
    drawScreen(currentSelectedIdx, currentHoveredIdx);
  }, [currentSelectedIdx, currentHoveredIdx, drawScreen]);

  // Handle Mouse Pointer Move (Hover Selection in Inspect Mode)
  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isThisStationActive || station.skills.length === 0) return;
    if (!e.uv) return;

    // UV.y is 0 at bottom, 1 at top
    const canvasY = (1.0 - e.uv.y) * CANVAS_HEIGHT;
    const headerH = 88;
    const bodyTop = headerH + 16;
    const availableH = CANVAS_HEIGHT - bodyTop - 20;
    const N = station.skills.length;
    const rowH = Math.min(68, Math.max(46, Math.floor(availableH / N)));

    if (canvasY >= bodyTop && canvasY <= bodyTop + N * rowH) {
      const rowIdx = Math.floor((canvasY - bodyTop) / rowH);
      if (rowIdx >= 0 && rowIdx < N) {
        qaCampusStore.setHoveredSkillIndex(rowIdx);
      }
    } else {
      qaCampusStore.setHoveredSkillIndex(null);
    }
  };

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (!isThisStationActive || station.skills.length === 0) return;
    if (!e.uv) return;

    const canvasY = (1.0 - e.uv.y) * CANVAS_HEIGHT;
    const headerH = 88;
    const bodyTop = headerH + 16;
    const availableH = CANVAS_HEIGHT - bodyTop - 20;
    const N = station.skills.length;
    const rowH = Math.min(68, Math.max(46, Math.floor(availableH / N)));

    if (canvasY >= bodyTop && canvasY <= bodyTop + N * rowH) {
      const rowIdx = Math.floor((canvasY - bodyTop) / rowH);
      if (rowIdx >= 0 && rowIdx < N) {
        qaCampusStore.setSelectedSkillIndex(rowIdx);
      }
    }
  };

  return (
    <group position={station.screenPos}>
      {/* Screen Display Surface (Frame and underglow trim instanced in QaCampusInstancedProps) */}
      <mesh
        ref={meshRef}
        castShadow={false}
        receiveShadow={false}
        position={[0, 0, 0.005]}
        onPointerMove={handlePointerMove}
        onClick={handleClick}
        onPointerLeave={() => {
          if (isThisStationActive) {
            qaCampusStore.setHoveredSkillIndex(null);
          }
        }}
      >
        <planeGeometry args={[3.6, 2.25]} />
        <meshStandardMaterial
          color="#ffffff"
          roughness={0.2}
          metalness={0.1}
          emissive={station.palette.emissive}
          emissiveIntensity={0.18}
        />
      </mesh>
    </group>
  );
}
