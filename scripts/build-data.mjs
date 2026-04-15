#!/usr/bin/env node
/**
 * Ingestion pipeline.
 *
 * Reads every folder under /data/tests, validates its test.json against the
 * schema, copies & compresses images into /public/tests/<slug>, and writes a
 * single aggregated /public/generated/data.json for the site to consume.
 *
 * This is the seam that the future Figma MCP integration will plug into –
 * swap the "read folder" step for "fetch from MCP" and the rest of the
 * pipeline continues to work unchanged.
 */

import { promises as fs } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DATA_DIR = path.join(ROOT, 'data', 'tests');
const OUT_IMG_DIR = path.join(ROOT, 'public', 'tests');
const OUT_JSON = path.join(ROOT, 'public', 'generated', 'data.json');

const VALID_STATUSES = ['proposed', 'in-progress', 'completed'];
const VALID_OUTCOMES = ['win', 'loss', 'inconclusive', 'pending'];
const IMG_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif']);
const IMAGE_SETS = ['control', 'variant', 'exploration'];

async function ensureDir(p) {
  await fs.mkdir(p, { recursive: true });
}

async function rmrf(p) {
  await fs.rm(p, { recursive: true, force: true });
}

async function readJson(file) {
  const raw = await fs.readFile(file, 'utf8');
  return JSON.parse(raw);
}

function validate(test, ctx) {
  const errors = [];
  const need = (k) => {
    if (!test[k] && test[k] !== 0) errors.push(`${ctx}: missing ${k}`);
  };
  need('id');
  need('name');
  need('hypothesis');
  need('journeySection');
  need('status');
  need('outcome');
  if (test.status && !VALID_STATUSES.includes(test.status)) {
    errors.push(`${ctx}: status must be one of ${VALID_STATUSES.join(', ')}`);
  }
  if (test.outcome && !VALID_OUTCOMES.includes(test.outcome)) {
    errors.push(`${ctx}: outcome must be one of ${VALID_OUTCOMES.join(', ')}`);
  }
  if (errors.length) {
    throw new Error(errors.join('\n'));
  }
}

async function processImage(srcFile, destFile) {
  const ext = path.extname(srcFile).toLowerCase();
  if (!IMG_EXTS.has(ext)) return null;

  const image = sharp(srcFile, { failOn: 'none' });
  const meta = await image.metadata();

  // Cap long edge at 1600px, re-encode as webp for the site bundle.
  const maxDim = 1600;
  const pipeline = image
    .rotate() // respect EXIF
    .resize({
      width: meta.width && meta.width > maxDim ? maxDim : undefined,
      height: meta.height && meta.height > maxDim ? maxDim : undefined,
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: 82 });

  await ensureDir(path.dirname(destFile));
  const info = await pipeline.toFile(destFile);
  return { width: info.width, height: info.height };
}

async function readSetImages(slug, setName, testFolder) {
  const dir = path.join(testFolder, 'images', setName);
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    const files = entries
      .filter((e) => e.isFile() && IMG_EXTS.has(path.extname(e.name).toLowerCase()))
      .map((e) => e.name)
      .sort();
    const results = [];
    for (const file of files) {
      const srcFile = path.join(dir, file);
      const destName = file.replace(path.extname(file), '.webp');
      const destFile = path.join(OUT_IMG_DIR, slug, setName, destName);
      const info = await processImage(srcFile, destFile);
      results.push({
        src: `/tests/${slug}/${setName}/${destName}`,
        originalName: file,
        alt: `${slug} ${setName}`,
        source: 'manual',
        width: info?.width,
        height: info?.height,
      });
    }
    return results;
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function ingestOne(folder) {
  const slug = path.basename(folder);
  const jsonFile = path.join(folder, 'test.json');
  let test;
  try {
    test = await readJson(jsonFile);
  } catch (err) {
    if (err.code === 'ENOENT') {
      console.warn(`  skipping ${slug}: no test.json`);
      return null;
    }
    throw new Error(`${slug}/test.json invalid JSON: ${err.message}`);
  }

  // Prefer the folder name as the canonical id.
  test.id = slug;
  validate(test, slug);

  // Wipe previous optimised images for this slug so renames/removals take effect.
  await rmrf(path.join(OUT_IMG_DIR, slug));

  const images = {
    control: await readSetImages(slug, 'control', folder),
    variant: await readSetImages(slug, 'variant', folder),
    exploration: await readSetImages(slug, 'exploration', folder),
  };

  const now = new Date().toISOString();
  return {
    ...test,
    createdAt: test.createdAt || now,
    updatedAt: now,
    upliftPercentage:
      test.upliftPercentage === undefined || test.upliftPercentage === null
        ? null
        : Number(test.upliftPercentage),
    metrics: Array.isArray(test.metrics) ? test.metrics : [],
    recommendations: Array.isArray(test.recommendations) ? test.recommendations : [],
    tags: Array.isArray(test.tags) ? test.tags : [],
    images,
  };
}

async function listTestFolders() {
  try {
    const entries = await fs.readdir(DATA_DIR, { withFileTypes: true });
    return entries
      .filter((e) => e.isDirectory() && !e.name.startsWith('.'))
      .map((e) => path.join(DATA_DIR, e.name))
      .sort();
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
}

async function main() {
  console.log('Coles A/B Test Lab – ingestion pipeline');
  console.log(`  data:   ${path.relative(ROOT, DATA_DIR)}`);
  console.log(`  output: ${path.relative(ROOT, OUT_JSON)}`);

  await ensureDir(path.dirname(OUT_JSON));
  await ensureDir(OUT_IMG_DIR);

  const folders = await listTestFolders();
  const tests = [];
  for (const folder of folders) {
    console.log(`  → ${path.basename(folder)}`);
    const t = await ingestOne(folder);
    if (t) tests.push(t);
  }

  tests.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));

  const bundle = {
    generatedAt: new Date().toISOString(),
    count: tests.length,
    tests,
  };
  await fs.writeFile(OUT_JSON, JSON.stringify(bundle, null, 2));

  console.log(`\n✓ Ingested ${tests.length} test(s).`);
}

main().catch((err) => {
  console.error('\n✗ Ingestion failed:');
  console.error(err.message || err);
  process.exit(1);
});
