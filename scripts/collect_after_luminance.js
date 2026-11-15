const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf';

// Canonical arrival pad positions facing away from portal / toward district
const DISTRICT_ARRIVAL = {
  city: { pos: [0, 0.4, 18.0], yawA: 0, yawB: Math.PI },
  arcade: { pos: [0, 0.38, 22.0], yawA: 0, yawB: Math.PI },
  'green-valley': { pos: [0, 0.5, 34.0], yawA: 0, yawB: Math.PI },
  skills: { pos: [0, 0.38, 18.0], yawA: 0, yawB: Math.PI },
  contact: { pos: [0, 0.38, 16.0], yawA: 0, yawB: Math.PI },
};

// Target dayFactors and their corresponding t (during dusk/sunset)
const DAY_FACTORS = [
  { df: 0.0, t: 0.75 },
  { df: 0.1, t: 0.60406 },
  { df: 0.25, t: 0.55643 },
  { df: 0.5, t: 0.49998 },
  { df: 0.75, t: 0.44353 },
  { df: 1.0, t: 0.25 },
];

async function measureLuminance(page) {
  return await page.evaluate(() => {
    const scene = window.__threeScene;
    const THREE = window.__THREE;
    const camera = window.__threeCamera;
    const gl = window.__threeRenderer;

    if (!scene || !THREE || !camera || !gl) {
      return { error: 'Missing components' };
    }

    const w = 320;
    const h = 180;
    const colorTarget = new THREE.WebGLRenderTarget(w, h, {
      colorSpace: THREE.SRGBColorSpace,
    });
    const maskTarget = new THREE.WebGLRenderTarget(w, h);

    const prevTarget = gl.getRenderTarget();
    gl.setRenderTarget(colorTarget);
    gl.render(scene, camera);

    const colorPixels = new Uint8Array(w * h * 4);
    gl.readRenderTargetPixels(colorTarget, 0, 0, w, h, colorPixels);

    const prevBg = scene.background;
    const prevFog = scene.fog;
    scene.background = new THREE.Color(0x000000);
    scene.fog = null; // Prevent fog from darkening mask
    scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

    gl.setRenderTarget(maskTarget);
    gl.render(scene, camera);

    const maskPixels = new Uint8Array(w * h * 4);
    gl.readRenderTargetPixels(maskTarget, 0, 0, w, h, maskPixels);

    scene.overrideMaterial = null;
    scene.background = prevBg;
    scene.fog = prevFog;
    gl.setRenderTarget(prevTarget);

    colorTarget.dispose();
    maskTarget.dispose();

    const nonSkyLums = [];
    let allLumSum = 0;
    let nearBlackCount = 0;

    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      const r = colorPixels[idx] / 255;
      const g = colorPixels[idx + 1] / 255;
      const b = colorPixels[idx + 2] / 255;

      // sRGB transfer conversion from linear frame
      const rSrgb = Math.pow(r, 1 / 2.2);
      const gSrgb = Math.pow(g, 1 / 2.2);
      const bSrgb = Math.pow(b, 1 / 2.2);
      const srgbLum = 0.2126 * rSrgb + 0.7152 * gSrgb + 0.0722 * bSrgb;

      allLumSum += srgbLum;

      const isMesh = maskPixels[idx] > 128;
      if (isMesh) {
        nonSkyLums.push(srgbLum);
        if (srgbLum < 0.05) nearBlackCount++;
      }
    }

    nonSkyLums.sort((a, b) => a - b);
    const mean = allLumSum / (w * h);
    const nonSkyCount = nonSkyLums.length;
    const nonSkyMean = nonSkyCount > 0 ? nonSkyLums.reduce((s, v) => s + v, 0) / nonSkyCount : mean;
    const p5 = nonSkyCount > 0 ? nonSkyLums[Math.floor(nonSkyCount * 0.05)] : mean;
    const nearBlackShare = nonSkyCount > 0 ? (nearBlackCount / nonSkyCount) * 100 : 0;

    return {
      meanLuminance: Number(mean.toFixed(4)),
      nonSkyMean: Number(nonSkyMean.toFixed(4)),
      p5Luminance: Number(p5.toFixed(4)),
      nearBlackSharePercent: Number(nearBlackShare.toFixed(2)),
      nonSkyPixelsCount: nonSkyCount,
    };
  });
}

