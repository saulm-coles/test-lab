#!/usr/bin/env node
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'tests');
const OUT_IMG_DIR = path.join(ROOT, 'public', 'tests');
const OUT_JSON = path.join(ROOT, 'public', 'generated', 'data.json');

const VALID_STATUSES = ['proposed', 'in-progress', 'completed'];
const IMG_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif']);

async function ensureDir(p) {
  await fs.mkdir(p, { recursive: true });
}

async function rmrf(p) {
  await fs.rm(p, { recursive: true, force: true });
}

async function processImage(srcFile, destFile) {
  const ext = path.extname(srcFile).toLowerCase();
  if (!IMG_EXTS.has(ext)) return null;
  const maxDim = 1600;
  const image = sharp(srcFile, { failOn: 'none' });
  const meta = await image.metadata();
  const pipeline = image
    .rotate()
    .resize({
      width: meta.width && meta.width > maxDim ? maxDim : undefined,
      height: meta.height && meta.height > maxDim ? maxDim : undefined,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 82 });
  await ensureDir(path.dirname(destFile));
  await pipeline.toFile(destFile);
}

async function findImage(folder, baseName) {
  try {
    const entries = await fs.readdir(folder);
    const match = entries.find((e) => {
      const name = e.replace(path.extname(e), '').toLowerCase();
      return name === baseName.toLowerCase() && IMG_EXTS.has(path.extname(e).toLowerCase());
    });
    return match || null;
  } catch {
    return null;
  }
}

async function findExplorations(folder) {
  try {
    const entries = await fs.readdir(folder);
    return entries
      .filter((e) => {
        const name = e.replace(path.extname(e), '').toLowerCase();
        return name.startsWith('exploration') && IMG_EXTS.has(path.extname(e).toLowerCase());
      })
      .sort();
  } catch {
    return [];
  }
}

async function ingestOne(folder) {
  const slug = path.basename(folder);
  const jsonFile = path.join(folder, 'test.json');
  let raw;
  try {
    raw = JSON.parse(await fs.readFile(jsonFile, 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') {
      console.warn(`  skipping ${slug}: no test.json`);
      return null;
    }
    throw new Error(`${slug}/test.json invalid JSON: ${err.message}`);
  }

  const errors = [];
  if (!raw.testNumber) errors.push('missing testNumber');
  if (!raw.name) errors.push('missing name');
  if (!raw.productArea) errors.push('missing productArea');
  if (!raw.status || !VALID_STATUSES.includes(raw.status)) errors.push('invalid status');
  if (errors.length) {
    console.warn(`  skipping ${slug}: ${errors.join(', ')}`);
    return null;
  }

  const imgDir = path.join(folder, 'images');
  const outDir = path.join(OUT_IMG_DIR, slug);
  await rmrf(outDir);

  const images = { explorations: [] };

  for (const name of ['thumbnail', 'control', 'variant']) {
    const file = await findImage(imgDir, name);
    if (file) {
      const dest = path.join(outDir, `${name}.webp`);
      await processImage(path.join(imgDir, file), dest);
      images[name] = `/tests/${slug}/${name}.webp`;
    }
  }

  const explorations = await findExplorations(imgDir);
  for (let i = 0; i < explorations.length; i++) {
    const dest = path.join(outDir, `exploration-${i + 1}.webp`);
    await processImage(path.join(imgDir, explorations[i]), dest);
    images.explorations.push(`/tests/${slug}/exploration-${i + 1}.webp`);
  }

  return {
    testNumber: raw.testNumber,
    name: raw.name,
    shortBlurb: raw.shortBlurb || '',
    productArea: raw.productArea,
    status: raw.status,
    jiraUrl: raw.jiraUrl || '',
    hypothesis: raw.hypothesis || '',
    description: raw.description || '',
    metrics: Array.isArray(raw.metrics) ? raw.metrics : [],
    summary: raw.summary || '',
    results: raw.results || '',
    recommendation: raw.recommendation || '',
    images,
    source: raw.source || 'manual',
    figmaFileKey: raw.figmaFileKey,
    figmaNodeId: raw.figmaNodeId,
  };
}

async function main() {
  console.log('Coles Experiment Results – ingestion pipeline');

  await ensureDir(DATA_DIR);
  await ensureDir(path.dirname(OUT_JSON));
  await ensureDir(OUT_IMG_DIR);

  const entries = await fs.readdir(DATA_DIR, { withFileTypes: true });
  const folders = entries
    .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
    .map((e) => path.join(DATA_DIR, e.name))
    .sort();

  const tests = [];
  for (const folder of folders) {
    console.log(`  → ${path.basename(folder)}`);
    const t = await ingestOne(folder);
    if (t) tests.push(t);
  }

  const bundle = {
    generatedAt: new Date().toISOString(),
    count: tests.length,
    tests,
  };
  await fs.writeFile(OUT_JSON, JSON.stringify(bundle, null, 2));
  console.log(`\n✓ Ingested ${tests.length} test(s).`);
}

main().catch((err) => {
  console.error('\n✗ Ingestion failed:', err.message || err);
  process.exit(1);
});
