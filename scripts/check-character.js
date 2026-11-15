#!/usr/bin/env node

const { spawnSync } = require('child_process');
const path = require('path');

const tsScript = path.join(__dirname, 'check-character.ts');
const args = ['tsx', tsScript, ...process.argv.slice(2)];

const result = spawnSync('npx', args, {
  stdio: 'inherit',
  shell: true,
  cwd: path.join(__dirname, '..'),
});

process.exit(result.status ?? 0);
