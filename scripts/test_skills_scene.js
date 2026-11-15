const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  await page.goto('http://localhost:3000/world?zone=skills', { waitUntil: 'networkidle2' });
  await new Promise(r => setTimeout(r, 3000));

  const errorDetails = await page.evaluate(() => {
    const dialog = document.querySelector('nextjs-portal');
    if (dialog && dialog.shadowRoot) {
      return dialog.shadowRoot.textContent;
    }
    return document.body.innerText;
  });
  console.log('Error details:', errorDetails);
  await browser.close();
})();
