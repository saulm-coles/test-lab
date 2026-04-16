import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ABTest } from './types';

/**
 * Load the aggregated data bundle produced by the ingestion pipeline.
 * Used by Server Components at build/render time.
 */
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
