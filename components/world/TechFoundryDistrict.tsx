"use client";

import { useMemo, useRef, useEffect } from "react";
import { useFrame } from "@react-three/fiber";
import { RigidBody, CuboidCollider } from "@react-three/rapier";
import * as THREE from "three";
import * as BufferGeometryUtils from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { InteractionTarget } from "./CharacterController";
import SingleDistrictPortal from "./SingleDistrictPortal";
import TravelKiosk from "./TravelKiosk";
import ArrivalLightBeam from "./ArrivalLightBeam";
import SkillWall from "./SkillWall";
import { PortalState } from "./portalState";
import { DISTRICT_REGISTRY } from "@/lib/world/districts";
import { useContent, SkillCategory } from "@/lib/content";
import { interactionManager } from "@/lib/world/interactionManager";
import { districtStore } from "@/lib/world/districtStore";
import { skillWallStore } from "@/lib/world/skillWallStore";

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

// =========================================================================
// TEXTURE GENERATORS (Floor Grates, Walls)
// =========================================================================
let CACHED_FOUNDRY_WALL_TEX: THREE.Texture | null = null;
let CACHED_FLOOR_GRATE_TEX: THREE.Texture | null = null;

function getFoundryWallTexture(): THREE.Texture {
  if (CACHED_FOUNDRY_WALL_TEX) return CACHED_FOUNDRY_WALL_TEX;
  if (typeof document === "undefined") return new THREE.Texture();

  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#6c7c91";
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = "rgba(203, 213, 225, 0.45)";
  ctx.lineWidth = 4;
  for (let x = 0; x <= 512; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 512);
    ctx.stroke();
  }

  for (let y = 32; y < 512; y += 128) {
    ctx.fillStyle = "rgba(241, 245, 249, 0.7)";
    for (let x = 16; x < 512; x += 32) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  CACHED_FOUNDRY_WALL_TEX = tex;
  return tex;
}

function getFloorGrateTexture(): THREE.Texture {
  if (CACHED_FLOOR_GRATE_TEX) return CACHED_FLOOR_GRATE_TEX;
  if (typeof document === "undefined") return new THREE.Texture();

  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return new THREE.Texture();

  ctx.fillStyle = "#78879b";
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
  ctx.lineWidth = 6;
  for (let i = 0; i <= 256; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(256, i);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  CACHED_FLOOR_GRATE_TEX = tex;
  return tex;
}

const THEME_ACCENTS: Record<string, { color: string; emissive: string; verb: string }> = {
  testing: { color: "#38bdf8", emissive: "#0284c7", verb: "Inspect testing skills" },
  network: { color: "#34d399", emissive: "#059669", verb: "Inspect network skills" },
  compliance: { color: "#a78bfa", emissive: "#7c3aed", verb: "Inspect compliance skills" },
  code: { color: "#f59e0b", emissive: "#d97706", verb: "Inspect engineering skills" },
  tools: { color: "#f43f5e", emissive: "#e11d48", verb: "Inspect tooling skills" },
  default: { color: "#38bdf8", emissive: "#0284c7", verb: "Inspect domain skills" },
};

export interface WorkbenchPosDef {
  category: SkillCategory;
  pos: [number, number, number];
  rotationY: number;
  cameraPos: [number, number, number];
  lookAt: [number, number, number];
  accent: { color: string; emissive: string; verb: string };
}

// =========================================================================
// PROCEDURAL GEOMETRY GENERATORS (Benches, Walls, Trusses, Forges)
// =========================================================================
function createWorkbenchBaseGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Tabletop Heavy Slab
  const top = new THREE.BoxGeometry(3.2, 0.16, 1.3);
  top.translate(0, 0.92, 0);
  parts.push(top);

  // Table Legs (4 heavy steel corner posts)
  const legGeom = new THREE.BoxGeometry(0.14, 0.92, 0.14);
  const legOffsets = [
    [-1.45, 0.46, -0.52],
    [1.45, 0.46, -0.52],
    [-1.45, 0.46, 0.52],
    [1.45, 0.46, 0.52],
  ];
  legOffsets.forEach(([lx, ly, lz]) => {
    const l = legGeom.clone();
    l.translate(lx, ly, lz);
    parts.push(l);
  });
  legGeom.dispose();

  // Vertical Tool Pegboard Rack
  const pegboard = new THREE.BoxGeometry(3.0, 1.4, 0.08);
  pegboard.translate(0, 1.7, -0.55);
  parts.push(pegboard);

  // Overhead Fluorescent Lamp Gantry
  const gantryArmL = new THREE.BoxGeometry(0.08, 0.9, 0.45);
  gantryArmL.translate(-1.42, 2.2, -0.35);
  parts.push(gantryArmL);

  const gantryArmR = new THREE.BoxGeometry(0.08, 0.9, 0.45);
  gantryArmR.translate(1.42, 2.2, -0.35);
  parts.push(gantryArmR);

  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createPerimeterWallsGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const W = 56;
  const H = 10;
  const D = 1.2;

  // North Wall
  const north = new THREE.BoxGeometry(W, H, D);
  north.translate(0, H / 2, -W / 2);
  parts.push(north);

  // South Wall
  const south = new THREE.BoxGeometry(W, H, D);
  south.translate(0, H / 2, W / 2);
  parts.push(south);

  // West Wall
  const west = new THREE.BoxGeometry(D, H, W);
  west.translate(-W / 2, H / 2, 0);
  parts.push(west);

  // East Wall
  const east = new THREE.BoxGeometry(D, H, W);
  east.translate(W / 2, H / 2, 0);
  parts.push(east);

  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createGantryTrussesGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const span = 56;
  const H = 9.2;

  [-16, 0, 16].forEach((z) => {
    const beam = new THREE.BoxGeometry(span, 0.5, 0.4);
    beam.translate(0, H, z);
    parts.push(beam);

    const pillarL = new THREE.BoxGeometry(0.6, H, 0.6);
    pillarL.translate(-span / 2 + 0.8, H / 2, z);
    parts.push(pillarL);

    const pillarR = new THREE.BoxGeometry(0.6, H, 0.6);
    pillarR.translate(span / 2 - 0.8, H / 2, z);
    parts.push(pillarR);
  });

  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createMasterForgeGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Hearth Stone Octagonal Plinth
  const plinth = new THREE.CylinderGeometry(2.4, 2.6, 0.4, 8);
  plinth.translate(0, 0.2, 0);
  parts.push(plinth);

  // Furnace Core Block
  const furnace = new THREE.BoxGeometry(2.8, 2.4, 2.0);
  furnace.translate(0, 1.4, -0.9);
  parts.push(furnace);

  // Chimney Exhaust Stacks
  const stackL = new THREE.CylinderGeometry(0.24, 0.32, 5.2, 8);
  stackL.translate(-0.8, 4.8, -0.9);
  parts.push(stackL);

  const stackR = new THREE.CylinderGeometry(0.24, 0.32, 5.2, 8);
  stackR.translate(0.8, 4.8, -0.9);
  parts.push(stackR);

  // Central Crucible Basin
  const crucible = new THREE.CylinderGeometry(1.0, 0.8, 0.9, 12);
  crucible.translate(0, 0.85, 0);
  parts.push(crucible);

  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createMasterAnvilGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Anvil Log Pedestal
  const stump = new THREE.CylinderGeometry(0.55, 0.65, 0.95, 10);
  stump.translate(0, 0.475, 0.8);
  parts.push(stump);

  // Anvil Base Foot
  const foot = new THREE.BoxGeometry(0.7, 0.2, 0.42);
  foot.translate(0, 1.05, 0.8);
  parts.push(foot);

  // Anvil Waist
  const waist = new THREE.BoxGeometry(0.42, 0.28, 0.28);
  waist.translate(0, 1.25, 0.8);
  parts.push(waist);

  // Anvil Face (Flat striking surface)
  const face = new THREE.BoxGeometry(0.85, 0.22, 0.36);
  face.translate(0, 1.48, 0.8);
  parts.push(face);

  // Anvil Horn (Conical forward beak)
  const horn = new THREE.ConeGeometry(0.16, 0.45, 8);
  horn.rotateZ(-Math.PI / 2);
  horn.translate(-0.62, 1.48, 0.8);
  parts.push(horn);

  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createEmissiveFloorGuidesGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  // Central Inner Hexagon Guide
  const hex = new THREE.RingGeometry(2.8, 2.92, 6);
  hex.rotateX(-Math.PI / 2);
  hex.translate(0, 0.025, 0);
  parts.push(hex);

  // Middle Conduit Runway
  const mid = new THREE.RingGeometry(11.8, 12.0, 32);
  mid.rotateX(-Math.PI / 2);
  mid.translate(0, 0.025, 0);
  parts.push(mid);

  // Radial Bus Lines (8 radiating tracks)
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const len = 8.5;
    const line = new THREE.PlaneGeometry(0.12, len);
    line.rotateX(-Math.PI / 2);
    line.rotateY(angle);
    line.translate(Math.cos(angle) * (len / 2 + 3.2), 0.025, Math.sin(angle) * (len / 2 + 3.2));
    parts.push(line);
  }

  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

