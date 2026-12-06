"use client";

import { useMemo, useRef, useEffect } from "react";
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import { InteractionTarget } from "./CharacterController";
import SingleDistrictPortal from "./SingleDistrictPortal";
import TravelKiosk from "./TravelKiosk";
import ArrivalLightBeam from "./ArrivalLightBeam";
import QaStationScreen from "./QaStationScreen";
import QaPipelineRibbon from "./QaPipelineRibbon";
import QaStationProps from "./QaStationProps";
import QaCampusInstancedProps from "./QaCampusInstancedProps";
import { PortalState } from "./portalState";
import { DISTRICT_REGISTRY } from "@/lib/world/districts";
import { useContent } from "@/lib/content";
import { interactionManager } from "@/lib/world/interactionManager";
import { districtStore } from "@/lib/world/districtStore";
import { computeQaCampusLayout, QaCampusLayout } from "@/lib/world/qaCampusConfig";
import { qaCampusStore, useQaCampus } from "@/lib/world/qaCampusStore";

export interface TechFoundryDistrictProps {
  dayFactor?: number;
  playerPosRef?: React.MutableRefObject<THREE.Vector3>;
  onPortalEnter?: (districtId: string) => void;
  onPreloadDistrict?: (districtId: string) => void;
  onInteractionTrigger: (target: InteractionTarget | null) => void;
  activeInteraction?: InteractionTarget | null;
  onCloseInteraction?: () => void;
  portalState?: PortalState;
  targetDistrictId?: string | null;
  uBoot?: number;
  isArrivalLocked?: boolean;
}

// High-resolution architectural beige tiles floor texture
let CACHED_BEIGE_TILES_TEX: THREE.Texture | null = null;
function getBeigeTilesTexture(): THREE.Texture {
  if (CACHED_BEIGE_TILES_TEX) return CACHED_BEIGE_TILES_TEX;
  if (typeof document === "undefined") return new THREE.Texture();

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  // 1. Warm earthy taupe grout base
  ctx.fillStyle = "#756552";
  ctx.fillRect(0, 0, 512, 512);

  // 2. 4x4 Square Architectural Tiles with clean grout spacing
  const tileSize = 128;
  const grout = 4;

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * tileSize + grout;
      const y = row * tileSize + grout;
      const w = tileSize - grout * 2;
      const h = tileSize - grout * 2;

      // Natural travertine/limestone per-tile tone variation
      const variation = ((row * 7 + col * 13) % 5) * 4 - 8;
      const baseR = 194 + variation;
      const baseG = 178 + variation;
      const baseB = 154 + variation;

      ctx.fillStyle = `rgb(${baseR}, ${baseG}, ${baseB})`;
      ctx.fillRect(x, y, w, h);

      // Fine natural stone texture flecks
      ctx.fillStyle = "rgba(125, 108, 88, 0.22)";
      for (let s = 0; s < 16; s++) {
        const fx = x + ((s * 37) % w);
        const fy = y + ((s * 53) % h);
        ctx.fillRect(fx, fy, 2, 2);
      }

      // Subtle warm bevel highlight on top & left
      ctx.fillStyle = "rgba(255, 248, 235, 0.35)";
      ctx.fillRect(x, y, w, 2);
      ctx.fillRect(x, y, 2, h);

      // Deep bevel shadow on bottom & right
      ctx.fillStyle = "rgba(60, 48, 36, 0.35)";
      ctx.fillRect(x, y + h - 2, w, 2);
      ctx.fillRect(x + w - 2, y, 2, h);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(24, 20);
  CACHED_BEIGE_TILES_TEX = tex;
  return tex;
}

