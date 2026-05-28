#!/usr/bin/env node
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STAGE = path.join(ROOT, '.admin-stash');

const ADMIN_PATHS = [
  path.join(ROOT, 'app', 'admin'),
  path.join(ROOT, 'app', 'api'),
];

function run(cmd, args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: ROOT, stdio: 'inherit',
      env: { ...process.env, ...env },
      shell: process.platform === 'win32',
    });
    child.on('close', (code) => code === 0 ? resolve() : reject(new Error(`${cmd} exited ${code}`)));
  });
}

async function exists(p) { try { await fs.access(p); return true; } catch { return false; } }

async function stash() {
  await fs.mkdir(STAGE, { recursive: true });
  for (const src of ADMIN_PATHS) {
    if (!(await exists(src))) continue;
    const dest = path.join(STAGE, path.basename(src));
    await fs.rm(dest, { recursive: true, force: true });
    await fs.rename(src, dest);
  }
}

async function restore() {
  for (const src of ADMIN_PATHS) {
    const dest = path.join(STAGE, path.basename(src));
    if (!(await exists(dest))) continue;
    await fs.rm(src, { recursive: true, force: true });
    await fs.rename(dest, src);
  }
  await fs.rm(STAGE, { recursive: true, force: true });
}

async function main() {
  console.log('── 1/3: ingesting /tests ────────────────────────');
  await run('node', ['scripts/build-data.mjs']);
  console.log('\n── 2/3: stashing admin routes ──────────────────');
  await stash();
  try {
    console.log('\n── 3/3: building static site to /out ──────────');
    await run('npx', ['next', 'build'], { BUILD_MODE: 'export' });
  } finally {
    console.log('\n── restoring admin routes ──────────────────────');
    await restore();
  }
  console.log('\n✓ Done. Static site in /out');
}

main().catch(async (err) => {
  await restore().catch(() => {});
  console.error(err.message);
  process.exit(1);
});
