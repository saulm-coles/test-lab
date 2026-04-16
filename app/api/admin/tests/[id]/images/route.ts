import { NextResponse } from 'next/server';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {
  assertDev,
  IMAGE_SETS,
  type ImageSet,
  imageSetPath,
  safeId,
} from '@/lib/admin-io';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_DIM = 1600;
const ALLOWED = new Set([
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/avif',
]);

/**
 * Multipart image upload for a test. Accepts field `set` (control|variant|
 * exploration) and one or more `files`. Writes compressed webp copies into
 * /data/tests/<id>/images/<set> so the ingestion pipeline picks them up on
 * the next rebuild.
 */
export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    assertDev();
    const id = safeId(params.id);
    const form = await req.formData();
    const setRaw = String(form.get('set') || '');
    if (!IMAGE_SETS.includes(setRaw as ImageSet)) {
      return NextResponse.json(
        { error: `set must be one of ${IMAGE_SETS.join(', ')}` },
        { status: 400 },
      );
    }
    const set = setRaw as ImageSet;

    const files = form.getAll('files').filter((f): f is File => f instanceof File);
    if (!files.length) {
      return NextResponse.json({ error: 'no files provided' }, { status: 400 });
    }

    const destDir = imageSetPath(id, set);
    await fs.mkdir(destDir, { recursive: true });

    const written: string[] = [];
    for (const file of files) {
      if (file.type && !ALLOWED.has(file.type)) continue;
      const buf = Buffer.from(await file.arrayBuffer());
      const base =
        file.name
          .replace(/\.[^.]+$/, '')
          .replace(/[^a-zA-Z0-9-_]+/g, '-')
          .slice(0, 80) || `img-${Date.now()}`;
      const outName = `${base}.webp`;
      const outPath = path.join(destDir, outName);

      await sharp(buf, { failOn: 'none' })
        .rotate()
        .resize({
          width: MAX_DIM,
          height: MAX_DIM,
          fit: 'inside',
          withoutEnlargement: true,
        })
        .webp({ quality: 82 })
        .toFile(outPath);

      written.push(outName);
    }

    return NextResponse.json({ ok: true, written });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 400 },
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    assertDev();
    const id = safeId(params.id);
    const url = new URL(req.url);
    const setRaw = url.searchParams.get('set') || '';
    const fileName = url.searchParams.get('file') || '';
    if (!IMAGE_SETS.includes(setRaw as ImageSet) || !fileName) {
      return NextResponse.json(
        { error: 'set and file query params are required' },
        { status: 400 },
      );
    }
    const target = path.join(imageSetPath(id, setRaw as ImageSet), path.basename(fileName));
    await fs.rm(target, { force: true });
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json(
      { error: (err as Error).message },
      { status: 400 },
    );
  }
}
