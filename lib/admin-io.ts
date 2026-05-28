import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ABTest } from './types';
import { slugify } from './schema';

export const DATA_ROOT = path.join(process.cwd(), 'tests');

export function assertDev() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('Admin APIs are disabled in production builds.');
  }
}

function folderName(test: { testNumber: string; name: string }) {
  return `${test.testNumber}-${slugify(test.name)}`;
}

export async function listTests(): Promise<(Omit<ABTest, 'images'> & { folder: string })[]> {
  await fs.mkdir(DATA_ROOT, { recursive: true });
  const entries = await fs.readdir(DATA_ROOT, { withFileTypes: true });
  const results: (Omit<ABTest, 'images'> & { folder: string })[] = [];
  for (const e of entries) {
    if (!e.isDirectory() || e.name.startsWith('.')) continue;
    const file = path.join(DATA_ROOT, e.name, 'test.json');
    try {
      const raw = await fs.readFile(file, 'utf8');
      const parsed = JSON.parse(raw);
      results.push({ ...parsed, folder: e.name });
    } catch {
      // skip
    }
  }
  return results;
}

export async function readTest(folder: string): Promise<Record<string, unknown> | null> {
  const file = path.join(DATA_ROOT, folder, 'test.json');
  try {
    const raw = await fs.readFile(file, 'utf8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function writeTest(
  input: Record<string, unknown>,
  existingFolder?: string,
): Promise<{ folder: string }> {
  const testNumber = String(input.testNumber || '');
  const name = String(input.name || '');
  if (!testNumber || !name) throw new Error('testNumber and name are required');

  const newFolder = folderName({ testNumber, name });
  const folder = existingFolder || newFolder;
  const dir = path.join(DATA_ROOT, folder);
  await fs.mkdir(dir, { recursive: true });

  // If renaming, move the old folder
  if (existingFolder && existingFolder !== newFolder) {
    const oldDir = path.join(DATA_ROOT, existingFolder);
    const newDir = path.join(DATA_ROOT, newFolder);
    try {
      await fs.rename(oldDir, newDir);
    } catch {
      // if old doesn't exist, just write to new
    }
    const file = path.join(newDir, 'test.json');
    await fs.writeFile(file, JSON.stringify(input, null, 2) + '\n');
    return { folder: newFolder };
  }

  const file = path.join(dir, 'test.json');
  await fs.writeFile(file, JSON.stringify(input, null, 2) + '\n');
  return { folder };
}

export async function deleteTest(folder: string) {
  const dir = path.join(DATA_ROOT, safeFolder(folder));
  await fs.rm(dir, { recursive: true, force: true });
}

export function safeFolder(f: string) {
  const cleaned = f.replace(/[^a-zA-Z0-9._-]/g, '');
  if (!cleaned) throw new Error('Invalid folder name');
  return cleaned;
}

export const IMAGE_NAMES = ['thumbnail', 'control', 'variant'] as const;

export function imagesDir(folder: string) {
  return path.join(DATA_ROOT, safeFolder(folder), 'images');
}
