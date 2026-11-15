"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { ShieldAlert, CheckCircle, AlertTriangle, X, Terminal } from "lucide-react";

export interface RenderAuditRow {
  check: string;
  item: string;
  status: "PASS" | "FAIL" | "INFO";
  details: string;
  severity: "error" | "warn" | "info";
}

export interface DistrictRenderAuditReport {
  district: string;
  timestamp: number;
  totalChecks: number;
  failures: number;
  warnings: number;
  rows: RenderAuditRow[];
}

/**
 * Deduce or read the object kind for a mesh in the world scene.
 * Unrelated kinds that must never share materials: facade, portal, ground, character.
 */
export function getMeshObjectKind(obj: THREE.Object3D): string {
  if (obj.userData?.kind) {
    return String(obj.userData.kind).toLowerCase();
  }

  let curr: THREE.Object3D | null = obj;
  while (curr) {
    if (curr.userData?.kind) {
      return String(curr.userData.kind).toLowerCase();
    }
    const name = (curr.name || "").toLowerCase();
    if (name.includes("character") || name.includes("player") || name.includes("avatar")) {
      return "character";
    }
    if (name.includes("portal") || name.includes("vortex") || name.includes("gate")) {
      return "portal";
    }
    if (
      name.includes("road") ||
      name.includes("ground") ||
      name.includes("terrain") ||
      name.includes("sidewalk") ||
      name.includes("pond") ||
      name.includes("water") ||
      name.includes("heightfield")
    ) {
      return "ground";
    }
    if (
      name.includes("facade") ||
      name.includes("building") ||
      name.includes("tower") ||
      name.includes("shop") ||
      name.includes("window") ||
      name.includes("roof") ||
      name.includes("architecture")
    ) {
      return "facade";
    }
    if (
      name.includes("kiosk") ||
      name.includes("billboard") ||
      name.includes("sign") ||
      name.includes("marker") ||
      name.includes("display") ||
      name.includes("hud")
    ) {
      return "ui";
    }
    curr = curr.parent;
  }

  return "prop";
}

/**
 * Executes the complete 6-point Render Audit against the live Three.js scene graph.
 */
