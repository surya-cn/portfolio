const fs = require('fs');
const path = require('path');

// Prohibited window.__* hooks that must NOT exist in production client bundles
const PROHIBITED_HOOKS = [
  '__arrivalBeamCenter',
  '__triggerArrivalEffect',
  '__isPointerLocked',
  '__playerPos',
  '__portalFramingActive',
  '__camPitch',
  '__camYaw',
  '__charHeading',
  '__camDist',
  '__charOpacity',
  '__forceCompleteArrival',
  '__setCamYaw',
  '__simulateMouseDelta',
  '__setDebugCamera',
  '__clearDebugCamera',
  '__setSitting',
  '__triggerKeyMovement',
  '__teleportPlayer',
  '__isArrivalLocked',
  '__materialiseProgress',
  '__materialAuditResult',
  '__largeMeshAuditResult',
  '__auditMaterialLuminance',
  '__auditLargeSurfaces',
  '__portalOverlapAuditResult',
  '__checkPortalOverlaps',
  '__livePortalOverlapAuditResult',
  '__checkLiveScenePortalOverlaps',
  '__contactPostboxState',
  '__setContactFormData',
  '__triggerContactSend',
  '__toggleSimpleForm',
  '__getRenderInfo',
  '__perfInfo',
  '__portalState',
  '__threeScene',
  '__simulateStuckState',
  '__resetWatchdogEvent',
  '__setBillboardOpen',
  '__setDistrict',
  '__setContentFixture',
  '__triggerInteraction',
  '__runRenderAudit',
  '__getRenderAuditReport',
  '__renderAuditResults',
  '__playerDebugState',
  '__getPlayerDebugInfo',
  '__getUiDebugReport',
  '__runLiveFontAudit',
  '__getControlHandoverState',
  '__closeInteraction',
  '__onContactSendStart',
  '__onContactSendSuccess',
  '__onContactSendError',
  '__interactionManager',
  '__moveDebugBuffer',
  '__leakedHookTest',
];

const STATIC_DIR = path.join(process.cwd(), '.next', 'static');

console.log('====================================================');
console.log('RUNNING CHECK:PROD-HOOKS (PRODUCTION LEAK AUDITOR)');
console.log('====================================================');

// Resolve env exactly like `next build` does (.env, .env.production, .env.local; shell vars win).
// An E2E build (NEXT_PUBLIC_E2E set) is meant to contain the hooks, so there is nothing to audit.
const { loadEnvConfig } = require('@next/env');
loadEnvConfig(process.cwd(), false, { info: () => {}, error: console.error });
if (process.env.NEXT_PUBLIC_E2E) {
  console.warn('⚠️  SKIPPED: NEXT_PUBLIC_E2E is set, so this is an E2E build and debug hooks are expected.');
  console.warn('   To audit a production bundle locally, build with the flag cleared:');
  console.warn('   NEXT_PUBLIC_E2E= npm run build');
  process.exit(0);
}

if (!fs.existsSync(STATIC_DIR)) {
  console.error(`❌ ERROR: Build directory not found: ${STATIC_DIR}`);
  console.error('Run "next build" before running check:prod-hooks.');
  process.exit(1);
}

function getAllFiles(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const filePath = path.join(dir, file);
    if (fs.statSync(filePath).isDirectory()) {
      getAllFiles(filePath, fileList);
    } else if (file.endsWith('.js')) {
      fileList.push(filePath);
    }
  }
  return fileList;
}

const jsFiles = getAllFiles(STATIC_DIR);
console.log(`Auditing ${jsFiles.length} client JavaScript bundles in .next/static/...`);

const violations = [];

for (const filePath of jsFiles) {
  const relativePath = path.relative(process.cwd(), filePath);
  const content = fs.readFileSync(filePath, 'utf8');

  for (const hook of PROHIBITED_HOOKS) {
    if (content.includes(hook)) {
      violations.push({
        file: relativePath,
        hook: hook,
      });
    }
  }

  // Also catch generic custom window.__* leaks: window.__ followed by lowercase/camelCase identifier
  const customWindowLeakRegex = /window\.__[a-z][a-zA-Z0-9_]*/g;
  let match;
  while ((match = customWindowLeakRegex.exec(content)) !== null) {
    const leaked = match[0];
    if (leaked.startsWith('window.__next')) continue; // Ignore Next.js internal runtime hooks
    if (!violations.some((v) => v.file === relativePath && v.hook === leaked)) {
      violations.push({
        file: relativePath,
        hook: leaked,
      });
    }
  }
}

if (violations.length > 0) {
  console.error('\n❌ FAIL: Prohibited debug hooks detected in production client bundle:');
  for (const v of violations) {
    console.error(`  - Found "${v.hook}" in ${v.file}`);
  }
  console.error('\nEnsure all debug hooks are wrapped with "if (process.env.NEXT_PUBLIC_E2E)" so SWC/Terser strips them in production.\n');
  process.exit(1);
}

console.log(`✅ PASS: Zero prohibited debug hooks found across ${jsFiles.length} bundles.`);
console.log(`✅ Verified all ${PROHIBITED_HOOKS.length} hook identifiers are stripped in production.`);
console.log('====================================================');
console.log('✨ PROD HOOK AUDIT COMPLETE');
console.log('====================================================');
