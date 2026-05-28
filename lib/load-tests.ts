import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ABTest } from './types';

export async function loadTests(): Promise<ABTest[]> {
  const file = path.join(process.cwd(), 'public', 'generated', 'data.json');
  try {
    const raw = await fs.readFile(file, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed.tests) ? (parsed.tests as ABTest[]) : [];
  } catch {
    return [];
  }
}