// High-resolution architectural tech composite wall texture (1024x1024)
let CACHED_WALL_TEX: THREE.Texture | null = null;
function getWallPanelTexture(): THREE.Texture {
  if (CACHED_WALL_TEX) return CACHED_WALL_TEX;
  if (typeof document === "undefined") return new THREE.Texture();

  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  // 1. Base architectural light composite paneling (#cbd5e1 to #e2e8f0)
  ctx.fillStyle = "#d8e1ec";
  ctx.fillRect(0, 0, 1024, 1024);

  // Subtle brushed micro-grid texture
  ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
  for (let y = 0; y < 1024; y += 8) {
    ctx.fillRect(0, y, 1024, 2);
  }

  // 2. Large Architectural Panel Grid (4 columns x 2 rows)
  const panelW = 256;
  for (let col = 0; col < 4; col++) {
    const px = col * panelW;
    for (let row = 0; row < 2; row++) {
      const py = row * 460;
      const ph = 460;

      // Recessed dark panel joint
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 4;
      ctx.strokeRect(px + 4, py + 4, panelW - 8, ph - 8);

      // Inner bevel highlight
      ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(px + 6, py + ph - 6);
      ctx.lineTo(px + 6, py + 6);
      ctx.lineTo(px + panelW - 6, py + 6);
      ctx.stroke();

      // Drop shadow inner edge
      ctx.strokeStyle = "rgba(15, 23, 42, 0.4)";
      ctx.beginPath();
      ctx.moveTo(px + panelW - 6, py + 6);
      ctx.lineTo(px + panelW - 6, py + ph - 6);
      ctx.lineTo(px + 6, py + ph - 6);
      ctx.stroke();

      // Corner Hex Bolt Rivets
      const boltOffsets = [
        [px + 14, py + 14],
        [px + panelW - 14, py + 14],
        [px + 14, py + ph - 14],
        [px + panelW - 14, py + ph - 14],
      ];
      boltOffsets.forEach(([bx, by]) => {
        ctx.fillStyle = "#64748b";
        ctx.beginPath();
        ctx.arc(bx, by, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 255, 255, 0.8)";
        ctx.beginPath();
        ctx.arc(bx - 1, by - 1, 1.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  // 3. Ventilation Louvers / Intake Grilles (Alternating Panels in upper tier)
  [0, 2].forEach((col) => {
    const gx = col * panelW + 28;
    const gy = 180;
    const gw = panelW - 56;
    const gh = 180;

    // Housing frame
    ctx.fillStyle = "#1e293b";
    ctx.fillRect(gx, gy, gw, gh);
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 2;
    ctx.strokeRect(gx, gy, gw, gh);

    // Horizontal Louver Slats
    for (let sy = gy + 12; sy < gy + gh - 8; sy += 16) {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(gx + 6, sy, gw - 12, 10);
      ctx.fillStyle = "#64748b";
      ctx.fillRect(gx + 6, sy, gw - 12, 3);
      ctx.fillStyle = "rgba(255, 255, 255, 0.4)";
      ctx.fillRect(gx + 6, sy, gw - 12, 1);
    }
  });

  // 4. Mid-Height Cyber Service Datum & Conduits (Y: 460 - 550)
  ctx.fillStyle = "#091122";
  ctx.fillRect(0, 470, 1024, 76);

  // Upper Glowing Cyan Fiber Conduit
  ctx.fillStyle = "#0284c7";
  ctx.fillRect(0, 484, 1024, 8);
  ctx.fillStyle = "#38bdf8";
  ctx.fillRect(0, 486, 1024, 4);

  // Lower Glowing Emerald Telemetry Conduit
  ctx.fillStyle = "#059669";
  ctx.fillRect(0, 524, 1024, 8);
  ctx.fillStyle = "#34d399";
  ctx.fillRect(0, 526, 1024, 4);

  // High-Tech LED Clusters & Connection Nodes along Datum
  for (let lx = 64; lx < 1024; lx += 128) {
    // LED 1 (Cyan)
    ctx.fillStyle = "#00f0ff";
    ctx.beginPath();
    ctx.arc(lx, 507, 3, 0, Math.PI * 2);
    ctx.fill();

    // LED 2 (Emerald)
    ctx.fillStyle = "#10b981";
    ctx.beginPath();
    ctx.arc(lx + 12, 507, 3, 0, Math.PI * 2);
    ctx.fill();

    // Node plate
    ctx.strokeStyle = "#475569";
    ctx.lineWidth = 1;
    ctx.strokeRect(lx - 6, 498, 28, 18);
  }

  // 5. Technical Stenciling & Architectural Typography
  ctx.font = "bold 13px 'JetBrains Mono', monospace";
  ctx.fillStyle = "#1e293b";
  ctx.fillText("TECH FOUNDRY // QA CAMPUS WING", 28, 70);
  ctx.fillText("SEC-04 // RELEASE VALIDATION FACILITY", 284, 70);
  ctx.fillText("HIGH-AVAILABILITY CLOUD RUNTIME", 540, 70);
  ctx.fillText("AUTOMATED CI/CD HARDWARE RACKS", 796, 70);

  ctx.font = "10px 'JetBrains Mono', monospace";
  ctx.fillStyle = "#475569";
  ctx.fillText("FACILITY CODE: TF-QA-9042", 28, 92);
  ctx.fillText("SYSTEM LOAD: NOMINAL [100% OK]", 284, 92);
  ctx.fillText("NETWORK INFRA: 10Gbps OPTIC", 540, 92);
  ctx.fillText("CALIBRATED: 24/7 AUTOTEST", 796, 92);

  // Barcode graphics in panel 1 & 3
  [284, 796].forEach((bx) => {
    ctx.fillStyle = "#1e293b";
    let curX = bx;
    for (let b = 0; b < 24; b++) {
      const w = (b % 3 === 0 ? 3 : 1.5);
      ctx.fillRect(curX, 106, w, 18);
      curX += w + 2;
    }
  });

  // 6. Bottom Heavy Armor Kickplate (Y: 920 - 1024)
  ctx.fillStyle = "#1e293b";
  ctx.fillRect(0, 930, 1024, 94);

  // Diagonal Hazard Caution Chevrons (Y: 906 - 930)
  ctx.fillStyle = "#0f172a";
  ctx.fillRect(0, 906, 1024, 24);
  const stripeW = 24;
  ctx.fillStyle = "#eab308";
  for (let sx = -24; sx < 1024; sx += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(sx, 930);
    ctx.lineTo(sx + stripeW, 906);
    ctx.lineTo(sx + stripeW * 1.5, 906);
    ctx.lineTo(sx + stripeW * 0.5, 930);
    ctx.closePath();
    ctx.fill();
  }

  // Heavy Mounting Flange & Bolts on Kickplate
  for (let bx = 20; bx < 1024; bx += 64) {
    ctx.fillStyle = "#475569";
    ctx.beginPath();
    ctx.arc(bx, 960, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#94a3b8";
    ctx.beginPath();
    ctx.arc(bx - 1, 959, 2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 1.25);
  tex.colorSpace = THREE.SRGBColorSpace;
  CACHED_WALL_TEX = tex;
  return tex;
}

export default function TechFoundryDistrict({
  dayFactor = 1.0,
  playerPosRef,
  onPortalEnter,
  onPreloadDistrict,
  onInteractionTrigger,
  activeInteraction = null,
  onCloseInteraction,
  portalState = "OFFLINE",
  targetDistrictId = "city",
  uBoot = 0,
  isArrivalLocked = false,
}: TechFoundryDistrictProps) {
  const rootRef = useRef<THREE.Group>(null);
  const kioskRef = useRef<THREE.Group>(null);
  const stationRefs = useRef<Map<string, THREE.Group>>(new Map());

  // Content Data
  const { skills: skillCategories } = useContent();

  // Procedural Campus Layout (0, 1, 5, 9, 30 Domains)
  const layout: QaCampusLayout = useMemo(
    () => computeQaCampusLayout(skillCategories),
    [skillCategories]
  );

  const { isInspectMode, activeStationId } = useQaCampus();

  // Keep inspect mode synced with WorldScene activeInteraction
  const prevActiveInteractionRef = useRef(activeInteraction);
  useEffect(() => {
    if (prevActiveInteractionRef.current && !activeInteraction && isInspectMode) {
      qaCampusStore.exitInspect();
    }
    prevActiveInteractionRef.current = activeInteraction;
  }, [activeInteraction, isInspectMode]);

  // Clean up inspect state on unmount
  useEffect(() => {
    return () => {
      qaCampusStore.exitInspect();
    };
  }, []);

  // Materials (No near-black large surfaces, visible at every dayFactor)
  const floorMat = useMemo(() => {
    const tex = getBeigeTilesTexture();
    return new THREE.MeshStandardMaterial({
      color: "#bfae96",
      map: tex,
      bumpMap: tex,
      bumpScale: 0.045,
      roughness: 0.72,
      metalness: 0.0,
      emissive: new THREE.Color("#261e16"),
      emissiveIntensity: 0.14,
    });
  }, []);

  const wallMat = useMemo(() => {
    const tex = getWallPanelTexture();
    return new THREE.MeshStandardMaterial({
      color: "#f1f5f9",
      map: tex,
      bumpMap: tex,
      bumpScale: 0.04,
      roughness: 0.38,
      metalness: 0.22,
      emissive: new THREE.Color("#0f172a"),
      emissiveIntensity: 0.12,
    });
  }, []);

  // =========================================================================
  // INTERACTION MANAGER REGISTRATION (Stations & Kiosk)
  // =========================================================================
  useEffect(() => {
    districtStore.setDistrict("skills");

    // Register all Lab Stations
    layout.stations.forEach((st) => {
      interactionManager.register({
        id: `qa-station-${st.id}`,
        districtId: "skills",
        kind: "station",
        title: `${st.name.toUpperCase()} LAB`,
        verb: "Inspect station",
        anchor: [st.pos[0], 1.2, st.pos[2]],
        radius: 5.5,
        priority: 5,
        floatingMarkerOffset: [0, 1.8, 0],
        cameraPos: st.cameraPos,
        lookAt: st.lookAt,
        onInteract: () => {
          qaCampusStore.enterInspect(st.id, 0);
          onInteractionTrigger({
            id: `qa-station-${st.id}`,
            type: "station",
            name: `${st.name.toUpperCase()} LAB`,
            cameraPos: st.cameraPos,
            lookAt: st.lookAt,
          });
        },
      });
    });

    // Register District Transit Kiosk
    interactionManager.register({
      id: "tech-travel-kiosk",
      districtId: "skills",
      kind: "kiosk",
      title: "District Transit Kiosk",
      verb: "Open travel map",
      anchor: [
        DISTRICT_REGISTRY.skills.kioskPos[0],
        DISTRICT_REGISTRY.skills.kioskPos[1] + 1.2,
        DISTRICT_REGISTRY.skills.kioskPos[2],
      ],
      objectRef: kioskRef,
      radius: 4.8,
      floatingMarkerOffset: [0, 1.2, 0],
      cameraPos: [3.5, 1.4, 21.5],
      lookAt: [3.5, 1.2, 19.0],
      onInteract: () => {
        onInteractionTrigger({
          id: "kiosk-skills",
          name: "TRAVEL MAP",
          type: "kiosk",
          cameraPos: [3.5, 1.4, 21.5],
          lookAt: [3.5, 1.2, 19.0],
        });
      },
    });

    // Expose programmatic trigger for E2E tests
    if (process.env.NEXT_PUBLIC_E2E) {
      (window as unknown as { __enterQaStationInspect?: (stationId: string) => void }).__enterQaStationInspect = (stationId: string) => {
        const st = layout.stations.find((s) => s.id === stationId);
        if (st) {
          qaCampusStore.enterInspect(st.id, 0);
          onInteractionTrigger({
            id: `qa-station-${st.id}`,
            type: "station",
            name: `${st.name.toUpperCase()} LAB`,
            cameraPos: st.cameraPos,
            lookAt: st.lookAt,
          });
        }
      };
    }

    return () => {
      interactionManager.unregisterDistrict("skills");
    };
  }, [layout, onInteractionTrigger]);

  // =========================================================================
  // KEYBOARD NAVIGATION IN INSPECT MODE (Arrows, WASD, Tab, Esc)
  // =========================================================================
  useEffect(() => {
    if (!isInspectMode || !activeStationId) return;

    const currentStation = layout.stations.find((s) => s.id === activeStationId);
    if (!currentStation) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === "s" || e.key === "S" || e.key === "d" || e.key === "D") {
        e.preventDefault();
        qaCampusStore.stepSkill(1, currentStation.skills.length);
      } else if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "w" || e.key === "W" || e.key === "a" || e.key === "A") {
        e.preventDefault();
        qaCampusStore.stepSkill(-1, currentStation.skills.length);
      } else if (e.key === "Tab") {
        e.preventDefault();
        if (e.shiftKey) {
          qaCampusStore.stepSkill(-1, currentStation.skills.length);
        } else {
          qaCampusStore.stepSkill(1, currentStation.skills.length);
        }
      } else if (e.key === "Escape" || e.key === "e" || e.key === "E") {
        e.preventDefault();
        qaCampusStore.exitInspect();
        if (onCloseInteraction) {
          onCloseInteraction();
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isInspectMode, activeStationId, layout.stations, onCloseInteraction]);

  const { hallBounds } = layout;
  const halfW = hallBounds.width / 2;
  const halfD = hallBounds.depth / 2;
  const centerZ = (hallBounds.minZ + hallBounds.maxZ) / 2;
  const wallH = 6.0;

  // Merged Perimeter Wall Geometry (1 draw call for all 4 boundary walls)
  const wallMergedGeom = useMemo(() => {
    const north = new THREE.BoxGeometry(hallBounds.width, wallH, 1.0);
    north.translate(0, wallH / 2, hallBounds.minZ);

    const south = new THREE.BoxGeometry(hallBounds.width, wallH, 1.0);
    south.translate(0, wallH / 2, hallBounds.maxZ);

    const west = new THREE.BoxGeometry(1.0, wallH, hallBounds.depth);
    west.translate(-halfW, wallH / 2, centerZ);

    const east = new THREE.BoxGeometry(1.0, wallH, hallBounds.depth);
    east.translate(halfW, wallH / 2, centerZ);

    const merged = mergeGeometries([north, south, west, east]);
    merged.computeBoundingSphere();
    return merged;
  }, [hallBounds, halfW, centerZ, wallH]);

  return (
    <group ref={rootRef} name="TechFoundryDistrict">
      {/* Hall Concrete Floor Platform */}
      <RigidBody type="fixed" colliders={false} position={[0, -0.5, centerZ]}>
        <CuboidCollider args={[halfW, 0.5, halfD]} />
        <mesh receiveShadow material={floorMat} castShadow={false}>
          <boxGeometry args={[hallBounds.width, 1.0, hallBounds.depth]} />
        </mesh>
      </RigidBody>

      {/* Solid Perimeter Boundary Walls (Open to the Sky, 6m height, 1 merged mesh) */}
      <RigidBody type="fixed" colliders={false}>
        {/* Colliders for 4 walls */}
        <CuboidCollider args={[halfW, wallH / 2, 0.5]} position={[0, wallH / 2, hallBounds.minZ]} />
        <CuboidCollider args={[halfW, wallH / 2, 0.5]} position={[0, wallH / 2, hallBounds.maxZ]} />
        <CuboidCollider args={[0.5, wallH / 2, halfD]} position={[-halfW, wallH / 2, centerZ]} />
        <CuboidCollider args={[0.5, wallH / 2, halfD]} position={[halfW, wallH / 2, centerZ]} />

        {/* Single Merged Visual Mesh */}
        <mesh geometry={wallMergedGeom} material={wallMat} receiveShadow />
      </RigidBody>

      {/* Low Glass Partitions Colliders (Visuals instanced in QaCampusInstancedProps) */}
      {layout.glassPartitions.map((gp, idx) => {
        const midZ = (gp.start[2] + gp.end[2]) / 2;
        const px = gp.start[0];
        return (
          <RigidBody key={`glass-part-col-${idx}`} type="fixed" colliders={false} position={[px, 0, midZ]}>
            <CuboidCollider args={[0.04, 0.6, gp.length / 2]} position={[0, 0.6, 0]} />
          </RigidBody>
        );
      })}

      {/* Instanced Props (Glass panes, handrails, sign frames, suspension rods, screen frames, desks, shelves) */}
      <QaCampusInstancedProps layout={layout} dayFactor={dayFactor} />

      {/* Glowing Release Pipeline Floor Ribbon */}
      <QaPipelineRibbon points={layout.pipelinePoints} width={0.45} />

      {/* QA Lab Stations */}
      {layout.stations.map((st) => (
        <group
          key={st.id}
          ref={(node) => {
            if (node) stationRefs.current.set(st.id, node);
            else stationRefs.current.delete(st.id);
          }}
        >
          {/* Explicit Child Anchor Node for World Position Resolution */}
          <group name="interaction-anchor" position={[st.pos[0], 1.2, st.pos[2]]} />

          {/* Station Floor Zone & Props (Server racks, desks, hanging sign) */}
          <QaStationProps station={st} />

          {/* Station Main Screen with per-screen CanvasTexture */}
          <QaStationScreen station={st} dayFactor={dayFactor} />
        </group>
      ))}

      {/* Arrival Pad, Kiosk, Return Portal */}
      <ArrivalLightBeam
        position={[
          DISTRICT_REGISTRY.skills.arrivalPoint[0],
          0,
          DISTRICT_REGISTRY.skills.arrivalPoint[2],
        ]}
      />

      <TravelKiosk
        ref={kioskRef}
        position={DISTRICT_REGISTRY.skills.kioskPos}
        rotationY={DISTRICT_REGISTRY.skills.kioskFacing}
        currentDistrictName="Tech Foundry"
      />

      <SingleDistrictPortal
        districtId="skills"
        position={DISTRICT_REGISTRY.skills.portalPos}
        rotationY={DISTRICT_REGISTRY.skills.portalFacing}
        targetDistrictId={targetDistrictId}
        portalState={portalState}
        dayFactor={dayFactor}
        uBoot={uBoot}
        playerPosRef={playerPosRef}
        onPortalEnter={onPortalEnter}
        onPreload={onPreloadDistrict}
        isArrivalLocked={isArrivalLocked}
      />
    </group>
  );
}
