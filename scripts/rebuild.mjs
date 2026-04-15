#!/usr/bin/env node
/**
 * Single-command rebuild.
 *
 *   npm run rebuild
 *
 * 1. Re-ingests /data/tests (validates + compresses images + writes data.json)
 * 2. Builds the Next.js static site into /out
 *
 * This is the only command you need to run to publish an updated site.
 */
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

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

async function main() {
  console.log('── Step 1/2: ingesting /data/tests ──────────────');
  await run('node', ['scripts/build-data.mjs']);
  console.log('\n── Step 2/2: building static site to /out ───────');
  await run('npx', ['next', 'build'], { BUILD_MODE: 'export' });
  console.log('\n✓ Site rebuilt. Static output is in /out');
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