async function run() {
  console.log('===========================================================');
  console.log('COLLECTING AFTER LUMINANCE & SCREENSHOTS ACROSS 5 DISTRICTS');
  console.log('===========================================================');

  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  const afterReport = {};

  try {
    // 1. Capture the 4 required after screenshots:
    // Comms Tower df=0.25
    await page.goto('http://localhost:3000/world?zone=contact&time=0.55643&freeze=true', { waitUntil: 'networkidle2' });
    await page.waitForFunction(() => window.__threeRenderer && window.__threeScene && window.__threeCamera);
    await page.evaluate(() => {
      if (window.__teleportPlayer) window.__teleportPlayer([0, 0.38, 16.0], 0);
      if (window.__forceCompleteArrival) window.__forceCompleteArrival();
    });
    await new Promise(r => setTimeout(r, 1200));
    const ct025 = path.join(ARTIFACT_DIR, 'comms_tower_sunset_after_df025.png');
    await page.screenshot({ path: ct025 });
    console.log('Saved:', ct025);

    // Comms Tower df=0
    await page.goto('http://localhost:3000/world?zone=contact&time=0.75&freeze=true', { waitUntil: 'networkidle2' });
    await page.waitForFunction(() => window.__threeRenderer && window.__threeScene && window.__threeCamera);
    await page.evaluate(() => {
      if (window.__teleportPlayer) window.__teleportPlayer([0, 0.38, 16.0], 0);
      if (window.__forceCompleteArrival) window.__forceCompleteArrival();
    });
    await new Promise(r => setTimeout(r, 1200));
    const ct0 = path.join(ARTIFACT_DIR, 'comms_tower_night_after_df0.png');
    await page.screenshot({ path: ct0 });
    console.log('Saved:', ct0);

    // Tech Foundry df=0.25
    await page.goto('http://localhost:3000/world?zone=skills&time=0.55643&freeze=true', { waitUntil: 'networkidle2' });
    await page.waitForFunction(() => {
      let count = 0;
      if (window.__threeScene) {
        window.__threeScene.traverse((o) => {
          if (o.isMesh && !o.name.includes('Sky')) count++;
        });
      }
      return count > 5;
    });
    await page.evaluate(() => {
      if (window.__teleportPlayer) window.__teleportPlayer([0, 0.38, 18.0], 0);
      if (window.__forceCompleteArrival) window.__forceCompleteArrival();
    });
    await new Promise(r => setTimeout(r, 1200));
    const tf025 = path.join(ARTIFACT_DIR, 'tech_foundry_sunset_after_df025.png');
    await page.screenshot({ path: tf025 });
    console.log('Saved:', tf025);

    // Tech Foundry df=0
    await page.goto('http://localhost:3000/world?zone=skills&time=0.75&freeze=true', { waitUntil: 'networkidle2' });
    await page.waitForFunction(() => {
      let count = 0;
      if (window.__threeScene) {
        window.__threeScene.traverse((o) => {
          if (o.isMesh && !o.name.includes('Sky')) count++;
        });
      }
      return count > 5;
    });
    await page.evaluate(() => {
      if (window.__teleportPlayer) window.__teleportPlayer([0, 0.38, 18.0], 0);
      if (window.__forceCompleteArrival) window.__forceCompleteArrival();
    });
    await new Promise(r => setTimeout(r, 1200));
    const tf0 = path.join(ARTIFACT_DIR, 'tech_foundry_night_after_df0.png');
    await page.screenshot({ path: tf0 });
    console.log('Saved:', tf0);

    // 2. Perform after sweep across all 5 districts
    const districts = ['city', 'arcade', 'green-valley', 'skills', 'contact'];

    for (const dist of districts) {
      afterReport[dist] = {};
      const { pos, yawA, yawB } = DISTRICT_ARRIVAL[dist];

      for (const { df, t } of DAY_FACTORS) {
        await page.goto(`http://localhost:3000/world?zone=${dist}&time=${t}&freeze=true`, { waitUntil: 'networkidle2' });
        await page.waitForFunction(() => {
          let count = 0;
          if (window.__threeScene) {
            window.__threeScene.traverse((o) => {
              if (o.isMesh && !o.name.includes('Sky')) count++;
            });
          }
          return count > 5;
        });

        // Direction A
        await page.evaluate((p, y) => {
          if (window.__teleportPlayer) window.__teleportPlayer(p, y);
          if (window.__forceCompleteArrival) window.__forceCompleteArrival();
        }, pos, yawA);
        await new Promise(r => setTimeout(r, 500));
        const dirA = await measureLuminance(page);

        // Direction B (Opposite)
        await page.evaluate((p, y) => {
          if (window.__teleportPlayer) window.__teleportPlayer(p, y);
        }, pos, yawB);
        await new Promise(r => setTimeout(r, 500));
        const dirB = await measureLuminance(page);

        afterReport[dist][`df_${df}`] = {
          dirA,
          dirB,
          combined: {
            meanLuminance: Number(((dirA.meanLuminance + dirB.meanLuminance) / 2).toFixed(4)),
            nonSkyMean: Number(((dirA.nonSkyMean + dirB.nonSkyMean) / 2).toFixed(4)),
            p5Luminance: Number(Math.min(dirA.p5Luminance, dirB.p5Luminance).toFixed(4)),
            nearBlackSharePercent: Number(((dirA.nearBlackSharePercent + dirB.nearBlackSharePercent) / 2).toFixed(2)),
          }
        };

        const res = afterReport[dist][`df_${df}`].combined;
        console.log(`[After] ${dist} @ df=${df}: Mean=${res.meanLuminance}, p5=${res.p5Luminance}, NearBlack=${res.nearBlackSharePercent}%`);
      }
    }

    fs.writeFileSync(
      path.join(ARTIFACT_DIR, 'after_luminance_report.json'),
      JSON.stringify(afterReport, null, 2)
    );
    console.log('✨ AFTER DATA COLLECTION COMPLETE');

  } catch (err) {
    console.error('Error during after collection:', err);
  } finally {
    await browser.close();
  }
}

run();
