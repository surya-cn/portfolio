"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const MODE_BY_PATH: Record<string, number> = { "/": 0, "/about": 1, "/projects": 2, "/contact": 3 };

/**
 * Page backgrounds, one full-screen WebGL2 fragment shader (no three.js on pages that don't need it),
 * a different scene per page:
 *  - Home     (0): a level editor's floor grid. Scrolling dollies the camera over it; the pointer
 *                  pans it and lights the cells under the cursor; editor-convention axes.
 *  - About    (1): a topographic contour map: the career as terrain, drifting with the scroll; the
 *                  pointer raises a hill under the cursor.
 *  - Projects (2): an LED dot-matrix wall (a build monitor) with a slow wave running across it;
 *                  the pointer sends a ripple.
 *  - Contact  (3): a transmission: signal rings radiating from a beacon, with a slow radar sweep.
 * Ordered dither on the output so the dark gradients never band. Pauses when the tab is hidden.
 * Reduced motion: one static frame per page, no scroll or pointer response.
 */

const VERT = `#version 300 es
in vec2 p;
void main() { gl_Position = vec4(p, 0.0, 1.0); }`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes;
uniform float uScroll;
uniform vec2 uLook;   // -1..1 pointer, eased
uniform vec2 uPointer; // pointer in pixels (GL coords), -1 when absent
uniform float uTime;
uniform int uMode;
uniform float uDpr;
out vec4 o;

const vec3 GROUND = vec3(0.030, 0.033, 0.040);

