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

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;

export function formatBuildTime(date = new Date()) {
  const input = date instanceof Date ? date : new Date(date);
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Tokyo',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    }).formatToParts(input);
    const get = (type) => parts.find((p) => p.type === type)?.value;
    const year = get('year');
    const month = get('month');
    const day = get('day');
    const hour = get('hour');
    const minute = get('minute');
    if (year && month && day && hour && minute) {
      const normalizedHour = hour === '24' ? '00' : hour;
      return `${year}-${month}-${day} ${normalizedHour}:${minute} JST`;
    }
  } catch {
    // Fall back to explicit UTC+9 arithmetic below if Intl timezone data is unavailable.
  }

  const jst = new Date(input.getTime() + JST_OFFSET_MS);
  const year = jst.getUTCFullYear();
  const month = pad2(jst.getUTCMonth() + 1);
  const day = pad2(jst.getUTCDate());
  const hours = pad2(jst.getUTCHours());
  const minutes = pad2(jst.getUTCMinutes());
  return `${year}-${month}-${day} ${hours}:${minutes} JST`;
}

function runBuild() {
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
  console.log(`[build] Generated src/buildInfo.ts -> Build: ${buildTime}`);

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
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  runBuild();
}
