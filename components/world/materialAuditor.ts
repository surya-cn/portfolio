import * as THREE from "three";

export interface MaterialAuditViolation {
  name: string;
  type: string;
  colorHex: string;
  luminance: number;
}

export interface MaterialAuditResult {
  totalMaterials: number;
  violations: MaterialAuditViolation[];
  minLuminanceFound: number;
}

export interface LargeSurfaceAuditResult {
  passed: boolean;
  totalMeshesChecked: number;
  largeMeshesCount: number;
  nonFacadeLargeMeshes: Array<{
    name: string;
    parentName: string;
    surfaceArea: number;
    materialType: string;
    colorHex?: string;
    luminance?: number;
    reason: string;
  }>;
}

/**
 * Computes sRGB relative luminance (standard ITU-R BT.709 / WCAG formula):
 * L = 0.2126 * R_srgb + 0.7152 * G_srgb + 0.0722 * B_srgb
 * Converts Three.js internal linear color space values to sRGB first.
 */
export function computeLuminance(color: THREE.Color): number {
  // Convert Three.js internal linear color to sRGB components in [0, 1]
  const r = THREE.MathUtils.clamp(
    color.r <= 0.0031308 ? color.r * 12.92 : 1.055 * Math.pow(Math.max(0, color.r), 1.0 / 2.4) - 0.055,
    0,
    1
  );
  const g = THREE.MathUtils.clamp(
    color.g <= 0.0031308 ? color.g * 12.92 : 1.055 * Math.pow(Math.max(0, color.g), 1.0 / 2.4) - 0.055,
    0,
    1
  );
  const b = THREE.MathUtils.clamp(
    color.b <= 0.0031308 ? color.b * 12.92 : 1.055 * Math.pow(Math.max(0, color.b), 1.0 / 2.4) - 0.055,
    0,
    1
  );

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Traverses an Object3D hierarchy and verifies that no standard material
 * has an albedo color with luminance below minLuminance (default 0.18).
 * Optionally adjusts colors that fall below the threshold so no surface in the city is pure black.
 */
export function auditAndEnforceMinLuminance(
  root: THREE.Object3D,
  minLuminance: number = 0.18,
  autoFix: boolean = true
): MaterialAuditResult {
  const visited = new Set<THREE.Material>();
  const violations: MaterialAuditViolation[] = [];
  let minLuminanceFound = 1.0;

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of materials) {
        if (!mat || visited.has(mat)) continue;
        visited.add(mat);

        // Standard materials with color
        if ("color" in mat && (mat as THREE.MeshStandardMaterial).color) {
          const stdMat = mat as THREE.MeshStandardMaterial;
          const lum = computeLuminance(stdMat.color);
          if (lum < minLuminanceFound) {
            minLuminanceFound = lum;
          }

          if (lum < minLuminance) {
            violations.push({
              name: mat.name || mesh.name || "unnamed_material",
              type: mat.type,
              colorHex: `#${stdMat.color.getHexString()}`,
              luminance: Number(lum.toFixed(4)),
            });

            if (autoFix) {
              if (lum <= 0.0001) {
                // Pure black fallback to finished slate with sRGB L = 0.188 >= 0.18
                stdMat.color.setStyle("#2e3c4f");
              } else {
                const srgbScale = (minLuminance / lum) * 1.05;
                stdMat.color.r = Math.min(1.0, stdMat.color.r * Math.pow(srgbScale, 2.2));
                stdMat.color.g = Math.min(1.0, stdMat.color.g * Math.pow(srgbScale, 2.2));
                stdMat.color.b = Math.min(1.0, stdMat.color.b * Math.pow(srgbScale, 2.2));
              }
              stdMat.needsUpdate = true;
            }
          }
        }
      }
    }
  });

  return {
    totalMaterials: visited.size,
    violations,
    minLuminanceFound: visited.size > 0 ? Number(minLuminanceFound.toFixed(4)) : 1.0,
  };
}

/**
 * Audits all vertical walls, buildings, and enclosures in the scene.
 * Lists every mesh with surface area over 20 square metres that does not use the finished facade material
 * or has luminance below 0.18.
 */