export function performRenderAudit(
  scene: THREE.Scene,
  districtId: string
): DistrictRenderAuditReport {
  const rows: RenderAuditRow[] = [];

  // =========================================================================
  // CHECK 1: InstancedMesh Bounding Volumes
  // InstancedMesh with count > 0 whose bounding sphere is null, radius 0,
  // or does not contain its instances.
  // =========================================================================
  const instancedMeshes: THREE.InstancedMesh[] = [];
  scene.traverse((obj) => {
    if ((obj as THREE.InstancedMesh).isInstancedMesh) {
      instancedMeshes.push(obj as THREE.InstancedMesh);
    }
  });

  for (const im of instancedMeshes) {
    const name = im.name || im.uuid.slice(0, 8);
    if (im.count <= 0) continue;

    // Check if boundingSphere is null or zero
    if (!im.boundingSphere || im.boundingSphere.radius <= 0) {
      rows.push({
        check: "InstancedMesh Bounding",
        item: `InstancedMesh: ${name} (count: ${im.count})`,
        status: "FAIL",
        details: "boundingSphere is null or radius <= 0 (computeBoundingSphere not called after write)",
        severity: "error",
      });
      continue;
    }

    // Verify all instances reside within the boundingSphere
    const mat4 = new THREE.Matrix4();
    const instPos = new THREE.Vector3();
    const instScale = new THREE.Vector3();
    const sphere = im.boundingSphere;
    let outsideCount = 0;
    let maxDistOver = 0;

    for (let i = 0; i < im.count; i++) {
      im.getMatrixAt(i, mat4);
      instScale.setFromMatrixScale(mat4);
      if (instScale.lengthSq() < 0.0001) continue; // Inactive or unspawned particle pool slot

      instPos.setFromMatrixPosition(mat4);
      const dist = sphere.center.distanceTo(instPos);
      if (dist > sphere.radius + 0.05) {
        outsideCount++;
        const over = dist - sphere.radius;
        if (over > maxDistOver) maxDistOver = over;
      }
    }

    if (outsideCount > 0) {
      rows.push({
        check: "InstancedMesh Bounding",
        item: `InstancedMesh: ${name} (count: ${im.count})`,
        status: "FAIL",
        details: `${outsideCount}/${im.count} instances outside boundingSphere (max overshoot: ${maxDistOver.toFixed(2)}m, radius: ${sphere.radius.toFixed(1)}m)`,
        severity: "error",
      });
    } else {
      rows.push({
        check: "InstancedMesh Bounding",
        item: `InstancedMesh: ${name} (count: ${im.count})`,
        status: "PASS",
        details: `boundingSphere verified (radius: ${sphere.radius.toFixed(1)}m, encloses all ${im.count} instances)`,
        severity: "info",
      });
    }
  }

  // =========================================================================
  // CHECK 2: Frustum Culling
  // Meshes with frustumCulled=false (list and justify).
  // =========================================================================
  const noCullMeshes: THREE.Mesh[] = [];
  scene.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj.frustumCulled === false) {
      noCullMeshes.push(obj as THREE.Mesh);
    }
  });

  for (const m of noCullMeshes) {
    const name = m.name || m.uuid.slice(0, 8);
    const parentName = m.parent?.name || "";
    const fullName = `${parentName ? parentName + "/" : ""}${name}`.toLowerCase();

    let justified = false;
    let justification = "";

    if (
      fullName.includes("sky") ||
      fullName.includes("atmosphere") ||
      fullName.includes("dome") ||
      fullName.includes("celestial")
    ) {
      justified = true;
      justification = "Justified: Sky / Atmosphere infinite backdrop";
    } else if (fullName.includes("beam") || fullName.includes("arrival")) {
      justified = true;
      justification = "Justified: Arrival beam extending to world ceiling";
    } else if (
      fullName.includes("compass") ||
      fullName.includes("hud") ||
      fullName.includes("screen") ||
      fullName.includes("minimap")
    ) {
      justified = true;
      justification = "Justified: Screen-space UI / HUD projection";
    } else if (m.userData?.justification) {
      justified = true;
      justification = `Justified: ${m.userData.justification}`;
    } else {
      justification = "Unjustified: frustumCulled=false without documented exception";
    }

    rows.push({
      check: "Frustum Culling",
      item: `${parentName ? parentName + " > " : ""}${name}`,
      status: justified ? "INFO" : "FAIL",
      details: justification,
      severity: justified ? "info" : "error",
    });
  }

  // =========================================================================
  // CHECK 3: Large Near-Coplanar Overlapping Quads (within 0.005m)
  // Large near-coplanar overlapping quads (within 0.005).
  // =========================================================================
  interface FlatMeshInfo {
    mesh: THREE.Mesh;
    name: string;
    bbox: THREE.Box3;
    centerY: number;
    area: number;
    hasPolygonOffset: boolean;
  }

  const flatMeshes: FlatMeshInfo[] = [];

  scene.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    if (!mesh.geometry) return;

    // Skip debug visualizer helper meshes
    let p: THREE.Object3D | null = mesh;
    let isDebug = false;
    while (p) {
      if (p.name && (p.name.includes("debug") || p.name.includes("helper"))) {
        isDebug = true;
        break;
      }
      p = p.parent;
    }
    if (isDebug) return;

    if (!mesh.geometry.boundingBox) {
      mesh.geometry.computeBoundingBox();
    }
    if (!mesh.geometry.boundingBox) return;

    const bbox = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    const sx = bbox.max.x - bbox.min.x;
    const sy = bbox.max.y - bbox.min.y;
    const sz = bbox.max.z - bbox.min.z;

    // Detect horizontal flat surface quads/slabs
    if (sy <= 0.06 && sx * sz >= 0.25) {
      const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
      const hasPolygonOffset = Boolean(mat && (mat as THREE.Material & { polygonOffset?: boolean }).polygonOffset);
      flatMeshes.push({
        mesh,
        name: mesh.name || mesh.uuid.slice(0, 8),
        bbox,
        centerY: (bbox.min.y + bbox.max.y) / 2,
        area: sx * sz,
        hasPolygonOffset,
      });
    }
  });

  for (let i = 0; i < flatMeshes.length; i++) {
    for (let j = i + 1; j < flatMeshes.length; j++) {
      const a = flatMeshes[i];
      const b = flatMeshes[j];

      // If one is descendant of another or part of identical instance, skip
      if (a.mesh === b.mesh) continue;

      const sepY = Math.abs(a.centerY - b.centerY);
      if (sepY < 0.005) {
        // Check horizontal overlap in X/Z
        const xMin = Math.max(a.bbox.min.x, b.bbox.min.x);
        const xMax = Math.min(a.bbox.max.x, b.bbox.max.x);
        const zMin = Math.max(a.bbox.min.z, b.bbox.min.z);
        const zMax = Math.min(a.bbox.max.z, b.bbox.max.z);

        if (xMax > xMin && zMax > zMin) {
          const overlapArea = (xMax - xMin) * (zMax - zMin);
          if (overlapArea >= 0.05) {
            if (a.hasPolygonOffset || b.hasPolygonOffset) {
              rows.push({
                check: "Coplanar Overlap",
                item: `${a.name} <-> ${b.name}`,
                status: "INFO",
                details: `Overlap ${overlapArea.toFixed(2)}m² (sep: ${sepY.toFixed(4)}m) with polygonOffset applied`,
                severity: "info",
              });
            } else {
              rows.push({
                check: "Coplanar Overlap",
                item: `${a.name} <-> ${b.name}`,
                status: "FAIL",
                details: `Coplanar overlap (${overlapArea.toFixed(2)}m², vertical separation ${sepY.toFixed(4)}m < 0.005m without polygonOffset)`,
                severity: "error",
              });
            }
          }
        }
      }
    }
  }

  // =========================================================================
  // CHECK 4: Materials or Textures Used by More Than One Object Kind
  // Never share a material between unrelated object kinds (facade, portal, ground, character).
  // =========================================================================
  const materialKindMap = new Map<
    THREE.Material,
    { kinds: Set<string>; meshes: string[] }
  >();
  const textureKindMap = new Map<
    THREE.Texture,
    { kinds: Set<string>; meshes: string[] }
  >();

  scene.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const kind = getMeshObjectKind(mesh);
    const meshName = mesh.name || mesh.uuid.slice(0, 8);

    const materials = Array.isArray(mesh.material)
      ? mesh.material
      : mesh.material
      ? [mesh.material]
      : [];

    for (const mat of materials) {
      if (!materialKindMap.has(mat)) {
        materialKindMap.set(mat, { kinds: new Set(), meshes: [] });
      }
      const entry = materialKindMap.get(mat)!;
      entry.kinds.add(kind);
      if (!entry.meshes.includes(meshName)) {
        entry.meshes.push(meshName);
      }

      // Check texture sharing
      const matWithMaps = mat as unknown as Record<string, unknown>;
      for (const prop of ["map", "roughnessMap", "normalMap", "metalnessMap"]) {
        const tex = matWithMaps[prop] as THREE.Texture | undefined;
        if (tex && tex.isTexture) {
          if (!textureKindMap.has(tex)) {
            textureKindMap.set(tex, { kinds: new Set(), meshes: [] });
          }
          const texEntry = textureKindMap.get(tex)!;
          texEntry.kinds.add(kind);
          if (!texEntry.meshes.includes(meshName)) {
            texEntry.meshes.push(meshName);
          }
        }
      }
    }
  });

  const UNRELATED_KINDS = ["facade", "portal", "ground", "character"];

  materialKindMap.forEach((entry, mat) => {
    const intersectingKinds = Array.from(entry.kinds).filter((k) =>
      UNRELATED_KINDS.includes(k)
    );
    if (intersectingKinds.length > 1) {
      rows.push({
        check: "Material Sharing",
        item: `Material: ${mat.name || mat.uuid.slice(0, 8)}`,
        status: "FAIL",
        details: `Shared across incompatible kinds: [${intersectingKinds.join(
          ", "
        )}] on meshes: ${entry.meshes.slice(0, 3).join(", ")}`,
        severity: "error",
      });
    }
  });

  textureKindMap.forEach((entry, tex) => {
    const intersectingKinds = Array.from(entry.kinds).filter((k) =>
      UNRELATED_KINDS.includes(k)
    );
    if (intersectingKinds.length > 1) {
      rows.push({
        check: "Texture Sharing",
        item: `Texture: ${tex.name || tex.uuid.slice(0, 8)}`,
        status: "FAIL",
        details: `Shared across incompatible kinds: [${intersectingKinds.join(
          ", "
        )}] on meshes: ${entry.meshes.slice(0, 3).join(", ")}`,
        severity: "error",
      });
    }
  });

  // =========================================================================
  // CHECK 5: Any Portal Mesh Using a Facade Material
  // Any portal mesh using a facade material.
  // =========================================================================
  const facadeMaterials = new Set<THREE.Material>();
  scene.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    if (getMeshObjectKind(mesh) === "facade") {
      const mats = Array.isArray(mesh.material)
        ? mesh.material
        : mesh.material
        ? [mesh.material]
        : [];
      mats.forEach((m) => facadeMaterials.add(m));
    }
  });

  scene.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    if (getMeshObjectKind(mesh) === "portal") {
      const mats = Array.isArray(mesh.material)
        ? mesh.material
        : mesh.material
        ? [mesh.material]
        : [];
      for (const mat of mats) {
        const matName = (mat.name || "").toLowerCase();
        if (matName.includes("facade") || facadeMaterials.has(mat)) {
          rows.push({
            check: "Portal Material",
            item: `Portal: ${mesh.name || mesh.uuid.slice(0, 8)}`,
            status: "FAIL",
            details: `Portal mesh uses facade material "${mat.name || mat.uuid.slice(0, 8)}"`,
            severity: "error",
          });
        }
      }
    }
  });

  // =========================================================================
  // CHECK 6: Any Transparent or Opacity < 1 Material on the Player
  // Any transparent or opacity < 1 material on the player.
  // =========================================================================
  let playerMeshCount = 0;
  scene.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    if (getMeshObjectKind(mesh) === "character") {
      playerMeshCount++;
      const mats = Array.isArray(mesh.material)
        ? mesh.material
        : mesh.material
        ? [mesh.material]
        : [];
      for (const mat of mats) {
        if (mat.transparent === true || mat.opacity < 1.0) {
          rows.push({
            check: "Player Opacity",
            item: `Player Mesh: ${mesh.name || mesh.uuid.slice(0, 8)}`,
            status: "FAIL",
            details: `Material "${mat.name || mat.uuid.slice(0, 8)}" has transparent=${mat.transparent}, opacity=${mat.opacity.toFixed(2)}`,
            severity: "error",
          });
        } else {
          rows.push({
            check: "Player Opacity",
            item: `Player Mesh: ${mesh.name || mesh.uuid.slice(0, 8)}`,
            status: "PASS",
            details: `Fully opaque (opacity: 1.0, transparent: false)`,
            severity: "info",
          });
        }
      }
    }
  });

  if (playerMeshCount === 0) {
    rows.push({
      check: "Player Opacity",
      item: "Player Character",
      status: "INFO",
      details: "Player mesh not mounted in scene graph at audit time",
      severity: "warn",
    });
  }

  // =========================================================================
  // CHECK 7: World-Anchored HTML Elements (Rule 8 / WORLD_RULES.md item 5)
  // No Drei <Html>, CSS2D/3D renderers, or world-coordinate anchored DOM
  // elements may be mounted in the scene. All text in the scene must be
  // physical (name plates, board faces, screens), or in the fixed HUD.
  // =========================================================================
  if (typeof document !== "undefined") {
    // 1. Scan Three.js scene graph for Drei HTML groups or CSS2D/3D objects
    const htmlSceneObjects: THREE.Object3D[] = [];
    scene.traverse((obj) => {
      const name = (obj.name || "").toLowerCase();
      const isHtmlObj =
        Boolean((obj as unknown as { isHtml?: boolean }).isHtml) ||
        Boolean((obj as unknown as { isCSS2DObject?: boolean }).isCSS2DObject) ||
        Boolean((obj as unknown as { isCSS3DObject?: boolean }).isCSS3DObject) ||
        name.includes("drei-html") ||
        (name.includes("html") && !name.includes("geometry"));
      if (isHtmlObj) {
        htmlSceneObjects.push(obj);
      }
    });

    // 2. Scan Canvas container for world-projected DOM elements
    const canvas = document.querySelector("canvas");
    const canvasContainer = canvas ? canvas.parentElement : null;
    const worldAnchoredDomElements: Element[] = [];

    if (canvasContainer) {
      const candidates = Array.from(canvasContainer.children).filter(
        (el) =>
          el.tagName !== "CANVAS" &&
          el.tagName !== "SCRIPT" &&
          !el.hasAttribute("data-fixed-hud")
      );

      for (const el of candidates) {
        const style = el.getAttribute("style") || "";
        const isProjected =
          style.includes("translate3d") ||
          style.includes("matrix3d") ||
          el.classList.contains("r3f-html") ||
          el.hasAttribute("data-drei-html") ||
          el.querySelector("[data-drei-html]") !== null;

        if (isProjected) {
          worldAnchoredDomElements.push(el);
        }
      }
    }

    const totalHtmlCount = htmlSceneObjects.length + worldAnchoredDomElements.length;

    if (totalHtmlCount > 0) {
      rows.push({
        check: "World-Anchored HTML",
        item: `Mounted HTML Elements (${totalHtmlCount})`,
        status: "FAIL",
        details: `Found ${totalHtmlCount} world-anchored HTML elements mounted (scene: ${htmlSceneObjects.length}, DOM: ${worldAnchoredDomElements.length}). All text must be physical 3D meshes or fixed 2D HUD.`,
        severity: "error",
      });
    } else {
      rows.push({
        check: "World-Anchored HTML",
        item: "Zero World-Anchored HTML",
        status: "PASS",
        details: "0 world-anchored HTML elements mounted in scene (all in-world text is physical; HUD is fixed)",
        severity: "info",
      });
    }
  }

  // =========================================================================
  // CHECK 8: Player Character Rig Guard
  // (a) Visible player subtree contains no CylinderGeometry/CapsuleGeometry mesh
  //     outside approved procedural rig parts (neck, arms, thighs, calves).
  // (b) Exactly one character model visible at a time.
  // =========================================================================
  const characterRoots: THREE.Object3D[] = [];
  scene.traverse((obj) => {
    if (
      obj.userData?.kind === "character" &&
      (obj.name === "player-character-root" || obj.name === "player-character-glb")
    ) {
      characterRoots.push(obj);
    }
  });

  const visibleCharacterRoots = characterRoots.filter((cr) => {
    let curr: THREE.Object3D | null = cr;
    while (curr) {
      if (!curr.visible) return false;
      curr = curr.parent;
    }
    return true;
  });

  if (visibleCharacterRoots.length === 1) {
    rows.push({
      check: "Character Rig Guard",
      item: "Visible Character Count",
      status: "PASS",
      details: `Exactly 1 character model visible: "${visibleCharacterRoots[0].name}"`,
      severity: "info",
    });
  } else if (visibleCharacterRoots.length === 0) {
    rows.push({
      check: "Character Rig Guard",
      item: "Visible Character Count",
      status: "FAIL",
      details: `No character model visible in scene graph (found ${characterRoots.length} mounted roots)`,
      severity: "error",
    });
  } else {
    rows.push({
      check: "Character Rig Guard",
      item: "Visible Character Count",
      status: "FAIL",
      details: `Multiple character models visible simultaneously (${visibleCharacterRoots.length}): [${visibleCharacterRoots.map((r) => r.name).join(", ")}]`,
      severity: "error",
    });
  }

  // Check geometries in visible character subtrees
  const approvedParts = new Set(["neck", "arm", "thigh", "calf"]);
  const illegalGeometries: string[] = [];

  for (const root of visibleCharacterRoots) {
    root.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        const mesh = child as THREE.Mesh;
        const geom = mesh.geometry;
        const geomType = geom?.type || "";

        if (geomType === "CylinderGeometry" || geomType === "CapsuleGeometry") {
          const part = (mesh.userData?.rigPart || "").toLowerCase();
          const name = (mesh.name || "").toLowerCase();
          const isApproved =
            approvedParts.has(part) ||
            (part === "" &&
              (name.includes("neck") ||
                name.includes("arm") ||
                name.includes("thigh") ||
                name.includes("calf")));

          if (!isApproved) {
            illegalGeometries.push(
              `Mesh "${mesh.name || mesh.uuid.slice(0, 8)}" with ${geomType} (rigPart: "${part || 'none'}")`
            );
          }
        }
      }
    });
  }

  if (illegalGeometries.length > 0) {
    rows.push({
      check: "Character Rig Guard",
      item: "Approved Rig Geometry",
      status: "FAIL",
      details: `Unapproved CylinderGeometry/CapsuleGeometry detected on character: ${illegalGeometries.join("; ")}`,
      severity: "error",
    });
  } else {
    rows.push({
      check: "Character Rig Guard",
      item: "Approved Rig Geometry",
      status: "PASS",
      details: "Visible character contains no Cylinder/Capsule meshes outside approved rig parts (neck, arms, thighs, calves)",
      severity: "info",
    });
  }

  // Calculate totals
  const failures = rows.filter((r) => r.status === "FAIL").length;
  const warnings = rows.filter((r) => r.severity === "warn").length;

  return {
    district: districtId,
    timestamp: Date.now(),
    totalChecks: rows.length,
    failures,
    warnings,
    rows,
  };
}