// Props Geometries
function createMergedTestingPropsGeom(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const screen = new THREE.BoxGeometry(0.85, 0.55, 0.08);
  screen.translate(0, 1.35, -0.3);
  parts.push(screen);
  const stand = new THREE.CylinderGeometry(0.04, 0.06, 0.35, 8);
  stand.translate(0, 1.1, -0.3);
  parts.push(stand);
  const tower = new THREE.BoxGeometry(0.24, 0.45, 0.45);
  tower.translate(-0.8, 1.22, -0.2);
  parts.push(tower);
  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createMergedNetworkPropsGeom(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const rack = new THREE.BoxGeometry(0.7, 0.9, 0.4);
  rack.translate(-0.7, 1.45, -0.3);
  parts.push(rack);
  const dish = new THREE.CylinderGeometry(0.3, 0.05, 0.15, 12);
  dish.rotateX(Math.PI / 4);
  dish.translate(0.65, 1.35, -0.25);
  parts.push(dish);
  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createMergedCompliancePropsGeom(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const cabinet = new THREE.BoxGeometry(0.6, 0.85, 0.4);
  cabinet.translate(-0.75, 1.42, -0.3);
  parts.push(cabinet);
  const binderStack = new THREE.BoxGeometry(0.35, 0.22, 0.28);
  binderStack.translate(0.5, 1.1, -0.2);
  parts.push(binderStack);
  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createMergedCodePropsGeom(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const monitor1 = new THREE.BoxGeometry(0.65, 0.42, 0.06);
  monitor1.rotateY(-0.25);
  monitor1.translate(-0.35, 1.3, -0.25);
  parts.push(monitor1);
  const monitor2 = new THREE.BoxGeometry(0.65, 0.42, 0.06);
  monitor2.rotateY(0.25);
  monitor2.translate(0.35, 1.3, -0.25);
  parts.push(monitor2);
  const keyboard = new THREE.BoxGeometry(0.55, 0.03, 0.2);
  keyboard.translate(0, 1.02, 0.15);
  parts.push(keyboard);
  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createMergedToolsPropsGeom(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const chest = new THREE.BoxGeometry(0.7, 0.4, 0.35);
  chest.translate(-0.7, 1.2, -0.25);
  parts.push(chest);
  const vise = new THREE.BoxGeometry(0.25, 0.22, 0.25);
  vise.translate(0.8, 1.12, 0.2);
  parts.push(vise);
  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createMergedDefaultPropsGeom(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const consoleBlock = new THREE.BoxGeometry(0.6, 0.35, 0.35);
  consoleBlock.translate(0, 1.18, -0.25);
  parts.push(consoleBlock);
  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

function createGlitchBugGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const body = new THREE.BoxGeometry(0.22, 0.1, 0.28);
  body.translate(0, 0.05, 0);
  parts.push(body);

  const head = new THREE.ConeGeometry(0.08, 0.14, 4);
  head.rotateX(Math.PI / 2);
  head.translate(0, 0.05, 0.18);
  parts.push(head);

  const merged = BufferGeometryUtils.mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

export default function TechFoundryDistrict({
  dayFactor = 1.0,
  playerPosRef,
  onPortalEnter,
  onPreloadDistrict,
  onInteractionTrigger,
  activeInteraction,
  onCloseInteraction,
  portalState = "OFFLINE",
  targetDistrictId = "city",
  uBoot = 0,
  isArrivalLocked = false,
}: TechFoundryDistrictProps) {
  const rootRef = useRef<THREE.Group>(null);
  const forgeRef = useRef<THREE.Group>(null);
  const kioskRef = useRef<THREE.Group>(null);
  const benchRefs = useRef<Map<string, THREE.Group>>(new Map());

  // Instanced Meshes
  const workbenchMeshRef = useRef<THREE.InstancedMesh>(null);
  const cartridgesMeshRef = useRef<THREE.InstancedMesh>(null);
  const conveyorMeshRef = useRef<THREE.InstancedMesh>(null);
  const bugsMeshRef = useRef<THREE.InstancedMesh>(null);
  const sparksMeshRef = useRef<THREE.InstancedMesh>(null);
  const benchLampsMeshRef = useRef<THREE.InstancedMesh>(null);
  const benchHeadersMeshRef = useRef<THREE.InstancedMesh>(null);

  // Sparks Pool State (36 particles)
  const MAX_SPARKS = 36;
  const sparkData = useRef<
    Array<{ x: number; y: number; z: number; vx: number; vy: number; vz: number; life: number }>
  >(
    Array.from({ length: MAX_SPARKS }, () => ({
      x: 0,
      y: 0,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
    }))
  );

  // Glitch Bugs State (10 critters: 4 on conveyor, 6 on yard floor)
  const NUM_BUGS = 10;
  const bugData = useRef<
    Array<{
      id: number;
      x: number;
      z: number;
      vx: number;
      vz: number;
      isOnConveyor: boolean;
      phase: number;
      alive: boolean;
      respawnTimer: number;
    }>
  >(
    Array.from({ length: NUM_BUGS }, (_, i) => ({
      id: i,
      x: (Math.random() - 0.5) * 32,
      z: (Math.random() - 0.5) * 32,
      vx: (Math.random() - 0.5) * 1.5,
      vz: (Math.random() - 0.5) * 1.5,
      isOnConveyor: i < 4,
      phase: Math.random() * Math.PI * 2,
      alive: true,
      respawnTimer: 0,
    }))
  );

  // Math cache
  const _mat = useMemo(() => new THREE.Matrix4(), []);
  const _pos = useMemo(() => new THREE.Vector3(), []);
  const _rot = useMemo(() => new THREE.Quaternion(), []);
  const _scale = useMemo(() => new THREE.Vector3(1, 1, 1), []);
  const _euler = useMemo(() => new THREE.Euler(), []);

  // Shared Static Materials
  const floorMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#8e9dae",
        map: getFloorGrateTexture(),
        roughness: 0.65,
        metalness: 0.2,
        emissive: new THREE.Color("#253449"),
        emissiveIntensity: 0.22,
      }),
    []
  );

  const wallMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#8291a5",
        map: getFoundryWallTexture(),
        roughness: 0.55,
        metalness: 0.2,
        emissive: new THREE.Color("#1e293b"),
        emissiveIntensity: 0.15,
      }),
    []
  );

  const trussMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#8494a8",
        metalness: 0.6,
        roughness: 0.35,
      }),
    []
  );

  const workbenchMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#7c8ca0",
        metalness: 0.6,
        roughness: 0.4,
      }),
    []
  );

  const forgeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#5a687a",
        metalness: 0.75,
        roughness: 0.35,
        emissive: new THREE.Color("#253344"),
        emissiveIntensity: 0.15,
      }),
    []
  );

  const anvilMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#94a3b8",
        metalness: 0.95,
        roughness: 0.15,
      }),
    []
  );

  const cartridgeMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#38bdf8",
        emissive: "#0284c7",
        emissiveIntensity: 0.7,
        roughness: 0.3,
        metalness: 0.7,
      }),
    []
  );

  const conveyorMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#5b6c80",
        metalness: 0.7,
        roughness: 0.3,
      }),
    []
  );

  const bugMat = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        color: "#22c55e",
        emissive: new THREE.Color("#16a34a"),
        emissiveIntensity: 0.9,
        roughness: 0.3,
        metalness: 0.5,
      }),
    []
  );

  const sparkMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#fef08a",
      }),
    []
  );

  const benchHeaderMat = useMemo(
    () =>
      new THREE.MeshBasicMaterial({
        color: "#38bdf8",
      }),
    []
  );

  // Shared Geometries
  const workbenchBaseGeom = useMemo(() => createWorkbenchBaseGeometry(), []);
  const perimeterWallsGeom = useMemo(() => createPerimeterWallsGeometry(), []);
  const gantryTrussesGeom = useMemo(() => createGantryTrussesGeometry(), []);
  const masterForgeGeom = useMemo(() => createMasterForgeGeometry(), []);
  const masterAnvilGeom = useMemo(() => createMasterAnvilGeometry(), []);
  const glitchBugGeom = useMemo(() => createGlitchBugGeometry(), []);
  const emissiveFloorGuidesGeom = useMemo(() => createEmissiveFloorGuidesGeometry(), []);

  // Shared Theme Props Geometries (1 draw call each)
  const testingPropsGeom = useMemo(() => createMergedTestingPropsGeom(), []);
  const networkPropsGeom = useMemo(() => createMergedNetworkPropsGeom(), []);
  const compliancePropsGeom = useMemo(() => createMergedCompliancePropsGeom(), []);
  const codePropsGeom = useMemo(() => createMergedCodePropsGeom(), []);
  const toolsPropsGeom = useMemo(() => createMergedToolsPropsGeom(), []);
  const defaultPropsGeom = useMemo(() => createMergedDefaultPropsGeom(), []);

  // Content data
  const { skills: skillCategories } = useContent();

  // Data-driven workbench placement (0, 1, 5, 30 Domains)
  const workbenchDefs = useMemo<WorkbenchPosDef[]>(() => {
    const list: WorkbenchPosDef[] = [];
    const count = skillCategories.length;
    if (count === 0) return list;

    if (count === 1) {
      const cat = skillCategories[0];
      const pos: [number, number, number] = [-4.8, 0, -11.2];
      const rotY = Math.atan2(4.8, 11.2);
      list.push({
        category: cat,
        pos,
        rotationY: rotY,
        cameraPos: [-4.8 + Math.sin(rotY) * 2.4, 1.7, -11.2 + Math.cos(rotY) * 2.4],
        lookAt: [-4.8, 1.1, -11.2],
        accent: THEME_ACCENTS[cat.theme || "default"] || THEME_ACCENTS.default,
      });
      return list;
    }

    if (count <= 6) {
      const arcSpan = Math.min(Math.PI * 0.78, 0.42 * count + 0.6);
      const startAngle = -Math.PI / 2 - arcSpan / 2;
      const R = 12.2;

      for (let i = 0; i < count; i++) {
        const cat = skillCategories[i];
        const theta = count === 1 ? -Math.PI / 2 : startAngle + (i / (count - 1)) * arcSpan;
        const x = Math.round(Math.cos(theta) * R * 100) / 100;
        const z = Math.round(Math.sin(theta) * R * 100) / 100;
        const rotY = Math.atan2(-x, -z);

        const camDist = 2.4;
        const camX = x + Math.sin(rotY) * camDist;
        const camZ = z + Math.cos(rotY) * camDist;

        list.push({
          category: cat,
          pos: [x, 0, z],
          rotationY: rotY,
          cameraPos: [camX, 1.7, camZ],
          lookAt: [x, 1.1, z],
          accent: THEME_ACCENTS[cat.theme || "default"] || THEME_ACCENTS.default,
        });
      }
      return list;
    }

    // Over 6 Domains: Multi-tier concentric arcs
    const tier1Count = Math.min(10, Math.ceil(count / 2));
    const tier2Count = count - tier1Count;

    const R1 = 11.5;
    const span1 = Math.PI * 0.85;
    const start1 = -Math.PI / 2 - span1 / 2;

    for (let i = 0; i < tier1Count; i++) {
      const cat = skillCategories[i];
      const theta = start1 + (i / (tier1Count - 1)) * span1;
      const x = Math.round(Math.cos(theta) * R1 * 100) / 100;
      const z = Math.round(Math.sin(theta) * R1 * 100) / 100;
      const rotY = Math.atan2(-x, -z);

      list.push({
        category: cat,
        pos: [x, 0, z],
        rotationY: rotY,
        cameraPos: [x + Math.sin(rotY) * 2.3, 1.7, z + Math.cos(rotY) * 2.3],
        lookAt: [x, 1.1, z],
        accent: THEME_ACCENTS[cat.theme || "default"] || THEME_ACCENTS.default,
      });
    }

    const R2 = 16.5;
    const span2 = Math.PI * 0.92;
    const start2 = -Math.PI / 2 - span2 / 2;

    for (let i = 0; i < tier2Count; i++) {
      const cat = skillCategories[tier1Count + i];
      const theta = start2 + (i / (tier2Count - 1)) * span2;
      const x = Math.round(Math.cos(theta) * R2 * 100) / 100;
      const z = Math.round(Math.sin(theta) * R2 * 100) / 100;
      const rotY = Math.atan2(-x, -z);

      list.push({
        category: cat,
        pos: [x, 0, z],
        rotationY: rotY,
        cameraPos: [x + Math.sin(rotY) * 2.3, 1.7, z + Math.cos(rotY) * 2.3],
        lookAt: [x, 1.1, z],
        accent: THEME_ACCENTS[cat.theme || "default"] || THEME_ACCENTS.default,
      });
    }

    return list;
  }, [skillCategories]);

  const totalSkillCount = useMemo(
    () => skillCategories.reduce((sum: number, c: SkillCategory) => sum + c.skills.length, 0),
    [skillCategories]
  );

  // Helper to trigger spark bursts
  const spawnSparkBurst = (originX: number, originY: number, originZ: number, count = 20) => {
    let spawned = 0;
    for (let i = 0; i < MAX_SPARKS && spawned < count; i++) {
      const s = sparkData.current[i];
      if (s.life <= 0) {
        s.x = originX;
        s.y = originY;
        s.z = originZ;
        const theta = Math.random() * Math.PI * 2;
        const speed = 2.0 + Math.random() * 3.5;
        s.vx = Math.cos(theta) * speed * 0.7;
        s.vy = 2.5 + Math.random() * 3.0;
        s.vz = Math.sin(theta) * speed * 0.7;
        s.life = 0.6 + Math.random() * 0.4;
        spawned++;
      }
    }
  };

  // =========================================================================
  // REGISTER DISTRICT INTERACTION TARGETS WITH CENTRAL INTERACTION MANAGER
  // =========================================================================
  useEffect(() => {
    districtStore.setDistrict("skills");

    // 1. Central Master Forge ("Inspect skills")
    interactionManager.register({
      id: "tech-master-forge",
      districtId: "skills",
      kind: "skills-console",
      title: "MASTER FORGE",
      verb: "Inspect skills",
      anchor: [0, 0.6, 1.8],
      objectRef: forgeRef,
      radius: 3.2,
      viewingZone: {
        type: "arc",
        faceNormal: [0, 1],
        minDist: 1.8,
        maxDist: 8.5,
        halfAngle: (60 * Math.PI) / 180,
        underRadius: 3.5,
      },
      priority: 6,
      floatingMarkerOffset: [0, 1.2, 0],
      onInteract: () => {
        skillWallStore.openWall(0, null, "wall");
        onInteractionTrigger({
          id: "tech-skill-wall",
          type: "skill-wall",
          name: "PERIODIC SKILL WALL",
          cameraPos: [11.2, 2.2, 2.0],
          lookAt: [16.5, 2.2, 2.0],
        });
      },
    });

    // 2. Domain Workbench interactive targets: shortcut to Wall Mode with that domain selected
    workbenchDefs.forEach((def) => {
      const groupNode = benchRefs.current.get(def.category.id);
      interactionManager.register({
        id: `tech-bench-${def.category.id}`,
        districtId: "skills",
        kind: "forge",
        title: `${def.category.name.toUpperCase()} BENCH`,
        verb: `Inspect ${def.category.name}`,
        anchor: [def.pos[0], 0.6, def.pos[2]],
        objectRef: groupNode || null,
        radius: 2.8,
        priority: 5,
        onInteract: () => {
          let startIdx = 0;
          const domainIdx = skillCategories.findIndex((c) => c.id === def.category.id);
          for (let i = 0; i < domainIdx; i++) {
            startIdx += skillCategories[i].skills.length;
          }
          skillWallStore.openWall(startIdx, def.category.id, "bench");
          onInteractionTrigger({
            id: "tech-skill-wall",
            type: "skill-wall",
            name: "PERIODIC SKILL WALL",
            cameraPos: [11.2, 2.2, 2.0],
            lookAt: [16.5, 2.2, 2.0],
          });
        },
      });
    });

    // 3. District Transit Kiosk target
    interactionManager.register({
      id: "tech-travel-kiosk",
      districtId: "skills",
      kind: "kiosk",
      title: "District Transit Kiosk",
      verb: "Open travel map",
      anchor: [
        DISTRICT_REGISTRY.skills.kioskPos[0],
        DISTRICT_REGISTRY.skills.kioskPos[1] + 0.3,
        DISTRICT_REGISTRY.skills.kioskPos[2],
      ],
      objectRef: kioskRef,
      radius: 4.8,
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

    if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
      (window as unknown as { __foundryBugData?: typeof bugData.current }).__foundryBugData =
        bugData.current;
    }

    return () => {
      interactionManager.unregisterDistrict("skills");
    };
  }, [workbenchDefs, skillCategories, onInteractionTrigger]);

  // =========================================================================
  // BUG HUNT SQUASH INTERACTION VIA 'E' KEY
  // =========================================================================
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (
        document.activeElement?.tagName === "INPUT" ||
        document.activeElement?.tagName === "TEXTAREA"
      ) {
        return;
      }

      // Bug hunt squash: if within 2.6m of an alive bug, squash it!
      if (e.key === "e" || e.key === "E") {
        if (playerPosRef?.current) {
          const px = playerPosRef.current.x;
          const pz = playerPosRef.current.z;

          for (let i = 0; i < NUM_BUGS; i++) {
            const b = bugData.current[i];
            if (b.alive) {
              const d = Math.hypot(b.x - px, b.z - pz);
              if (d <= 2.6) {
                e.preventDefault();
                b.alive = false;
                b.respawnTimer = 2.5;
                spawnSparkBurst(b.x, 0.15, b.z, 16);
                break;
              }
            }
          }
        }
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [playerPosRef]);

  // =========================================================================
  // WORKBENCHES MATRIX SETUP (1 Draw Call for all tables)
  // =========================================================================
  useEffect(() => {
    const mesh = workbenchMeshRef.current;
    if (!mesh) return;

    workbenchDefs.forEach((def, i) => {
      _pos.set(def.pos[0], def.pos[1], def.pos[2]);
      _euler.set(0, def.rotationY, 0);
      _rot.setFromEuler(_euler);
      _scale.set(1, 1, 1);
      _mat.compose(_pos, _rot, _scale);
      mesh.setMatrixAt(i, _mat);
    });

    mesh.count = workbenchDefs.length;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
  }, [workbenchDefs, _euler, _mat, _pos, _rot, _scale]);

  // =========================================================================
  // BENCH LAMPS & DOMAIN HEADER STRIPS (Instanced Draw Calls)
  // =========================================================================
  useEffect(() => {
    const lampsMesh = benchLampsMeshRef.current;
    const headersMesh = benchHeadersMeshRef.current;

    workbenchDefs.forEach((def, i) => {
      // Lamp atop frame
      if (lampsMesh) {
        _pos.set(def.pos[0], def.pos[1] + 2.58, def.pos[2]);
        _euler.set(0, def.rotationY, 0);
        _rot.setFromEuler(_euler);
        _scale.set(1.0, 1.0, 1.0);
        _mat.compose(_pos, _rot, _scale);
        lampsMesh.setMatrixAt(i, _mat);
      }

      // Domain Header Strip
      if (headersMesh) {
        const cosR = Math.cos(def.rotationY);
        const sinR = Math.sin(def.rotationY);
        const hx = def.pos[0] + 0.49 * sinR;
        const hz = def.pos[2] - 0.49 * cosR;
        _pos.set(hx, def.pos[1] + 2.5, hz);
        _euler.set(0, def.rotationY, 0);
        _rot.setFromEuler(_euler);
        _scale.set(1, 1, 1);
        _mat.compose(_pos, _rot, _scale);
        headersMesh.setMatrixAt(i, _mat);
      }
    });

    if (lampsMesh) {
      lampsMesh.count = workbenchDefs.length;
      lampsMesh.instanceMatrix.needsUpdate = true;
      lampsMesh.computeBoundingSphere();
      lampsMesh.computeBoundingBox();
    }

    if (headersMesh) {
      headersMesh.count = workbenchDefs.length;
      headersMesh.instanceMatrix.needsUpdate = true;
      headersMesh.computeBoundingSphere();
      headersMesh.computeBoundingBox();
    }
  }, [workbenchDefs, _euler, _mat, _pos, _rot, _scale]);

  // =========================================================================
  // INSTANCED PHYSICAL SKILL CARTRIDGES SETUP (1 Draw Call)
  // =========================================================================
  useEffect(() => {
    const mesh = cartridgesMeshRef.current;
    if (!mesh) return;

    let idx = 0;
    workbenchDefs.forEach((def) => {
      const skillCount = def.category.skills.length;
      if (skillCount === 0) return;

      const [bx, by, bz] = def.pos;
      const rotY = def.rotationY;

      const perRow = Math.min(15, Math.max(1, Math.ceil(skillCount / (skillCount > 15 ? 2 : 1))));
      const slotPitch = Math.min(0.18, 2.0 / perRow);

      for (let s = 0; s < skillCount; s++) {
        const row = Math.floor(s / perRow);
        const col = s % perRow;
        const xOffset = (col - (perRow - 1) / 2) * slotPitch;
        const zOffset = 0.2 + (row === 0 ? 0.08 : -0.08);
        const yOffset = by + 1.05;

        const cosR = Math.cos(rotY);
        const sinR = Math.sin(rotY);
        const wx = bx + (xOffset * cosR - zOffset * sinR);
        const wz = bz + (xOffset * sinR + zOffset * cosR);

        _pos.set(wx, yOffset, wz);
        _euler.set(0, rotY, 0);
        _rot.setFromEuler(_euler);
        _scale.set(1, 1, 1);
        _mat.compose(_pos, _rot, _scale);
        mesh.setMatrixAt(idx, _mat);

        idx++;
      }
    });

    mesh.count = idx;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
  }, [workbenchDefs, _euler, _mat, _pos, _rot, _scale]);

  // Sparks Pool Initialization
  useEffect(() => {
    const mesh = sparksMeshRef.current;
    if (!mesh) return;

    for (let i = 0; i < MAX_SPARKS; i++) {
      _pos.set(0, -10, 0);
      _rot.identity();
      _scale.set(0, 0, 0);
      _mat.compose(_pos, _rot, _scale);
      mesh.setMatrixAt(i, _mat);
    }
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.computeBoundingBox();
    if (mesh.boundingSphere) {
      mesh.boundingSphere.center.set(0, 1.5, 0);
      mesh.boundingSphere.radius = 28.0;
    }
  }, [_mat, _pos, _rot, _scale]);

  // =========================================================================
  // ANIMATION LOOP (Conveyor, Bugs, Sparks)
  // =========================================================================
  const CONVEYOR_PALLETS = 14;

  useFrame((state, delta) => {
    const time = state.clock.getElapsedTime();

    // 1. Conveyor Belt Pallets Orbit
    const convMesh = conveyorMeshRef.current;
    if (convMesh) {
      const t = time * 0.05;
      const R = 14.2;
      for (let i = 0; i < CONVEYOR_PALLETS; i++) {
        const phase = (i / CONVEYOR_PALLETS) * Math.PI * 0.85 + (t % (Math.PI * 2));
        const theta = -Math.PI / 2 + Math.sin(phase) * (Math.PI * 0.42);

        const x = Math.cos(theta) * R;
        const z = Math.sin(theta) * R;
        const rotY = Math.atan2(-x, -z);

        _pos.set(x, 0.08, z);
        _euler.set(0, rotY, 0);
        _rot.setFromEuler(_euler);
        _scale.set(1, 1, 1);
        _mat.compose(_pos, _rot, _scale);
        convMesh.setMatrixAt(i, _mat);
      }
      convMesh.instanceMatrix.needsUpdate = true;
      convMesh.computeBoundingSphere();
    }

    // 2. Glitch Bugs Movement & Avoidance
    const bugsMesh = bugsMeshRef.current;
    if (bugsMesh) {
      const pPos = playerPosRef?.current;
      const px = pPos?.x ?? 0;
      const pz = pPos?.z ?? 0;

      for (let i = 0; i < NUM_BUGS; i++) {
        const b = bugData.current[i];

        if (!b.alive) {
          b.respawnTimer -= delta;
          if (b.respawnTimer <= 0) {
            b.alive = true;
            const side = Math.floor(Math.random() * 4);
            if (side === 0) {
              b.x = -24;
              b.z = (Math.random() - 0.5) * 44;
            } else if (side === 1) {
              b.x = 24;
              b.z = (Math.random() - 0.5) * 44;
            } else if (side === 2) {
              b.x = (Math.random() - 0.5) * 44;
              b.z = -24;
            } else {
              b.x = (Math.random() - 0.5) * 44;
              b.z = 24;
            }
          } else {
            _pos.set(0, -10, 0);
            _scale.set(0, 0, 0);
            _mat.compose(_pos, _rot, _scale);
            bugsMesh.setMatrixAt(i, _mat);
            continue;
          }
        }

        if (b.isOnConveyor) {
          b.phase += delta * 0.25;
          b.x = Math.cos(b.phase) * 14.2;
          b.z = Math.sin(b.phase) * 14.2;
          const rotY = Math.atan2(-b.x, -b.z);
          _euler.set(0, rotY, 0);
        } else {
          const dx = b.x - px;
          const dz = b.z - pz;
          const dist = Math.hypot(dx, dz);

          if (dist < 2.5 && dist > 0.001) {
            b.vx = (dx / dist) * 2.2;
            b.vz = (dz / dist) * 2.2;
          } else {
            b.vx += (Math.random() - 0.5) * delta * 4;
            b.vz += (Math.random() - 0.5) * delta * 4;
            const spd = Math.hypot(b.vx, b.vz);
            if (spd > 1.8) {
              b.vx = (b.vx / spd) * 1.8;
              b.vz = (b.vz / spd) * 1.8;
            }
          }

          b.x += b.vx * delta;
          b.z += b.vz * delta;

          if (b.x < -24) {
            b.x = -24;
            b.vx = Math.abs(b.vx);
          }
          if (b.x > 24) {
            b.x = 24;
            b.vx = -Math.abs(b.vx);
          }
          if (b.z < -24) {
            b.z = -24;
            b.vz = Math.abs(b.vz);
          }
          if (b.z > 24) {
            b.z = 24;
            b.vz = -Math.abs(b.vz);
          }

          const rotY = Math.atan2(b.vx, b.vz);
          _euler.set(0, rotY, 0);
        }

        const flicker = 0.85 + Math.sin(time * 20 + i) * 0.25;

        _pos.set(b.x, 0.06, b.z);
        _rot.setFromEuler(_euler);
        _scale.set(flicker, flicker, flicker);
        _mat.compose(_pos, _rot, _scale);
        bugsMesh.setMatrixAt(i, _mat);
      }

      bugsMesh.instanceMatrix.needsUpdate = true;
      bugsMesh.computeBoundingSphere();
    }

    // 3. Sparks Particle Simulation
    const sparksMesh = sparksMeshRef.current;
    if (sparksMesh) {
      for (let i = 0; i < MAX_SPARKS; i++) {
        const s = sparkData.current[i];
        if (s.life > 0) {
          s.life -= delta;
          s.x += s.vx * delta;
          s.y += s.vy * delta;
          s.z += s.vz * delta;
          s.vy -= 9.8 * delta;

          const sc = Math.max(0, s.life * 1.5);
          _pos.set(s.x, Math.max(0.04, s.y), s.z);
          _euler.set(time * 8, time * 6, 0);
          _rot.setFromEuler(_euler);
          _scale.set(sc, sc, sc);
          _mat.compose(_pos, _rot, _scale);
          sparksMesh.setMatrixAt(i, _mat);
        } else {
          _pos.set(0, -10, 0);
          _scale.set(0, 0, 0);
          _mat.compose(_pos, _rot, _scale);
          sparksMesh.setMatrixAt(i, _mat);
        }
      }
      sparksMesh.instanceMatrix.needsUpdate = true;
      sparksMesh.computeBoundingSphere();
      if (sparksMesh.boundingSphere) {
        sparksMesh.boundingSphere.center.set(0, 1.5, 0);
        sparksMesh.boundingSphere.radius = 28.0;
      }
    }
  });

  return (
    <group ref={rootRef} name="TechFoundryDistrict">
      {/* Light Budget: Exactly 3 active point lights */}
      <pointLight
        position={[0, 1.2, -0.4]}
        color="#ff7700"
        intensity={1.8}
        distance={8.0}
        decay={2}
      />
      <pointLight
        position={[2.0, 3.2, 19.5]}
        color="#38bdf8"
        intensity={0.9}
        distance={8.0}
        decay={2}
      />
      <pointLight
        position={[0, 3.5, -9.0]}
        color="#c084fc"
        intensity={1.1}
        distance={10.0}
        decay={2}
      />

      {/* Workshop Platform (56m x 56m) */}
      <RigidBody type="fixed" colliders={false} position={[0, -0.5, 0]}>
        <CuboidCollider args={[28, 0.5, 28]} />
        <mesh receiveShadow material={floorMat} castShadow={false}>
          <boxGeometry args={[56, 1.0, 56]} />
        </mesh>
      </RigidBody>

      {/* Hazard Perimeter Border */}
      <mesh position={[0, 0.02, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[25.8, 27.2, 4]} />
        <meshBasicMaterial
          color="#eab308"
          polygonOffset={true}
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Emissive Floor Guidance Rings (Merged 1 draw call) */}
      <mesh geometry={emissiveFloorGuidesGeom} position={[0, 0, 0]} castShadow={false}>
        <meshBasicMaterial
          color="#f59e0b"
          polygonOffset={true}
          polygonOffsetFactor={-1}
          polygonOffsetUnits={-1}
        />
      </mesh>

      {/* Perimeter Boundary Walls */}
      <RigidBody type="fixed" colliders={false}>
        <CuboidCollider args={[0.6, 5, 28]} position={[-28, 5, 0]} />
        <CuboidCollider args={[0.6, 5, 28]} position={[28, 5, 0]} />
        <CuboidCollider args={[28, 5, 0.6]} position={[0, 5, -28]} />
        <CuboidCollider args={[28, 5, 0.6]} position={[0, 5, 28]} />
        <mesh geometry={perimeterWallsGeom} material={wallMat} receiveShadow castShadow={false} />
      </RigidBody>

      {/* Gantry Steel Trusses */}
      <mesh geometry={gantryTrussesGeom} material={trussMat} castShadow={false} />

      {/* Master Forge Set Dressing (Hearth, Furnace, Crucible, Anvil) */}
      <group ref={forgeRef} position={[0, 0, 0]}>
        <group name="interaction-anchor" position={[0, 0.6, 1.8]} />

        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[2.4, 0.2, 2.4]} position={[0, 0.2, 0]} />
          <CuboidCollider args={[1.4, 1.2, 1.0]} position={[0, 1.4, -0.9]} />
          <CuboidCollider args={[0.6, 0.5, 0.6]} position={[0, 0.5, 0.8]} />
        </RigidBody>

        <mesh geometry={masterForgeGeom} material={forgeMat} castShadow={true} receiveShadow={true} />
        <mesh geometry={masterAnvilGeom} material={anvilMat} castShadow={false} receiveShadow={true} />
      </group>

      {/* PERIODIC TABLE SKILL WALL (Freestanding in Yard Platform, West-Facing) */}
      <SkillWall
        position={[16.5, 0, 2.0]}
        rotationY={-Math.PI / 2}
        dayFactor={dayFactor}
        onInteractionTrigger={onInteractionTrigger}
        onCloseInteraction={onCloseInteraction}
        activeInteraction={activeInteraction}
      />

      {/* Instanced Workbenches */}
      <instancedMesh
        ref={workbenchMeshRef}
        args={[workbenchBaseGeom, workbenchMat, Math.max(1, workbenchDefs.length)]}
        castShadow={true}
        receiveShadow={true}
      />

      {/* Instanced Bench Indicator Lamps */}
      <instancedMesh
        ref={benchLampsMeshRef}
        args={[undefined, undefined, Math.max(1, workbenchDefs.length)]}
        castShadow={false}
      >
        <sphereGeometry args={[0.08, 8, 8]} />
        <meshStandardMaterial color="#22c55e" emissive="#16a34a" emissiveIntensity={2.5} />
      </instancedMesh>

      {/* Instanced Bench Domain Header Strips */}
      <instancedMesh
        ref={benchHeadersMeshRef}
        args={[undefined, benchHeaderMat, Math.max(1, workbenchDefs.length)]}
        castShadow={false}
      >
        <boxGeometry args={[2.8, 0.08, 0.02]} />
      </instancedMesh>

      {/* Instanced Cartridges */}
      <instancedMesh
        ref={cartridgesMeshRef}
        args={[undefined, cartridgeMat, Math.max(1, totalSkillCount)]}
        castShadow={false}
      >
        <boxGeometry args={[0.12, 0.18, 0.06]} />
      </instancedMesh>

      {/* Conveyor Belt */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} castShadow={false}>
        <ringGeometry args={[13.9, 14.5, 32]} />
        <meshStandardMaterial color="#1e293b" metalness={0.8} roughness={0.3} />
      </mesh>

      <instancedMesh
        ref={conveyorMeshRef}
        args={[undefined, conveyorMat, CONVEYOR_PALLETS]}
        castShadow={false}
      >
        <boxGeometry args={[0.6, 0.08, 0.35]} />
      </instancedMesh>

      {/* Instanced Glitch Bugs */}
      <instancedMesh
        ref={bugsMeshRef}
        args={[glitchBugGeom, bugMat, NUM_BUGS]}
        castShadow={false}
      />

      {/* Instanced Sparks Pool */}
      <instancedMesh
        ref={sparksMeshRef}
        args={[undefined, sparkMat, MAX_SPARKS]}
        castShadow={false}
      >
        <boxGeometry args={[0.04, 0.04, 0.04]} />
      </instancedMesh>

      {/* Per-Workbench Colliders & Merged Theme Props */}
      {workbenchDefs.map((def) => {
        const cat = def.category;
        const theme = cat.theme || "default";

        return (
          <group
            key={cat.id}
            position={def.pos}
            rotation={[0, def.rotationY, 0]}
            ref={(node) => {
              if (node) benchRefs.current.set(cat.id, node);
              else benchRefs.current.delete(cat.id);
            }}
          >
            <group name="interaction-anchor" position={[0, 0.6, 1.4]} />

            <RigidBody type="fixed" colliders={false}>
              <CuboidCollider args={[1.6, 0.5, 0.65]} position={[0, 0.5, 0]} />
              <CuboidCollider args={[1.5, 0.8, 0.2]} position={[0, 1.5, -0.55]} />
            </RigidBody>

            {theme === "testing" && (
              <mesh geometry={testingPropsGeom} material={workbenchMat} castShadow={false} />
            )}
            {theme === "network" && (
              <mesh geometry={networkPropsGeom} material={workbenchMat} castShadow={false} />
            )}
            {theme === "compliance" && (
              <mesh geometry={compliancePropsGeom} material={wallMat} castShadow={false} />
            )}
            {theme === "code" && (
              <mesh geometry={codePropsGeom} material={workbenchMat} castShadow={false} />
            )}
            {theme === "tools" && (
              <mesh geometry={toolsPropsGeom} material={workbenchMat} castShadow={false} />
            )}
            {theme === "default" && (
              <mesh geometry={defaultPropsGeom} material={workbenchMat} castShadow={false} />
            )}
          </group>
        );
      })}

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
