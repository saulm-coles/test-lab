import { NextResponse } from 'next/server';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { assertDev } from '@/lib/admin-io';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Trigger the ingestion pipeline only (fast path for the admin UI). Spawns
 * `node scripts/build-data.mjs` and streams its stdout/stderr back as
 * text/plain so the admin UI can show progress.
 *
 * For a full static rebuild use `npm run rebuild` from the terminal – we
 * intentionally don't trigger `next build` from inside a running dev server
 * because it would fight the live dev process for ports and output folders.
 */
export async function POST() {
  try {
    assertDev();

    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        const script = path.join(process.cwd(), 'scripts', 'build-data.mjs');
        const child = spawn('node', [script], {
          cwd: process.cwd(),
          env: process.env,
        });
        const enc = new TextEncoder();
        const send = (s: string) => controller.enqueue(enc.encode(s));

        child.stdout.on('data', (d) => send(d.toString()));
        child.stderr.on('data', (d) => send(d.toString()));
        child.on('error', (err) => {
          send(`\n[rebuild error] ${err.message}\n`);
          controller.close();
        });
        child.on('close', (code) => {
          send(
            code === 0
              ? `\n✓ Ingestion complete.\nRun \`npm run rebuild\` in a terminal to refresh the static /out bundle.\n`
              : `\n✗ Ingestion exited with code ${code}\n`,
          );
          controller.close();
        });
      },
    });

    return new NextResponse(stream, {
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 403 },
    );
  }
}
