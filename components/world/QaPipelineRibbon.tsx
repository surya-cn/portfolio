"use client";

import { useMemo, useRef } from "react";
import * as THREE from "three";
import { useFrame } from "@react-three/fiber";

export interface QaPipelinePoint {
  pos: [number, number, number];
  domainId: string;
  color: string;
}

export interface QaPipelineRibbonProps {
  points: QaPipelinePoint[];
  width?: number;
}

export default function QaPipelineRibbon({ points, width = 0.45 }: QaPipelineRibbonProps) {
  const meshRef = useRef<THREE.Mesh>(null);
  const shaderMatRef = useRef<THREE.ShaderMaterial | null>(null);

  // Generate ribbon strip geometry from path points
  const geometry = useMemo(() => {
    if (!points || points.length < 2) {
      return new THREE.BufferGeometry();
    }

    const halfW = width / 2;
    const vertexCount = points.length * 2;
    const positions = new Float32Array(vertexCount * 3);
    const colors = new Float32Array(vertexCount * 3);
    const uvs = new Float32Array(vertexCount * 2);

    // Compute total approximate path length for normalized U
    let totalLen = 0;
    const segLens: number[] = [0];
    for (let i = 1; i < points.length; i++) {
      const p1 = points[i - 1].pos;
      const p2 = points[i].pos;
      const d = Math.hypot(p2[0] - p1[0], p2[2] - p1[2]);
      totalLen += d;
      segLens.push(totalLen);
    }
    const safeTotalLen = totalLen > 0 ? totalLen : 1;

    for (let i = 0; i < points.length; i++) {
      const p = points[i].pos;
      const c = new THREE.Color(points[i].color);
      const u = segLens[i] / safeTotalLen;

      // Compute 2D tangent in XZ plane
      let tx = 0;
      let tz = 1;

      if (i === 0) {
        const next = points[1].pos;
        tx = next[0] - p[0];
        tz = next[2] - p[2];
      } else if (i === points.length - 1) {
        const prev = points[i - 1].pos;
        tx = p[0] - prev[0];
        tz = p[2] - prev[2];
      } else {
        const prev = points[i - 1].pos;
        const next = points[i + 1].pos;
        tx = next[0] - prev[0];
        tz = next[2] - prev[2];
      }

      const len = Math.hypot(tx, tz);
      if (len > 0.0001) {
        tx /= len;
        tz /= len;
      }

      // Perpendicular normal: (-tz, 0, tx)
      const nx = -tz * halfW;
      const nz = tx * halfW;

      const idxLeft = i * 2;
      const idxRight = i * 2 + 1;

      // Left vertex
      positions[idxLeft * 3] = p[0] - nx;
      positions[idxLeft * 3 + 1] = p[1];
      positions[idxLeft * 3 + 2] = p[2] - nz;

      colors[idxLeft * 3] = c.r;
      colors[idxLeft * 3 + 1] = c.g;
      colors[idxLeft * 3 + 2] = c.b;

      uvs[idxLeft * 2] = u;
      uvs[idxLeft * 2 + 1] = 0.0;

      // Right vertex
      positions[idxRight * 3] = p[0] + nx;
      positions[idxRight * 3 + 1] = p[1];
      positions[idxRight * 3 + 2] = p[2] + nz;

      colors[idxRight * 3] = c.r;
      colors[idxRight * 3 + 1] = c.g;
      colors[idxRight * 3 + 2] = c.b;

      uvs[idxRight * 2] = u;
      uvs[idxRight * 2 + 1] = 1.0;
    }

    // Build triangular indices
    const indices: number[] = [];
    for (let i = 0; i < points.length - 1; i++) {
      const row1 = i * 2;
      const row2 = (i + 1) * 2;

      // Triangle 1
      indices.push(row1, row1 + 1, row2);
      // Triangle 2
      indices.push(row1 + 1, row2 + 1, row2);
    }

    const geom = new THREE.BufferGeometry();
    geom.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    geom.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    geom.setAttribute("uv", new THREE.BufferAttribute(uvs, 2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    geom.computeBoundingSphere();
    return geom;
  }, [points, width]);

  // ShaderMaterial with time uniform for data pulses
  const material = useMemo(() => {
    const mat = new THREE.ShaderMaterial({
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      uniforms: {
        uTime: { value: 0 },
      },
      vertexShader: `
        varying vec2 vUv;
        varying vec3 vColor;
        void main() {
          vUv = uv;
          vColor = color;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vColor;

        void main() {
          // Central luminous core strip
          float centerLine = 1.0 - abs(vUv.y - 0.5) * 2.0;
          centerLine = pow(centerLine, 3.5);

          // Moving data packets/pulses along U
          float pulse = sin(vUv.x * 32.0 - uTime * 4.5);
          pulse = pow(clamp(pulse * 0.5 + 0.5, 0.0, 1.0), 6.0);

          vec3 baseColor = vColor * 0.85 + vec3(centerLine * 0.4);
          vec3 pulseColor = vec3(1.0, 1.0, 1.0) * pulse * 1.6 + vColor * pulse * 1.2;

          vec3 finalColor = baseColor + pulseColor;
          float alpha = clamp(0.75 + centerLine * 0.25 + pulse * 0.25, 0.0, 1.0);

          gl_FragColor = vec4(finalColor, alpha);
        }
      `,
    });
    shaderMatRef.current = mat;
    return mat;
  }, []);

  useFrame((state) => {
    if (shaderMatRef.current) {
      shaderMatRef.current.uniforms.uTime.value = state.clock.getElapsedTime();
    }
  });

  if (points.length < 2) return null;

  return <mesh ref={meshRef} geometry={geometry} material={material} frustumCulled={false} castShadow={false} receiveShadow={false} />;
}
