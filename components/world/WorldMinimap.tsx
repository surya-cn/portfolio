"use client";

import { useEffect, useState, useRef } from "react";
import * as THREE from "three";
import { DISTRICT_REGISTRY } from "@/lib/world/districts";
import {
  useCurrentDistrict,
  getDistrictMapTitle,
  isTechFoundryDistrict,
  isCommsTowerDistrict,
  isGreenValleyDistrict,
  isArcadeDistrict,
} from "@/lib/world/districtStore";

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
  currentDistrict: propDistrict,
  isPortalOnline = false,
}: WorldMinimapProps) {
  const storeDistrict = useCurrentDistrict();
  const currentDistrict = propDistrict || storeDistrict;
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

  const isArcade = isArcadeDistrict(currentDistrict);
  const isContact = isCommsTowerDistrict(currentDistrict);
  const isValley = isGreenValleyDistrict(currentDistrict);
  const isSkills = isTechFoundryDistrict(currentDistrict);

  // Coordinates projection
  // City Bounds: X: [-20, 20] (span 40), Z: [-75, 25] (span 100)
  // Arcade Bounds: X: [-45, 45] (span 90), Z: [-45, 45] (span 90)
  // Contact Bounds: X: [-30, 30] (span 60), Z: [-25, 30] (span 55)
  // Valley Bounds: X: [-55, 55] (span 110), Z: [-55, 55] (span 110)
  // Skills/Foundry Bounds: X: [-30, 30] (span 60), Z: [-25, 35] (span 60)
  const toMapX = (worldX: number) => {
    if (isValley) {
      const norm = (worldX - -55) / 110;
      return pad + norm * innerW;
    } else if (isArcade) {
      const norm = (worldX - -45) / 90;
      return pad + norm * innerW;
    } else if (isContact) {
      const norm = (worldX - -30) / 60;
      return pad + norm * innerW;
    } else if (isSkills) {
      const norm = (worldX - -30) / 60;
      return pad + norm * innerW;
    } else {
      const norm = (worldX - -20) / 40;
      return pad + norm * innerW;
    }
  };

  const toMapY = (worldZ: number) => {
    if (isValley) {
      const norm = (worldZ - -55) / 110;
      return pad + norm * innerH;
    } else if (isArcade) {
      // North (-Z) at top, South (+Z) at bottom
      const norm = (worldZ - -45) / 90;
      return pad + norm * innerH;
    } else if (isContact) {
      const norm = (worldZ - -25) / 55;
      return pad + norm * innerH;
    } else if (isSkills) {
      const norm = (worldZ - -25) / 60;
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

  const radarColorClass = isArcade
    ? "bg-fuchsia-400"
    : isContact
    ? "bg-pink-400"
    : isValley
    ? "bg-emerald-400"
    : isSkills
    ? "bg-purple-400"
    : "bg-cyan-400";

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
          className="relative flex flex-col p-2.5 rounded-2xl border backdrop-blur-md shadow-pixel transition-all duration-300 w-44 sm:w-48"
        >
          {/* Header with Title & Close/Toggle */}
          <div className="flex items-center justify-between text-[14px] font-bold tracking-wider mb-1.5 px-1">
            <span className="flex items-center gap-1.5">
              <span className={`w-2 h-2 rounded-full ${radarColorClass} animate-ping`} />
              <span>{getDistrictMapTitle(currentDistrict)}</span>
            </span>
            <button
              onClick={() => setIsOpen(false)}
              className="text-[14px] px-2 py-0.5 rounded font-bold hover:bg-white/20 transition-colors opacity-90 cursor-pointer"
              title="Toggle Minimap (M)"
            >
              [M]
            </button>
          </div>

          {/* SVG Radar Map */}
          <div
            className="relative w-full aspect-[140/180] rounded-xl overflow-hidden border border-[var(--world-ui-border,#263349)] bg-[#1c283c]"
          >
            <svg viewBox={`0 0 ${mapWidth} ${mapHeight}`} className="w-full h-full">
              {isSkills ? (
                /* ================= TECH FOUNDRY (SKILLS) MAP ================= */
                <>
                  {/* Outer Foundry Enclosure Wall */}
                  <rect
                    x={toMapX(-28)}
                    y={toMapY(-28)}
                    width={toMapX(28) - toMapX(-28)}
                    height={toMapY(28) - toMapY(-28)}
                    fill="#1c283c"
                    stroke="#a855f7"
                    strokeWidth="1.2"
                    rx="2"
                  />
                  {/* Concentric Dais Rings */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(0)}
                    r={(16.5 / 60) * innerW}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="0.8"
                    strokeDasharray="2,2"
                  />
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(0)}
                    r={(11.0 / 60) * innerW}
                    fill="none"
                    stroke="#a855f7"
                    strokeWidth="1"
                  />
                  {/* Workshop Yard Floor Boundaries */}
                  <rect
                    x={toMapX(-26)}
                    y={toMapY(-26)}
                    width={toMapX(26) - toMapX(-26)}
                    height={toMapY(26) - toMapY(-26)}
                    fill="none"
                    stroke="#334155"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                    rx="3"
                  />

                  {/* Central Master Forge Hearth & Anvil */}
                  <rect
                    x={toMapX(-3)}
                    y={toMapY(-3)}
                    width={toMapX(3) - toMapX(-3)}
                    height={toMapY(3) - toMapY(-3)}
                    fill="#1e293b"
                    stroke="#ea580c"
                    strokeWidth="1.2"
                    rx="2"
                  />
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(0)}
                    r={3}
                    fill="#f97316"
                  />
                  <text
                    x={toMapX(0)}
                    y={toMapY(0) - 5}
                    fill="#fb923c"
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    MASTER FORGE
                  </text>

                  {/* Workbenches Arc surrounding the Master Forge */}
                  <path
                    d={`M ${toMapX(-12)} ${toMapY(0)} A ${toMapX(12) - toMapX(0)} ${toMapY(12) - toMapY(0)} 0 0 1 ${toMapX(12)} ${toMapY(0)}`}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="1.0"
                    strokeDasharray="2 2"
                  />
                  {[-10.5, -6, 0, 6, 10.5].map((bx, i) => {
                    const bz = -Math.sqrt(Math.max(0, 144 - bx * bx));
                    return (
                      <circle
                        key={`bench-marker-${i}`}
                        cx={toMapX(bx)}
                        cy={toMapY(bz)}
                        r={2.2}
                        fill="#38bdf8"
                        stroke="#0284c7"
                        strokeWidth="0.8"
                      />
                    );
                  })}
                  <text
                    x={toMapX(0)}
                    y={toMapY(-14)}
                    fill="#38bdf8"
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    WORKBENCHES
                  </text>

                  {/* Arrival Pad & Kiosk at (0, 19.0) and (3.5, 19.0) */}
                  <circle
                    cx={toMapX(DISTRICT_REGISTRY.skills.arrivalPoint[0])}
                    cy={toMapY(DISTRICT_REGISTRY.skills.arrivalPoint[2])}
                    r={2.5}
                    fill="#a855f7"
                  />
                  <circle
                    cx={toMapX(DISTRICT_REGISTRY.skills.kioskPos[0])}
                    cy={toMapY(DISTRICT_REGISTRY.skills.kioskPos[2])}
                    r={1.8}
                    fill="#38bdf8"
                  />
                  <text
                    x={toMapX(DISTRICT_REGISTRY.skills.arrivalPoint[0])}
                    y={toMapY(DISTRICT_REGISTRY.skills.arrivalPoint[2]) - 4}
                    fill="#d8b4fe"
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    textAnchor="middle"
                  >
                    ARRIVAL
                  </text>

                  {/* Transit Portal at (0, 24.5) */}
                  <rect
                    x={toMapX(DISTRICT_REGISTRY.skills.portalPos[0] - 3.5)}
                    y={toMapY(DISTRICT_REGISTRY.skills.portalPos[2] - 0.5)}
                    width={toMapX(DISTRICT_REGISTRY.skills.portalPos[0] + 3.5) - toMapX(DISTRICT_REGISTRY.skills.portalPos[0] - 3.5)}
                    height={toMapY(DISTRICT_REGISTRY.skills.portalPos[2] + 1.5) - toMapY(DISTRICT_REGISTRY.skills.portalPos[2] - 0.5)}
                    fill={isPortalOnline ? "#10b981" : "#0f172a"}
                    stroke={isPortalOnline ? "#34d399" : "#a855f7"}
                    strokeWidth="1.2"
                    rx="1"
                  />
                  <text
                    x={toMapX(DISTRICT_REGISTRY.skills.portalPos[0])}
                    y={toMapY(DISTRICT_REGISTRY.skills.portalPos[2]) + 8}
                    fill={isPortalOnline ? "#34d399" : "#94a3b8"}
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    TRANSIT PORTAL
                  </text>
                  {isPortalOnline && (
                    <g transform={`translate(${toMapX(DISTRICT_REGISTRY.skills.portalPos[0]) - 8}, ${toMapY(DISTRICT_REGISTRY.skills.portalPos[2]) + 10.5})`}>
                      <rect width="16" height="4.5" rx="1.5" fill="#10b981" />
                      <text x="8" y="3.3" fill="#0b1220" fontSize="14px" className="text-[14px] font-mono" fontWeight="900" textAnchor="middle">ONLINE</text>
                    </g>
                  )}
                </>
              ) : isArcade ? (
                /* ================= ARCADE DISTRICT MAP ================= */
                <>
                  {/* Outer Plaza Ring */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(0)}
                    r={(40 / 90) * innerW}
                    fill="#1c283c"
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
                    fontSize="14px"
                    className="text-[14px] font-mono"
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
                    fontSize="14px"
                    className="text-[14px] font-mono"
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
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    PODS
                  </text>

                  {/* Transit Portal */}
                  <circle
                    cx={toMapX(DISTRICT_REGISTRY.arcade.portalPos[0])}
                    cy={toMapY(DISTRICT_REGISTRY.arcade.portalPos[2])}
                    r={4.5}
                    fill={isPortalOnline ? "#10b981" : "#334155"}
                    stroke={isPortalOnline ? "#34d399" : "#475569"}
                    strokeWidth="1"
                  />
                  <text
                    x={toMapX(DISTRICT_REGISTRY.arcade.portalPos[0])}
                    y={toMapY(DISTRICT_REGISTRY.arcade.portalPos[2]) + 8}
                    fill={isPortalOnline ? "#34d399" : "#94a3b8"}
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    TRANSIT PORTAL
                  </text>
                  {isPortalOnline && (
                    <g transform={`translate(${toMapX(DISTRICT_REGISTRY.arcade.portalPos[0]) - 8}, ${toMapY(DISTRICT_REGISTRY.arcade.portalPos[2]) + 10.5})`}>
                      <rect width="16" height="4.5" rx="1.5" fill="#10b981" />
                      <text x="8" y="3.3" fill="#0b1220" fontSize="14px" className="text-[14px] font-mono" fontWeight="900" textAnchor="middle">ONLINE</text>
                    </g>
                  )}
                </>
              ) : isValley ? (
                /* ================= GREEN VALLEY DISTRICT MAP ================= */
                <>
                  {/* Outer Boundary Ring */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(0)}
                    r={(48 / 110) * innerW}
                    fill="#163223"
                    stroke="#22c55e"
                    strokeWidth="1.2"
                  />

                  {/* Winding Trail Path */}
                  <path
                    d={`M ${toMapX(0)} ${toMapY(35)} L ${toMapX(3)} ${toMapY(24)} Q ${toMapX(5)} ${toMapY(12)}, ${toMapX(-5)} ${toMapY(4)} T ${toMapX(-16)} ${toMapY(-2)} Q ${toMapX(-24)} ${toMapY(-8)}, ${toMapX(-16)} ${toMapY(-22)}`}
                    stroke="#eab308"
                    strokeWidth="1.2"
                    strokeDasharray="2,2"
                    fill="none"
                    opacity="0.8"
                  />
                  <path
                    d={`M ${toMapX(-5)} ${toMapY(4)} Q ${toMapX(8)} ${toMapY(-6)}, ${toMapX(16)} ${toMapY(-14)} T ${toMapX(24)} ${toMapY(-20)}`}
                    stroke="#eab308"
                    strokeWidth="1.2"
                    strokeDasharray="2,2"
                    fill="none"
                    opacity="0.8"
                  />

                  {/* Zen Pond at (-18, -12) */}
                  <circle
                    cx={toMapX(-18)}
                    cy={toMapY(-12)}
                    r={(15 / 110) * innerW}
                    fill="#0284c7"
                    fillOpacity="0.4"
                    stroke="#38bdf8"
                    strokeWidth="1"
                  />
                  <text
                    x={toMapX(-18)}
                    y={toMapY(-12) + 1.5}
                    fill="#38bdf8"
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    ZEN POND
                  </text>

                  {/* Gentle Hilltop at (24, -20) */}
                  <circle
                    cx={toMapX(24)}
                    cy={toMapY(-20)}
                    r={(14 / 110) * innerW}
                    fill="#15803d"
                    fillOpacity="0.35"
                    stroke="#4ade80"
                    strokeWidth="0.8"
                    strokeDasharray="2,2"
                  />
                  <text
                    x={toMapX(24)}
                    y={toMapY(-20) + 1.5}
                    fill="#4ade80"
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    HILLTOP
                  </text>

                  {/* Open Meadow Label */}
                  <text
                    x={toMapX(4)}
                    y={toMapY(12)}
                    fill="#86efac"
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                    opacity="0.75"
                  >
                    MEADOW
                  </text>

                  {/* Arrival Pad & Kiosk */}
                  <circle
                    cx={toMapX(DISTRICT_REGISTRY["green-valley"].arrivalPoint[0])}
                    cy={toMapY(DISTRICT_REGISTRY["green-valley"].arrivalPoint[2])}
                    r={2.5}
                    fill="#22c55e"
                  />
                  <circle
                    cx={toMapX(DISTRICT_REGISTRY["green-valley"].kioskPos[0])}
                    cy={toMapY(DISTRICT_REGISTRY["green-valley"].kioskPos[2])}
                    r={1.8}
                    fill="#38bdf8"
                  />
                  <text
                    x={toMapX(DISTRICT_REGISTRY["green-valley"].arrivalPoint[0])}
                    y={toMapY(DISTRICT_REGISTRY["green-valley"].arrivalPoint[2]) - 4}
                    fill="#86efac"
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    textAnchor="middle"
                  >
                    ARRIVAL
                  </text>

                  {/* Single District Portal */}
                  <rect
                    x={toMapX(DISTRICT_REGISTRY["green-valley"].portalPos[0] - 3.5)}
                    y={toMapY(DISTRICT_REGISTRY["green-valley"].portalPos[2] - 0.5)}
                    width={toMapX(DISTRICT_REGISTRY["green-valley"].portalPos[0] + 3.5) - toMapX(DISTRICT_REGISTRY["green-valley"].portalPos[0] - 3.5)}
                    height={toMapY(DISTRICT_REGISTRY["green-valley"].portalPos[2] + 1.5) - toMapY(DISTRICT_REGISTRY["green-valley"].portalPos[2] - 0.5)}
                    fill={isPortalOnline ? "#10b981" : "#0f172a"}
                    stroke={isPortalOnline ? "#34d399" : "#22c55e"}
                    strokeWidth="1.2"
                    rx="1"
                  />
                  <text
                    x={toMapX(DISTRICT_REGISTRY["green-valley"].portalPos[0])}
                    y={toMapY(DISTRICT_REGISTRY["green-valley"].portalPos[2]) + 7}
                    fill={isPortalOnline ? "#34d399" : "#94a3b8"}
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    TRANSIT PORTAL
                  </text>
                  {isPortalOnline && (
                    <g transform={`translate(${toMapX(DISTRICT_REGISTRY["green-valley"].portalPos[0]) - 8}, ${toMapY(DISTRICT_REGISTRY["green-valley"].portalPos[2]) + 9.5})`}>
                      <rect width="16" height="4.5" rx="1.5" fill="#10b981" />
                      <text x="8" y="3.3" fill="#0b1220" fontSize="14px" className="text-[14px] font-mono" fontWeight="900" textAnchor="middle">ONLINE</text>
                    </g>
                  )}
                </>
              ) : isContact ? (
                /* ================= COMMS TOWER DISTRICT MAP ================= */
                <>
                  {/* Rooftop Plaza 54m Deck */}
                  <rect
                    x={toMapX(-27)}
                    y={toMapY(-27)}
                    width={toMapX(27) - toMapX(-27)}
                    height={toMapY(27) - toMapY(-27)}
                    fill="#1c283c"
                    stroke="#ec4899"
                    strokeWidth="1.2"
                    rx="2"
                  />
                  {/* Concentric Conduit Rings on Deck */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(6)}
                    r={(12 / 60) * innerW}
                    fill="none"
                    stroke="#38bdf8"
                    strokeWidth="0.8"
                    strokeDasharray="2,2"
                  />
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(6)}
                    r={(6 / 60) * innerW}
                    fill="none"
                    stroke="#ec4899"
                    strokeWidth="0.8"
                  />

                  {/* Transmission Spire at (0, -10) */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(-10)}
                    r={6}
                    fill="#ec4899"
                    opacity={0.3}
                  />
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(-10)}
                    r={3}
                    fill="#ec4899"
                  />
                  <text
                    x={toMapX(0)}
                    y={toMapY(-10) - 8}
                    fill="#f472b6"
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    SPIRE
                  </text>

                  {/* Street Postbox at (0, -4.0) */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(-4.0)}
                    r={2.5}
                    fill="#ef4444"
                  />
                  <text
                    x={toMapX(0)}
                    y={toMapY(-4.0) + 7}
                    fill="#fca5a5"
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    POSTBOX
                  </text>

                  {/* Telemetry Racks */}
                  <rect
                    x={toMapX(-10)}
                    y={toMapY(-3)}
                    width={toMapX(-7) - toMapX(-10)}
                    height={toMapY(0) - toMapY(-3)}
                    fill="#1e293b"
                    stroke="#38bdf8"
                    strokeWidth="0.6"
                  />
                  <rect
                    x={toMapX(7)}
                    y={toMapY(-3)}
                    width={toMapX(10) - toMapX(7)}
                    height={toMapY(0) - toMapY(-3)}
                    fill="#1e293b"
                    stroke="#38bdf8"
                    strokeWidth="0.6"
                  />

                  {/* Arrival Pad & Kiosk at (0, 18) and (3.5, 18) */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(18)}
                    r={2.5}
                    fill="#ec4899"
                  />
                  <circle
                    cx={toMapX(3.5)}
                    cy={toMapY(18)}
                    r={1.8}
                    fill="#38bdf8"
                  />
                  <text
                    x={toMapX(0)}
                    y={toMapY(18) - 4}
                    fill="#f472b6"
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    textAnchor="middle"
                  >
                    ARRIVAL
                  </text>

                  {/* Transit Portal */}
                  <rect
                    x={toMapX(DISTRICT_REGISTRY.contact.portalPos[0] - 3.5)}
                    y={toMapY(DISTRICT_REGISTRY.contact.portalPos[2] - 0.5)}
                    width={toMapX(DISTRICT_REGISTRY.contact.portalPos[0] + 3.5) - toMapX(DISTRICT_REGISTRY.contact.portalPos[0] - 3.5)}
                    height={toMapY(DISTRICT_REGISTRY.contact.portalPos[2] + 1.5) - toMapY(DISTRICT_REGISTRY.contact.portalPos[2] - 0.5)}
                    fill={isPortalOnline ? "#10b981" : "#0f172a"}
                    stroke={isPortalOnline ? "#34d399" : "#10b981"}
                    strokeWidth="1.2"
                    rx="1"
                  />
                  <text
                    x={toMapX(DISTRICT_REGISTRY.contact.portalPos[0])}
                    y={toMapY(DISTRICT_REGISTRY.contact.portalPos[2]) + 8}
                    fill={isPortalOnline ? "#34d399" : "#94a3b8"}
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    TRANSIT PORTAL
                  </text>
                  {isPortalOnline && (
                    <g transform={`translate(${toMapX(DISTRICT_REGISTRY.contact.portalPos[0]) - 8}, ${toMapY(DISTRICT_REGISTRY.contact.portalPos[2]) + 10.5})`}>
                      <rect width="16" height="4.5" rx="1.5" fill="#10b981" />
                      <text x="8" y="3.3" fill="#0b1220" fontSize="14px" className="text-[14px] font-mono" fontWeight="900" textAnchor="middle">ONLINE</text>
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
                    fill="#243347"
                    stroke="#475569"
                    strokeWidth="0.6"
                  />
                  <rect
                    x={toMapX(7.5)}
                    y={toMapY(-24)}
                    width={toMapX(14) - toMapX(7.5)}
                    height={toMapY(20) - toMapY(-24)}
                    fill="#243347"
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
                    fontSize="14px"
                    className="text-[14px] font-mono"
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
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    textAnchor="middle"
                  >
                    SPAWN
                  </text>

                  {/* Portal Plaza Circle at z = -56 */}
                  <circle
                    cx={toMapX(0)}
                    cy={toMapY(-56)}
                    r={(13.5 / 100) * innerH}
                    fill="#1c283c"
                    stroke="#00f0ff"
                    strokeWidth="1"
                  />
                  <text
                    x={toMapX(0)}
                    y={toMapY(-56) - 1}
                    fill="#38bdf8"
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    PORTAL PLAZA
                  </text>

                  {/* Single District Portal */}
                  <circle
                    cx={toMapX(DISTRICT_REGISTRY.city.portalPos[0])}
                    cy={toMapY(DISTRICT_REGISTRY.city.portalPos[2])}
                    r={3}
                    fill={isPortalOnline ? "#00f0ff" : "#1e293b"}
                    stroke={isPortalOnline ? "#f000ff" : "#475569"}
                    strokeWidth="0.8"
                  />
                  <text
                    x={toMapX(DISTRICT_REGISTRY.city.portalPos[0])}
                    y={toMapY(DISTRICT_REGISTRY.city.portalPos[2]) - 4}
                    fill={isPortalOnline ? "#38bdf8" : "#94a3b8"}
                    fontSize="14px"
                    className="text-[14px] font-mono"
                    fontWeight="bold"
                    textAnchor="middle"
                  >
                    TRANSIT PORTAL
                  </text>
                  {isPortalOnline && (
                    <g transform={`translate(${toMapX(DISTRICT_REGISTRY.city.portalPos[0]) - 8}, ${toMapY(DISTRICT_REGISTRY.city.portalPos[2]) - 10.5})`}>
                      <rect width="16" height="4.5" rx="1.5" fill="#00f0ff" />
                      <text x="8" y="3.3" fill="#0b1220" fontSize="14px" className="text-[14px] font-mono" fontWeight="900" textAnchor="middle">ONLINE</text>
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
          <div className="flex items-center justify-between text-[14px] font-bold text-[var(--world-ui-muted,#aab6cb)] mt-1.5 px-1">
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
          className="flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl border text-[14px] font-mono font-bold shadow-pixel backdrop-blur-md hover:scale-105 active:scale-95 transition-all cursor-pointer"
          title="Open Minimap (M)"
        >
          <span className={`w-2.5 h-2.5 rounded-full ${isArcade ? "bg-fuchsia-400" : "bg-cyan-400"}`} />
          <span className="text-[14px] font-bold">MAP [M]</span>
        </button>
      )}
    </div>
  );
}