export function auditLargeSurfaces(root: THREE.Object3D): LargeSurfaceAuditResult {
  root.updateMatrixWorld(true);
  const nonFacadeLargeMeshes: LargeSurfaceAuditResult["nonFacadeLargeMeshes"] = [];
  let totalMeshesChecked = 0;
  let largeMeshesCount = 0;

  // Ignore horizontal terrain floors / pavements / roads, foliage, vehicles, props, portals
  const ignoredPatterns = [
    "ground",
    "asphalt",
    "road",
    "sidewalk",
    "crosswalk",
    "paver",
    "billboard",
    "floor-ring",
    "swirl",
    "portal",
    "sky",
    "tree",
    "canopy",
    "foliage",
    "trunk",
    "barrier",
    "fence",
    "vehicle",
    "car",
    "van",
    "wheel",
    "shutter",
    "bench",
    "planter",
    "bin",
    "safety-wall",
    "walkable",
    "invisible",
    "cabinet",
    "kiosk",
  ];

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      totalMeshesChecked++;
      const mesh = obj as THREE.Mesh;

      // Ignore invisible physics/collision walls
      if (mesh.visible === false) return;
      if (mesh.material && !Array.isArray(mesh.material) && mesh.material.visible === false) return;

      // Check if ignored horizontal floor, screen, prop, or vehicle across parent hierarchy
      let isIgnored = false;
      let currObj: THREE.Object3D | null = mesh;
      while (currObj && currObj !== root.parent) {
        const objName = (currObj.name || "").toLowerCase();
        if (ignoredPatterns.some((pat) => objName.includes(pat))) {
          isIgnored = true;
          break;
        }
        currObj = currObj.parent;
      }
      if (isIgnored) return;

      if (mesh.geometry?.type === "ConeGeometry" || mesh.geometry?.type === "CylinderGeometry") {
        return;
      }

      // Compute bounding box dimensions to determine approximate surface area
      const box = new THREE.Box3().setFromObject(mesh);
      const size = new THREE.Vector3();
      box.getSize(size);

      // Exclude flat horizontal planes (y height < 0.25) as ground/terrains
      if (size.y < 0.25 && (size.x > 3 || size.z > 3)) {
        return;
      }

      // Surface area of a 3D box or vertical wall:
      let area = 2 * (size.x * size.y + size.x * size.z + size.y * size.z);
      if (size.z < 0.1) area = size.x * size.y;
      else if (size.x < 0.1) area = size.z * size.y;

      if (area > 20.0) {
        largeMeshesCount++;
        // Verify this mesh uses a facade material (has texture map or tagged isFacadeMaterial)
        const mat = mesh.material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[];
        const primaryMat = Array.isArray(mat) ? mat[0] : mat;

        const isFacade =
          !!primaryMat &&
          ((primaryMat as unknown as { isFacadeMaterial?: boolean }).isFacadeMaterial === true ||
            !!primaryMat.map ||
            (primaryMat.name && primaryMat.name.includes("facade")));

        const lum = primaryMat && "color" in primaryMat && primaryMat.color ? computeLuminance(primaryMat.color) : 1.0;

        if (!isFacade) {
          nonFacadeLargeMeshes.push({
            name: mesh.name || "unnamed_large_mesh",
            parentName: mesh.parent?.name || "root",
            surfaceArea: Number(area.toFixed(2)),
            materialType: primaryMat?.type || "unknown",
            colorHex: primaryMat && "color" in primaryMat && primaryMat.color ? `#${primaryMat.color.getHexString()}` : undefined,
            luminance: Number(lum.toFixed(4)),
            reason: "Missing facade texture/finish material",
          });
        } else if (lum < 0.18) {
          nonFacadeLargeMeshes.push({
            name: mesh.name || "unnamed_large_mesh",
            parentName: mesh.parent?.name || "root",
            surfaceArea: Number(area.toFixed(2)),
            materialType: primaryMat?.type || "unknown",
            colorHex: primaryMat && "color" in primaryMat && primaryMat.color ? `#${primaryMat.color.getHexString()}` : undefined,
            luminance: Number(lum.toFixed(4)),
            reason: `Luminance ${lum.toFixed(4)} < 0.18 threshold`,
          });
        }
      }
    }
  });

  return {
    passed: nonFacadeLargeMeshes.length === 0,
    totalMeshesChecked,
    largeMeshesCount,
    nonFacadeLargeMeshes,
  };
}
