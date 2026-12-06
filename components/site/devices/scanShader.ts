import * as THREE from "three";

/**
 * Inspection scan for the home-page devices: a thin green seam (world Y = uSweep) runs down each
 * device while it holds centre stage. Injected with onBeforeCompile so the studio materials stay intact.
 */

export interface ScanUniforms {
  [key: string]: THREE.IUniform;
  uSweep: THREE.IUniform<number>;
  uFlash: THREE.IUniform<number>;
  uEdge: THREE.IUniform<THREE.Color>;
}

export function createScanUniforms(edge: string): ScanUniforms {
  return { uSweep: { value: 99 }, uFlash: { value: 0 }, uEdge: { value: new THREE.Color(edge) } };
}

const HEAD = /* glsl */ `
uniform float uSweep;
uniform float uFlash;
uniform vec3 uEdge;
varying float vScanY;
`;

/** Patch every material under `root` once. */
export function applyScan(root: THREE.Object3D, uniforms: ScanUniforms) {
  const seen = new Set<THREE.Material>();
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((mat) => {
      if (!mat || seen.has(mat) || mat.userData.scanPatched) return;
      seen.add(mat);
      mat.userData.scanPatched = true;
      mat.onBeforeCompile = (shader) => {
        Object.assign(shader.uniforms, uniforms);
        shader.vertexShader = `${HEAD}\n${shader.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nvScanY = (modelMatrix * vec4(transformed, 1.0)).y;"
        )}`;
        shader.fragmentShader = `${HEAD}\n${shader.fragmentShader.replace(
          "#include <dithering_fragment>",
          `#include <dithering_fragment>
  float scanSeam = (1.0 - smoothstep(0.0, 0.04, abs(vScanY - uSweep))) * uFlash;
  gl_FragColor.rgb += uEdge * scanSeam * 1.8;
  gl_FragColor.a = max(gl_FragColor.a, scanSeam);`
        )}`;
      };
      mat.customProgramCacheKey = () => "site-scan";
      mat.needsUpdate = true;
    });
  });
}
