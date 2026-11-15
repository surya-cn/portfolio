const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');

(async () => {
  const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 720 });

  await page.goto('http://localhost:3000/world?zone=green-valley&time=0.75&freeze=true', { waitUntil: 'networkidle2' });
  await page.waitForFunction(() => {
    let count = 0;
    if (window.__threeScene) {
      window.__threeScene.traverse((o) => {
        if (o.isMesh && !o.name.includes('Sky')) count++;
      });
    }
    return count > 5;
  }, { timeout: 10000 });
  await page.evaluate(() => {
    if (window.__teleportPlayer) window.__teleportPlayer([0, 0.38, 18.0], 0);
    if (window.__forceCompleteArrival) window.__forceCompleteArrival();
  });
  await new Promise(r => setTimeout(r, 800));

  const stats = await page.evaluate(() => {
    const gl = window.__threeRenderer;
    const scene = window.__threeScene;
    const camera = window.__threeCamera;
    const THREE = window.__THREE;

    // What if we use a RenderTarget with THREE.SRGBColorSpace?
    const w = 320;
    const h = 180;
    const rt = new THREE.WebGLRenderTarget(w, h, {
      colorSpace: THREE.SRGBColorSpace,
    });
    // Or render with tone mapping enabled:
    const prevTone = gl.toneMapping;
    const prevExp = gl.toneMappingExposure;

    gl.setRenderTarget(rt);
    gl.render(scene, camera);
    const pixels = new Uint8Array(w * h * 4);
    gl.readRenderTargetPixels(rt, 0, 0, w, h, pixels);
    gl.setRenderTarget(null);
    rt.dispose();

    // Mask
    const maskRt = new THREE.WebGLRenderTarget(w, h);
    const prevBg = scene.background;
    const prevFog = scene.fog;
    scene.background = new THREE.Color(0x000000);
    scene.fog = null; // Important: fog must not darken mask!
    scene.overrideMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

    gl.setRenderTarget(maskRt);
    gl.render(scene, camera);
    const maskPixels = new Uint8Array(w * h * 4);
    gl.readRenderTargetPixels(maskRt, 0, 0, w, h, maskPixels);

    scene.overrideMaterial = null;
    scene.background = prevBg;
    scene.fog = prevFog;
    gl.setRenderTarget(null);
    maskRt.dispose();

    const nonSkyLums = [];
    let allLumSum = 0;
    let nearBlack = 0;

    for (let i = 0; i < w * h; i++) {
      const idx = i * 4;
      // Convert linear to sRGB gamma 2.2 if reading raw buffer:
      const r = pixels[idx] / 255;
      const g = pixels[idx + 1] / 255;
      const b = pixels[idx + 2] / 255;

      // When rendered into an 8-bit buffer by WebGL, what is the sRGB gamma luminance?
      // In Three.js, shaders output linear color. The screen converts to sRGB via pow(c, 1/2.2).
      const rSrgb = Math.pow(r, 1 / 2.2);
      const gSrgb = Math.pow(g, 1 / 2.2);
      const bSrgb = Math.pow(b, 1 / 2.2);
      const srgbLum = 0.2126 * rSrgb + 0.7152 * gSrgb + 0.0722 * bSrgb;

      allLumSum += srgbLum;
      if (maskPixels[idx] > 128) {
        nonSkyLums.push(srgbLum);
        if (srgbLum < 0.05) nearBlack++;
      }
    }

    nonSkyLums.sort((a, b) => a - b);
    const nonSkyCount = nonSkyLums.length;
    return {
      allMean: allLumSum / (w * h),
      nonSkyCount,
      nonSkyMean: nonSkyCount > 0 ? nonSkyLums.reduce((s, v) => s + v, 0) / nonSkyCount : 0,

      p5: nonSkyCount > 0 ? nonSkyLums[Math.floor(nonSkyCount * 0.05)] : 0,
      nearBlackShare: nonSkyCount > 0 ? (nearBlack / nonSkyCount) * 100 : 0,
    };
  });

  console.log('Stats with scene.fog=null during mask and sRGB gamma conversion:', stats);
  await browser.close();
})();
