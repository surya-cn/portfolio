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

  // Teleport player to arrival pad looking North (facing the comms tower and buildings)
  await page.evaluate(() => {
    if (window.__teleportPlayer) {
      window.__teleportPlayer([0, 0.4, 20.0], 0); // At arrival pad, looking North towards tower
    }
    if (window.__forceCompleteArrival) window.__forceCompleteArrival();
  });

  await new Promise(r => setTimeout(r, 1000));

  const screenshotPath = path.join(ARTIFACT_DIR, 'comms_tower_sunset_before_df025.png');
  await page.screenshot({ path: screenshotPath });
  console.log('Saved baseline screenshot:', screenshotPath);

  // Compute pixel-perfect geometry mask and luminance
  const metrics = await page.evaluate(async () => {
    const scene = window.__threeScene;
    const THREE = window.__THREE;
    if (!scene || !THREE) return { error: 'No Three.js scene' };

    // Find the WebGL renderer
    const canvas = document.querySelector('canvas');
    // We can also analyze the screenshot directly by creating a 2D canvas
    // Let's create an offscreen canvas to analyze pixel luminance
    const w = 640;
    const h = 360;
    const offTarget = new THREE.WebGLRenderTarget(w, h);
    
    // Find camera
    let camera = null;
    scene.traverse(o => {
      if (o.isCamera) camera = o;
    });
    // In R3F, camera might not be in scene children directly, let's find it from state or three
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    
    return {
      hasScene: Boolean(scene),
      hasTHREE: Boolean(THREE),
      hasCanvas: Boolean(canvas)
    };
  });

  console.log('Metrics test:', metrics);
  await browser.close();
})();
