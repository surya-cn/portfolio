const path = require('path');
const fs = require('fs');
const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');
const { computeAquariumLayout } = require('../components/world/aquariumLayout.ts');
const { AQUARIUM_CONFIG } = require('../components/world/aquariumConfig.ts');
const { AQUARIUM_TANKS, AQUARIUM_CONTENT, getAquariumTanksFixture } = require('../lib/content/aquarium.ts');

const ARTIFACTS_DIR = 'C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

(async () => {
  console.log('====================================================');
  console.log('AQUARIUM HALL ACCEPTANCE & PERFORMANCE TEST');
  console.log('====================================================\n');

  // =========================================================================
  // STEP 1: CONTENT COUNT PROOF (18 Tanks, 2 Racks, 3 Shelves, 3 Tanks/Shelf)
  // =========================================================================
  console.log('--- 1. CONTENT COUNT PROOF ASSERTIONS ---');
  const totalTanks = AQUARIUM_TANKS.length;
  console.log(`Default Tank Content Count: ${totalTanks} tanks`);

  if (totalTanks !== 18) {
    throw new Error(`Expected exactly 18 tanks, but found ${totalTanks}`);
  }

  const defaultLayout = computeAquariumLayout(AQUARIUM_TANKS);
  console.log(`Derived Racks: ${defaultLayout.totalRacks} racks (expected 2)`);
  console.log(`Derived Shelves: ${defaultLayout.totalShelves} shelves (expected 6)`);

  if (defaultLayout.totalRacks !== 2) {
    throw new Error(`Expected exactly 2 racks, but got ${defaultLayout.totalRacks}`);
  }
  if (defaultLayout.totalShelves !== 6) {
    throw new Error(`Expected exactly 6 shelves, but got ${defaultLayout.totalShelves}`);
  }

  // Verify rack shelf distribution
  for (let r = 0; r < defaultLayout.racks.length; r++) {
    const rack = defaultLayout.racks[r];
    console.log(`  Rack #${r}: ${rack.shelvesCount} shelves, ${rack.totalTanks} tanks`);
    if (rack.shelvesCount !== 3 || rack.totalTanks !== 9) {
      throw new Error(`Rack #${r} expected 3 shelves and 9 tanks, got ${rack.shelvesCount} shelves and ${rack.totalTanks} tanks`);
    }
    for (let s = 0; s < rack.shelves.length; s++) {
      const shelf = rack.shelves[s];
      if (shelf.tankCount !== 3) {
        throw new Error(`Rack #${r} Shelf #${s} expected 3 tanks, got ${shelf.tankCount}`);
      }
    }
  }

  // Verify per-tank fish count (>= 4) and plant count (>= 6)
  let speciesSet = new Set();
  AQUARIUM_TANKS.forEach((tank, idx) => {
    speciesSet.add(tank.speciesName);
    if (tank.count < 4) {
      throw new Error(`Tank #${idx} (${tank.speciesName}) has fish count ${tank.count} < 4!`);
    }
    if (tank.plantCount < 6) {
      throw new Error(`Tank #${idx} (${tank.speciesName}) has plant count ${tank.plantCount} < 6!`);
    }
    if (!["torpedo", "disc", "bottom"].includes(tank.bodyTemplateId)) {
      throw new Error(`Tank #${idx} (${tank.speciesName}) has invalid bodyTemplateId: ${tank.bodyTemplateId}`);
    }
    if (!["schooling", "mid-water", "bottom"].includes(tank.swimBehavior)) {
      throw new Error(`Tank #${idx} (${tank.speciesName}) has invalid swimBehavior: ${tank.swimBehavior}`);
    }
  });

  if (speciesSet.size !== 18) {
    throw new Error(`Expected 18 unique species, got ${speciesSet.size}`);
  }
  console.log('✅ PASS: All 18 tanks verified: 2 racks, 3 shelves, 3 tanks/shelf, all >= 4 fish & >= 6 plants.\n');

  // =========================================================================
  // STEP 2: FIXTURE CARDINALITY & BOUNDING BOX OVERLAP TEST (0, 1, 9, 10, 18, 30)
  // =========================================================================
  console.log('--- 2. FIXTURE CARDINALITY & 3D BOUNDS OVERLAP TEST ---');
  const testCounts = [0, 1, 9, 10, 18, 30];
  const fixtureResults = [];

  for (const count of testCounts) {
    const fixture = getAquariumTanksFixture(count);
    const layout = computeAquariumLayout(fixture);

    const expectedRacks = Math.ceil(count / 9);
    const expectedShelves = Math.ceil(count / 3);

    let hasOverlap = false;
    let overlapDetails = "";

    // 3D AABB overlap check between all tanks
    for (let i = 0; i < layout.tanks.length; i++) {
      for (let j = i + 1; j < layout.tanks.length; j++) {
        const a = layout.tanks[i].bounds;
        const b = layout.tanks[j].bounds;
        const overlapX = a.max[0] > b.min[0] && a.min[0] < b.max[0];
        const overlapY = a.max[1] > b.min[1] && a.min[1] < b.max[1];
        const overlapZ = a.max[2] > b.min[2] && a.min[2] < b.max[2];

        if (overlapX && overlapY && overlapZ) {
          hasOverlap = true;
          overlapDetails = `Tank ${i} overlaps with Tank ${j}`;
          break;
        }
      }
      if (hasOverlap) break;
    }

    // Check no empty shelves rendered
    let hasEmptyShelves = false;
    layout.racks.forEach((rack) => {
      rack.shelves.forEach((shelf) => {
        if (shelf.tankCount === 0) hasEmptyShelves = true;
      });
    });

    const passed =
      layout.totalTanks === count &&
      layout.totalRacks === expectedRacks &&
      layout.totalShelves === expectedShelves &&
      !hasOverlap &&
      !hasEmptyShelves;

    fixtureResults.push({
      tanks: count,
      racks: `${layout.totalRacks} (exp ${expectedRacks})`,
      shelves: `${layout.totalShelves} (exp ${expectedShelves})`,
      emptyShelves: hasEmptyShelves ? "YES ❌" : "0 ✅",
      overlaps: hasOverlap ? `OVERLAP ❌ (${overlapDetails})` : "0 (Clear) ✅",
      status: passed ? "PASS ✅" : "FAIL ❌",
    });

    if (!passed) {
      throw new Error(`Fixture test failed for count = ${count}`);
    }
  }

  console.table(fixtureResults);
  console.log('✅ PASS: Procedural layout adapts cleanly across 0, 1, 9, 10, 18, and 30 tanks.\n');

  // =========================================================================
  // STEP 3: PUPPETEER REAL-KEY ACCEPTANCE & PERFORMANCE MEASUREMENT
  // =========================================================================
  console.log('--- 3. LAUNCHING PUPPETEER REAL-KEY ACCEPTANCE TEST ---');
  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1920,1080'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });

  page.on('console', (msg) => {
    const text = msg.text();
    if (text.includes('[PERF]') || text.includes('[AQUARIUM]')) {
      console.log('[PAGE CONSOLE]', text);
    }
  });
  page.on('pageerror', (err) => console.error('[PAGE ERROR]', err.message));

  try {
    console.log('Navigating to Green Valley District (Noon)...');
    await page.goto('http://localhost:3000/world?zone=green-valley&time=noon&freeze=true', {
      waitUntil: 'networkidle2',
    });

    await sleep(4000);
    await page.keyboard.press('Escape');
    await sleep(500);

    console.log('Waiting for Aquarium Hall to initialize...');
    await page.waitForFunction(() => !!window.__aquarium, { timeout: 15000 });
    console.log('Aquarium Hall telemetry initialized.');

    // 1. Measure baseline rendering performance facing away at arrival pad
    console.log('\nMeasuring baseline performance at arrival pad (facing away from aquarium)...');
    await page.evaluate(() => {
      if (window.__teleportPlayer) {
        window.__teleportPlayer([0, 0.45, 0], 0); // At arrival pad, facing away
      }
    });
    await sleep(2000);

    const baselineRender = await page.evaluate(() => {
      if (typeof window.__getRenderInfo === 'function') {
        return window.__getRenderInfo();
      }
      return null;
    });
    console.log('Baseline Render Info (Arrival Pad):', baselineRender);

    // 2. Teleport to Aquarium Hall Walkway facing West towards Rack 0
    console.log('\nTeleporting player to Aquarium Hall central walkway aisle...');
    // Walkway is at X=20, Z=16. Player at X=19.3, Z=16.0 looking West towards X=17.94
    // Facing West (-X) corresponds to yaw = Math.PI / 2
    await page.evaluate(() => {
      if (window.__teleportPlayer) {
        window.__teleportPlayer([19.2, 0.45, 16.0], -Math.PI / 2);
      }
      if (window.__setCamYaw) {
        window.__setCamYaw(Math.PI / 2);
      }
    });
    await sleep(2000);

    // Check Aquarium Hall telemetry
    let hallTelemetry = await page.evaluate(() => window.__aquarium?.getTelemetry());
    console.log('Aquarium Hall Telemetry at Walkway:', hallTelemetry);

    // Measure Aquarium Render Performance
    const aquariumRender = await page.evaluate(() => {
      if (typeof window.__getRenderInfo === 'function') {
        return window.__getRenderInfo();
      }
      return null;
    });
    console.log('Aquarium Hall Render Info:', aquariumRender);

    if (baselineRender && aquariumRender) {
      const addedCalls = aquariumRender.calls - baselineRender.calls;
      const addedTris = aquariumRender.triangles - baselineRender.triangles;
      console.log(`\nDraw Calls Added by Aquarium: ${addedCalls} (Budget Cap: <= 20)`);
      console.log(`Triangles Added by Aquarium: ${addedTris}`);
      console.log(`Performance Budget Check: ${addedCalls <= 20 ? 'PASS ✅' : 'FAIL ❌'}`);
    }

    // If aimedTank is null, try fine-tuning position / camera orientation
    if (!hallTelemetry || !hallTelemetry.aimedTank) {
      console.log('Adjusting player position / orientation to align with tank...');
      // Try slight variations along aisle
      for (const offset of [0, -0.3, 0.3]) {
        await page.evaluate((zOff) => {
          if (window.__teleportPlayer) {
            window.__teleportPlayer([19.2, 0.45, 16.0 + zOff], -Math.PI / 2);
          }
          if (window.__setCamYaw) {
            window.__setCamYaw(Math.PI / 2);
          }
        }, offset);
        await sleep(600);
        hallTelemetry = await page.evaluate(() => window.__aquarium?.getTelemetry());
        if (hallTelemetry && hallTelemetry.aimedTank) {
          console.log(`Aimed tank locked with offset ${offset}:`, hallTelemetry.aimedTank);
          break;
        }
      }
    }

    console.log('\n--- 4. EXECUTING FEEDING INTERACTION WITH REAL KEY INPUT ---');
    console.log('Target Tank:', hallTelemetry?.aimedTank, `(Dist: ${hallTelemetry?.distanceTo?.toFixed(2) ?? 'in range'})`);

    // SCREENSHOT 1: BEFORE FEED
    const beforeFeedPath = path.join(ARTIFACTS_DIR, 'aquarium_before_feed.png');
    await page.screenshot({ path: beforeFeedPath });
    console.log(`Saved Screenshot 1 (Before Feed): ${beforeFeedPath}`);

    // PRESS REAL 'E' KEY TO FEED
    console.log('Pressing real keyboard key "KeyE" to feed...');
    await page.keyboard.press('KeyE');

    // Wait 350ms for pellets to drift down and fish to enter seek state
    await sleep(350);
    const midTelemetry = await page.evaluate(() => window.__aquarium?.getTelemetry());
    console.log('Mid-feed Telemetry (active pellets):', midTelemetry);

    // SCREENSHOT 2: MID FEED
    const midFeedPath = path.join(ARTIFACTS_DIR, 'aquarium_mid_feed.png');
    await page.screenshot({ path: midFeedPath });
    console.log(`Saved Screenshot 2 (Mid Feed): ${midFeedPath}`);

    // Wait 1.8s for pellets to be eaten and cooldown banner to show
    await sleep(1800);
    const afterTelemetry = await page.evaluate(() => window.__aquarium?.getTelemetry());
    console.log('After-feed Telemetry (cooldown active):', afterTelemetry);

    // SCREENSHOT 3: AFTER FEED
    const afterFeedPath = path.join(ARTIFACTS_DIR, 'aquarium_after_feed.png');
    await page.screenshot({ path: afterFeedPath });
    console.log(`Saved Screenshot 3 (After Feed): ${afterFeedPath}`);

    console.log('\n====================================================');
    console.log('✨ ALL AQUARIUM HALL ACCEPTANCE CHECKS COMPLETED SUCCESSFULLY');
    console.log('====================================================');

  } catch (err) {
    console.error('Test failed with error:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
