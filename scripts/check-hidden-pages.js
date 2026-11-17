#!/usr/bin/env node

/**
 * scripts/check-hidden-pages.js
 *
 * Verifies that the /classic/privacy page remains completely unlisted, unlinked,
 * non-indexable, and absent from all navigation, 3D world, sitemaps, robots.txt,
 * and built HTML/JS artifacts.
 */

const fs = require('fs');
const path = require('path');
const http = require('http');

let errors = [];
let passes = 0;

function pass(msg) {
  passes++;
  console.log(`✅ PASS: ${msg}`);
}

function fail(msg) {
  errors.push(msg);
  console.error(`❌ FAIL: ${msg}`);
}

console.log('====================================================');
console.log('RUNNING CHECK:HIDDEN-PAGES UNLISTED ROUTE AUDITOR');
console.log('====================================================\n');

const rootDir = path.join(__dirname, '..');

// 1. Check sitemap and robots
const sitemapTs = path.join(rootDir, 'app/sitemap.ts');
if (fs.existsSync(sitemapTs)) {
  const content = fs.readFileSync(sitemapTs, 'utf8');
  if (content.includes('/classic/privacy') || content.includes('privacy')) {
    fail('app/sitemap.ts advertises /classic/privacy');
  } else {
    pass('app/sitemap.ts does NOT mention /classic/privacy');
  }
}

const sitemapXml = path.join(rootDir, 'public/sitemap.xml');
if (fs.existsSync(sitemapXml)) {
  const content = fs.readFileSync(sitemapXml, 'utf8');
  if (content.includes('/classic/privacy') || content.includes('privacy')) {
    fail('public/sitemap.xml advertises /classic/privacy');
  } else {
    pass('public/sitemap.xml does NOT mention /classic/privacy');
  }
}

const robotsTs = path.join(rootDir, 'app/robots.ts');
if (fs.existsSync(robotsTs)) {
  const content = fs.readFileSync(robotsTs, 'utf8');
  if (content.includes('/classic/privacy') || content.includes('privacy')) {
    fail('app/robots.ts advertises /classic/privacy (adding it to robots.txt advertises its existence)');
  } else {
    pass('app/robots.ts does NOT mention /classic/privacy');
  }
}

const robotsTxt = path.join(rootDir, 'public/robots.txt');
if (fs.existsSync(robotsTxt)) {
  const content = fs.readFileSync(robotsTxt, 'utf8');
  if (content.includes('/classic/privacy') || content.includes('privacy')) {
    fail('public/robots.txt advertises /classic/privacy');
  } else {
    pass('public/robots.txt does NOT mention /classic/privacy');
  }
}

// 2. Check that no Navigation or Easter Egg component links to /classic/privacy
const navFiles = [
  'components/layout/Navbar.tsx',
  'components/ui/ModeSwitcher.tsx',
  'components/ui/FloatingBadge.tsx',
  'components/ui/CommandPalette.tsx',
  'components/gate/GateCards.tsx',
];

for (const rel of navFiles) {
  const file = path.join(rootDir, rel);
  if (fs.existsSync(file)) {
    const content = fs.readFileSync(file, 'utf8');
    // Check if it links to /classic/privacy
    if (/(?:href|to)=["'][^"']*\/classic\/privacy/i.test(content)) {
      fail(`${rel} contains a link pointing to /classic/privacy`);
    } else {
      pass(`${rel} contains zero links to /classic/privacy`);
    }
  }
}

// 3. Check 3D World components: Must have zero mentions or links to privacy
function scanDir(dir) {
  let results = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir);
  for (const item of list) {
    const fullPath = path.join(dir, item);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      results = results.concat(scanDir(fullPath));
    } else if (/\.(tsx|ts|jsx|js)$/.test(item)) {
      results.push(fullPath);
    }
  }
  return results;
}

const worldFiles = scanDir(path.join(rootDir, 'components/world'));
let foundWorldPrivacy = false;
for (const file of worldFiles) {
  const content = fs.readFileSync(file, 'utf8');
  if (content.includes('/classic/privacy') || /\bprivacy\b/i.test(content)) {
    fail(`3D world component contains privacy reference: ${path.relative(rootDir, file)}`);
    foundWorldPrivacy = true;
  }
}
if (!foundWorldPrivacy) {
  pass(`Audited ${worldFiles.length} 3D world components: zero references or links to /classic/privacy`);
}

