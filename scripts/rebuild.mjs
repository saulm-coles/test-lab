#!/usr/bin/env node
/**
 * Single-command rebuild.
 *
 *   npm run rebuild
 *
 * 1. Re-ingests /data/tests (validates + compresses images + writes data.json)
 * 2. Moves the dev-only admin UI + API routes out of /app temporarily
 * 3. Builds the Next.js static site into /out
 * 4. Restores the admin routes (always, even on error)
 *
 * This is the only command you need to run to publish an updated site. The
 * admin UI is never part of the static export, by design.
 */
import { spawn } from 'node:child_process';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const STAGE = path.join(ROOT, '.admin-stash');

// Paths that must be hidden during the static export.
const ADMIN_PATHS = [
  path.join(ROOT, 'app', 'admin'),
  path.join(ROOT, 'app', 'api'),
];

function run(cmd, args, env = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, {
      cwd: ROOT,
      stdio: 'inherit',
      env: { ...process.env, ...env },
      shell: process.platform === 'win32',
    });
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${cmd} ${args.join(' ')} exited with ${code}`));
    });
  });
}

async function exists(p) {
  try {
    await fs.access(p);
    return true;
  } catch {
    return false;
  }
}

async function stashAdmin() {
  await fs.mkdir(STAGE, { recursive: true });
  for (const src of ADMIN_PATHS) {
    if (!(await exists(src))) continue;
    const dest = path.join(STAGE, path.basename(src));
    await fs.rm(dest, { recursive: true, force: true });
    await fs.rename(src, dest);
  }
}

async function restoreAdmin() {
  for (const src of ADMIN_PATHS) {
    const dest = path.join(STAGE, path.basename(src));
    if (!(await exists(dest))) continue;
    await fs.rm(src, { recursive: true, force: true });
    await fs.rename(dest, src);
  }
  await fs.rm(STAGE, { recursive: true, force: true });
}

async function main() {
  console.log('── Step 1/3: ingesting /data/tests ──────────────');
  await run('node', ['scripts/build-data.mjs']);

  console.log('\n── Step 2/3: staging admin routes out of /app ──');
  await stashAdmin();

  try {
    console.log('\n── Step 3/3: building static site to /out ──────');
    await run('npx', ['next', 'build'], { BUILD_MODE: 'export' });
  } finally {
    console.log('\n── Restoring admin routes ──────────────────────');
    await restoreAdmin();
  }

  console.log('\n✓ Site rebuilt. Static output is in /out (admin not included).');
}

main().catch(async (err) => {
  await restoreAdmin().catch(() => {});
  console.error(err.message);
  process.exit(1);
});
