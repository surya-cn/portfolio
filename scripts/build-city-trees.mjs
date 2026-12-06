/**
 * Builds the street-tree textures from ambientCG CC0 sources.
 *
 *   node scripts/build-city-trees.mjs <sourceDir>
 *
 *   <sourceDir>/acg_src/LeafSet024/LeafSet024_1K-JPG_{Color,Opacity}.jpg
 *   <sourceDir>/acg_src/Bark004/Bark004_1K-JPG_{Color,NormalGL,Roughness,AmbientOcclusion}.jpg
 *
 * Outputs (committed):
 *   public/textures/city/tree_leaves.webp   512 px RGBA leaf-cluster card, composited from the
 *                                           photographed leaves (seeded, reproducible)
 *   public/textures/city/tree_bark_{diff,nor,arm}.webp  512 px
 */
import fs from "fs";
import path from "path";
import sharp from "sharp";

const srcDir = process.argv[2];
if (!srcDir || !fs.existsSync(srcDir)) {
  console.error("Usage: node scripts/build-city-trees.mjs <sourceDir>");
  process.exit(1);
}
const OUT = path.join(process.cwd(), "public/textures/city");
fs.mkdirSync(OUT, { recursive: true });

// Deterministic RNG so the cluster texture is reproducible
let seed = 1337;
const rnd = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296);

// ---------------------------------------------------------------------------
// 1. Cut individual leaves out of the atlas using its opacity map
// ---------------------------------------------------------------------------
const leafDir = path.join(srcDir, "acg_src", "LeafSet024");
const colorPath = path.join(leafDir, "LeafSet024_1K-JPG_Color.jpg");
const alphaPath = path.join(leafDir, "LeafSet024_1K-JPG_Opacity.jpg");
const { data: alpha, info } = await sharp(alphaPath).greyscale().raw().toBuffer({ resolveWithObject: true });
const W = info.width, H = info.height;
const rgba = await sharp(colorPath).joinChannel(await sharp(alphaPath).greyscale().toBuffer()).png().toBuffer();

function ranges(sums, min) {
  const out = [];
  let start = -1;
  sums.forEach((v, i) => {
    if (v > min && start < 0) start = i;
    if (v <= min && start >= 0) { out.push([start, i]); start = -1; }
  });
  if (start >= 0) out.push([start, sums.length]);
  return out.filter(([a, b]) => b - a > 12);
}
const colSums = Array.from({ length: W }, (_, x) => { let s = 0; for (let y = 0; y < H; y++) s += alpha[y * W + x] > 128 ? 1 : 0; return s; });
const leaves = [];
for (const [x0, x1] of ranges(colSums, 0)) {
  const rowSums = Array.from({ length: H }, (_, y) => { let s = 0; for (let x = x0; x < x1; x++) s += alpha[y * W + x] > 128 ? 1 : 0; return s; });
  for (const [y0, y1] of ranges(rowSums, 0)) leaves.push({ left: x0, top: y0, width: x1 - x0, height: y1 - y0 });
}
if (leaves.length === 0) throw new Error("No leaves found in atlas");
const leafPngs = await Promise.all(leaves.map((r) => sharp(rgba).extract(r).png().toBuffer()));
console.log(`leaves   segmented ${leaves.length} leaves from atlas`);

// ---------------------------------------------------------------------------
// 2. Composite a leaf-cluster card: twigs radiating up from the bottom centre
// ---------------------------------------------------------------------------
const S = 512;
// Round clump: twigs radiate from the centre so leaves fill most of the card
const twigs = [];
const twigCount = 7;
for (let t = 0; t < twigCount; t++) {
  const ang = (t / twigCount) * Math.PI * 2 + (rnd() - 0.5) * 0.35;
  const len = S * (0.30 + rnd() * 0.08);
  twigs.push({ x0: S / 2, y0: S / 2, ang, len });
}
const twigSvg = `<svg width="${S}" height="${S}" xmlns="http://www.w3.org/2000/svg">${twigs
  .map((t) => {
    const x1 = t.x0 + Math.cos(t.ang) * t.len, y1 = t.y0 + Math.sin(t.ang) * t.len;
    return `<line x1="${t.x0}" y1="${t.y0}" x2="${x1.toFixed(1)}" y2="${y1.toFixed(1)}" stroke="#4a3a2a" stroke-width="3" stroke-linecap="round"/>`;
  })
  .join("")}</svg>`;

