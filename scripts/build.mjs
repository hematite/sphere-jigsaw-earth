#!/usr/bin/env node
/**
 * Build wrapper that injects the current build timestamp into src/buildInfo.ts
 * and runs pf-build (tsc --noEmit + esbuild -> dist/bundle.js).
 *
 * Usage:
 *   node scripts/build.mjs [pf-build options...]
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectDir = path.resolve(__dirname, '..');
const buildInfoPath = path.join(projectDir, 'src', 'buildInfo.ts');

function pad2(n) {
  return String(n).padStart(2, '0');
}

export function formatBuildTime(date = new Date()) {
  const year = date.getFullYear();
  const month = pad2(date.getMonth() + 1);
  const day = pad2(date.getDate());
  const hours = pad2(date.getHours());
  const minutes = pad2(date.getMinutes());
  return `${year}-${month}-${day} ${hours}:${minutes}`;
}

const buildTime = formatBuildTime(new Date());
const content = `// Auto-generated at build time by scripts/build.mjs.
// Also supports bundler-level define injection via __BUILD_TIME__.
declare const __BUILD_TIME__: string | undefined;

const GENERATED_BUILD_TIME = '${buildTime}';

export const APP_BUILD_TIME: string =
  typeof __BUILD_TIME__ === 'string' && __BUILD_TIME__.length > 0
    ? __BUILD_TIME__
    : GENERATED_BUILD_TIME;
`;

fs.writeFileSync(buildInfoPath, content, 'utf-8');

const extraArgs = process.argv.slice(2);
const result = spawnSync('pf-build', extraArgs, {
  cwd: projectDir,
  stdio: 'inherit',
});

if (result.error) {
  console.error(`Failed to run pf-build: ${result.error.message}`);
  process.exit(1);
}
process.exit(result.status ?? 0);
