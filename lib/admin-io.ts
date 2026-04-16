import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ABTest } from './types';
import { slugify, validateTest } from './schema';

/**
 * Admin-only filesystem helpers. These are imported from dev-only API routes
 * and never run during a production build.
 */

export const DATA_ROOT = path.join(process.cwd(), 'data', 'tests');

export function assertDev() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Admin APIs are disabled in production builds.');
  }
}

export async function listTests(): Promise<ABTest[]> {
  await fs.mkdir(DATA_ROOT, { recursive: true });
  const entries = await fs.readdir(DATA_ROOT, { withFileTypes: true });
  const results: ABTest[] = [];
  for (const e of entries) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue;
    const file = path.join(DATA_ROOT, e.name, 'test.json');
    try {
      const raw = await fs.readFile(file, 'utf8');
      const parsed = JSON.parse(raw);
      parsed.id = e.name;
      const check = validateTest(parsed);
      if (check.ok) results.push(check.value);
    } catch {
      // Skip folders that don't have a valid test.json yet.
    }
  }
  results.sort((a, b) => (a.updatedAt < b.updatedAt ? 1 : -1));
  return results;
}

export async function readTest(id: string): Promise<ABTest | null> {
  const safe = safeId(id);
  const file = path.join(DATA_ROOT, safe, 'test.json');
  try {
    const raw = await fs.readFile(file, 'utf8');
    const parsed = JSON.parse(raw);
    parsed.id = safe;
    const check = validateTest(parsed);
    return check.ok ? check.value : null;
  } catch {
    return null;
  }
}

export async function writeTest(input: Partial<ABTest> & { name: string }): Promise<ABTest> {
  const id = safeId(input.id || slugify(input.name));
  const folder = path.join(DATA_ROOT, id);
  await fs.mkdir(folder, { recursive: true });

  // Merge with any existing record so we don't lose `createdAt` or images.
  const existing = await readTest(id);
  const now = new Date().toISOString();
  const merged: ABTest = {
    id,
    name: input.name,
    hypothesis: input.hypothesis ?? existing?.hypothesis ?? '',
    journeySection: input.journeySection ?? existing?.journeySection ?? '',
    status: input.status ?? existing?.status ?? 'proposed',
    outcome: input.outcome ?? existing?.outcome ?? 'pending',
    upliftPercentage:
      input.upliftPercentage === undefined
        ? (existing?.upliftPercentage ?? null)
        : input.upliftPercentage,
    metrics: input.metrics ?? existing?.metrics ?? [],
    recommendations: input.recommendations ?? existing?.recommendations ?? [],
    tags: input.tags ?? existing?.tags ?? [],
    createdAt: existing?.createdAt || now,
    updatedAt: now,
    // The image array stored in test.json is only a breadcrumb; the ingestion
    // pipeline rebuilds it from the folder on disk.
    images: existing?.images || { control: [], variant: [], exploration: [] },
    contributor: input.contributor ?? existing?.contributor,
    workingOn: input.workingOn ?? existing?.workingOn,
  };

  const check = validateTest(merged);
  if (!check.ok) {
    throw new Error(check.errors.join('; '));
  }

  const file = path.join(folder, 'test.json');
  // Keep the on-disk JSON lean – strip the derived images block.
  const { images: _images, ...persisted } = merged;
  await fs.writeFile(file, JSON.stringify(persisted, null, 2) + '\n');

  return merged;
}

export async function deleteTest(id: string) {
  const safe = safeId(id);
  const folder = path.join(DATA_ROOT, safe);
  await fs.rm(folder, { recursive: true, force: true });
}

export function safeId(id: string) {
  const cleaned = slugify(id);
  if (!cleaned) throw new Error('Invalid id');
  return cleaned;
}

export const IMAGE_SETS = ['control', 'variant', 'exploration'] as const;
export type ImageSet = (typeof IMAGE_SETS)[number];

export function imageSetPath(id: string, set: ImageSet) {
  return path.join(DATA_ROOT, safeId(id), 'images', set);
}