const layers = [{ input: Buffer.from(twigSvg), left: 0, top: 0 }];
const perTwig = 8;
for (const t of twigs) {
  for (let i = 0; i < perTwig; i++) {
    const along = 0.2 + (i / (perTwig - 1)) * 0.85;
    const side = i % 2 === 0 ? 1 : -1;
    const bx = t.x0 + Math.cos(t.ang) * t.len * along;
    const by = t.y0 + Math.sin(t.ang) * t.len * along;
    const leafAng = t.ang + side * (0.7 + rnd() * 0.5);
    const sizePx = Math.round(S * (0.17 + rnd() * 0.06) * (1.1 - along * 0.2));
    const src = leafPngs[Math.floor(rnd() * leafPngs.length)];
    const shade = 0.72 + rnd() * 0.33; // inner leaves darker -> depth
    // Atlas leaves point up (stem at bottom); rotate so the stem sits on the twig
    const deg = ((leafAng + Math.PI / 2) * 180) / Math.PI;
    const leaf = await sharp(src)
      .resize({ height: sizePx })
      .modulate({ brightness: shade, saturation: 0.95 + rnd() * 0.15 })
      .rotate(deg, { background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    const m = await sharp(leaf).metadata();
    const ox = Math.cos(leafAng) * sizePx * 0.45, oy = Math.sin(leafAng) * sizePx * 0.45;
    const left = Math.round(bx + ox - m.width / 2), top = Math.round(by + oy - m.height / 2);
    if (left < -m.width || top < -m.height || left > S || top > S) continue;
    // Crop leaves that overhang the card edge
    const cl = Math.max(0, -left), ct = Math.max(0, -top);
    const cw = Math.min(m.width - cl, S - Math.max(left, 0)), ch = Math.min(m.height - ct, S - Math.max(top, 0));
    if (cw <= 0 || ch <= 0) continue;
    const input = await sharp(leaf).extract({ left: cl, top: ct, width: cw, height: ch }).png().toBuffer();
    layers.push({ input, left: Math.max(left, 0), top: Math.max(top, 0) });
  }
}
const leavesOut = path.join(OUT, "tree_leaves.webp");
await sharp({ create: { width: S, height: S, channels: 4, background: { r: 60, g: 80, b: 40, alpha: 0 } } })
  .composite(layers)
  .webp({ quality: 86, alphaQuality: 95 })
  .toFile(leavesOut);
console.log(`texture  tree_leaves.webp ${(fs.statSync(leavesOut).size / 1024).toFixed(0)} KB (${layers.length - 1} leaves)`);

// ---------------------------------------------------------------------------
// 3. Bark (packed ARM: R = AO, G = roughness, B = metalness 0)
// ---------------------------------------------------------------------------
const barkDir = path.join(srcDir, "acg_src", "Bark004");
const bk = (m) => path.join(barkDir, `Bark004_1K-JPG_${m}.jpg`);
await sharp(bk("Color")).resize(512, 512).webp({ quality: 82 }).toFile(path.join(OUT, "tree_bark_diff.webp"));
await sharp(bk("NormalGL")).resize(512, 512).webp({ quality: 92 }).toFile(path.join(OUT, "tree_bark_nor.webp"));
const ao = await sharp(bk("AmbientOcclusion")).resize(512, 512).greyscale().raw().toBuffer();
const ro = await sharp(bk("Roughness")).resize(512, 512).greyscale().raw().toBuffer();
const arm = Buffer.alloc(512 * 512 * 3);
for (let i = 0; i < 512 * 512; i++) { arm[i * 3] = ao[i]; arm[i * 3 + 1] = ro[i]; arm[i * 3 + 2] = 0; }
await sharp(arm, { raw: { width: 512, height: 512, channels: 3 } }).webp({ quality: 82 }).toFile(path.join(OUT, "tree_bark_arm.webp"));
console.log("texture  tree_bark_{diff,nor,arm}.webp 512px");
