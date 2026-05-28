import { NextResponse } from 'next/server';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { assertDev, imagesDir, safeFolder } from '@/lib/admin-io';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const MAX_DIM = 1600;
const ALLOWED = new Set(['image/png', 'image/jpeg', 'image/webp', 'image/avif']);

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    assertDev();
    const folder = safeFolder(params.id);
    const form = await req.formData();
    const imageName = String(form.get('name') || '');
    if (!imageName) {
      return NextResponse.json({ error: 'name is required (thumbnail, control, variant, or exploration-N)' }, { status: 400 });
    }

    const file = form.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'file is required' }, { status: 400 });
    }
    if (file.type && !ALLOWED.has(file.type)) {
      return NextResponse.json({ error: 'unsupported file type' }, { status: 400 });
    }

    const destDir = imagesDir(folder);
    await fs.mkdir(destDir, { recursive: true });

    const ext = path.extname(file.name).toLowerCase();
    const outName = `${imageName}${ext}`;
    const outPath = path.join(destDir, outName);

    const buf = Buffer.from(await file.arrayBuffer());
    await sharp(buf, { failOn: 'none' })
      .rotate()
      .resize({ width: MAX_DIM, height: MAX_DIM, fit: 'inside', withoutEnlargement: true })
      .toFile(outPath);

    return NextResponse.json({ ok: true, file: outName });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: { id: string } },
) {
  try {
    assertDev();
    const folder = safeFolder(params.id);
    const url = new URL(req.url);
    const fileName = url.searchParams.get('file') || '';
    if (!fileName) {
      return NextResponse.json({ error: 'file query param required' }, { status: 400 });
    }
    const target = path.join(imagesDir(folder), path.basename(fileName));
    await fs.rm(target, { force: true });
    return NextResponse.json({ ok: true });
  } catch (err: unknown) {
    return NextResponse.json({ error: (err as Error).message }, { status: 400 });
  }
}
