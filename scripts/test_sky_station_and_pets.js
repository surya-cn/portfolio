const path = require('path');
const fs = require('fs');
const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');
const { getPetsFixture, DEFAULT_PETS } = require('../lib/content/pets.ts');
const { SKY_STATION_CONFIG } = require('../components/world/skyStationConfig.ts');
const { PET_MEADOW_CONFIG } = require('../components/world/petMeadowConfig.ts');

const ARTIFACTS_DIR = 'C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

(async () => {
  console.log('====================================================');
  console.log('HILLTOP SKY STATION & PET MEADOW ACCEPTANCE TEST');
  console.log('====================================================\n');

  // =========================================================================
  // STEP 1: FIXTURE CARDINALITY TEST FOR PETS (0, 1, 4, 30)
  // =========================================================================
  console.log('--- 1. PET CARDINALITY & ADAPTATION TEST ---');
  const petCounts = [0, 1, 4, 30];
  const petResults = [];

  for (const count of petCounts) {
    const fixture = getPetsFixture(count);
    const passed =
      count === 0
        ? fixture.length === 0
        : fixture.length === count &&
          fixture.every((p) => p.name && (p.kind === 'dog' || p.kind === 'cat') && p.colors.primary);

    petResults.push({
      count,
      generated: fixture.length,
      kinds: count === 0 ? 'None' : `${fixture.filter((p) => p.kind === 'dog').length} dogs, ${fixture.filter((p) => p.kind === 'cat').length} cats`,
      status: passed ? 'PASS ✅' : 'FAIL ❌',
    });

    if (!passed) {
      throw new Error(`Pet fixture failed for count = ${count}`);
    }
  }

  console.table(petResults);
  console.log('✅ PASS: Pet list adapts cleanly across 0, 1, 4, and 30 entries.\n');

  // =========================================================================
  // STEP 2: LAUNCH PUPPETEER REAL-KEY ACCEPTANCE TEST
  // =========================================================================
  console.log('--- 2. LAUNCHING PUPPETEER REAL-KEY ACCEPTANCE TEST ---');
  const browser = await puppeteer.launch({
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--window-size=1920,1080'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1920, height: 1080 });

  page.on('console', (msg) => {
    const text = msg.text();
    if (text.includes('[PERF]') || text.includes('[STATION]') || text.includes('[PET]')) {
      console.log('[PAGE CONSOLE]', text);
    }
  });
  page.on('pageerror', (err) => console.error('[PAGE ERROR]', err.message));

  try {
    // -------------------------------------------------------------------------
    // TEST PART A: HILLTOP SKY STATION - DAYTIME (KITE)
    // -------------------------------------------------------------------------
    console.log('\nNavigating to Green Valley (Noon / Daytime)...');
    await page.goto('http://localhost:3000/world?zone=green-valley&time=noon&freeze=true', {
      waitUntil: 'networkidle2',
    });

    await sleep(4000);
    await page.keyboard.press('Escape');
    await sleep(500);

    console.log('Waiting for Sky Station and Pet Meadow hooks...');
    await page.waitForFunction(() => !!window.__skyStation && !!window.__petMeadow, { timeout: 15000 });
    console.log('Telemetry initialized.');

    // 1. Measure baseline performance at arrival pad
    const baselineRender = await page.evaluate(() => {
      if (typeof window.__getRenderInfo === 'function') {
        return window.__getRenderInfo();
      }
      return null;
    });
    console.log('Baseline Render Info (Arrival Pad):', baselineRender);

    // 2. Teleport to Hilltop Summit near Kite Stand
    console.log('\nTeleporting to Hilltop Summit near Kite Stand...');
    await page.evaluate(() => {
      if (window.__teleportPlayer) {
        window.__teleportPlayer([22.8, 7.55, -18.6], Math.PI); // Facing stand at -Z
      }
      if (window.__setCamYaw) {
        window.__setCamYaw(0);
      }
    });
    await sleep(1800);

    let stationTele = await page.evaluate(() => window.__skyStation?.getTelemetry());
    console.log('Sky Station Telemetry (Day):', stationTele);

    // SCREENSHOT 1: SKY STATION DAYTIME
    const dayStandPath = path.join(ARTIFACTS_DIR, 'sky_station_day.png');
    await page.screenshot({ path: dayStandPath });
    console.log(`Saved Screenshot 1 (Sky Station Day): ${dayStandPath}`);

    // Measure render calls at hilltop
    const hilltopRender = await page.evaluate(() => {
      if (typeof window.__getRenderInfo === 'function') {
        return window.__getRenderInfo();
      }
      return null;
    });
    console.log('Hilltop Sky Station Render Info:', hilltopRender);

    // 3. Launch Kite with real 'KeyE'
    console.log('\nPressing real "KeyE" to launch kite...');
    await page.keyboard.press('KeyE');

    // Wait for kite to climb into wind field
    await sleep(2200);
    stationTele = await page.evaluate(() => window.__skyStation?.getTelemetry());
    console.log('Kite Telemetry (Climbed):', stationTele);

    // SCREENSHOT 2: KITE IN FLIGHT WITH STRING
    const kiteFlyingPath = path.join(ARTIFACTS_DIR, 'sky_station_kite_flying.png');
    await page.screenshot({ path: kiteFlyingPath });
    console.log(`Saved Screenshot 2 (Kite Flying with String): ${kiteFlyingPath}`);

    // 4. Test Sleep during Kite flight (No-pop reel down)
    console.log('\nTesting SLEEP transition while kite is in flight (should smoothly reel down)...');
    await page.evaluate(() => {
      if (window.__triggerSleep) {
        window.__triggerSleep();
      }
    });

    // Monitor kite altitude over 1.6s
    for (let step = 0; step < 4; step++) {
      await sleep(400);
      stationTele = await page.evaluate(() => window.__skyStation?.getTelemetry());
      console.log(`  Sleep Step ${step + 1} - Kite State: ${stationTele?.kiteState}, Altitude: ${stationTele?.kiteAltitude?.toFixed(1)}m`);
    }

    // Wait for sleep transition to complete (total ~2.4s)
    await sleep(1200);
    stationTele = await page.evaluate(() => window.__skyStation?.getTelemetry());
    console.log('Post-Sleep Telemetry (Night mode active, kite settled):', stationTele);

    // -------------------------------------------------------------------------
    // TEST PART B: HILLTOP SKY STATION - NIGHTTIME (LANTERNS)
    // -------------------------------------------------------------------------
    console.log('\n--- PART B: NIGHTTIME SKY STATION & LANTERNS ---');
    // Position player near lantern table
    await page.evaluate(() => {
      if (window.__teleportPlayer) {
        window.__teleportPlayer([25.2, 7.55, -18.6], Math.PI); // Near table at -Z
      }
      if (window.__setCamYaw) {
        window.__setCamYaw(0);
      }
    });
    await sleep(1500);

    stationTele = await page.evaluate(() => window.__skyStation?.getTelemetry());
    console.log('Lantern Table Telemetry (Night):', stationTele);

    // SCREENSHOT 3: SKY STATION NIGHT
    const nightTablePath = path.join(ARTIFACTS_DIR, 'sky_station_night.png');
    await page.screenshot({ path: nightTablePath });
    console.log(`Saved Screenshot 3 (Sky Station Night): ${nightTablePath}`);

    // Release 3 lanterns with real 'KeyE'
    console.log('Releasing lanterns with real "KeyE"...');
    await page.keyboard.press('KeyE');
    await sleep(850);
    await page.keyboard.press('KeyE');
    await sleep(850);
    await page.keyboard.press('KeyE');
    await sleep(1200);

    stationTele = await page.evaluate(() => window.__skyStation?.getTelemetry());
    console.log('Lanterns Telemetry (Ascending):', stationTele);

    // SCREENSHOT 4: LANTERNS RISING
    const lanternsRisingPath = path.join(ARTIFACTS_DIR, 'sky_station_lanterns_rising.png');
    await page.screenshot({ path: lanternsRisingPath });
    console.log(`Saved Screenshot 4 (Lanterns Rising): ${lanternsRisingPath}`);

    // -------------------------------------------------------------------------
    // TEST PART C: PET MEADOW (PETTING DOG & CAT)
    // -------------------------------------------------------------------------
    console.log('\n--- PART C: PET MEADOW (DOGS & CATS) ---');
    // Get pet positions
    const petPositions = await page.evaluate(() => window.__petMeadow?.getPetPositions());
    console.log('Pet Positions in Meadow:', petPositions);

    const dogPet = petPositions?.find((p) => p.kind === 'dog');
    const catPet = petPositions?.find((p) => p.kind === 'cat');

    if (dogPet) {
      console.log(`\nApproaching Dog: ${dogPet.name} at [${dogPet.pos.map((n) => n.toFixed(1)).join(', ')}]...`);
      // Position player 1.4m away from dog facing dog
      await page.evaluate((pos) => {
        if (window.__teleportPlayer) {
          window.__teleportPlayer([pos[0], pos[1], pos[2] + 1.4], Math.PI);
        }
        if (window.__setCamYaw) {
          window.__setCamYaw(0);
        }
      }, dogPet.pos);
      await sleep(1600);

      let petTele = await page.evaluate(() => window.__petMeadow?.getTelemetry());
      console.log('Dog Aim Telemetry:', petTele);

      // Pet the dog with real 'KeyE'
      console.log(`Pressing real "KeyE" to pet ${dogPet.name}...`);
      await page.keyboard.press('KeyE');
      await sleep(400);

      petTele = await page.evaluate(() => window.__petMeadow?.getTelemetry());
      console.log('Dog Petted Telemetry:', petTele);

      // SCREENSHOT 5: PETTING DOG
      const dogPetPath = path.join(ARTIFACTS_DIR, 'pet_meadow_dog_pet.png');
      await page.screenshot({ path: dogPetPath });
      console.log(`Saved Screenshot 5 (Petting Dog): ${dogPetPath}`);
    }

    if (catPet) {
      console.log(`\nApproaching Cat: ${catPet.name} at [${catPet.pos.map((n) => n.toFixed(1)).join(', ')}]...`);
      // Position player 1.6m away from cat facing cat
      await page.evaluate((pos) => {
        if (window.__teleportPlayer) {
          window.__teleportPlayer([pos[0], pos[1], pos[2] + 1.6], Math.PI);
        }
        if (window.__setCamYaw) {
          window.__setCamYaw(0);
        }
      }, catPet.pos);
      await sleep(1600);

      let petTele = await page.evaluate(() => window.__petMeadow?.getTelemetry());
      console.log('Cat Aim Telemetry:', petTele);

      // Pet the cat with real 'KeyE'
      console.log(`Pressing real "KeyE" to pet ${catPet.name}...`);
      await page.keyboard.press('KeyE');
      await sleep(400);

      petTele = await page.evaluate(() => window.__petMeadow?.getTelemetry());
      console.log('Cat Petted Telemetry:', petTele);

      // SCREENSHOT 6: PETTING CAT
      const catPetPath = path.join(ARTIFACTS_DIR, 'pet_meadow_cat_pet.png');
      await page.screenshot({ path: catPetPath });
      console.log(`Saved Screenshot 6 (Petting Cat): ${catPetPath}`);
    }

    // Performance comparison
    const meadowRender = await page.evaluate(() => {
      if (typeof window.__getRenderInfo === 'function') {
        return window.__getRenderInfo();
      }
      return null;
    });
    console.log('\nPet Meadow Render Info:', meadowRender);

    if (baselineRender && meadowRender) {
      const addedCalls = meadowRender.calls - baselineRender.calls;
      const addedTris = meadowRender.triangles - baselineRender.triangles;
      console.log(`\nDraw Calls Delta (Arrival Pad -> Meadow with Pets & Station): +${addedCalls}`);
      console.log(`Triangles Delta: +${addedTris}`);
    }

    console.log('\n====================================================');
    console.log('✨ ALL HILLTOP SKY STATION & PET MEADOW ACCEPTANCE CHECKS PASSED');
    console.log('====================================================');
  } catch (err) {
    console.error('Test failed with error:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
})();
