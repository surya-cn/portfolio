const fs = require('fs');
const path = require('path');

// Locate puppeteer from scratch node_modules
const puppeteerPath = 'C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer';
const puppeteer = require(puppeteerPath);

const ARTIFACTS_DIR = 'C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf';
const BASE_URL = 'http://localhost:3000';

const DISTRICTS = ['city', 'arcade', 'green-valley', 'skills', 'contact'];

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function run() {
  console.log('====================================================');
  console.log('PLAYER PORTAL TRAVEL & MOVEMENT VERIFICATION SUITE');
  console.log('====================================================');

  const browser = await puppeteer.launch({
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-web-security',
      '--use-gl=angle',
      '--use-angle=default',
      '--enable-webgl',
      '--window-size=1280,720',
    ],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  const consoleLogs = [];
  page.on('console', (msg) => {
    const text = msg.text();
    if (text.includes('[?debug=player]')) {
      consoleLogs.push(text);
      console.log('  LOG:', text);
    }
  });

  const results = {
    firstLoads: {},
    transitions: {},
    renderAudit: {},
  };

  // -------------------------------------------------------------------------
  // PART 1: FIRST LOAD OF EACH DISTRICT URL
  // -------------------------------------------------------------------------
  console.log('\n--- PART 1: FIRST LOAD OF EACH DISTRICT URL ---');
  for (const district of DISTRICTS) {
    console.log(`\nTesting First Load: ${district}`);
    const targetUrl = `${BASE_URL}/world?zone=${district}&debug=player&time=day`;
    await page.goto(targetUrl, { waitUntil: 'domcontentloaded' });

    // Wait for canvas
    await page.waitForSelector('canvas', { timeout: 15000 });
    // Wait for arrival beam (1.6s) + 0.5s contract window = 2.2s
    await sleep(2300);

    // Read debug state
    const debugInfo = await page.evaluate(() => {
      return window.__getPlayerDebugInfo ? window.__getPlayerDebugInfo() : null;
    });

    if (!debugInfo) {
      console.error(`FAILED: No debugInfo available for ${district}`);
      continue;
    }

    const firstMat = debugInfo.materials[0] || { opacity: 0, transparent: true };
    console.log(`  State: ${debugInfo.state}`);
    console.log(`  Grounded: ${debugInfo.controller.grounded} (${debugInfo.controller.groundDistance}m)`);
    console.log(`  Sleeping: ${debugInfo.rigidBody.isSleeping}`);
    console.log(`  Opacity: ${firstMat.opacity}, Transparent: ${firstMat.transparent}`);
    console.log(`  Camera Dist: ${debugInfo.camera.distance}m, Yaw: ${debugInfo.camera.yaw}`);

    // Capture screenshot facing away from portal
    const screenshotPath = path.join(ARTIFACTS_DIR, `arrival_facing_${district.replace('-', '_')}.png`);
    await page.screenshot({ path: screenshotPath });
    console.log(`  Saved arrival screenshot: ${screenshotPath}`);

    // Real held-key movement test (Hold KeyW for 2.0s)
    const startPos = [...debugInfo.rigidBody.position];
    console.log(`  Initial Pos: [${startPos.join(', ')}]`);
    console.log(`  Holding KeyW for 2.0s...`);

    await page.keyboard.down('KeyW');
    await sleep(2000);
    await page.keyboard.up('KeyW');
    await sleep(150);

    const endDebugInfo = await page.evaluate(() => {
      return window.__getPlayerDebugInfo ? window.__getPlayerDebugInfo() : null;
    });

    const endPos = endDebugInfo ? endDebugInfo.rigidBody.position : startPos;
    const dx = endPos[0] - startPos[0];
    const dy = endPos[1] - startPos[1];
    const dz = endPos[2] - startPos[2];
    const distanceMoved = Math.sqrt(dx * dx + dz * dz);
    console.log(`  Final Pos: [${endPos.join(', ')}]`);
    console.log(`  Distance Moved in 2s: ${distanceMoved.toFixed(2)}m (dy: ${dy.toFixed(2)}m)`);

    const passed =
      distanceMoved >= 3.0 &&
      firstMat.opacity >= 0.99 &&
      !firstMat.transparent &&
      debugInfo.controller.grounded;

    results.firstLoads[district] = {
      state: debugInfo.state,
      grounded: debugInfo.controller.grounded,
      opacity: firstMat.opacity,
      transparent: firstMat.transparent,
      distanceMoved: Number(distanceMoved.toFixed(2)),
      passed,
    };

    console.log(`  Result: ${passed ? '✅ PASS' : '❌ FAIL'}`);
  }

  // -------------------------------------------------------------------------
  // PART 2: PORTAL TRAVEL ACROSS ORDERED PAIRS OF DISTRICTS
  // -------------------------------------------------------------------------
  console.log('\n--- PART 2: PORTAL TRAVEL ACROSS ORDERED PAIRS ---');
  // We will test transitions across key pairs including all pairs involving Green Valley
  const travelPairs = [
    // Travel into Green Valley from all other 4 districts
    ['city', 'green-valley'],
    ['arcade', 'green-valley'],
    ['skills', 'green-valley'],
    ['contact', 'green-valley'],
    // Travel out of Green Valley to all other 4 districts
    ['green-valley', 'city'],
    ['green-valley', 'arcade'],
    ['green-valley', 'skills'],
    ['green-valley', 'contact'],
    // Inter-district transitions
    ['city', 'arcade'],
    ['arcade', 'skills'],
    ['skills', 'contact'],
    ['contact', 'city'],
  ];

  for (const [fromDistrict, toDistrict] of travelPairs) {
    const pairKey = `${fromDistrict} -> ${toDistrict}`;
    console.log(`\nTesting Transition: ${pairKey}`);

    // Load starting district
    await page.goto(`${BASE_URL}/world?zone=${fromDistrict}&debug=player&time=day`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('canvas', { timeout: 15000 });
    await sleep(1500);

    // Trigger portal transition to target district
    console.log(`  Triggering transition to ${toDistrict}...`);
    await page.evaluate((target) => {
      if (window.__handlePortalTransition) {
        window.__handlePortalTransition(target);
      }
    }, toDistrict);

    // Wait for transition overlay (min 650ms) + arrival beam (1.6s) + 0.5s window = 3.0s
    await sleep(3200);

    const postTravelInfo = await page.evaluate(() => {
      return window.__getPlayerDebugInfo ? window.__getPlayerDebugInfo() : null;
    });

    if (!postTravelInfo) {
      console.error(`FAILED: No debugInfo post-travel for ${pairKey}`);
      results.transitions[pairKey] = { passed: false, error: 'no-debug-info' };
      continue;
    }

    const firstMat = postTravelInfo.materials[0] || { opacity: 0, transparent: true };
    console.log(`  Current District: ${postTravelInfo.district}`);
    console.log(`  State: ${postTravelInfo.state}`);
    console.log(`  Grounded: ${postTravelInfo.controller.grounded} (${postTravelInfo.controller.groundDistance}m)`);
    console.log(`  Opacity: ${firstMat.opacity}, Transparent: ${firstMat.transparent}`);
    console.log(`  Camera Dist: ${postTravelInfo.camera.distance}m`);

    // Test real held-key movement post-travel
    const startPos = [...postTravelInfo.rigidBody.position];
    console.log(`  Holding KeyW for 2.0s...`);
    await page.keyboard.down('KeyW');
    await sleep(2000);
    await page.keyboard.up('KeyW');
    await sleep(150);

    const finalInfo = await page.evaluate(() => {
      return window.__getPlayerDebugInfo ? window.__getPlayerDebugInfo() : null;
    });

    const endPos = finalInfo ? finalInfo.rigidBody.position : startPos;
    const dx = endPos[0] - startPos[0];
    const dz = endPos[2] - startPos[2];
    const distanceMoved = Math.sqrt(dx * dx + dz * dz);
    console.log(`  Distance Moved in 2s post-travel: ${distanceMoved.toFixed(2)}m`);

    const passed =
      postTravelInfo.district === toDistrict &&
      distanceMoved >= 3.0 &&
      firstMat.opacity >= 0.99 &&
      !firstMat.transparent &&
      postTravelInfo.controller.grounded;

    results.transitions[pairKey] = {
      from: fromDistrict,
      to: toDistrict,
      distanceMoved: Number(distanceMoved.toFixed(2)),
      opacity: firstMat.opacity,
      transparent: firstMat.transparent,
      grounded: postTravelInfo.controller.grounded,
      passed,
    };

    console.log(`  Result: ${passed ? '✅ PASS' : '❌ FAIL'}`);
  }

  // -------------------------------------------------------------------------
  // PART 3: RENDER AUDIT ON ALL DISTRICTS
  // -------------------------------------------------------------------------
  console.log('\n--- PART 3: RENDER AUDIT ON ALL DISTRICTS ---');
  for (const district of DISTRICTS) {
    console.log(`\nAuditing Render: ${district}`);
    await page.goto(`${BASE_URL}/world?zone=${district}&debug=render-audit`, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('canvas', { timeout: 15000 });
    await sleep(2500);

    const auditReport = await page.evaluate(() => {
      return window.__runRenderAudit ? window.__runRenderAudit() : null;
    });

    if (auditReport) {
      console.log(`  Pass: ${auditReport.pass}`);
      console.log(`  Failures (${auditReport.failures.length}):`, auditReport.failures);
      results.renderAudit[district] = {
        pass: auditReport.pass,
        failureCount: auditReport.failures.length,
        failures: auditReport.failures,
      };
    } else {
      console.log('  Render audit hook not available or failed');
      results.renderAudit[district] = { pass: false, error: 'no-hook' };
    }
  }

  // Write report artifact
  const finalReportPath = path.join(ARTIFACTS_DIR, 'player_movement_and_travel_report.json');
  fs.writeFileSync(finalReportPath, JSON.stringify({ results, consoleLogs: consoleLogs.slice(-40) }, null, 2));
  console.log(`\nWrote full results artifact to: ${finalReportPath}`);

  await browser.close();
  console.log('\n====================================================');
  console.log('TEST COMPLETE');
  console.log('====================================================');
}

run().catch((err) => {
  console.error('Fatal Test Error:', err);
  process.exit(1);
});