float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vnoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash21(i), hash21(i + vec2(1, 0)), u.x), mix(hash21(i + vec2(0, 1)), hash21(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * vnoise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}

vec3 rayDir(vec2 frag) {
  vec2 uv = (frag - 0.5 * uRes) / uRes.y;
  vec3 rd = normalize(vec3(uv, -1.35));
  float pitch = -0.12 + uLook.y * 0.025;
  float yaw = uLook.x * 0.07;
  float cp = cos(pitch), sp = sin(pitch);
  rd = vec3(rd.x, cp * rd.y - sp * rd.z, sp * rd.y + cp * rd.z);
  float cy = cos(yaw), sy = sin(yaw);
  return vec3(cy * rd.x + sy * rd.z, rd.y, -sy * rd.x + cy * rd.z);
}

float gridLine(vec2 p, float scale, float width) {
  vec2 g = p / scale;
  vec2 w = fwidth(g);
  vec2 d = abs(fract(g - 0.5) - 0.5) / max(w, 1e-4);
  float l = 1.0 - min(min(d.x, d.y) / width, 1.0);
  // fade lines out where they get denser than a pixel (no moire at the horizon)
  return l * (1.0 - smoothstep(0.25, 0.6, max(w.x, w.y)));
}

float axisLine(float v, float width) {
  return 1.0 - min(abs(v) / max(fwidth(v), 1e-4) / width, 1.0);
}

vec3 gridScene() {
  vec3 ro = vec3(0.0, 1.45, -uScroll - uTime * 0.12);
  vec3 rd = rayDir(gl_FragCoord.xy);

  vec3 ground = GROUND;
  vec3 haze = vec3(0.075, 0.150, 0.165);
  float hz = exp(-abs(rd.y) * 16.0);
  vec3 col = ground + haze * hz * 0.45;
  // faint sky gradient above the horizon
  col += vec3(0.02, 0.03, 0.04) * smoothstep(0.0, 0.5, rd.y);

  if (rd.y < -0.0005) {
    float t = -ro.y / rd.y;
    vec3 p = ro + rd * t;
    float fade = exp(-t * 0.04);

    // cells under the pointer light up
    float spot = 0.0;
    if (uPointer.x >= 0.0) {
      vec3 md = rayDir(uPointer);
      if (md.y < -0.0005) {
        vec3 mp = ro + md * (-ro.y / md.y);
        vec2 dd = p.xz - mp.xz;
        spot = exp(-dot(dd, dd) * 0.35);
      }
    }

    float minor = gridLine(p.xz, 1.0, 1.0);
    float major = gridLine(p.xz, 5.0, 1.5);
    vec3 lineCol = vec3(0.56, 0.63, 0.70);
    col += lineCol * (minor * 0.11 + major * 0.24) * fade * (1.0 + spot * 3.0);
    // highlighted cell fill under the pointer
    col += vec3(0.36, 1.0, 0.62) * spot * 0.04;

    // editor axes: Z (blue) along the view, X (red) across at the origin
    col += vec3(0.25, 0.45, 1.0) * axisLine(p.x - 6.0, 1.6) * 0.4 * fade;
    col += vec3(1.0, 0.32, 0.32) * axisLine(p.z, 1.6) * 0.4 * fade;

    col = mix(col, ground + haze * 0.45, 1.0 - exp(-t * 0.018));
  }
  return col;
}

// About: contour lines of a drifting noise terrain
vec3 contourScene() {
  vec2 uv = gl_FragCoord.xy / uRes.y;
  vec2 p = uv * 2.4 + vec2(0.0, uScroll * 0.08);
  float h = fbm(p + vec2(uTime * 0.012, uTime * 0.006));
  if (uPointer.x >= 0.0) {
    vec2 d = (gl_FragCoord.xy - uPointer) / uRes.y;
    h += 0.16 * exp(-dot(d, d) * 18.0);
  }
  float lines = h * 16.0;
  float w = fwidth(lines);
  float l = 1.0 - min(abs(fract(lines) - 0.5) / max(w, 1e-4) / 1.1, 1.0);
  float major = step(4.5, mod(floor(lines + 0.5), 5.0));
  vec3 col = GROUND + vec3(0.02, 0.05, 0.06) * smoothstep(0.2, 0.8, h);
  col += vec3(0.42, 0.78, 0.74) * l * (0.07 + 0.11 * major);
  return col;
}

// Projects: LED dot-matrix wall with a travelling wave
vec3 dotScene() {
  float cellPx = 18.0 * uDpr;
  vec2 g = gl_FragCoord.xy / cellPx;
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5;
  float n = fbm(id * 0.06 + vec2(uTime * 0.05, -uScroll * 0.01));
  float wave = smoothstep(0.42, 0.78, n);
  float ripple = 0.0;
  if (uPointer.x >= 0.0) {
    float d = length(gl_FragCoord.xy - uPointer) / (cellPx * 12.0);
    ripple = exp(-d * d * 1.6) * (0.6 + 0.4 * sin(d * 8.0 - uTime * 5.0));
  }
  float r = 0.08 + 0.24 * wave + 0.18 * ripple;
  float d = length(f);
  float aa = fwidth(d) * 1.2;
  float dotMask = 1.0 - smoothstep(r - aa, r + aa, d);
  vec3 lit = mix(vec3(0.22, 0.26, 0.32), vec3(0.49, 0.77, 1.0), clamp(wave * 0.8 + ripple, 0.0, 1.0));
  vec3 col = GROUND + vec3(0.015, 0.02, 0.035) * wave;
  col += lit * dotMask * (0.10 + 0.22 * wave + 0.3 * ripple);
  return col;
}

// Contact: a bundle of voice / signal waveforms flowing across the page. Amplitude swells where
// the pointer is (or to the right of the copy when there is none), like a line picking up a call.
vec3 signalScene() {
  vec2 frag = gl_FragCoord.xy;
  float x = frag.x / uRes.x;
  // upper band, clear of the copy (higher still on portrait screens, behind the title)
  float band = uRes.x < uRes.y ? 0.86 : 0.7;
  float y = (frag.y - uRes.y * (band + uLook.y * 0.015)) / uRes.y;
  float focus = uPointer.x >= 0.0 ? uPointer.x / uRes.x : 0.72;
  float env = exp(-pow((x - focus) * 2.4, 2.0)) * 0.85 + 0.15;
  vec3 col = GROUND + vec3(0.02, 0.05, 0.05) * exp(-abs(y) * 4.0);
  float px = 1.0 / uRes.y;
  for (int i = 0; i < 9; i++) {
    float fi = float(i);
    float k = fi / 8.0;
    float ph = uTime * (0.35 + k * 0.25) + fi * 1.7;
    float w = sin(x * (7.0 + fi * 1.3) + ph) * 0.55
            + sin(x * (17.0 + fi * 2.1) - ph * 1.6) * 0.3
            + sin(x * (41.0 - fi * 3.0) + ph * 2.3) * 0.15;
    float yy = w * env * (0.08 + 0.04 * sin(fi + uTime * 0.2)) * (uRes.x < uRes.y ? 0.6 : 1.0) + (k - 0.5) * 0.04;
    float d = abs(y - yy);
    float line = smoothstep(px * (1.6 * uDpr), 0.0, d);
    float glow = exp(-d * 90.0) * 0.18;
    vec3 tint = mix(vec3(0.36, 1.0, 0.62), vec3(0.49, 0.77, 1.0), k);
    col += tint * (line * (0.07 + 0.15 * env) + glow * env * 0.7);
  }
  return col;
}

void main() {
  vec3 col = uMode == 1 ? contourScene() : uMode == 2 ? dotScene() : uMode == 3 ? signalScene() : gridScene();

  // vignette
  vec2 q = gl_FragCoord.xy / uRes;
  col *= 0.72 + 0.28 * pow(16.0 * q.x * q.y * (1.0 - q.x) * (1.0 - q.y), 0.22);

  // 4x4 ordered (Bayer) dither: no banding in the dark gradient
  int bx = int(mod(gl_FragCoord.x, 4.0));
  int by = int(mod(gl_FragCoord.y, 4.0));
  int idx = bx + by * 4;
  float bayer[16] = float[16](0.0, 8.0, 2.0, 10.0, 12.0, 4.0, 14.0, 6.0, 3.0, 11.0, 1.0, 9.0, 15.0, 7.0, 13.0, 5.0);
  col += (bayer[idx] / 16.0 - 0.5) / 255.0;

  o = vec4(col, 1.0);
}`;

export default function SiteBackdrop() {
  const ref = useRef<HTMLCanvasElement>(null);
  const pathname = usePathname();
  const mode = useRef(MODE_BY_PATH[pathname ?? "/"] ?? 0);
  const redraw = useRef<() => void>(() => {});

  // Switch scenes with a short cross-fade through the page ground
  useEffect(() => {
    const next = MODE_BY_PATH[pathname ?? "/"] ?? 0;
    const c = ref.current;
    if (next === mode.current || !c) {
      mode.current = next;
      return;
    }
    c.style.opacity = "0";
    const id = window.setTimeout(() => {
      mode.current = next;
      redraw.current();
      c.style.opacity = "1";
    }, 260);
    return () => window.clearTimeout(id);
  }, [pathname]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const gl = canvas.getContext("webgl2", { antialias: false, alpha: false, powerPreference: "low-power" });
    if (!gl) return;

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
        console.warn("SiteBackdrop shader:", gl.getShaderInfoLog(s));
        return null;
      }
      return s;
    };
    const vs = compile(gl.VERTEX_SHADER, VERT);
    const fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return;
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const uRes = gl.getUniformLocation(prog, "uRes");
    const uScroll = gl.getUniformLocation(prog, "uScroll");
    const uLook = gl.getUniformLocation(prog, "uLook");
    const uPointer = gl.getUniformLocation(prog, "uPointer");
    const uTime = gl.getUniformLocation(prog, "uTime");
    const uMode = gl.getUniformLocation(prog, "uMode");
    const uDpr = gl.getUniformLocation(prog, "uDpr");

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    let w = 0;
    let h = 0;
    const resize = () => {
      w = Math.round(window.innerWidth * dpr);
      h = Math.round(window.innerHeight * dpr);
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    };
    resize();

    // eased state
    let scroll = window.scrollY;
    let lookX = 0;
    let lookY = 0;
    let tx = 0;
    let ty = 0;
    let px = -1;
    let py = -1;
    let raf = 0;
    let last = performance.now();
    let time = 0;

    const draw = () => {
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uScroll, reduce ? 0 : scroll * 0.006);
      gl.uniform2f(uLook, lookX, lookY);
      gl.uniform2f(uPointer, px, py);
      gl.uniform1f(uTime, reduce ? 0 : time);
      gl.uniform1i(uMode, mode.current);
      gl.uniform1f(uDpr, dpr);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    redraw.current = draw;

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      time += dt;
      const k = 1 - Math.exp(-dt * 6);
      scroll += (window.scrollY - scroll) * k;
      lookX += (tx - lookX) * k;
      lookY += (ty - lookY) * k;
      draw();
      raf = requestAnimationFrame(loop);
    };

    const onPointer = (e: PointerEvent) => {
      tx = (e.clientX / window.innerWidth) * 2 - 1;
      ty = -((e.clientY / window.innerHeight) * 2 - 1);
      px = e.clientX * dpr;
      py = h - e.clientY * dpr;
    };
    const onLeave = () => {
      px = py = -1;
      tx = ty = 0;
    };
    const onVisibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden && !reduce) {
        last = performance.now();
        raf = requestAnimationFrame(loop);
      }
    };
    const onResize = () => {
      resize();
      if (reduce) draw();
    };

    window.addEventListener("resize", onResize);
    if (reduce) {
      draw();
    } else {
      if (finePointer) {
        window.addEventListener("pointermove", onPointer, { passive: true });
        document.documentElement.addEventListener("pointerleave", onLeave);
      }
      document.addEventListener("visibilitychange", onVisibility);
      raf = requestAnimationFrame(loop);
    }
    canvas.dataset.ready = "true";

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      document.removeEventListener("visibilitychange", onVisibility);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
      gl.deleteBuffer(buf);
    };
  }, []);

  return <canvas ref={ref} aria-hidden className="site-backdrop pointer-events-none fixed inset-0 -z-10 h-full w-full transition-opacity duration-300" />;
}