/**
 * Three.js In-Canvas controller that runs the render audit on every district mount.
 */
export function RenderAuditController({
  currentDistrict,
}: {
  currentDistrict: string;
}) {
  const { scene, camera } = useThree();
  const resultsRef = useRef<Record<string, DistrictRenderAuditReport>>({});

  const executeAudit = useCallback(
    (distId: string) => {
      const report = performRenderAudit(scene, distId);
      resultsRef.current[distId] = report;

      if (typeof window !== "undefined" && process.env.NEXT_PUBLIC_E2E) {
        const win = window as unknown as {
          __THREE?: typeof THREE;
          __threeScene?: THREE.Scene;
          __threeCamera?: THREE.Camera;
          __renderAuditResults?: Record<string, DistrictRenderAuditReport>;
          __getRenderAuditReport?: (d?: string) => DistrictRenderAuditReport | null;
          __runRenderAudit?: (d?: string) => DistrictRenderAuditReport;
        };
        win.__THREE = THREE;
        win.__threeScene = scene;
        win.__threeCamera = camera;
        win.__renderAuditResults = resultsRef.current;
      }

      // Check if audit output should be printed to console
      const params = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
      const isRenderAuditDebug = params && (params.get("debug") === "render-audit" || params.has("render-audit"));

      if (isRenderAuditDebug || process.env.NODE_ENV === "development") {
        console.log(`\n======================================================`);
        console.log(`RENDER AUDIT REPORT: [${distId.toUpperCase()}]`);
        console.log(`Status: ${report.failures > 0 ? "FAILED ❌" : "PASSED ✅"} (${report.failures} failures across ${report.totalChecks} checks)`);
        console.log(`======================================================`);
        console.table(
          report.rows.map((r) => ({
            Check: r.check,
            Item: r.item,
            Status: r.status,
            Details: r.details,
          }))
        );
      }

      return report;
    },
    [scene]
  );

  useEffect(() => {
    if (!process.env.NEXT_PUBLIC_E2E) return;

    if (typeof window !== "undefined") {
      const win = window as unknown as {
        __THREE?: typeof THREE;
        __threeScene?: THREE.Scene;
        __threeCamera?: THREE.Camera;
        __runRenderAudit?: (d?: string) => DistrictRenderAuditReport;
        __getRenderAuditReport?: (d?: string) => DistrictRenderAuditReport | null;
        __renderAuditResults?: Record<string, DistrictRenderAuditReport>;
      };
      win.__THREE = THREE;
      win.__threeScene = scene;
      win.__threeCamera = camera;
      win.__runRenderAudit = (d) => executeAudit(d || currentDistrict);
      win.__getRenderAuditReport = (d) => resultsRef.current[d || currentDistrict] || null;
      win.__renderAuditResults = resultsRef.current;
    }

    // Delay audit run slightly after district mount to allow instance matrices to settle
    const timer = setTimeout(() => {
      executeAudit(currentDistrict);
    }, 1200);

    return () => clearTimeout(timer);
  }, [currentDistrict, executeAudit, scene]);

  return null;
}

