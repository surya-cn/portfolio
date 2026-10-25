"use client";

import { useEffect, useState, useRef } from "react";
import * as THREE from "three";
import { getArcadeRoadCenterAtZ, WORLD_ZONES } from "./worldConfig";

interface WorldMinimapProps {
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  camYawRef?: React.MutableRefObject<number>;
  dayFactor: number;
}

export default function WorldMinimap({
  playerPosRef,
  camYawRef,
  dayFactor,
}: WorldMinimapProps) {
  // Start open on desktop (>=768px), closed on narrow screens
  const [isOpen, setIsOpen] = useState(true);
  const [playerCoord, setPlayerCoord] = useState<{ x: number; z: number }>({ x: 0, z: 0 });
  const [headingDeg, setHeadingDeg] = useState(0);

  const lastUpdate = useRef(0);

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (window.innerWidth < 768) {
        setIsOpen(false);
      }
    }
  }, []);

  // Listen for 'M' key toggle
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }
      if (e.code === "KeyM") {
        setIsOpen((prev) => !prev);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // High-performance animation frame update throttled to ~20Hz
  useEffect(() => {
    let animId: number;
    const update = () => {
      const now = performance.now();
      if (now - lastUpdate.current > 50) {
        lastUpdate.current = now;

        if (playerPosRef?.current) {
          setPlayerCoord({
            x: playerPosRef.current.x,
            z: playerPosRef.current.z,
          });
        }

        if (camYawRef) {
          const deg = ((-camYawRef.current * 180) / Math.PI) % 360;
          setHeadingDeg(deg);
        }
      }
      animId = requestAnimationFrame(update);
    };
    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [playerPosRef, camYawRef]);

  // World Bounds for Map Projection
  // X: -55 to 25 (span 80m)
  // Z: -230 to 20 (span 250m)
  // SVG ViewBox: 0 0 140 220
  const mapWidth = 140;
  const mapHeight = 220;
  const padX = 14;
  const padY = 16;
  const innerW = mapWidth - padX * 2;
  const innerH = mapHeight - padY * 2;

  const toMapX = (worldX: number) => {
    const norm = (worldX - -55) / 80;
    return padX + norm * innerW;
  };

  const toMapY = (worldZ: number) => {
    // North (negative Z) is TOP (Y = padY)
    // South (positive Z) is BOTTOM (Y = mapHeight - padY)
    const norm = (worldZ - -230) / 250;
    return padY + norm * innerH;
  };

  // Generate Road Polyline points
  const roadPoints: string[] = [];
  for (let z = 20; z >= -155; z -= 5) {
    let x = 0;
    if (z < -24) {
      x = getArcadeRoadCenterAtZ(z);
    }
    roadPoints.push(`${toMapX(x).toFixed(1)},${toMapY(z).toFixed(1)}`);
  }
  const roadPolyline = roadPoints.join(" ");

  // Arcade Plaza Center
  const arcadeCenter = WORLD_ZONES.arcade.center;
  const arcadeMapX = toMapX(arcadeCenter[0]);
  const arcadeMapY = toMapY(arcadeCenter[2]);
  const arcadeRadiusPx = (42 / 250) * innerH;

  // City Center
  const cityCenter = WORLD_ZONES.city.center;
  const cityMapX = toMapX(cityCenter[0]);
  const cityMapY = toMapY(cityCenter[2]);

  // Player Map Position
  const playerMapX = Math.max(padX, Math.min(mapWidth - padX, toMapX(playerCoord.x)));
  const playerMapY = Math.max(padY, Math.min(mapHeight - padY, toMapY(playerCoord.z)));

  return (
    <div className="absolute bottom-4 right-4 z-20 pointer-events-auto select-none font-mono">
      {isOpen ? (
        <div
          style={{
            backgroundColor: "var(--world-ui-bg)",
            borderColor: "var(--world-ui-border)",
            color: "var(--world-ui-text)",
            textShadow: "var(--world-ui-text-shadow)",
          }}
          className="relative flex flex-col p-2.5 rounded-2xl border backdrop-blur-md shadow-pixel transition-all duration-300 w-36 sm:w-40"
        >
          {/* Header with Title & Close/Toggle */}
          <div className="flex items-center justify-between text-[10px] font-bold tracking-wider mb-1 px-1">
            <span className="flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-ping" />
              <span>MINIMAP</span>
            </span>
            <button
              onClick={() => setIsOpen(false)}
              className="text-[9px] px-1 rounded hover:bg-white/20 transition-colors opacity-70"
              title="Toggle Minimap (M)"
            >
              [M]
            </button>
          </div>

          {/* SVG Radar Map */}
          <div className={`relative w-full aspect-[140/220] rounded-xl overflow-hidden border ${
            dayFactor < 0.5 ? "bg-black/60 border-white/10" : "bg-slate-900/40 border-black/10"
          }`}>
            <svg
              viewBox={`0 0 ${mapWidth} ${mapHeight}`}
              className="w-full h-full"
            >
              {/* Subtle Grid Lines */}
              <line x1={0} y1={cityMapY} x2={mapWidth} y2={cityMapY} stroke="#334155" strokeWidth="0.5" strokeDasharray="2,2" />
              <line x1={0} y1={arcadeMapY} x2={mapWidth} y2={arcadeMapY} stroke="#334155" strokeWidth="0.5" strokeDasharray="2,2" />
              <line x1={toMapX(0)} y1={0} x2={toMapX(0)} y2={mapHeight} stroke="#334155" strokeWidth="0.5" strokeDasharray="2,2" />

              {/* Arcade Plaza Circle */}
              <circle
                cx={arcadeMapX}
                cy={arcadeMapY}
                r={arcadeRadiusPx}
                fill="#0f172a"
                stroke="#00f0ff"
                strokeWidth="1.2"
                opacity="0.85"
              />
              <circle
                cx={arcadeMapX}
                cy={arcadeMapY}
                r={arcadeRadiusPx * 0.3}
                fill="none"
                stroke="#f000ff"
                strokeWidth="0.8"
                strokeDasharray="2,2"
              />

              {/* Curving Road Corridor */}
              <polyline
                points={roadPolyline}
                fill="none"
                stroke="#1e293b"
                strokeWidth="9"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={roadPolyline}
                fill="none"
                stroke="#475569"
                strokeWidth="7"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <polyline
                points={roadPolyline}
                fill="none"
                stroke="#f59e0b"
                strokeWidth="0.8"
                strokeDasharray="2,2"
              />

              {/* City Central Block Footprint */}
              <rect
                x={toMapX(-14)}
                y={toMapY(-24)}
                width={toMapX(14) - toMapX(-14)}
                height={toMapY(20) - toMapY(-24)}
                fill="#1e293b"
                stroke="#10b981"
                strokeWidth="1"
                opacity="0.7"
                rx="2"
              />

              {/* District Labels */}
              <text
                x={cityMapX}
                y={cityMapY - 4}
                fill="#34d399"
                fontSize="6"
                fontWeight="bold"
                textAnchor="middle"
              >
                CITY
              </text>
              <text
                x={arcadeMapX}
                y={arcadeMapY - arcadeRadiusPx - 2}
                fill="#38bdf8"
                fontSize="6"
                fontWeight="bold"
                textAnchor="middle"
              >
                ARCADE
              </text>

              {/* Blocked Destinations arrows */}
              <text x={mapWidth - 10} y={cityMapY + 2} fill="#eab308" fontSize="5" textAnchor="end">VALLEY→</text>
              <text x={10} y={cityMapY + 2} fill="#c084fc" fontSize="5" textAnchor="start">←SKILLS</text>

              {/* Player Marker (dot + directional cone) */}
              <g transform={`translate(${playerMapX}, ${playerMapY})`}>
                {/* Heading Arrow Cone */}
                <g transform={`rotate(${headingDeg})`}>
                  <polygon
                    points="0,-8 4,2 -4,2"
                    fill="#38bdf8"
                    opacity="0.9"
                  />
                </g>
                {/* Glowing Player Dot */}
                <circle cx={0} cy={0} r={3.2} fill="#ffffff" />
                <circle cx={0} cy={0} r={2} fill="#0284c7" />
              </g>
            </svg>
          </div>

          {/* Coordinates Footer */}
          <div className="flex items-center justify-between text-[8px] text-muted-foreground mt-1 px-1">
            <span>X:{Math.round(playerCoord.x)} Z:{Math.round(playerCoord.z)}</span>
            <span>{headingDeg > 337 || headingDeg < 23 ? "N" : headingDeg < 68 ? "NE" : headingDeg < 113 ? "E" : headingDeg < 158 ? "SE" : headingDeg < 203 ? "S" : headingDeg < 248 ? "SW" : headingDeg < 293 ? "W" : "NW"}</span>
          </div>
        </div>
      ) : (
        /* Minimized pill button */
        <button
          onClick={() => setIsOpen(true)}
          style={{
            backgroundColor: "var(--world-ui-bg)",
            borderColor: "var(--world-ui-border)",
            color: "var(--world-ui-text)",
            textShadow: "var(--world-ui-text-shadow)",
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs shadow-pixel backdrop-blur-md hover:scale-105 active:scale-95 transition-all"
          title="Open Minimap (M)"
        >
          <span className="w-2 h-2 rounded-full bg-cyan-400" />
          <span className="text-[10px] font-bold">MAP [M]</span>
        </button>
      )}
    </div>
  );
}
