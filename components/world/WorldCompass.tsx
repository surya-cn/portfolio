"use client";

import { useEffect, useState, useRef } from "react";
import * as THREE from "three";
import { getDistanceToZone } from "./worldConfig";

interface WorldCompassProps {
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  camYawRef?: React.MutableRefObject<number>;
  dayFactor?: number;
  isHidden?: boolean;
}

export default function WorldCompass({
  playerPosRef,
  camYawRef,
  dayFactor = 1.0,
  isHidden = false,
}: WorldCompassProps) {
  const [yawDeg, setYawDeg] = useState(0);
  const [distCity, setDistCity] = useState(0);
  const [distArcade, setDistArcade] = useState(185);

  const isNight = dayFactor < 0.5;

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
          setDistCity(Math.round(getDistanceToZone(p, "city")));
          setDistArcade(Math.round(getDistanceToZone(p, "arcade")));
        }
      }
      animId = requestAnimationFrame(update);
    };
    animId = requestAnimationFrame(update);
    return () => cancelAnimationFrame(animId);
  }, [camYawRef, playerPosRef]);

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

  // Which zone is closer / active
  const isArcadeCloser = distArcade < distCity;

  return (
    <div
      style={{
        backgroundColor: "var(--world-ui-bg)",
        borderColor: "var(--world-ui-border)",
        color: "var(--world-ui-text)",
        textShadow: "var(--world-ui-text-shadow)",
      }}
      className="absolute top-4 left-1/2 -translate-x-1/2 z-20 pointer-events-none flex flex-col items-center px-4 py-1.5 rounded-2xl border backdrop-blur-md shadow-pixel transition-opacity duration-300 select-none font-mono text-xs max-w-[90vw] sm:max-w-md w-72"
    >
      {/* Top row: Active district tag & Live distance */}
      <div className="w-full flex items-center justify-between text-[11px] font-bold tracking-wider mb-1">
        <span className="flex items-center gap-1.5 text-emerald-400">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span>{isArcadeCloser ? "ARCADE" : "CITY"}</span>
        </span>
        <span className="text-[10px] text-muted-foreground opacity-80">
          {isArcadeCloser ? `${distArcade}m to Plaza` : `${distCity}m to Spawn`}
        </span>
        <span className="text-[11px] text-cyan-400">
          {isArcadeCloser ? `CITY ${distCity}m` : `ARCADE ${distArcade}m`}
        </span>
      </div>

      {/* Compass strip tick viewport */}
      <div className={`relative w-full h-5 overflow-hidden flex items-center justify-center border-t border-b ${isNight ? "border-white/10" : "border-black/10"}`}>
        {/* Center reticle hairline */}
        <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-0.5 bg-amber-400 z-10 shadow-[0_0_6px_rgba(251,191,36,0.8)]" />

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
                        isMajor ? "text-amber-300 font-black" : "text-slate-400"
                      }`}
                    >
                      {c.label}
                    </span>
                    <div
                      className={`w-px mt-0.5 bg-slate-400 ${isMajor ? "h-2" : "h-1 opacity-60"}`}
                    />
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Compass heading degrees readout */}
      <div className="w-full flex items-center justify-center mt-0.5 text-[9px] text-muted-foreground font-mono">
        <span>{Math.round(yawDeg)}°</span>
      </div>
    </div>
  );
}
