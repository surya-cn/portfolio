"use client";

import { useEffect, useState, useRef } from "react";
import * as THREE from "three";

interface WorldCompassProps {
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  camYawRef?: React.MutableRefObject<number>;
  dayFactor?: number;
  isHidden?: boolean;
  currentDistrict?: string;
  isPortalOnline?: boolean;
}

export default function WorldCompass({
  playerPosRef,
  camYawRef,
  isHidden = false,
  currentDistrict = "city",
  isPortalOnline = false,
}: WorldCompassProps) {
  const [yawDeg, setYawDeg] = useState(0);
  const [distPrimary, setDistPrimary] = useState(0);
  const [distSecondary, setDistSecondary] = useState(0);

  const isArcade = currentDistrict === "arcade";
  const lastUpdate = useRef(0);

  useEffect(() => {
    let animId: number;
    const update = () => {
      const now = performance.now();
      if (now - lastUpdate.current > 60) {
        lastUpdate.current = now;

        // Camera yaw in degrees normalized 0..360
        if (camYawRef) {
          const yawRad = camYawRef.current;
          let deg = ((-yawRad * 180) / Math.PI) % 360;
          if (deg < 0) deg += 360;
          setYawDeg(deg);
        }

        if (playerPosRef?.current) {
          const p = playerPosRef.current;
          if (isArcade) {
            // Distance to Holo-Tower at (0, 0)
            setDistPrimary(Math.round(Math.hypot(p.x, p.z)));
            // Distance to Return Portal at (0, 32)
            setDistSecondary(Math.round(Math.hypot(p.x, p.z - 32)));
          } else {
            // Distance to Spawn at (0, 0)
            setDistPrimary(Math.round(Math.hypot(p.x, p.z)));
            // Distance to Arcade Portal at (0, -67)
            setDistSecondary(Math.round(Math.hypot(p.x, p.z - -67)));
          }
        }
      }
      animId = requestAnimationFrame(update);
    };
    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [camYawRef, playerPosRef, isArcade]);

  if (isHidden) return null;

  // Cardinal directions tape
  const cardinals = [
    { label: "N", deg: 0 },
    { label: "NE", deg: 45 },
    { label: "E", deg: 90 },
    { label: "SE", deg: 135 },
    { label: "S", deg: 180 },
    { label: "SW", deg: 225 },
    { label: "W", deg: 270 },
    { label: "NW", deg: 315 },
  ];

  return (
    <div
      style={{
        backgroundColor: "var(--world-ui-bg, rgba(11, 18, 32, 0.96))",
        borderColor: "var(--world-ui-border, #263349)",
        color: "var(--world-ui-text, #f1f5f9)",
        textShadow: "var(--world-ui-text-shadow)",
      }}
      className="absolute top-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none flex flex-col items-center px-4 py-1.5 rounded-2xl border-2 backdrop-blur-md shadow-pixel select-none font-mono text-xs max-w-[90vw] sm:max-w-md w-72"
    >
      {/* Top row: Active district tag & Live distance */}
      <div className="w-full flex items-center justify-between text-[11px] font-bold tracking-wider mb-1">
        <span className="flex items-center gap-1.5 text-[var(--world-ui-accent,#22d3ee)]">
          <span className="w-1.5 h-1.5 rounded-full bg-[var(--world-ui-accent,#22d3ee)] animate-pulse" />
          <span>{isArcade ? "ARCADE DISTRICT" : "CENTRAL BLOCK"}</span>
        </span>
        <span className="text-[10px] text-[var(--world-ui-muted,#aab6cb)] opacity-80">
          {isArcade ? `${distPrimary}m to Tower` : `${distPrimary}m to Spawn`}
        </span>
        {isPortalOnline ? (
          <span className="text-[11px] font-black text-[var(--world-ui-accent,#22d3ee)] flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--world-ui-accent,#22d3ee)] animate-ping" />
            <span>ONLINE {distSecondary}m</span>
          </span>
        ) : (
          <span className="text-[11px] text-[var(--world-ui-warning,#fbbf24)]">
            {isArcade ? `RETURN ${distSecondary}m` : `PORTAL ${distSecondary}m`}
          </span>
        )}
      </div>

      {/* Compass strip tick viewport */}
      <div className="relative w-full h-5 overflow-hidden flex items-center justify-center border-t border-b border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)] rounded">
        {/* Center reticle hairline */}
        <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-[var(--world-ui-warning,#fbbf24)] z-10 shadow-[0_0_6px_rgba(251,191,36,0.8)]" />

        {/* Sliding tape */}
        <div
          className="absolute flex items-center h-full transition-transform ease-out duration-75"
          style={{
            transform: `translateX(calc(-${(yawDeg / 360) * 540}px))`,
            width: "1080px",
          }}
        >
          {/* Repeat tape twice to allow smooth wrap-around */}
          {[0, 1].map((copyIndex) => (
            <div key={copyIndex} className="relative flex items-center w-[540px] h-full shrink-0">
              {cardinals.map((c) => {
                const xPos = (c.deg / 360) * 540;
                const isMajor = c.label.length === 1;
                return (
                  <div
                    key={`${copyIndex}-${c.deg}`}
                    className="absolute flex flex-col items-center -translate-x-1/2"
                    style={{ left: `${xPos}px` }}
                  >
                    <span
                      className={`text-[9px] font-bold leading-none ${
                        isMajor ? "text-[var(--world-ui-warning,#fbbf24)] font-black" : "text-[var(--world-ui-muted,#aab6cb)]"
                      }`}
                    >
                      {c.label}
                    </span>
                    <div
                      className={`w-px mt-0.5 bg-[var(--world-ui-muted,#aab6cb)] ${isMajor ? "h-2" : "h-1 opacity-60"}`}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Compass heading degrees readout */}
      <div className="w-full flex items-center justify-center mt-0.5 text-[9px] text-[var(--world-ui-muted,#aab6cb)] font-mono">
        <span>{Math.round(yawDeg)}°</span>
      </div>
    </div>
  );
}
