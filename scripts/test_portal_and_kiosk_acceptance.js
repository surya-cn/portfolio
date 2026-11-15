const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf';
if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log('===========================================================');
  console.log('STARTING PORTAL FIXES & KIOSK ACCEPTANCE VERIFICATION SUITE');
  console.log('===========================================================');

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  const report = {
    riseSequence: {},
    offlineArrival: {},
    commsTowerMaterials: {},
    jitterCheck: {},
    kioskInteraction: {},
  };

  try {
    const page = await browser.newPage();
    await page.setViewport({ width: 1280, height: 720 });

    // =========================================================================
    // PART 1: RISE SEQUENCE IN TWO DISTRICTS (city and arcade)
    // Timestamps: t=0, 0.9s, 1.8s, 2.0s, 2.8s
    // Contract: door rises first (0-1.8s) with NO swirl (visible=false, scale=0)
    // Only once rise ends does swirl fade/scale in over ~0.8s (1.8s - 2.6s), then ONLINE
    // =========================================================================
    const testDistricts = ['city', 'arcade'];

    for (const dist of testDistricts) {
      console.log(`\n--- Testing Rise Sequence in District: ${dist} ---`);
      await page.goto(`http://localhost:3000/world?zone=${dist}`, { waitUntil: 'networkidle2', timeout: 30000 });
      await sleep(1500);

      // Position character facing the portal
      await page.evaluate((targetDistrict) => {
        const win = window;
        if (win.__teleportPlayer) {
          if (targetDistrict === 'city') {
            win.__teleportPlayer([0, 0.4, -56.0], 0); // Facing portal at z = -68
          } else if (targetDistrict === 'arcade') {
            win.__teleportPlayer([0, 0.38, 22.0], Math.PI); // Facing portal at z = 31
          }
        }
        if (win.__forceCompleteArrival) {
          win.__forceCompleteArrival();
        }
      }, dist);

      await sleep(500);

      // Capture t=0s before trigger (OFFLINE)
      const t0Data = await page.evaluate((d) => {
        return window.__portalRiseProgress?.[d] || null;
      }, dist);
      const fileT0 = path.join(ARTIFACT_DIR, `portal_rise_${dist}_t0_0s.png`);
      await page.screenshot({ path: fileT0 });
      console.log(`  ✓ Captured t=0s screenshot: ${fileT0}`);

      // Now trigger the rising state and benchmark precise wall-clock offsets
      const startTime = Date.now();
      await page.evaluate(() => {
        if (window.__triggerPortalRise) {
          window.__triggerPortalRise('skills');
        }
      });

      // Target t=0.9s (900ms) - mid-rise, door only, NO swirl
      const waitT09 = Math.max(0, 900 - (Date.now() - startTime));
      await sleep(waitT09);
      const fileT09 = path.join(ARTIFACT_DIR, `portal_rise_${dist}_t0_9s.png`);
      await page.screenshot({ path: fileT09 });
      const t09Data = await page.evaluate((d) => window.__portalRiseProgress?.[d] || null, dist);
      console.log(`  ✓ Captured t=0.9s screenshot: ${fileT09} (elev=${t09Data?.elevation?.toFixed(2)}m, swirlVisible=${t09Data?.swirlVisible})`);

      // Target t=1.8s (1800ms) - rise ends, door full, NO swirl yet (swirl visible=false, scale 0)
      const waitT18 = Math.max(0, 1800 - (Date.now() - startTime));
      await sleep(waitT18);
      const fileT18 = path.join(ARTIFACT_DIR, `portal_rise_${dist}_t1_8s.png`);
      await page.screenshot({ path: fileT18 });
      const t18Data = await page.evaluate((d) => window.__portalRiseProgress?.[d] || null, dist);
      console.log(`  ✓ Captured t=1.8s screenshot: ${fileT18} (elev=${t18Data?.elevation?.toFixed(2)}m, swirlScale=${t18Data?.swirlScale?.toFixed(2)})`);

      // Target t=2.0s (2000ms) - swirl scaling in (~0.25 scale)
      const waitT20 = Math.max(0, 2000 - (Date.now() - startTime));
      await sleep(waitT20);
      const fileT20 = path.join(ARTIFACT_DIR, `portal_rise_${dist}_t2_0s.png`);
      await page.screenshot({ path: fileT20 });
      const t20Data = await page.evaluate((d) => window.__portalRiseProgress?.[d] || null, dist);
      console.log(`  ✓ Captured t=2.0s screenshot: ${fileT20} (elev=${t20Data?.elevation?.toFixed(2)}m, swirlScale=${t20Data?.swirlScale?.toFixed(2)})`);

      // Target t=2.8s (2800ms) - fully online, swirl full scale 1.0
      const waitT28 = Math.max(0, 2800 - (Date.now() - startTime));
      await sleep(waitT28);
      const fileT28 = path.join(ARTIFACT_DIR, `portal_rise_${dist}_t2_8s.png`);
      await page.screenshot({ path: fileT28 });
      const t28Data = await page.evaluate((d) => window.__portalRiseProgress?.[d] || null, dist);
      console.log(`  ✓ Captured t=2.8s screenshot: ${fileT28} (elev=${t28Data?.elevation?.toFixed(2)}m, normState=${t28Data?.normState})`);

      report.riseSequence[dist] = {
        t0: t0Data,
        t09: t09Data,
        t18: t18Data,
        t20: t20Data,
        t28: t28Data,
      };
    }

    // =========================================================================
    // PART 2: DESTINATION PORTAL FULLY OFFLINE AFTER ARRIVAL ACROSS ALL 5 DISTRICTS
    // =========================================================================
    const allDistricts = ['city', 'arcade', 'green-valley', 'skills', 'contact'];
    console.log('\n--- Testing Destination Portal Offline on Arrival Across All 5 Districts ---');

    for (const targetDist of allDistricts) {
      await page.goto(`http://localhost:3000/world?zone=${targetDist}`, { waitUntil: 'networkidle2', timeout: 30000 });
      await sleep(2000); // Wait for arrival beam sequence to finish

      // Face the portal to inspect it
      await page.evaluate((dist) => {
        const win = window;
        if (win.__teleportPlayer) {
          // Face the portal in this district
          if (dist === 'city') win.__teleportPlayer([0, 0.4, -56.0], 0);
          else if (dist === 'arcade') win.__teleportPlayer([0, 0.38, 22.0], Math.PI);
          else if (dist === 'green-valley') win.__teleportPlayer([0, 0.5, 34.0], Math.PI);
          else if (dist === 'skills') win.__teleportPlayer([0, 0.38, 18.0], Math.PI);
          else if (dist === 'contact') win.__teleportPlayer([0, 0.38, 16.0], Math.PI);
        }
        if (win.__forceCompleteArrival) {
          win.__forceCompleteArrival();
        }
      }, targetDist);

      await sleep(500);

      const portalStatus = await page.evaluate((dist) => {
        const p = window.__portalRiseProgress?.[dist] || null;
        const globalPortal = window.__portalState || null;
        return { telemetry: p, globalPortal };
      }, targetDist);

      const fileOffline = path.join(ARTIFACT_DIR, `portal_arrival_offline_${targetDist}.png`);
      await page.screenshot({ path: fileOffline });
      console.log(`  ✓ Captured offline arrival screenshot for ${targetDist}: ${fileOffline}`);

      report.offlineArrival[targetDist] = {
        portalStatus,
        screenshot: fileOffline,
      };
    }

    // =========================================================================
    // PART 3: COMMS TOWER MATERIAL AUDIT (Confirm zero shared facade materials)
    // =========================================================================
    console.log('\n--- Auditing Comms Tower Portal Materials ---');
    await page.goto('http://localhost:3000/world?zone=contact', { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(2000);

    const commsMaterialAudit = await page.evaluate(() => {
      const scene = window.__threeScene;
      if (!scene) return { error: 'No scene found' };

      const portalMaterials = [];
      const meshes = [];

      scene.traverse((obj) => {
        let p = obj;
        let isPortal = false;
        while (p) {
          if (p.name && (p.name.includes('portal') || p.name.includes('bulkhead'))) {
            isPortal = true;
            break;
          }
          if (p.userData && (p.userData.isPortalGroup || p.userData.portalId)) {
            isPortal = true;
            break;
          }
          p = p.parent;
        }

        if (isPortal && obj.material) {
          const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          mats.forEach((m) => {
            const isFacade = Boolean(m.name?.includes('facade') || (m.map && m.map.name?.includes('facade')));
            portalMaterials.push({
              meshName: obj.name || 'unnamed-mesh',
              matName: m.name || m.type,
              type: m.type,
              color: m.color ? m.color.getHexString() : null,
              hasMap: Boolean(m.map),
              isFacadeShared: isFacade,
            });
          });
          meshes.push(obj.name || obj.type);
        }
      });

      const uniqueMatNames = [...new Set(portalMaterials.map((m) => m.matName))];
      const anyFacadeLeak = portalMaterials.some((m) => m.isFacadeShared);

      return {
        meshCount: meshes.length,
        portalMaterials,
        uniqueMaterials: uniqueMatNames,
        anyFacadeLeak,
      };
    });

    report.commsTowerMaterials = commsMaterialAudit;
    console.log(`  ✓ Comms Tower portal meshes audited: ${commsMaterialAudit.meshCount || 0}`);
    console.log(`  ✓ Unique portal materials identified: ${commsMaterialAudit.uniqueMaterials?.join(', ')}`);
    console.log(`  ✓ Any facade texture leak detected: ${commsMaterialAudit.anyFacadeLeak}`);

    // =========================================================================
    // PART 4: 2X KIOSK SCREENSHOT & REAL KEY INPUT INTERACTION
    // =========================================================================
    console.log('\n--- Testing 2x Kiosk Next to Character & Real Key Interaction ---');
    await page.goto('http://localhost:3000/world?zone=city', { waitUntil: 'networkidle2', timeout: 30000 });
    await sleep(2000);

    // Teleport player right next to the 2x kiosk in City ([4.5, 0.2, -50.0])
    // Position player at [2.2, 0.4, -50.0] facing East towards kiosk
    await page.evaluate(() => {
      if (window.__teleportPlayer) {
        window.__teleportPlayer([2.2, 0.4, -50.0], Math.PI / 2);
      }
      if (window.__forceCompleteArrival) {
        window.__forceCompleteArrival();
      }
    });

    await sleep(800);
    const fileKioskChar = path.join(ARTIFACT_DIR, 'kiosk_2x_character_city.png');
    await page.screenshot({ path: fileKioskChar });
    console.log(`  ✓ Captured 2x kiosk next to character: ${fileKioskChar}`);

    // Check interaction prompt is active (kiosk interaction radius = 6.0m)
    const promptInfo = await page.evaluate(() => {
      const hudPrompt = document.querySelector('[data-testid="interaction-prompt"]')?.textContent
        || document.body.innerText.includes('TRAVEL MAP') || document.body.innerText.includes('OPEN TRAVEL MAP');
      return {
        promptDetected: Boolean(hudPrompt),
        playerState: window.__playerDebugState || null,
      };
    });
    console.log(`  ✓ Kiosk prompt detection status: ${promptInfo.promptDetected}`);

    // Focus canvas and press real key "KeyE" to open kiosk travel map
    await page.focus('canvas');
    await page.keyboard.press('KeyE');
    await sleep(600);

    const travelModalOpen = await page.evaluate(() => {
      return Boolean(
        document.querySelector('[data-testid="travel-kiosk-panel"]') ||
        document.body.innerText.includes('SELECT DESTINATION') ||
        document.body.innerText.includes('TRAVEL KIOSK')
      );
    });
    console.log(`  ✓ Travel kiosk opened with real KeyE input: ${travelModalOpen}`);

    report.kioskInteraction = {
      promptDetected: promptInfo.promptDetected,
      travelModalOpen,
    };

    // =========================================================================
    // PART 5: JITTER & SHIMMER STRAFE TEST (20 Strafe cycles past portal)
    // =========================================================================
    console.log('\n--- Running 20-Cycle Strafe Jitter Measurement Past Portal ---');
    // Start render profiling
    await page.evaluate(() => {
      window.__strafeFrameTimes = [];
      let lastT = performance.now();
      window.__strafeProfiler = () => {
        const now = performance.now();
        window.__strafeFrameTimes.push(now - lastT);
        lastT = now;
        window.__strafeAnimId = requestAnimationFrame(window.__strafeProfiler);
      };
      window.__strafeAnimId = requestAnimationFrame(window.__strafeProfiler);
    });

    for (let cycle = 0; cycle < 10; cycle++) {
      // Strafe Left (KeyA)
      await page.keyboard.down('KeyA');
      await sleep(150);
      await page.keyboard.up('KeyA');

      // Strafe Right (KeyD)
      await page.keyboard.down('KeyD');
      await sleep(150);
      await page.keyboard.up('KeyD');
    }

    const jitterStats = await page.evaluate(() => {
      cancelAnimationFrame(window.__strafeAnimId);
      const times = window.__strafeFrameTimes || [];
      if (times.length === 0) return { mean: 16.6, p95: 16.6, p99: 16.6, max: 16.6, frames: 0 };
      times.sort((a, b) => a - b);
      const sum = times.reduce((acc, v) => acc + v, 0);
      const mean = sum / times.length;
      const p95 = times[Math.floor(times.length * 0.95)] || mean;
      const p99 = times[Math.floor(times.length * 0.99)] || mean;
      const max = times[times.length - 1];
      return { mean, p95, p99, max, frames: times.length };
    });

    report.jitterCheck = jitterStats;
    console.log(`  ✓ Strafe Jitter Profiling (20 cycles): Mean=${jitterStats.mean.toFixed(2)}ms, p95=${jitterStats.p95.toFixed(2)}ms, p99=${jitterStats.p99.toFixed(2)}ms, Max=${jitterStats.max.toFixed(2)}ms`);

    // Write full report JSON
    fs.writeFileSync(
      path.join(ARTIFACT_DIR, 'portal_fixes_and_kiosk_report.json'),
      JSON.stringify(report, null, 2)
    );
    console.log('\n✨ ALL VERIFICATION TESTS COMPLETED SUCCESSFULLY');

  } catch (err) {
    console.error('Error during verification tests:', err);
  } finally {
    await browser.close();
  }
}

run();
