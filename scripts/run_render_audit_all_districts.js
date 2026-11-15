const puppeteer = require('C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf/scratch/puppeteer-test/node_modules/puppeteer');
const path = require('path');
const fs = require('fs');

const ARTIFACT_DIR = 'C:/Users/surya/.gemini/antigravity/brain/cc9e4225-96b5-4881-9d1f-04f5f1c4aebf';
if (!fs.existsSync(ARTIFACT_DIR)) {
  fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const DISTRICTS = [
  { id: 'city', name: 'Central Block (City)' },
  { id: 'arcade', name: 'Arcade Plaza' },
  { id: 'green-valley', name: 'Green Valley' },
  { id: 'skills', name: 'Tech Foundry' },
  { id: 'contact', name: 'Comms Tower' },
];

async function run() {
  console.log('===========================================================');
  console.log('STARTING RENDER AUDIT BASELINE RUN ACROSS ALL 5 DISTRICTS');
  console.log('===========================================================');

  const browser = await puppeteer.launch({
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
  });

  const page = await browser.newPage();
  await page.setViewport({ width: 1440, height: 900 });

  const allReports = {};

  try {
    for (const district of DISTRICTS) {
      console.log(`\n-----------------------------------------------------------`);
      console.log(`[AUDIT] Mounting district: ${district.name} (?zone=${district.id}&debug=render-audit)...`);
      console.log(`-----------------------------------------------------------`);

      await page.goto(`http://127.0.0.1:3000/world?zone=${district.id}&debug=render-audit`, {
        waitUntil: 'networkidle2',
      });

      // Wait for 3D scene and district components to mount and render audit to settle
      await sleep(3500);

      // Trigger audit explicitly to ensure complete traverse
      const report = await page.evaluate((dId) => {
        if (window.__runRenderAudit) {
          return window.__runRenderAudit(dId);
        }
        if (window.__getRenderAuditReport) {
          return window.__getRenderAuditReport(dId);
        }
        return null;
      }, district.id);

      if (!report) {
        console.error(`❌ ERROR: Could not retrieve render audit report for ${district.id}`);
        continue;
      }

      allReports[district.id] = report;

      console.log(`\nDistrict: ${district.name} (${district.id})`);
      console.log(`Total Checks: ${report.totalChecks} | Failures: ${report.failures} | Warnings: ${report.warnings}`);
      console.log(`Status: ${report.failures > 0 ? 'FLAGGED ❌' : 'CLEAN ✅'}`);

      console.table(
        report.rows.map((r) => ({
          Check: r.check,
          Item: r.item.slice(0, 32),
          Status: r.status,
          Details: r.details.slice(0, 75),
        }))
      );

      // Save screenshot
      const shotPath = path.join(ARTIFACT_DIR, `render_audit_${district.id.replace('-', '_')}.png`);
      await page.screenshot({ path: shotPath });
      console.log(`  ✓ Screenshot saved: ${shotPath}`);
    }

    // Save full JSON report
    const jsonPath = path.join(ARTIFACT_DIR, 'baseline_render_audit_report.json');
    fs.writeFileSync(jsonPath, JSON.stringify(allReports, null, 2), 'utf8');
    console.log(`\n✓ Full JSON report saved to ${jsonPath}`);
    console.log('===========================================================');
    console.log('RENDER AUDIT BASELINE COLLECTION COMPLETE');
    console.log('===========================================================');
  } catch (err) {
    console.error('Audit run error:', err);
    process.exit(1);
  } finally {
    await browser.close();
  }
}

run();
