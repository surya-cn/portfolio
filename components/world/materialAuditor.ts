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
 * has an albedo color with luminance below minLuminance (default 0.08).
 * Optionally adjusts colors that fall below the threshold so no surface in the city is pure black.
 */
export function auditAndEnforceMinLuminance(
  root: THREE.Object3D,
  minLuminance: number = 0.08,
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
                // Pure black fallback to neutral slate with sRGB L = 0.09 >= 0.08
                stdMat.color.setStyle("#1a202c");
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
