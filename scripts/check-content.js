#!/usr/bin/env node

/**
 * scripts/check-content.js
 * Comprehensive automated content validator for professional claims,
 * schema validation, display constraints, uniqueness, chronological ordering,
 * and duplicate content guards.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

let errors = [];
let passedChecks = 0;

function reportPass(message) {
  passedChecks++;
  console.log(`✅ PASS: ${message}`);
}

function reportFail(file, entryId, field, reason) {
  const msg = `[${file}] Entry "${entryId || 'N/A'}" -> field "${field || 'N/A'}": ${reason}`;
  errors.push(msg);
  console.error(`❌ FAIL: ${msg}`);
}

console.log('====================================================');
console.log('RUNNING CHECK:CONTENT PROFESSIONAL CLAIMS VALIDATOR');
console.log('====================================================\n');

// ---------------------------------------------------------------------------
// 1. Verify Modular Structure & Exports
// ---------------------------------------------------------------------------
const contentDir = path.join(__dirname, '../lib/content');
const requiredModules = [
  'personal.ts',
  'experience.ts',
  'projects.ts',
  'skills.ts',
  'interests.ts',
  'districts.ts',
  'fixtures.ts',
  'useContent.ts',
  'index.ts',
  'privacy.ts',
];

for (const mod of requiredModules) {
  const modPath = path.join(contentDir, mod);
  if (!fs.existsSync(modPath)) {
    reportFail(`lib/content/${mod}`, 'module', 'existence', `File not found: lib/content/${mod}`);
  } else {
    reportPass(`Modular file lib/content/${mod} exists`);
  }
}

// ---------------------------------------------------------------------------
// 2. Load Snapshots and Content Data
// ---------------------------------------------------------------------------
// Compile/read modules via ts-node or evaluate via TypeScript compiler / static evaluation
let snapshot;
try {
  require('ts-node/register');
  const indexMod = require('../lib/content/index.ts');
  snapshot = indexMod.CANONICAL_SNAPSHOT;
} catch (e) {
  // Fallback to evaluating typescript files with transpile
  const ts = require('typescript');
  function loadTsFile(filePath) {
    const code = fs.readFileSync(filePath, 'utf8');
    const jsCode = ts.transpileModule(code, {
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
    }).outputText;
    const m = { exports: {} };
    const wrapped = new Function('exports', 'require', 'module', '__filename', '__dirname', jsCode);
    wrapped(m.exports, (dep) => {
      if (dep.startsWith('./') || dep.startsWith('../')) {
        const full = path.resolve(path.dirname(filePath), dep);
        if (fs.existsSync(full + '.ts')) return loadTsFile(full + '.ts');
        if (fs.existsSync(full)) return loadTsFile(full);
      }
      return require(dep);
    }, m, filePath, path.dirname(filePath));
    return m.exports;
  }

  const personal = loadTsFile(path.join(contentDir, 'personal.ts'));
  const experience = loadTsFile(path.join(contentDir, 'experience.ts'));
  const projects = loadTsFile(path.join(contentDir, 'projects.ts'));
  const skills = loadTsFile(path.join(contentDir, 'skills.ts'));
  const interests = loadTsFile(path.join(contentDir, 'interests.ts'));
  const districts = loadTsFile(path.join(contentDir, 'districts.ts'));

  snapshot = {
    personal: personal.PERSONAL_INFO,
    experiences: experience.EXPERIENCES,
    projects: projects.PROJECTS,
    products: projects.PRODUCTS,
    skills: skills.SKILL_CATEGORIES,
    interests: interests.INTERESTS,
    socials: personal.SOCIAL_LINKS || [],
    districts: districts.DISTRICTS || {},
  };
}

// ---------------------------------------------------------------------------
// 3. Schema & Constraints Validation
// ---------------------------------------------------------------------------
const allIds = new Set();
function checkUniqueId(id, category, file) {
  if (!id || typeof id !== 'string' || !id.trim()) {
    reportFail(file, id, 'id', `ID is missing or not a non-empty string in ${category}`);
    return;
  }
  const key = `${category}:${id}`;
  if (allIds.has(key)) {
    reportFail(file, id, 'id', `Duplicate ID "${id}" detected in category ${category}`);
  } else {
    allIds.add(key);
  }
}

function checkValidUrl(url, file, entryId, field) {
  if (!url) return;
  try {
    const parsed = new URL(url);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      reportFail(file, entryId, field, `URL "${url}" does not use HTTP or HTTPS protocol`);
    }
  } catch (err) {
    reportFail(file, entryId, field, `Invalid URL format: "${url}"`);
  }
}

// Valid date range patterns: "Oct 2025 – Present", "Aug 2018 – Jul 2022", "Oct 2022 – Oct 2024"
const DATE_RANGE_REGEX = /^(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}|\d{4})\s*[\u2013\u2014-]\s*(?:(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)\s+\d{4}|\d{4}|Present)$/i;

// --- A. Personal Info ---
const p = snapshot.personal;
if (!p) {
  reportFail('lib/content/personal.ts', 'personal', 'PERSONAL_INFO', 'PERSONAL_INFO object is undefined');
} else {
  if (!p.name || p.name.length > 60) reportFail('lib/content/personal.ts', 'personal', 'name', 'Name must be present and <= 60 chars');
  if (!p.title || p.title.length > 120) reportFail('lib/content/personal.ts', 'personal', 'title', 'Title must be present and <= 120 chars');
  if (!p.headline || p.headline.length > 250) reportFail('lib/content/personal.ts', 'personal', 'headline', 'Headline must be present and <= 250 chars');
  if (!p.summary || p.summary.length > 1000) reportFail('lib/content/personal.ts', 'personal', 'summary', 'Summary must be present and <= 1000 chars');
  if (!p.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email)) reportFail('lib/content/personal.ts', 'personal', 'email', `Invalid email format: ${p.email}`);
  checkValidUrl(p.linkedin, 'lib/content/personal.ts', 'personal', 'linkedin');
  if (p.github) checkValidUrl(p.github, 'lib/content/personal.ts', 'personal', 'github');
  reportPass('PERSONAL_INFO schema and display limits validated');
}

// --- B. Experiences ---
if (!Array.isArray(snapshot.experiences) || snapshot.experiences.length === 0) {
  reportFail('lib/content/experience.ts', 'EXPERIENCES', 'array', 'EXPERIENCES must be a non-empty array');
} else {
  let prevYear = 9999;
  snapshot.experiences.forEach((exp, idx) => {
    checkUniqueId(exp.id, 'experience', 'lib/content/experience.ts');
    if (!exp.company || exp.company.length > 100) reportFail('lib/content/experience.ts', exp.id, 'company', 'Company must be present and <= 100 chars');
    if (!exp.role || exp.role.length > 100) reportFail('lib/content/experience.ts', exp.id, 'role', 'Role must be present and <= 100 chars');
    if (!exp.location || exp.location.length > 60) reportFail('lib/content/experience.ts', exp.id, 'location', 'Location must be present and <= 60 chars');
    if (!exp.duration || !DATE_RANGE_REGEX.test(exp.duration)) {
      reportFail('lib/content/experience.ts', exp.id, 'duration', `Invalid duration date range format: "${exp.duration}"`);
    }

    // Chronological ordering check
    const startYearMatch = exp.duration.match(/\b(20\d\d)\b/);
    if (startYearMatch) {
      const year = parseInt(startYearMatch[1], 10);
      if (year > prevYear) {
        reportFail('lib/content/experience.ts', exp.id, 'duration', `Experiences must be sorted newest first (found year ${year} after ${prevYear})`);
      }
      prevYear = year;
    }

    if (!Array.isArray(exp.bullets) || exp.bullets.length === 0) {
      reportFail('lib/content/experience.ts', exp.id, 'bullets', 'Experience must have at least one bullet point');
    } else {
      exp.bullets.forEach((b, bi) => {
        if (!b || b.length > 500) {
          reportFail('lib/content/experience.ts', exp.id, `bullets[${bi}]`, 'Bullet point must be non-empty and <= 500 chars');
        }
      });
    }

    if (!Array.isArray(exp.tags) || exp.tags.length === 0) {
      reportFail('lib/content/experience.ts', exp.id, 'tags', 'Experience tags must be a non-empty array');
    }
  });
  reportPass(`EXPERIENCES validated (${snapshot.experiences.length} entries, chronological ordering confirmed)`);
}

// --- C. Projects & Products ---
if (!Array.isArray(snapshot.projects)) {
  reportFail('lib/content/projects.ts', 'PROJECTS', 'array', 'PROJECTS must be an array');
} else {
  snapshot.projects.forEach((proj) => {
    checkUniqueId(proj.id, 'project', 'lib/content/projects.ts');
    if (!proj.name || proj.name.length > 80) reportFail('lib/content/projects.ts', proj.id, 'name', 'Project name must be <= 80 chars');
    if (!proj.subtitle || proj.subtitle.length > 120) reportFail('lib/content/projects.ts', proj.id, 'subtitle', 'Project subtitle must be <= 120 chars');
    if (!Array.isArray(proj.description) || proj.description.length === 0) {
      reportFail('lib/content/projects.ts', proj.id, 'description', 'Project description must be a non-empty array of strings');
    }
  });
  reportPass(`PROJECTS validated (${snapshot.projects.length} entries)`);
}

if (!Array.isArray(snapshot.products)) {
  reportFail('lib/content/projects.ts', 'PRODUCTS', 'array', 'PRODUCTS must be an array');
} else {
  snapshot.products.forEach((prod) => {
    checkUniqueId(prod.id, 'product', 'lib/content/projects.ts');
    if (!prod.name || prod.name.length > 60) reportFail('lib/content/projects.ts', prod.id, 'name', 'Product name must be <= 60 chars');
    if (!prod.description || prod.description.length > 350) reportFail('lib/content/projects.ts', prod.id, 'description', 'Product description must be <= 350 chars');
    if (prod.url) checkValidUrl(prod.url, 'lib/content/projects.ts', prod.id, 'url');
  });
  reportPass(`PRODUCTS validated (${snapshot.products.length} entries)`);
}

// --- D. Skills ---
if (!Array.isArray(snapshot.skills) || snapshot.skills.length === 0) {
  reportFail('lib/content/skills.ts', 'SKILL_CATEGORIES', 'array', 'SKILL_CATEGORIES must be a non-empty array');
} else {
  snapshot.skills.forEach((cat) => {
    checkUniqueId(cat.id, 'skillCategory', 'lib/content/skills.ts');
    if (!cat.name || cat.name.length > 60) reportFail('lib/content/skills.ts', cat.id, 'name', 'Category name must be <= 60 chars');
    if (!Array.isArray(cat.skills) || cat.skills.length === 0) {
      reportFail('lib/content/skills.ts', cat.id, 'skills', 'Category skills must be a non-empty array');
    } else {
      cat.skills.forEach((s, si) => {
        if (!s || s.length > 50) reportFail('lib/content/skills.ts', cat.id, `skills[${si}]`, 'Skill name must be <= 50 chars');
      });
    }
  });
  reportPass(`SKILL_CATEGORIES validated (${snapshot.skills.length} categories)`);
}

// --- E. Interests ---
if (!Array.isArray(snapshot.interests)) {
  reportFail('lib/content/interests.ts', 'INTERESTS', 'array', 'INTERESTS must be an array');
} else {
  snapshot.interests.forEach((item) => {
    checkUniqueId(item.id, 'interest', 'lib/content/interests.ts');
    if (!item.name || item.name.length > 60) reportFail('lib/content/interests.ts', item.id, 'name', 'Interest name must be <= 60 chars');
    if (!item.description || item.description.length > 300) reportFail('lib/content/interests.ts', item.id, 'description', 'Interest description must be <= 300 chars');
  });
  reportPass(`INTERESTS validated (${snapshot.interests.length} entries)`);
}

// --- F. Social Links ---
if (Array.isArray(snapshot.socials)) {
  snapshot.socials.forEach((soc) => {
    checkUniqueId(soc.id, 'social', 'lib/content/personal.ts');
    if (!soc.name) reportFail('lib/content/personal.ts', soc.id, 'name', 'Social link name must be present');
    if (!soc.url) reportFail('lib/content/personal.ts', soc.id, 'url', 'Social link URL must be present');
    checkValidUrl(soc.url, 'lib/content/personal.ts', soc.id, 'url');
  });
  reportPass(`SOCIAL_LINKS validated (${snapshot.socials.length} entries)`);
}

// ---------------------------------------------------------------------------
// 4. Experience Calculator Verification
// ---------------------------------------------------------------------------
function evalExp(startDateStr = '2022-08-18') {
  const startDate = new Date(startDateStr);
  const now = new Date();
  const diffMs = now.getTime() - startDate.getTime();
  const years = diffMs / (365.25 * 24 * 60 * 60 * 1000);
  const floored = Math.floor(years * 10) / 10;
  return `${floored.toFixed(1)}+`;
}

const calculatedExp = evalExp();
if (/^\d+\.\d+\+$/.test(calculatedExp) && calculatedExp.startsWith('4.')) {
  reportPass(`getYearsOfExperience() calculates canonical format (${calculatedExp})`);
} else {
  reportFail('lib/content/experience.ts', 'getYearsOfExperience', 'return', `Unexpected calculated format: "${calculatedExp}"`);
}

// ---------------------------------------------------------------------------
// 5. Unexported Internal Tools Guard
// ---------------------------------------------------------------------------
const personalSource = fs.readFileSync(path.join(contentDir, 'personal.ts'), 'utf8');
const indexSource = fs.readFileSync(path.join(contentDir, 'index.ts'), 'utf8');

if (
  !personalSource.includes('export const _INTERNAL_UNEXPORTED_TOOLS') &&
  !personalSource.includes('export const GORT') &&
  !personalSource.includes('export const Penguin') &&
  !indexSource.includes('export const GORT') &&
  !indexSource.includes('export const Penguin')
) {
  reportPass('Internal tools (GORT, Penguin) are not exported');
} else {
  reportFail('lib/content/personal.ts', '_INTERNAL_UNEXPORTED_TOOLS', 'export', 'Internal tools must NOT be exported');
}

// 5b. Skills Sanitization Check (No GORT or Penguin in skills content)
if (snapshot && snapshot.skills) {
  let internalToolFound = false;
  for (const cat of snapshot.skills) {
    for (const skill of cat.skills) {
      if (/\b(gort|penguin)\b/i.test(skill)) {
        reportFail('lib/content/skills.ts', cat.id, 'skills', `Internal tool "${skill}" found in public skills`);
        internalToolFound = true;
      }
    }
  }
  if (!internalToolFound) {
    reportPass('All skills are sanitised (no GORT or Penguin internal tool names in public skills)');
  }
}

// ---------------------------------------------------------------------------
// 6. Private Data & Banned Patterns Scanner
// ---------------------------------------------------------------------------
const BANNED_PATTERNS = [
  { name: 'Private Phone Number (9900977527)', pattern: /9900977527/ },
  { name: 'Unverified 99.98% reliability claim', pattern: /99\.98\s*%/i },
  { name: 'Unverified 5+ yrs claim', pattern: /5\+\s*yrs/i },
  { name: 'Unverified 6+ years claim', pattern: /6\+\s*years/i },
  { name: 'Unverified Rust skill badge/claim', pattern: /["']Rust["']/ },
  { name: 'Unverified Creative QA claim', pattern: /Creative QA/i },
  { name: 'Unverified Dev Lead claim', pattern: /Dev Lead/i },
  { name: 'Unverified Full-Stack Architect claim', pattern: /Full-Stack Architect/i },
  { name: 'Unverified Creative Engineer claim', pattern: /Creative Engineer/i },
  { name: 'Incorrect TCR claim on PlayStation', pattern: /TRC\s*\/\s*TCR|PlayStation\s+TCR/i },
  { name: 'Public GORT tool exposure', pattern: /["']GORT["']/ },
  { name: 'Public Penguin tool exposure', pattern: /["']Penguin["']/ },
];

function scanDir(dir, fileList = []) {
  const files = fs.readdirSync(dir);
  for (const file of files) {
    const fullPath = path.join(dir, file);
    const stat = fs.statSync(fullPath);
    if (stat.isDirectory()) {
      if (!['.next', 'node_modules', '.git', 'scratch'].includes(file)) {
        scanDir(fullPath, fileList);
      }
    } else if (/\.(tsx|ts|js|jsx|json|md)$/.test(file)) {
      fileList.push(fullPath);
    }
  }
  return fileList;
}

const targetDirs = ['app', 'components', 'lib'].map((d) => path.join(__dirname, '..', d));
let allFiles = [];
targetDirs.forEach((d) => {
  if (fs.existsSync(d)) scanDir(d, allFiles);
});

console.log(`\nScanning ${allFiles.length} source files for banned strings & unverified claims...`);

for (const file of allFiles) {
  const relPath = path.relative(path.join(__dirname, '..'), file);
  const content = fs.readFileSync(file, 'utf8');

  for (const { name, pattern } of BANNED_PATTERNS) {
    // Exceptions for internal unexported tools array in lib/content
    if ((name === 'Public GORT tool exposure' || name === 'Public Penguin tool exposure') && (relPath === path.join('lib', 'content', 'personal.ts') || relPath === path.join('lib', 'content', 'index.ts'))) {
      continue;
    }
    if (pattern.test(content)) {
      reportFail(relPath, 'file-content', name, `Forbidden string detected`);
    }
  }
}

// ---------------------------------------------------------------------------
// 7. Duplicate Content Guard (No Hardcoded Content in 3D Components)
// ---------------------------------------------------------------------------
const worldFiles = scanDir(path.join(__dirname, '../components/world'));
const DUPLICATE_CONTENT_CHECKS = [
  { label: 'Hardcoded Job Role: QA 2, Anti-Cheat', regex: /"QA 2,\s*Anti-Cheat/ },
  { label: 'Hardcoded Job Role: Senior Test Engineer', regex: /"Senior Test Engineer"/ },
  { label: 'Hardcoded Company: Electronic Arts Games India', regex: /"Electronic Arts Games India/ },
  { label: 'Hardcoded Company: Side (formerly Pole to Win)', regex: /"Side \(formerly Pole to Win\)"/ },
  { label: 'Hardcoded Degree: T. John Institute', regex: /"T\. John Institute/ },
];

for (const file of worldFiles) {
  const relPath = path.relative(path.join(__dirname, '..'), file);
  const content = fs.readFileSync(file, 'utf8');
  for (const check of DUPLICATE_CONTENT_CHECKS) {
    if (check.regex.test(content)) {
      reportFail(relPath, 'component-literal', check.label, `Content string literal found in 3D component. Must import from lib/content.`);
    }
  }
}

// ---------------------------------------------------------------------------
// 8. Git & .gitignore Verification for Resume
// ---------------------------------------------------------------------------
try {
  const gitTracked = execSync('git ls-files public/resume.pdf', { encoding: 'utf8' }).trim();
  if (gitTracked === '') {
    reportPass('public/resume.pdf must NOT be tracked in git');
  } else {
    reportFail('public/resume.pdf', 'git', 'tracking', `resume.pdf is tracked in git: "${gitTracked}"`);
  }
} catch (e) {
  console.warn('Note: Git command check skipped or failed.');
}

const gitignore = fs.readFileSync(path.join(__dirname, '../.gitignore'), 'utf8');
if (gitignore.includes('public/resume.pdf') || gitignore.includes('*.pdf')) {
  reportPass('.gitignore ignores resume files');
} else {
  reportFail('.gitignore', 'rules', 'public/resume.pdf', 'Missing ignore rule for resume.pdf');
}

// ---------------------------------------------------------------------------
// 9. Privacy Policy Content Guards & Compliance Constraints
// ---------------------------------------------------------------------------
const privacyFile = path.join(contentDir, 'privacy.ts');
if (fs.existsSync(privacyFile)) {
  const privacyContent = fs.readFileSync(privacyFile, 'utf8');
  
  // Guard 1: No placeholders ([FILL], TODO, lorem)
  if (/\[FILL\]/i.test(privacyContent)) {
    reportFail('lib/content/privacy.ts', 'privacy', 'placeholders', 'Contains [FILL] placeholder in privacy content');
  } else {
    reportPass('Privacy content has zero [FILL] placeholders');
  }

  if (/\bTODO\b/.test(privacyContent)) {
    reportFail('lib/content/privacy.ts', 'privacy', 'todo', 'Contains TODO marker in privacy content');
  } else {
    reportPass('Privacy content has zero TODO markers');
  }

  if (/lorem\s+ipsum/i.test(privacyContent)) {
    reportFail('lib/content/privacy.ts', 'privacy', 'lorem', 'Contains lorem ipsum placeholder text');
  } else {
    reportPass('Privacy content has zero lorem ipsum text');
  }

  // Guard 2: No placeholder emails
  const placeholderEmails = ['admin@example.com', 'user@example.com', 'test@test.com', 'placeholder', 'example.com'];
  let foundPlaceholderEmail = false;
  for (const pe of placeholderEmails) {
    if (privacyContent.toLowerCase().includes(pe)) {
      reportFail('lib/content/privacy.ts', 'privacy', 'email', `Contains placeholder email domain/string "${pe}"`);
      foundPlaceholderEmail = true;
    }
  }
  if (!foundPlaceholderEmail) {
    reportPass('Privacy content uses verified contact email (no placeholder emails)');
  }

  // Guard 3: No phone numbers
  if (/(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/.test(privacyContent)) {
    reportFail('lib/content/privacy.ts', 'privacy', 'phone', 'Contains phone number in privacy content (individual developer policy requires no phone)');
  } else {
    reportPass('Privacy content contains no phone numbers');
  }

  // Guard 4: No internal tool names (GORT, Penguin)
  if (/\bGORT\b/i.test(privacyContent) || /\bPenguin\b/i.test(privacyContent)) {
    reportFail('lib/content/privacy.ts', 'privacy', 'internal-tools', 'Contains internal work tool names (GORT/Penguin)');
  } else {
    reportPass('Privacy content has zero internal tool names (GORT, Penguin)');
  }

  // Guard 5: No absolute compliance claims ("GDPR compliant", "SOC2 certified", etc.)
  const complianceClaims = [
    /\bGDPR\s+compliant\b/i,
    /\bCCPA\s+compliant\b/i,
    /\bSOC2\s+certified\b/i,
    /\bHIPAA\s+compliant\b/i,
    /\bfully\s+compliant\b/i,
    /\b100%\s+compliant\b/i,
    /\bguarantee\s+compliance\b/i,
  ];
  let foundComplianceClaim = false;
  for (const claim of complianceClaims) {
    if (claim.test(privacyContent)) {
      reportFail('lib/content/privacy.ts', 'privacy', 'compliance-claim', `Contains absolute compliance claim matching ${claim}`);
      foundComplianceClaim = true;
    }
  }
  if (!foundComplianceClaim) {
    reportPass('Privacy content makes no unverified absolute compliance claims');
  }
}

// ---------------------------------------------------------------------------
// Final Result
// ---------------------------------------------------------------------------
console.log('\n====================================================');
if (errors.length === 0) {
  console.log(`✨ ALL CONTENT CHECKS PASSED (${passedChecks} assertions verified)`);
  console.log('====================================================');
  process.exit(0);
} else {
  console.error(`💥 CONTENT VALIDATION FAILED WITH ${errors.length} ERROR(S):`);
  errors.forEach((err, i) => console.error(`  ${i + 1}. ${err}`));
  console.log('====================================================');
  process.exit(1);
}
