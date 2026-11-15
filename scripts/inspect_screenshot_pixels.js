const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');
const fs = require('fs');
const path = require('path');

const ARTIFACT_DIR = 'C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf';

// Use a headless browser canvas or sharp/pure JS to read the PNG pixels of comms_tower_sunset_after_df025.png
async function inspect() {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();

  const imgPath = path.join(ARTIFACT_DIR, 'comms_tower_sunset_after_df025.png').replace(/\\/g, '/');
  const fileUrl = 'file:///' + imgPath;

  await page.goto(fileUrl);
  const stats = await page.evaluate(() => {
    const img = document.querySelector('img');
    const canvas = document.createElement('canvas');
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0);

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const pixels = imgData.data;

    let totalLum = 0;
    const lums = [];
    let below05 = 0;
    let below18 = 0;

    for (let i = 0; i < pixels.length; i += 4) {
      const r = pixels[i] / 255;
      const g = pixels[i + 1] / 255;
      const b = pixels[i + 2] / 255;
      const lum = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      totalLum += lum;
      lums.push(lum);
      if (lum < 0.05) below05++;
      if (lum < 0.18) below18++;
    }

    lums.sort((a, b) => a - b);
    const mean = totalLum / lums.length;
    const p5 = lums[Math.floor(lums.length * 0.05)];

    return {
      width: canvas.width,
      height: canvas.height,
      totalPixels: lums.length,
      meanLuminance: Number(mean.toFixed(4)),
      p5Luminance: Number(p5.toFixed(4)),
      below05Percent: Number(((below05 / lums.length) * 100).toFixed(2)),
      below18Percent: Number(((below18 / lums.length) * 100).toFixed(2)),
      minLum: Number(lums[0].toFixed(4)),
      maxLum: Number(lums[lums.length - 1].toFixed(4)),
      medianLum: Number(lums[Math.floor(lums.length * 0.5)].toFixed(4)),
    };
  });

  console.log('comms_tower_sunset_after_df025.png actual screenshot stats:', stats);
  await browser.close();
}

inspect();
