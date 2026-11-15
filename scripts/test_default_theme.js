const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:\\Users\\surya\\.gemini\\antigravity\\brain\\cc9e4225-96b5-4881-9d1f-04f5f1c4aebf';
if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

async function run() {
  console.log('=== VERIFYING DEFAULT DARK THEME & WORLD DAYTIME ISOLATION ===');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  try {
    // -------------------------------------------------------------
    // Test 1: Landing Page (/#) - Default Dark Mode
    // -------------------------------------------------------------
    console.log('\n[Test 1] Testing landing page (http://127.0.0.1:3000/#)...');
    await page.goto('http://127.0.0.1:3000/#', { waitUntil: 'networkidle2' });
    await sleep(1000);

    const gateTheme = await page.evaluate(() => {
      const htmlClasses = Array.from(document.documentElement.classList);
      const computedBg = window.getComputedStyle(document.body).backgroundColor;
      const computedColor = window.getComputedStyle(document.body).color;
      const lsTheme = localStorage.getItem('theme');
      return { htmlClasses, computedBg, computedColor, lsTheme };
    });

    console.log('  Landing Page classes:', gateTheme.htmlClasses);
    console.log('  Landing Page Body bg:', gateTheme.computedBg);
    console.log('  Landing Page localStorage theme:', gateTheme.lsTheme);

    if (gateTheme.htmlClasses.includes('light')) {
      throw new Error('FAIL: Landing page has .light class!');
    }
    if (!gateTheme.htmlClasses.includes('dark')) {
      throw new Error('FAIL: Landing page does not have .dark class!');
    }
    console.log('  ✓ Landing page is in Dark Mode');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'theme_landing_gate.png') });

    // -------------------------------------------------------------
    // Test 2: Classic Portfolio (/classic) - Default Dark Mode
    // -------------------------------------------------------------
    console.log('\n[Test 2] Testing classic portfolio (http://127.0.0.1:3000/classic)...');
    await page.goto('http://127.0.0.1:3000/classic', { waitUntil: 'networkidle2' });
    await sleep(1500);

    const classicTheme = await page.evaluate(() => {
      const htmlClasses = Array.from(document.documentElement.classList);
      const computedBg = window.getComputedStyle(document.body).backgroundColor;
      const computedColor = window.getComputedStyle(document.body).color;
      const lsTheme = localStorage.getItem('theme');
      return { htmlClasses, computedBg, computedColor, lsTheme };
    });

    console.log('  Classic Mode classes:', classicTheme.htmlClasses);
    console.log('  Classic Mode Body bg:', classicTheme.computedBg);
    console.log('  Classic Mode localStorage theme:', classicTheme.lsTheme);

    if (classicTheme.htmlClasses.includes('light')) {
      throw new Error('FAIL: Classic portfolio has .light class!');
    }
    if (!classicTheme.htmlClasses.includes('dark')) {
      throw new Error('FAIL: Classic portfolio does not have .dark class!');
    }
    console.log('  ✓ Classic portfolio is in Dark Mode by default');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'theme_classic_mode.png') });

    // -------------------------------------------------------------
    // Test 3: 3D World (/world) - Default Daylight Mode
    // -------------------------------------------------------------
    console.log('\n[Test 3] Testing 3D World (http://127.0.0.1:3000/world)...');
    await page.goto('http://127.0.0.1:3000/world', { waitUntil: 'networkidle2' });
    await sleep(4000);

    const worldTheme = await page.evaluate(() => {
      const htmlClasses = Array.from(document.documentElement.classList);
      const lsTheme = localStorage.getItem('theme');
      // In-world UI panel CSS variables
      const rootStyle = window.getComputedStyle(document.documentElement);
      const worldUiBg = rootStyle.getPropertyValue('--world-ui-bg');
      return { htmlClasses, lsTheme, worldUiBg };
    });

    console.log('  World DOM classes:', worldTheme.htmlClasses);
    console.log('  World localStorage theme:', worldTheme.lsTheme);

    if (worldTheme.htmlClasses.includes('light')) {
      throw new Error('FAIL: World polluted documentElement with .light class!');
    }
    if (worldTheme.lsTheme === 'light') {
      throw new Error('FAIL: World polluted localStorage with "light"!');
    }
    console.log('  ✓ 3D World DOM is clean (no global light contamination)');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'theme_world_daytime.png') });

    // -------------------------------------------------------------
    // Test 4: Navigate back to /classic after visiting /world
    // -------------------------------------------------------------
    console.log('\n[Test 4] Navigating back to /classic after visiting /world...');
    await page.goto('http://127.0.0.1:3000/classic', { waitUntil: 'networkidle2' });
    await sleep(1500);

    const postWorldClassic = await page.evaluate(() => {
      const htmlClasses = Array.from(document.documentElement.classList);
      const computedBg = window.getComputedStyle(document.body).backgroundColor;
      const lsTheme = localStorage.getItem('theme');
      return { htmlClasses, computedBg, lsTheme };
    });

    console.log('  Post-World Classic classes:', postWorldClassic.htmlClasses);
    console.log('  Post-World Classic Body bg:', postWorldClassic.computedBg);
    console.log('  Post-World Classic localStorage theme:', postWorldClassic.lsTheme);

    if (postWorldClassic.htmlClasses.includes('light')) {
      throw new Error('FAIL: Post-World Classic mode has .light class!');
    }
    if (!postWorldClassic.htmlClasses.includes('dark')) {
      throw new Error('FAIL: Post-World Classic mode does not have .dark class!');
    }
    console.log('  ✓ Classic mode remains dark after returning from /world');
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'theme_classic_after_world.png') });

    // -------------------------------------------------------------
    // Test 5: Verify cleanup of legacy poisoned localStorage
    // -------------------------------------------------------------
    console.log('\n[Test 5] Testing legacy poisoned localStorage cleanup...');
    await page.evaluate(() => {
      localStorage.setItem('theme', 'light');
      localStorage.removeItem('classic_theme');
    });

    // Reload /classic
    await page.goto('http://127.0.0.1:3000/classic', { waitUntil: 'networkidle2' });
    await sleep(1000);

    const legacyCleanup = await page.evaluate(() => {
      const htmlClasses = Array.from(document.documentElement.classList);
      const computedBg = window.getComputedStyle(document.body).backgroundColor;
      const lsTheme = localStorage.getItem('theme');
      return { htmlClasses, computedBg, lsTheme };
    });

    console.log('  After legacy simulation - classes:', legacyCleanup.htmlClasses);
    console.log('  After legacy simulation - Body bg:', legacyCleanup.computedBg);
    console.log('  After legacy simulation - localStorage theme:', legacyCleanup.lsTheme);

    if (legacyCleanup.htmlClasses.includes('light')) {
      throw new Error('FAIL: Legacy poisoned theme was not cleaned up!');
    }
    console.log('  ✓ Legacy poisoned theme cleaned up successfully');

    console.log('\n=== ALL THEME VERIFICATION CHECKS PASSED SUCCESSFULLY ===');
  } catch (err) {
    console.error('Test error:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