// 4. Check next.config.js for X-Robots-Tag header
const nextConfigPath = path.join(rootDir, 'next.config.js');
if (fs.existsSync(nextConfigPath)) {
  const nextConfigContent = fs.readFileSync(nextConfigPath, 'utf8');
  const hasHeaderConfig =
    nextConfigContent.includes('X-Robots-Tag') &&
    nextConfigContent.includes('noindex, nofollow, noarchive') &&
    nextConfigContent.includes('/classic/privacy');
  if (hasHeaderConfig) {
    pass('next.config.js explicitly configures X-Robots-Tag: noindex, nofollow, noarchive for /classic/privacy');
  } else {
    fail('next.config.js is missing X-Robots-Tag header rule for /classic/privacy');
  }
}

// 5. Scan built output (if .next exists) to ensure no other built page links to /classic/privacy
const dotNextDir = path.join(rootDir, '.next');
if (fs.existsSync(dotNextDir)) {
  function scanBuilt(dir) {
    let files = [];
    if (!fs.existsSync(dir)) return files;
    const entries = fs.readdirSync(dir);
    for (const e of entries) {
      const full = path.join(dir, e);
      const stat = fs.statSync(full);
      if (stat.isDirectory()) {
        files = files.concat(scanBuilt(full));
      } else if (/\.(html|js|json)$/.test(e)) {
        files.push(full);
      }
    }
    return files;
  }

  const builtFiles = scanBuilt(path.join(dotNextDir, 'server/app'));
  let illegalLinks = [];

  for (const bf of builtFiles) {
    const rel = path.relative(dotNextDir, bf).replace(/\\/g, '/');
    // Skip the privacy route's own files
    if (rel.includes('classic/privacy')) continue;

    const content = fs.readFileSync(bf, 'utf8');
    if (content.includes('href="/classic/privacy"') || content.includes('href=\\"/classic/privacy\\"')) {
      illegalLinks.push(rel);
    }
  }

  if (illegalLinks.length > 0) {
    fail(`Built pages link to /classic/privacy: ${illegalLinks.join(', ')}`);
  } else {
    pass('Built application artifacts contain zero links pointing to /classic/privacy');
  }
}

// 6. Optional live HTTP header check if server is running
async function checkLiveServer() {
  const port = process.env.PORT || 3000;
  return new Promise((resolve) => {
    const req = http.get(`http://localhost:${port}/classic/privacy`, (res) => {
      const xRobots = res.headers['x-robots-tag'];
      if (res.statusCode === 200) {
        pass(`Live server returned HTTP 200 for /classic/privacy`);
      } else {
        fail(`Live server returned HTTP ${res.statusCode} for /classic/privacy`);
      }

      if (xRobots && xRobots.includes('noindex') && xRobots.includes('nofollow') && xRobots.includes('noarchive')) {
        pass(`Live response header X-Robots-Tag verified: "${xRobots}"`);
      } else {
        fail(`Live response missing expected X-Robots-Tag header: "${xRobots}"`);
      }

      // Check that /privacy is 404
      http.get(`http://localhost:${port}/privacy`, (res404) => {
        if (res404.statusCode === 404) {
          pass('Live server returned HTTP 404 for /privacy');
        } else {
          fail(`Live server returned HTTP ${res404.statusCode} for /privacy (expected 404)`);
        }
        resolve();
      }).on('error', () => resolve());
    });

    req.on('error', () => {
      // Server not currently running, skip live check gracefully
      console.log('ℹ️  Note: Live HTTP server not running on port 3000 (build-time check)');
      resolve();
    });
  });
}

(async () => {
  await checkLiveServer();

  console.log('\n====================================================');
  if (errors.length === 0) {
    console.log(`✨ ALL HIDDEN-PAGE CHECKS PASSED (${passes} assertions verified)`);
    console.log('====================================================');
    process.exit(0);
  } else {
    console.error(`💥 HIDDEN-PAGE VALIDATION FAILED WITH ${errors.length} ERROR(S):`);
    errors.forEach((err, i) => console.error(`  ${i + 1}. ${err}`));
    console.log('====================================================');
    process.exit(1);
  }
})();
