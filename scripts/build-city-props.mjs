/**
 * Builds the optimized Central Block street-prop assets from Poly Haven (CC0) sources.
 *
 * Sources are NOT committed. Download the 1K glTF / texture / HDRI files from polyhaven.com
 * into a folder laid out like this, then run:
 *
 *   node scripts/build-city-props.mjs <sourceDir>
 *
 *   <sourceDir>/ph_src/modular_street_seating/*.gltf (+ textures/bin)
 *   <sourceDir>/ph_src/concrete_road_barrier/*.gltf  (+ textures/bin)
 *   <sourceDir>/ph_tex/brushed_concrete/brushed_concrete_{diff,nor_gl,arm}_1k.jpg
 *   <sourceDir>/ph_tex/metal_plate/metal_plate_{diff,nor_gl,arm}_1k.jpg
 *   <sourceDir>/ph_tex/{rectangular_facade_tiles_02,concrete_wall_004,concrete_tile_facade,
 *                       asphalt_04,rectangular_paving}/<set>_{diff,nor_gl,arm}_1k.jpg
 *   <sourceDir>/ph_hdri/potsdamer_platz_1k.hdr
 *
 * Outputs (committed):
 *   public/models/city/bench.glb, public/models/city/barrier.glb   (meshopt + WebP 512px)
 *   public/textures/city/<material>_{diff,nor,arm}.webp            (512px, for code-built props)
 *   public/hdri/potsdamer_platz_1k.hdr                             (lighting-only env map)
 *
 * Every asset is reduced to a small triangle budget, single-node, one primitive per material.
 * See CREDITS.md for attribution of each source asset.
 */
import fs from "fs";
import path from "path";
import { NodeIO, getBounds } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import {
  dedup,
  prune,
  weld,
  join,
  simplify,
  textureCompress,
  meshopt,
  transformMesh,
} from "@gltf-transform/functions";
import { MeshoptEncoder, MeshoptSimplifier } from "meshoptimizer";
import sharp from "sharp";

const srcDir = process.argv[2];
if (!srcDir || !fs.existsSync(srcDir)) {
  console.error("Usage: node scripts/build-city-props.mjs <sourceDir>");
  process.exit(1);
}

const ROOT = process.cwd();
const OUT_MODELS = path.join(ROOT, "public/models/city");
const OUT_TEX = path.join(ROOT, "public/textures/city");
const OUT_HDRI = path.join(ROOT, "public/hdri");
for (const d of [OUT_MODELS, OUT_TEX, OUT_HDRI]) fs.mkdirSync(d, { recursive: true });

await MeshoptEncoder.ready;
await MeshoptSimplifier.ready;
const io = new NodeIO()
  .registerExtensions(ALL_EXTENSIONS)
  .registerDependencies({ "meshopt.encoder": MeshoptEncoder });

const TEX_SIZE = 512;

function countTris(doc) {
  let t = 0;
  for (const m of doc.getRoot().listMeshes())
    for (const p of m.listPrimitives()) t += (p.getIndices()?.getCount() ?? 0) / 3;
  return t;
}

/**
 * Keeps only the named nodes, bakes every node's world transform into its mesh,
 * applies an extra transform, and leaves one identity node per mesh at the scene root.
 */
function bakeAndKeep(doc, keepNames, extraMatrix) {
  const root = doc.getRoot();
  const scene = root.listScenes()[0];
  const keep = keepNames ? new Set(keepNames) : null;
  for (const node of root.listNodes()) {
    const mesh = node.getMesh();
    if (!mesh) continue;
    if (keep && !keep.has(node.getName())) {
      node.dispose();
      continue;
    }
    const world = node.getWorldMatrix();
    const m = extraMatrix ? multiply(extraMatrix, world) : world;
    transformMesh(mesh, m);
    node.setTranslation([0, 0, 0]).setRotation([0, 0, 0, 1]).setScale([1, 1, 1]);
    const parent = node.getParentNode();
    if (parent) parent.removeChild(node);
    scene.addChild(node);
  }
  // Remove now-empty grouping nodes
  for (const node of root.listNodes()) {
    if (!node.getMesh() && node.listChildren().length === 0) node.dispose();
  }
}

// Column-major 4x4 multiply (a * b)
function multiply(a, b) {
  const o = new Array(16).fill(0);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 4; k++) o[c * 4 + r] += a[k * 4 + r] * b[c * 4 + k];
  return o;
}

function translationScale(tx, ty, tz, sx, sy, sz) {
  return [sx, 0, 0, 0, 0, sy, 0, 0, 0, 0, sz, 0, tx, ty, tz, 1];
}

