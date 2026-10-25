"use client";

import { useEffect, useState, useRef } from "react";
import * as THREE from "three";

interface WorldMinimapProps {
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  camYawRef?: React.MutableRefObject<number>;
  dayFactor?: number;
  currentDistrict?: string;
  isPortalOnline?: boolean;
}

export default function WorldMinimap({
  playerPosRef,
  camYawRef,
  currentDistrict = "city",
  isPortalOnline = false,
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

  const mapWidth = 140;
  const mapHeight = 180;
  const pad = 12;
  const innerW = mapWidth - pad * 2;
  const innerH = mapHeight - pad * 2;

  const isArcade = currentDistrict === "arcade";

  // Coordinates projection
  // City Bounds: X: [-20, 20] (span 40), Z: [-75, 25] (span 100)
  // Arcade Bounds: X: [-45, 45] (span 90), Z: [-45, 45] (span 90)
  const toMapX = (worldX: number) => {
    if (isArcade) {
      const norm = (worldX - -45) / 90;
      return pad + norm * innerW;
    } else {
      const norm = (worldX - -20) / 40;
      return pad + norm * innerW;
    }
  };

  const toMapY = (worldZ: number) => {
    if (isArcade) {
      // North (-Z) at top, South (+Z) at bottom
      const norm = (worldZ - -45) / 90;
      return pad + norm * innerH;
    } else {
      // City: Z from -75 (North/Plaza) to +25 (South)
      const norm = (worldZ - -75) / 100;
      return pad + norm * innerH;
    }
  };

  // Player Map Position clamped to inner bounds
  const playerMapX = Math.max(pad, Math.min(mapWidth - pad, toMapX(playerCoord.x)));
  const playerMapY = Math.max(pad, Math.min(mapHeight - pad, toMapY(playerCoord.z)));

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
              <span className={`w-1.5 h-1.5 rounded-full ${isArcade ? "bg-fuchsia-400" : "bg-cyan-400"} animate-ping`} />
              <span>{isArcade ? "ARCADE" : "CITY"} MAP</span>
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
          <div
            className="relative w-full aspect-[140/180] rounded-xl overflow-hidden border border-[var(--world-ui-border,#263349)] bg-[#070c16]"
          >
            <svg viewBox={`0 0 ${mapWidth} ${mapHeight}`} className="w-full h-full">
              {isArcade ? (
                /* ================= ARCADE DISTRICT MAP ================= */
                <>
                  {/* Outer Plaza Ring */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(0)}
                    r={(40 / 90) * innerW}
                    fill="#090d16"
                    stroke="#00f0ff"
                    strokeWidth="1.2"
                  />
                  {/* Concentric Decorative Rings */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(0)}
                    r={(24 / 90) * innerW}
                    fill="none"
                    stroke="#f000ff"
                    strokeWidth="0.8"
                    strokeDasharray="2,2"
                  />
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(0)}
                    r={(12 / 90) * innerW}
                    fill="none"
                    stroke="#00f0ff"
                    strokeWidth="0.8"
                  />

                  {/* Central Holo-Tower */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(0)}
                    r={4}
                    fill="#00f0ff"
                  />
                  <text
                    x={toMapX(0)}
                    y={toMapY(0) - 7}
                    fill="#38bdf8"
                    fontSize="5"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    HOLO-TOWER
                  </text>

                  {/* Arcade Cabinets (West) */}
                  <rect
                    x={toMapX(-14)}
                    y={toMapY(-6)}
                    width={toMapX(-10) - toMapX(-14)}
                    height={toMapY(6) - toMapY(-6)}
                    fill="#0284c7"
                    stroke="#38bdf8"
                    strokeWidth="0.8"
                    rx="1"
                  />
                  <text
                    x={toMapX(-12)}
                    y={toMapY(-8)}
                    fill="#38bdf8"
                    fontSize="4.5"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    GAMES
                  </text>

                  {/* Project Pods (East) */}
                  <rect
                    x={toMapX(10)}
                    y={toMapY(-6)}
                    width={toMapX(14) - toMapX(10)}
                    height={toMapY(6) - toMapY(-6)}
                    fill="#a21caf"
                    stroke="#f472b6"
                    strokeWidth="0.8"
                    rx="1"
                  />
                  <text
                    x={toMapX(12)}
                    y={toMapY(-8)}
                    fill="#f472b6"
                    fontSize="4.5"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    PODS
                  </text>

                  {/* Return Portal (South at z = 32) */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(32)}
                    r={4.5}
                    fill={isPortalOnline ? "#10b981" : "#334155"}
                    stroke={isPortalOnline ? "#34d399" : "#475569"}
                    strokeWidth="1"
                  />
                  <text
                    x={toMapX(0)}
                    y={toMapY(32) + 8}
                    fill={isPortalOnline ? "#34d399" : "#94a3b8"}
                    fontSize="5"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    CITY RETURN
                  </text>
                  {isPortalOnline && (
                    <g transform={`translate(${toMapX(0) - 8}, ${toMapY(32) + 10.5})`}>
                      <rect width="16" height="4.5" rx="1.5" fill="#10b981" />
                      <text x="8" y="3.3" fill="#0b1220" fontSize="3" fontWeight="900" textAnchor="middle">ONLINE</text>
                    </g>
                  )}
                </>
              ) : (
                /* ================= CITY DISTRICT MAP ================= */
                <>
                  {/* Central Avenue Road */}
                  <rect
                    x={toMapX(-7.5)}
                    y={toMapY(-46)}
                    width={toMapX(7.5) - toMapX(-7.5)}
                    height={toMapY(23) - toMapY(-46)}
                    fill="#1e293b"
                    stroke="#334155"
                    strokeWidth="0.8"
                  />
                  {/* Avenue Center Line */}
                  <line
                    x1={toMapX(0)}
                    y1={toMapY(-46)}
                    x2={toMapX(0)}
                    y2={toMapY(23)}
                    stroke="#f59e0b"
                    strokeWidth="0.7"
                    strokeDasharray="2,2"
                  />

                  {/* West & East Sidewalks & Buildings */}
                  <rect
                    x={toMapX(-14)}
                    y={toMapY(-24)}
                    width={toMapX(-7.5) - toMapX(-14)}
                    height={toMapY(20) - toMapY(-24)}
                    fill="#0f172a"
                    stroke="#475569"
                    strokeWidth="0.6"
                  />
                  <rect
                    x={toMapX(7.5)}
                    y={toMapY(-24)}
                    width={toMapX(14) - toMapX(7.5)}
                    height={toMapY(20) - toMapY(-24)}
                    fill="#0f172a"
                    stroke="#475569"
                    strokeWidth="0.6"
                  />

                  {/* Career Billboard */}
                  <rect
                    x={toMapX(-6.5)}
                    y={toMapY(-9.2)}
                    width={toMapX(6.5) - toMapX(-6.5)}
                    height={2.5}
                    fill="#eab308"
                  />
                  <text
                    x={toMapX(0)}
                    y={toMapY(-9.2) - 3}
                    fill="#fbbf24"
                    fontSize="4.5"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    BILLBOARD
                  </text>

                  {/* Spawn Point */}
                  <circle cx={toMapX(0)} cy={toMapY(0)} r={2} fill="#94a3b8" />
                  <text
                    x={toMapX(0)}
                    y={toMapY(0) + 6}
                    fill="#94a3b8"
                    fontSize="4"
                    textAnchor="middle"
                  >
                    SPAWN
                  </text>

                  {/* Portal Plaza Circle at z = -56 */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(-56)}
                    r={(13.5 / 100) * innerH}
                    fill="#090d16"
                    stroke="#00f0ff"
                    strokeWidth="1"
                  />
                  <text
                    x={toMapX(0)}
                    y={toMapY(-56) - 1}
                    fill="#38bdf8"
                    fontSize="4.5"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    PORTAL PLAZA
                  </text>

                  {/* Arcade Portal (North at z = -67) */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(-67)}
                    r={3}
                    fill={isPortalOnline ? "#00f0ff" : "#1e293b"}
                    stroke={isPortalOnline ? "#f000ff" : "#475569"}
                    strokeWidth="0.8"
                  />
                  <text
                    x={toMapX(0)}
                    y={toMapY(-67) - 4}
                    fill={isPortalOnline ? "#38bdf8" : "#94a3b8"}
                    fontSize="4.5"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    ARCADE ↑
                  </text>
                  {isPortalOnline && (
                    <g transform={`translate(${toMapX(0) - 8}, ${toMapY(-67) - 10.5})`}>
                      <rect width="16" height="4.5" rx="1.5" fill="#00f0ff" />
                      <text x="8" y="3.3" fill="#0b1220" fontSize="3" fontWeight="900" textAnchor="middle">ONLINE</text>
                    </g>
                  )}
                </>
              )}

              {/* Player Marker (dot + directional cone) */}
              <g transform={`translate(${playerMapX}, ${playerMapY})`}>
                <g transform={`rotate(${headingDeg})`}>
                  <polygon points="0,-7 3.5,2 -3.5,2" fill="#38bdf8" opacity="0.95" />
                </g>
                <circle cx={0} cy={0} r={3} fill="#ffffff" />
                <circle cx={0} cy={0} r={1.8} fill="#0284c7" />
              </g>
            </svg>
          </div>

          {/* Coordinates Footer */}
          <div className="flex items-center justify-between text-[8px] text-[var(--world-ui-muted,#aab6cb)] mt-1 px-1">
            <span>
              X:{Math.round(playerCoord.x)} Z:{Math.round(playerCoord.z)}
            </span>
            <span>
              {headingDeg > 337 || headingDeg < 23
                ? "N"
                : headingDeg < 68
                ? "NE"
                : headingDeg < 113
                ? "E"
                : headingDeg < 158
                ? "SE"
                : headingDeg < 203
                ? "S"
                : headingDeg < 248
                ? "SW"
                : headingDeg < 293
                ? "W"
                : "NW"}
            </span>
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
          <span className={`w-2 h-2 rounded-full ${isArcade ? "bg-fuchsia-400" : "bg-cyan-400"}`} />
          <span className="text-[10px] font-bold">MAP [M]</span>
        </button>
      )}
    </div>
  );
}