/**
 * Visual Overlay HUD for ?debug=render-audit
 */
export function RenderAuditOverlay({
  currentDistrict,
}: {
  currentDistrict: string;
}) {
  const [isVisible, setIsVisible] = useState(false);
  const [report, setReport] = useState<DistrictRenderAuditReport | null>(null);

  useEffect(() => {
    if (typeof window === "undefined" || !process.env.NEXT_PUBLIC_E2E) return;

    const params = new URLSearchParams(window.location.search);
    const hasAuditDebug = params.get("debug") === "render-audit" || params.has("render-audit");

    if (hasAuditDebug) {
      setIsVisible(true);
    }

    const interval = setInterval(() => {
      const win = window as unknown as {
        __getRenderAuditReport?: (d?: string) => DistrictRenderAuditReport | null;
      };
      if (win.__getRenderAuditReport) {
        const rep = win.__getRenderAuditReport(currentDistrict);
        if (rep) {
          setReport(rep);
        }
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [currentDistrict]);

  if (!isVisible || !report) return null;

  return (
    <div
      data-testid="debug-render-audit-overlay"
      className="fixed bottom-4 left-4 z-[9999] max-w-3xl w-full max-h-[85vh] flex flex-col rounded-2xl border-2 border-[var(--world-ui-accent,#22d3ee)] bg-[var(--world-ui-bg,#0b1220)]/95 backdrop-blur-md shadow-[0_0_50px_rgba(0,0,0,0.9)] text-[var(--world-ui-text,#ffffff)] font-sans select-none overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b border-[var(--world-ui-border,#263349)] bg-[var(--world-ui-surface,#131c2e)] shrink-0">
        <div className="flex items-center gap-2">
          <Terminal className="w-4 h-4 text-[var(--world-ui-accent,#22d3ee)]" />
          <span className="font-heading font-black text-[14px] text-[var(--world-ui-accent,#22d3ee)] uppercase">
            RENDER AUDIT (?debug=render-audit): {report.district}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span
            className={`px-2.5 py-0.5 rounded text-[14px] font-mono font-bold ${
              report.failures > 0
                ? "bg-rose-500/20 text-rose-300 border border-rose-500/40"
                : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/40"
            }`}
          >
            {report.failures > 0 ? `${report.failures} FAILURES` : "ALL CHECKS PASSED"}
          </span>
          <button
            onClick={() => setIsVisible(false)}
            className="p-1 rounded hover:bg-white/10 text-[var(--world-ui-muted,#cbd5e1)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Table Content */}
      <div className="p-3 overflow-y-auto space-y-2 font-mono text-[14px] leading-snug">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-white/10 text-zinc-400 text-[14px] uppercase tracking-wider">
              <th className="py-1.5 px-2">Check</th>
              <th className="py-1.5 px-2">Item</th>
              <th className="py-1.5 px-2">Status</th>
              <th className="py-1.5 px-2">Details</th>
            </tr>
          </thead>
          <tbody>
            {report.rows.map((row, idx) => (
              <tr
                key={idx}
                className={`border-b border-white/5 hover:bg-white/5 ${
                  row.status === "FAIL"
                    ? "bg-rose-950/20 text-rose-200"
                    : row.status === "PASS"
                    ? "text-emerald-200"
                    : "text-zinc-300"
                }`}
              >
                <td className="py-1.5 px-2 font-bold whitespace-nowrap">{row.check}</td>
                <td className="py-1.5 px-2 max-w-[200px] truncate" title={row.item}>
                  {row.item}
                </td>
                <td className="py-1.5 px-2">
                  <span
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[14px] font-bold ${
                      row.status === "FAIL"
                        ? "bg-rose-500/20 text-rose-300 border border-rose-500/30"
                        : row.status === "PASS"
                        ? "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                        : "bg-blue-500/20 text-blue-300 border border-blue-500/30"
                    }`}
                  >
                    {row.status === "FAIL" && <ShieldAlert className="w-3.5 h-3.5" />}
                    {row.status === "PASS" && <CheckCircle className="w-3.5 h-3.5" />}
                    {row.status === "INFO" && <AlertTriangle className="w-3.5 h-3.5" />}
                    {row.status}
                  </span>
                </td>
                <td className="py-1.5 px-2 text-[14px]">{row.details}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
