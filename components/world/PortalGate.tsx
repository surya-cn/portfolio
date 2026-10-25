"use client";

import Portal from "./Portal";
import * as THREE from "three";
import { PortalState } from "./portalState";

export interface PortalGateProps {
  position: [number, number, number];
  rotationY?: number;
  districtId: string;
  name: string;
  subtitle?: string;
  isActive: boolean;
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onPortalEnter?: (districtId: string) => void;
  onPreload?: (districtId: string) => void;
  themeColor?: string;
  includeAlcove?: boolean;
  state?: PortalState;
  uBoot?: number;
}

export default function PortalGate({
  position,
  rotationY = 0,
  districtId,
  name,
  subtitle,
  isActive,
  dayFactor = 1.0,
  playerPosRef,
  onPortalEnter,
  onPreload,
  themeColor = "#00f0ff",
  includeAlcove = true,
  state: portalState = "OFF",
  uBoot = 0,
}: PortalGateProps) {
  return (
    <Portal
      id={districtId}
      name={name}
      subtitle={subtitle}
      isActive={isActive}
      position={position}
      rotationY={rotationY}
      dayFactor={dayFactor}
      playerPosRef={playerPosRef}
      onPortalEnter={onPortalEnter}
      onPreload={onPreload}
      themeColor={themeColor}
      includeAlcove={includeAlcove}
      state={portalState}
      uBoot={uBoot}
    />
  );
}
