const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

(async () => {
  console.log('Testing Green Valley Travel Kiosk & Single Portal...');
  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  await page.goto('http://localhost:3000/world?zone=green-valley&debug=perf', { waitUntil: 'networkidle2' });
  await sleep(3500);

  // Approach kiosk at (3.5, 0.3, 35.0) from the front (West, x = 2.0)
  await page.evaluate(() => {
    if (window.__teleportPlayer) {
      window.__teleportPlayer([2.0, 0.4, 35.0], Math.PI / 2);
    }
  });
  await sleep(1000);

  // Press E to interact with Kiosk
  await page.keyboard.press('KeyE');
  await sleep(1000);

  const kioskData = await page.evaluate(() => {
    const dialog = document.querySelector('[role="dialog"][data-panel="true"]');
    if (!dialog) return { open: false };
    const text = dialog.innerText;
    return {
      open: true,
      text: text.slice(0, 500),
      hasCurrentDistrict: text.includes('You are here: Green Valley') || text.includes('GREEN VALLEY'),
      hasCityOption: text.includes('Central Block') || text.includes('CENTRAL BLOCK'),
    };
  });

  console.log('Kiosk Modal Data:', kioskData);

  // Select destination 1 (Central Block)
  await page.keyboard.press('Digit1');
  await sleep(500);

  // Press Enter to activate portal
  await page.keyboard.press('Enter');
  await sleep(1000);

  // Check portal state
  const portalInfo = await page.evaluate(() => {
    return {
      portalState: window.__portalState || null,
      hudTitle: document.body.innerText.includes('RISING') || document.body.innerText.includes('ONLINE'),
    };
  });
  console.log('Portal Activation Data:', portalInfo);

  await browser.close();
  console.log('Kiosk & Portal test complete!');
})();
