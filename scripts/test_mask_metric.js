const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf';

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  // Comms Tower at sunset (df = 0.25 -> t = 0.55643)
  console.log('Loading Comms Tower at sunset (df = 0.25)...');
  await page.goto('http://localhost:3000/world?zone=contact&time=0.55643&freeze=true', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 2000));

  await page.evaluate(() => {
    if (window.__teleportPlayer) {
      window.__teleportPlayer([0, 0.4, 20.0], 0);
    }
    if (window.__forceCompleteArrival) window.__forceCompleteArrival();
  });

  await new Promise(r => setTimeout(r, 1000));

  const result = await page.evaluate(() => {
    const scene = window.__threeScene;
    const THREE = window.__THREE;
    const camera = window.__threeCamera;
    const gl = window.__threeRenderer;

    if (!scene || !THREE || !camera || !gl) {
      return { error: 'Missing components', hasScene: !!scene, hasTHREE: !!THREE, hasCamera: !!camera, hasGL: !!gl };
    }

    const w = 320;
    const h = 180;
    const colorTarget = new THREE.WebGLRenderTarget(w, h);
    const maskTarget = new THREE.WebGLRenderTarget(w, h);

    // 1. Render normal scene into colorTarget
    const prevTarget = gl.getRenderTarget();
    gl.setRenderTarget(colorTarget);
    gl.render(scene, camera);

    const colorPixels = new Uint8Array(w * h * 4);
    gl.readRenderTargetPixels(colorTarget, 0, 0, w, h, colorPixels);

    // 2. Render mask (white meshes, black sky)
    const prevBg = scene.background;
    scene.background = new THREE.Color(0x000000);
    scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

    gl.setRenderTarget(maskTarget);
    gl.render(scene, camera);

    const maskPixels = new Uint8Array(w * h * 4);
    gl.readRenderTargetPixels(maskTarget, 0, 0, w, h, maskPixels);

    // Restore
    scene.overrideMaterial = null;
    scene.background = prevBg;
    gl.setRenderTarget(prevTarget);

    colorTarget.dispose();
    maskTarget.dispose();

    // Analyze non-sky pixels
    const nonSkyLums = [];
    let allLumSum = 0;
    let nearBlackCount = 0;

    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      const r = colorPixels[idx] / 255;
      const g = colorPixels[idx + 1] / 255;
      const b = colorPixels[idx + 2] / 255;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      allLumSum += lum;

      const isMesh = maskPixels[idx] > 128;
      if (isMesh) {
        nonSkyLums.push(lum);
        if (lum < 0.05) {
          nearBlackCount++;
        }
      }
    }

    nonSkyLums.sort((a, b) => a - b);
    const mean = allLumSum / (w * h);
    const nonSkyCount = nonSkyLums.length;
    const nonSkyMean = nonSkyCount > 0 ? nonSkyLums.reduce((s, v) => s + v, 0) / nonSkyCount : 0;
    const p5 = nonSkyCount > 0 ? nonSkyLums[Math.floor(nonSkyCount * 0.05)] : 0;
    const nearBlackShare = nonSkyCount > 0 ? (nearBlackCount / nonSkyCount) * 100 : 0;

    return {
      totalPixels: w * h,
      nonSkyCount,
      skyCount: w * h - nonSkyCount,
      meanLuminance: mean,
      nonSkyMean,
      p5Luminance: p5,
      nearBlackSharePercent: nearBlackShare
    };
  });

  console.log('Baseline Measurement Result:', result);
  await browser.close();
})();
