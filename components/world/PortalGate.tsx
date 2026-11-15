"use client";

import SingleDistrictPortal from "./SingleDistrictPortal";
import * as THREE from "three";
import { PortalState } from "./portalState";

export interface PortalGateProps {
  position: [number, number, number];
  rotationY?: number;
  districtId: string;
  name?: string;
  subtitle?: string;
  isActive?: boolean;
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onPortalEnter?: (districtId: string) => void;
  onPreload?: (districtId: string) => void;
  themeColor?: string;
  includeAlcove?: boolean;
  state?: PortalState;
  uBoot?: number;
  targetDistrictId?: string | null;
  isArrivalLocked?: boolean;
}

export default function PortalGate({
  position,
  rotationY = 0,
  districtId,
  dayFactor = 1.0,
  playerPosRef,
  onPortalEnter,
  onPreload,
  state: portalState = "OFFLINE",
  uBoot = 0,
  targetDistrictId = null,
  isArrivalLocked = false,
}: PortalGateProps) {
  return (
    <SingleDistrictPortal
      districtId={districtId}
      position={position}
      rotationY={rotationY}
      portalState={portalState}
      targetDistrictId={targetDistrictId}
      uBoot={uBoot}
      dayFactor={dayFactor}
      playerPosRef={playerPosRef}
      onPortalEnter={onPortalEnter}
      onPreload={onPreload}
      isArrivalLocked={isArrivalLocked}
    />
  );
}
