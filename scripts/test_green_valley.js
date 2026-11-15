const path = require('path');
const fs = require('fs');
const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');

const ARTIFACTS_DIR = 'C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function getScreenshotLuminance(page, buffer) {
  return page.evaluate(async (base64) => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 160;
        c.height = 90;
        const ctx = c.getContext('2d');
        if (!ctx) return resolve(0);
        ctx.drawImage(img, 0, 0, 160, 90);
        const data = ctx.getImageData(0, 0, 160, 90).data;
        let sum = 0;
        const totalPixels = 160 * 90;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i] / 255;
          const g = data[i + 1] / 255;
          const b = data[i + 2] / 255;
          sum += 0.2126 * r + 0.7152 * g + 0.0722 * b;
        }
        resolve(sum / totalPixels);
      };
      img.src = 'data:image/png;base64,' + base64;
    });
  }, buffer.toString('base64'));
}

(async () => {
  console.log('====================================================');
  console.log('GREEN VALLEY DISTRICT ACCEPTANCE & TELEMETRY SUITE');
  console.log('====================================================');

  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,720'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  let perfLogs = [];
  page.on('console', (msg) => {
    const text = msg.text();
    if (text.includes('[PERF]')) {
      perfLogs.push(text);
    }
  });

  try {
    // 1. Load Green Valley in Day mode (time=0.25 = noon, freeze=true)
    console.log('Navigating to Green Valley (Day)...');
    await page.goto('http://localhost:3000/world?zone=green-valley&time=noon&freeze=true&debug=perf', {
      waitUntil: 'networkidle2',
    });

    await sleep(4000);
    await page.keyboard.press('Escape');
    await sleep(500);

    // Screenshot 1: Arrival Pad with Light Beam
    console.log('Capturing Screenshot: Arrival Pad...');
    const arrivalBuf = await page.screenshot();
    const arrivalPath = path.join(ARTIFACTS_DIR, 'green_valley_arrival.png');
    fs.writeFileSync(arrivalPath, arrivalBuf);
    const dayLuminance = await getScreenshotLuminance(page, arrivalBuf);
    console.log(`Saved: ${arrivalPath}`);
    console.log(`Mean Daytime Luminance: ${dayLuminance.toFixed(3)} (Must be 0.35 - 0.60)`);

    // Telemetry & Instanced Mesh Evaluation
    const evalData = await page.evaluate(() => {
      let instancedMeshReport = [];
      if (window.__threeScene) {
        window.__threeScene.traverse((obj) => {
          if (obj.isInstancedMesh) {
            instancedMeshReport.push({
              name: obj.name || obj.geometry?.type || 'InstancedMesh',
              count: obj.count,
              hasBoundingSphere: !!obj.boundingSphere,
              boundingSphereRadius: obj.boundingSphere ? obj.boundingSphere.radius : null,
              hasBoundingBox: !!obj.boundingBox,
            });
          }
        });
      }
      return { instancedMeshReport };
    });

    console.log('\n--- Instanced Mesh Frustum Bounds Audit ---');
    console.log('Instanced Meshes Found:', evalData.instancedMeshReport.length);
    evalData.instancedMeshReport.forEach((m) => {
      console.log(`  - ${m.name} (count: ${m.count}): boundingSphere = ${m.hasBoundingSphere} (radius: ${m.boundingSphereRadius?.toFixed(1)}m), boundingBox = ${m.hasBoundingBox}`);
    });

    const latestPerfLog = perfLogs[perfLogs.length - 1];
    console.log('\nLatest Perf Telemetry:', latestPerfLog);

    // Screenshot 2: Minimap View
    console.log('\nCapturing Screenshot: Minimap...');
    const minimapBuf = await page.screenshot();
    const minimapPath = path.join(ARTIFACTS_DIR, 'green_valley_minimap.png');
    fs.writeFileSync(minimapPath, minimapBuf);
    console.log(`Saved: ${minimapPath}`);

    // Walk north along the trail towards the meadow and pond using real keyboard input
    console.log('\nWalking along the trail (Real key input)...');
    await page.keyboard.down('KeyW');
    await sleep(2500);
    await page.keyboard.up('KeyW');
    await sleep(800);

    // Screenshot 3: Scenic Meadow & Day View
    const dayBuf = await page.screenshot();
    const dayPath = path.join(ARTIFACTS_DIR, 'green_valley_day.png');
    fs.writeFileSync(dayPath, dayBuf);
    console.log(`Saved Day view: ${dayPath}`);

    // Teleport to Pond Shore: (-18, 0.4, 0) looking at pond
    console.log('\nMoving to Pond Shore...');
    await page.evaluate(() => {
      if (window.__teleportPlayer) {
        window.__teleportPlayer([-18, 0.4, 0], 0);
      }
    });
    await sleep(1500);

    const pondBuf = await page.screenshot();
    const pondPath = path.join(ARTIFACTS_DIR, 'green_valley_pond.png');
    fs.writeFileSync(pondPath, pondBuf);
    console.log(`Saved Pond: ${pondPath}`);

    // Move to Gentle Hilltop: (24, 7.5, -20)
    console.log('\nMoving to Gentle Hilltop Summit...');
    await page.evaluate(() => {
      if (window.__teleportPlayer) {
        window.__teleportPlayer([24, 7.5, -20], Math.PI);
      }
    });
    await sleep(1500);

    const hilltopBuf = await page.screenshot();
    const hilltopPath = path.join(ARTIFACTS_DIR, 'green_valley_hilltop.png');
    fs.writeFileSync(hilltopPath, hilltopBuf);
    console.log(`Saved Hilltop: ${hilltopPath}`);

    // Move directly adjacent to Interest Signpost at (3.5, 0.4, 28.5)
    console.log('\nApproaching Interest Signpost (Ethical Hacking / Dog Lover)...');
    await page.evaluate(() => {
      if (window.__teleportPlayer) {
        window.__teleportPlayer([3.5, 0.4, 28.5], 0);
      }
    });
    await sleep(1500);

    // Screenshot approaching signpost with prompt visible
    const signpostApproachBuf = await page.screenshot();
    const signpostApproachPath = path.join(ARTIFACTS_DIR, 'green_valley_signpost_approach.png');
    fs.writeFileSync(signpostApproachPath, signpostApproachBuf);
    console.log(`Saved Signpost approach: ${signpostApproachPath}`);

    // Press REAL 'E' key to open the compact read-only panel
    console.log('Pressing real KeyE to open panel...');
    await page.keyboard.press('KeyE');
    await sleep(800);

    // Screenshot with panel opened
    const signpostModalBuf = await page.screenshot();
    const signpostModalPath = path.join(ARTIFACTS_DIR, 'green_valley_signpost_modal.png');
    fs.writeFileSync(signpostModalPath, signpostModalBuf);
    console.log(`Saved Signpost Modal: ${signpostModalPath}`);

    // Press real 'E' key to close the panel
    console.log('Pressing real KeyE to close panel...');
    await page.keyboard.press('KeyE');
    await sleep(800);

    // Switch to Night mode (time=midnight = 0.75, freeze=true)
    console.log('\nLoading Night Mode (time=midnight)...');
    await page.goto('http://localhost:3000/world?zone=green-valley&time=midnight&freeze=true&debug=perf', {
      waitUntil: 'networkidle2',
    });
    await sleep(4000);
    await page.keyboard.press('Escape');
    await sleep(500);

    const nightBuf = await page.screenshot();
    const nightPath = path.join(ARTIFACTS_DIR, 'green_valley_night.png');
    fs.writeFileSync(nightPath, nightBuf);
    const nightLuminance = await getScreenshotLuminance(page, nightBuf);
    console.log(`Saved Night view: ${nightPath}`);
    console.log(`Mean Nighttime Luminance: ${nightLuminance.toFixed(3)}`);

    console.log('\n✨ ALL GREEN VALLEY VERIFICATION CHECKS & SCREENSHOTS COMPLETED!');
  } catch (err) {
    console.error('Error during Green Valley verification:', err);
  } finally {
    await browser.close();
  }
})();
