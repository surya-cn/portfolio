const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');

async function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function parsePerfLog(logText) {
  if (!logText) return null;
  const callsMatch = logText.match(/Calls:\s*(\d+)/);
  const trisMatch = logText.match(/Tris:\s*(\d+)/);
  const lightsMatch = logText.match(/Lights:\s*(\d+)/);
  const geomsMatch = logText.match(/Geoms:\s*(\d+)/);
  const texMatch = logText.match(/Textures:\s*(\d+)/);

  return {
    calls: callsMatch ? parseInt(callsMatch[1], 10) : null,
    triangles: trisMatch ? parseInt(trisMatch[1], 10) : null,
    lights: lightsMatch ? parseInt(lightsMatch[1], 10) : null,
    geometries: geomsMatch ? parseInt(geomsMatch[1], 10) : null,
    textures: texMatch ? parseInt(texMatch[1], 10) : null,
  };
}

async function measureScene(page, label, perfLogs) {
  console.log(`\nMeasuring scene: ${label}...`);
  // Wait 4s for lighting, textures, and postprocessing passes to stabilize
  await sleep(4000);

  const stats = await page.evaluate(async () => {
    // 1. GPU Renderer probe via fresh WebGL context
    let gpuRenderer = 'unknown';
    let isHardware = false;
    try {
      const c = document.createElement('canvas');
      const gl = c.getContext('webgl2') || c.getContext('webgl');
      if (gl) {
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        if (ext) {
          gpuRenderer = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
          const lower = gpuRenderer.toLowerCase();
          const isSoftware = lower.includes('swiftshader') || lower.includes('llvmpipe') || lower.includes('software') || lower.includes('basic render');
          isHardware = !isSoftware;
        }
      }
    } catch (e) {
      gpuRenderer = 'error: ' + String(e);
    }

    // 2. Measure live FPS over 2 seconds
    const fps = await new Promise((resolve) => {
      let frames = 0;
      const start = performance.now();
      function tick() {
        frames++;
        if (performance.now() - start >= 2000) {
          const duration = (performance.now() - start) / 1000;
          resolve(Math.round(frames / duration));
        } else {
          requestAnimationFrame(tick);
        }
      }
      requestAnimationFrame(tick);
    });

    const livePerf = window.__latestPerfData || null;

    return {
      gpuRenderer,
      isHardware,
      fps,
      livePerf,
    };
  });

  const parsedLog = perfLogs.length > 0 ? parsePerfLog(perfLogs[perfLogs.length - 1]) : null;
  stats.parsedLog = parsedLog;
  stats.lastLog = perfLogs.length > 0 ? perfLogs[perfLogs.length - 1] : null;

  return stats;
}

(async () => {
  console.log('====================================================');
  console.log('PERFORMANCE MEASUREMENT RUNNER (HEADED BROWSER)');
  console.log('====================================================');

  const browser = await puppeteer.launch({
    headless: false, // Prefer headed browser as explicitly requested
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1280,800']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });

  await page.evaluateOnNewDocument(() => {
    window.addEventListener('world-perf-update', (e) => {
      window.__latestPerfData = e.detail;
    });
  });

  let perfLogs = [];
  page.on('console', msg => {
    const txt = msg.text();
    if (txt.includes('[PERF]')) {
      perfLogs.push(txt);
    }
  });

  const results = {};

  try {
    // 1. City (Avenue)
    perfLogs = [];
    console.log('Loading City Avenue...');
    await page.goto('http://localhost:3000/world?debug=perf&pos=0,1.2,0', { waitUntil: 'networkidle2' });
    results.cityAvenue = await measureScene(page, 'City (Avenue)', perfLogs);

    // 2. City (Portal Plaza)
    perfLogs = [];
    console.log('Loading City Portal Plaza...');
    await page.goto('http://localhost:3000/world?debug=perf&pos=0,1.2,-56', { waitUntil: 'networkidle2' });
    results.portalPlaza = await measureScene(page, 'City (Portal Plaza)', perfLogs);

    // 3. Arcade District
    perfLogs = [];
    console.log('Loading Arcade District...');
    await page.goto('http://localhost:3000/world?debug=perf&zone=arcade', { waitUntil: 'networkidle2' });
    results.arcade = await measureScene(page, 'Arcade District', perfLogs);

    // 4. Comms Tower District
    perfLogs = [];
    console.log('Loading Comms Tower District...');
    await page.goto('http://localhost:3000/world?debug=perf&zone=contact', { waitUntil: 'networkidle2' });
    results.commsTower = await measureScene(page, 'Comms Tower District', perfLogs);

    console.log('\n====================================================');
    console.log('PERFORMANCE AUDIT RESULTS');
    console.log('====================================================');
    for (const [sceneKey, res] of Object.entries(results)) {
      const calls = res.parsedLog?.calls ?? res.livePerf?.calls ?? 0;
      const tris = res.parsedLog?.triangles ?? res.livePerf?.triangles ?? 0;
      const textures = res.parsedLog?.textures ?? res.livePerf?.textures ?? 0;
      const lights = res.parsedLog?.lights ?? res.livePerf?.lights?.total ?? 0;
      console.log(`\nScene: ${sceneKey}`);
      console.log(`  GPU Renderer: ${res.gpuRenderer} (${res.isHardware ? 'Hardware Accelerated' : 'Software Fallback'})`);
      console.log(`  FPS: ${res.fps}`);
      console.log(`  Draw Calls: ${calls} (Target: < 250) -> ${calls < 250 ? '✅ PASS' : '❌ OVER BUDGET'}`);
      console.log(`  Triangles: ${tris.toLocaleString()} (Target: < 500k) -> ${tris < 500000 ? '✅ PASS' : '❌ OVER BUDGET'}`);
      console.log(`  Texture Memory Count: ${textures}`);
      console.log(`  Active Lights: ${lights} (Target: <= 4 total)`);
      if (res.lastLog) console.log(`  Raw Engine Log: ${res.lastLog}`);
    }

  } catch (err) {
    console.error('Error during measurement:', err);
  } finally {
    await browser.close();
  }
})();