async function buildModel({ id, src, keep, ratio, error, transform, out }) {
  const dir = path.join(srcDir, "ph_src", src);
  const gltf = fs.readdirSync(dir).find((n) => n.endsWith(".gltf"));
  const doc = await io.read(path.join(dir, gltf));
  const before = countTris(doc);

  // Pre-pass to measure assembled bounds for recentring
  bakeAndKeep(doc, keep, null);
  const b = getBounds(doc.getRoot().listScenes()[0]);
  const cx = (b.min[0] + b.max[0]) / 2;
  const cz = (b.min[2] + b.max[2]) / 2;
  const minY = b.min[1];
  const t = transform ?? { sx: 1, sy: 1, sz: 1 };
  const recenter = translationScale(-cx * t.sx, -minY * t.sy, -cz * t.sz, t.sx, t.sy, t.sz);
  for (const mesh of doc.getRoot().listMeshes()) transformMesh(mesh, recenter);

  await doc.transform(
    dedup(),
    join({ keepNamed: false }),
    weld(),
    simplify({ simplifier: MeshoptSimplifier, ratio, error, lockBorder: false }),
    prune(),
    // Normal maps keep higher quality; colour / ARM maps compress harder
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [TEX_SIZE, TEX_SIZE], slots: /^normalTexture$/, quality: 92 }),
    textureCompress({ encoder: sharp, targetFormat: "webp", resize: [TEX_SIZE, TEX_SIZE], quality: 82 }),
    meshopt({ encoder: MeshoptEncoder, level: "medium" })
  );

  const after = countTris(doc);
  const file = path.join(OUT_MODELS, out);
  await io.write(file, doc);
  const fb = getBounds(doc.getRoot().listScenes()[0]);
  console.log(
    `${id.padEnd(8)} tris ${before} -> ${after}  size ${fb.max.map((v, i) => (v - fb.min[i]).toFixed(2)).join("x")}m  ` +
      `prims ${doc.getRoot().listMeshes().reduce((a, m) => a + m.listPrimitives().length, 0)}  ${(fs.statSync(file).size / 1024).toFixed(0)} KB`
  );
}

// 1. Modern slatted street bench, assembled from the modular kit as one standalone bench.
//    Length scaled to 75% (x only) so it fits the existing 1.8 m bench slots.
await buildModel({
  id: "bench",
  src: "modular_street_seating",
  keep: ["seat", "seat_back", "back_support_l", "back_support_r", "legs_single", "legs_double", "crossbar", "arm_rest_01", "arm_rest_02"],
  ratio: 0.35,
  error: 0.002,
  transform: { sx: 0.75, sy: 1, sz: 1 },
  out: "bench.glb",
});

// 2. Concrete road barrier (photoscan), heavily simplified; detail is carried by its normal map.
await buildModel({
  id: "barrier",
  src: "concrete_road_barrier",
  keep: null,
  ratio: 0.03,
  error: 0.004,
  out: "barrier.glb",
});

// 3. PBR texture sets: small props at 512 px; large surfaces (facades, road, paving) keep a
//    1024 px colour map for close-up sharpness, with 512 px normal / ARM maps.
const TEXTURE_SETS = [
  { set: "brushed_concrete", diff: TEX_SIZE },
  { set: "metal_plate", diff: TEX_SIZE },
  { set: "rectangular_facade_tiles_02", diff: 1024 },
  { set: "concrete_wall_004", diff: 1024 },
  { set: "concrete_tile_facade", diff: 1024 },
  { set: "asphalt_04", diff: 1024 },
  { set: "rectangular_paving", diff: 1024 },
];
for (const { set, diff } of TEXTURE_SETS) {
  for (const [srcMap, outMap] of [["diff", "diff"], ["nor_gl", "nor"], ["arm", "arm"]]) {
    const src = path.join(srcDir, "ph_tex", set, `${set}_${srcMap}_1k.jpg`);
    const dst = path.join(OUT_TEX, `${set}_${outMap}.webp`);
    const size = outMap === "diff" ? diff : TEX_SIZE;
    await sharp(src).resize(size, size).webp({ quality: outMap === "nor" ? 92 : 82 }).toFile(dst);
    console.log(`texture  ${path.basename(dst)} ${size}px ${(fs.statSync(dst).size / 1024).toFixed(0)} KB`);
  }
}

// 4. Lighting-only HDRI (never shown as background)
const hdr = path.join(srcDir, "ph_hdri", "potsdamer_platz_1k.hdr");
fs.copyFileSync(hdr, path.join(OUT_HDRI, "potsdamer_platz_1k.hdr"));
console.log(`hdri     potsdamer_platz_1k.hdr ${(fs.statSync(hdr).size / 1024).toFixed(0)} KB`);
