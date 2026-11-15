const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.goto('http://localhost:3000/world?zone=green-valley');
  await new Promise(r => setTimeout(r, 2000));
  const data = await page.evaluate(() => {
    return {
      e2e: typeof process !== 'undefined' ? process.env?.NEXT_PUBLIC_E2E : 'no process',
      hasSetDistrict: typeof window.__setDistrict,
      hasTeleport: typeof window.__teleportPlayer,
      bodySnippet: document.body.innerText.slice(0, 400),
    };
  });
  console.log(data);
  await browser.close();
})();
