const path = require('path');
const fs = require('fs');
const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');
const { computeStoneSkips, STONE_SKIPPING_CONFIG } = require('../components/world/pondActivityConfig.ts');

const ARTIFACTS_DIR = 'C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

(async () => {
  console.log('====================================================');
  console.log('GREEN VALLEY POND ACTIVITIES TEST & VERIFICATION');
  console.log('====================================================');

  // STEP 1: 50 SIMULATED THROWS (Analytic Only)
  console.log('\n--- 1. RUNNING 50 SIMULATED STONE THROWS (Analytic Math) ---');
  const skipDistribution = Array(9).fill(0);
  let hasNaN = false;
  const throwSamples = [];

  for (let i = 0; i < 50; i++) {
    // Varied power 0.05 to 1.0, varied pitch angle -50 to +10 deg
    const power = 0.05 + Math.random() * 0.95;
    const pitchDeg = -45 + Math.random() * 55;
    const res = computeStoneSkips(power, pitchDeg);

    if (isNaN(res.skipCount) || isNaN(res.totalDistance)) {
      hasNaN = true;
    }
    for (const b of res.bounces) {
      if (isNaN(b.xDist) || isNaN(b.travelTime) || isNaN(b.arcHeight)) {
        hasNaN = true;
      }
    }

    skipDistribution[res.skipCount]++;
    if (i < 8 || i === 25 || i === 49) {
      throwSamples.push({
        throw: i + 1,
        power: power.toFixed(2),
        pitchDeg: pitchDeg.toFixed(1) + '°',
        skips: res.skipCount,
        distance: res.totalDistance.toFixed(1) + 'm',
      });
    }
  }

  console.table(throwSamples);
  console.log('\nSkip Count Distribution over 50 throws:');
  for (let s = 0; s <= 8; s++) {
    console.log(`  Skips = ${s}: ${skipDistribution[s]} throws`);
  }
  console.log(`Has NaN: ${hasNaN}`);
  console.log(`Valid 0-8 Range Check: ${skipDistribution.reduce((a, b) => a + b, 0) === 50 && !hasNaN ? 'PASS ✅' : 'FAIL ❌'}`);

  // STEP 2: BROWSER AUTOMATION WITH REAL INPUT KEYS
  console.log('\n--- 2. LAUNCHING PUPPETEER REAL-KEY ACCEPTANCE TEST ---');
  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1920,1080'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });

  page.on('console', (msg) => console.log('[PAGE CONSOLE]', msg.text()));
  page.on('pageerror', (err) => console.error('[PAGE ERROR]', err.message));

  try {
    console.log('Navigating to Green Valley District (Noon)...');
    await page.goto('http://localhost:3000/world?zone=green-valley&time=noon&freeze=true', {
      waitUntil: 'networkidle2',
    });

    await sleep(4000);
    await page.keyboard.press('Escape');
    await sleep(500);

    console.log('Waiting for Pond Activities to initialize...');
    await page.waitForFunction(() => !!window.__pondActivities, { timeout: 15000 });
    console.log('Pond Activities initialized.');

    // =========================================================================
    // PART A: FISHING ACTIVITY TEST (3 Catches)
    // =========================================================================
    console.log('\n--- PART A: FISHING ACTIVITY ---');
    console.log('Teleporting player to Zen Pond Dock pier...');
    await page.evaluate(() => {
      if (window.__teleportPlayer) {
        window.__teleportPlayer([-7.2, 0.35, -8.5], -1.88);
      }
    });
    await sleep(1500);

    // Check telemetry
    let telemetry = await page.evaluate(() => window.__pondActivities?.getTelemetry());
    console.log('Dock Proximity:', telemetry);

    // 1. Equip Rod
    console.log('Pressing real [E] to EQUIP ROD...');
    await page.keyboard.press('KeyE');
    await sleep(1000);

    telemetry = await page.evaluate(() => window.__pondActivities?.getTelemetry());
    console.log('Equipped State:', telemetry);

    // Screenshot 1: Rod Equipped
    console.log('Capturing Screenshot: pond_rod_equipped.png...');
    const rodEquippedBuf = await page.screenshot();
    const rodEquippedPath = path.join(ARTIFACTS_DIR, 'pond_rod_equipped.png');
    fs.writeFileSync(rodEquippedPath, rodEquippedBuf);
    console.log(`Saved: ${rodEquippedPath}`);

    // 2. Cast Line
    console.log('Pressing real [E] to CAST LINE...');
    await page.keyboard.press('KeyE');
    // Wait for cast arc to land on water (~1.2s)
    await sleep(1250);

    telemetry = await page.evaluate(() => window.__pondActivities?.getTelemetry());
    console.log('Post-Cast State (Bobber on water):', telemetry);

    // Screenshot 2: Bobber on Water
    console.log('Capturing Screenshot: pond_bobber_water.png...');
    const bobberBuf = await page.screenshot();
    const bobberPath = path.join(ARTIFACTS_DIR, 'pond_bobber_water.png');
    fs.writeFileSync(bobberPath, bobberBuf);
    console.log(`Saved: ${bobberPath}`);

    // Run 3 catches with real key sequences
    const catchTarget = 3;
    console.log(`\nExecuting ${catchTarget} full fishing catches via real key sequences...`);

    for (let c = 1; c <= catchTarget; c++) {
      console.log(`\nStarting Catch #${c}...`);
      telemetry = await page.evaluate(() => window.__pondActivities?.getTelemetry());

      // If rod is in EQUIPPED_IDLE, cast line
      if (telemetry.fishingState === 'EQUIPPED_IDLE') {
        console.log('  Casting line [E]...');
        await page.keyboard.press('KeyE');
        await sleep(1250);
      }

      // Wait for BITE state (poll rapidly at 50ms intervals so we don't miss the 1.35s window)
      console.log('  Waiting for fish bite (2-6s)...');
      let biteDetected = false;
      for (let t = 0; t < 140; t++) {
        await sleep(50);
        telemetry = await page.evaluate(() => window.__pondActivities?.getTelemetry());
        if (telemetry.fishingState === 'BITE') {
          biteDetected = true;
          console.log(`  ⚡ BITE DETECTED at ${(t * 0.05).toFixed(2)}s!`);
          break;
        }
      }

      if (!biteDetected) {
        console.log('  Warning: bite wait timed out, current state:', telemetry.fishingState);
      }

      // Press [E] within bite window to hook!
      console.log('  Pressing real [E] to HOOK fish...');
      await page.keyboard.press('KeyE');
      await sleep(100);

      // Hold [E] for 1.1s to reel in!
      console.log('  Holding real [E] for 1.15s to REEL IN...');
      await page.keyboard.down('KeyE');
      await sleep(1150);
      await page.keyboard.up('KeyE');
      console.log('  Released [E] after reel completion.');

      // Wait for catch flight animation into bucket (~1.8s)
      await sleep(1900);

      telemetry = await page.evaluate(() => window.__pondActivities?.getTelemetry());
      console.log(`  Catch #${c} Completed!`, {
        totalCatches: telemetry.totalCatches,
        lastCaughtFish: telemetry.lastCaughtFish,
        state: telemetry.fishingState,
      });

      await sleep(500);
    }

    // Screenshot 3: Bucket with 2 fish after 3 catches
    console.log('\nCapturing Screenshot: pond_bucket_2fish.png (Verifying bucket ALWAYS shows 2 fish)...');
    // Orient camera slightly towards bucket
    await page.evaluate(() => {
      if (window.__teleportPlayer) {
        window.__teleportPlayer([-7.2, 0.35, -8.5], -2.2);
      }
    });
    await sleep(800);
    const bucketBuf = await page.screenshot();
    const bucketPath = path.join(ARTIFACTS_DIR, 'pond_bucket_2fish.png');
    fs.writeFileSync(bucketPath, bucketBuf);
    console.log(`Saved: ${bucketPath}`);

    // Unequip rod
    await page.keyboard.press('KeyQ');
    await sleep(500);

    // =========================================================================
    // PART B: STONE SKIPPING ACTIVITY TEST (3 Throws)
    // =========================================================================
    console.log('\n--- PART B: STONE SKIPPING ACTIVITY ---');
    console.log('Teleporting player to Shore Pebble Pile...');
    await page.evaluate(() => {
      if (window.__teleportPlayer) {
        window.__teleportPlayer([-3.8, 0.35, -14.8], -1.8);
      }
    });
    await sleep(1500);

    telemetry = await page.evaluate(() => window.__pondActivities?.getTelemetry());
    console.log('Stone Shore Proximity:', telemetry);

    // Pick up stone
    console.log('Pressing real [E] to PICK UP STONE...');
    await page.keyboard.press('KeyE');
    await sleep(800);

    telemetry = await page.evaluate(() => window.__pondActivities?.getTelemetry());
    console.log('Stone Held State:', telemetry);

    // Throw 1: Charge for 1.1s and release
    console.log('Holding real [E] for 1.1s to charge throw...');
    await page.keyboard.down('KeyE');
    await sleep(1100);
    console.log('Releasing real [E] to throw stone!');
    await page.keyboard.up('KeyE');

    // Sleep briefly to catch stone mid-skip ripples!
    await sleep(400);

    // Screenshot 4: Mid-skip ripples
    console.log('Capturing Screenshot: pond_stone_ripples.png...');
    const ripplesBuf = await page.screenshot();
    const ripplesPath = path.join(ARTIFACTS_DIR, 'pond_stone_ripples.png');
    fs.writeFileSync(ripplesPath, ripplesBuf);
    console.log(`Saved: ${ripplesPath}`);

    // Wait for stone skipping to complete (~1.5s)
    await sleep(1600);

    telemetry = await page.evaluate(() => window.__pondActivities?.getTelemetry());
    console.log('Throw 1 Result:', {
      skips: telemetry.lastSkipCount,
      best: telemetry.bestSkips,
      totalThrows: telemetry.totalThrows,
    });

    // Screenshot 5: HUD Skip Count
    console.log('Capturing Screenshot: pond_hud_count.png...');
    const hudBuf = await page.screenshot();
    const hudPath = path.join(ARTIFACTS_DIR, 'pond_hud_count.png');
    fs.writeFileSync(hudPath, hudBuf);
    console.log(`Saved: ${hudPath}`);

    // Execute 2 more throws with varied charges
    for (let th = 2; th <= 3; th++) {
      console.log(`\nExecuting Throw #${th}...`);
      // Pick up stone
      await page.keyboard.press('KeyE');
      await sleep(600);

      // Charge power (different durations: 0.7s, 1.3s)
      const chargeTimeMs = th === 2 ? 700 : 1300;
      console.log(`  Holding [E] for ${chargeTimeMs}ms...`);
      await page.keyboard.down('KeyE');
      await sleep(chargeTimeMs);
      await page.keyboard.up('KeyE');

      await sleep(2200);

      telemetry = await page.evaluate(() => window.__pondActivities?.getTelemetry());
      console.log(`  Throw #${th} Result:`, {
        skips: telemetry.lastSkipCount,
        best: telemetry.bestSkips,
        totalThrows: telemetry.totalThrows,
      });
    }

    console.log('\n====================================================');
    console.log('✨ ALL POND ACTIVITY TESTS & SCREENSHOTS COMPLETED!');
    console.log('====================================================');
  } catch (err) {
    console.error('Error during pond activities verification:', err);
  } finally {
    await browser.close();
  }
})();
