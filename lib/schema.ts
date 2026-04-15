import type { ABTest, TestStatus, TestOutcome } from './types';
import { TEST_STATUSES, TEST_OUTCOMES } from './types';

/**
 * Runtime validation for incoming test JSON. Used by both the ingestion
 * pipeline (fails fast with a helpful error) and the admin API.
 */
export function validateTest(raw: unknown): {
  ok: true;
  value: ABTest;
} | { ok: false; errors: string[] } {
  const errors: string[] = [];
  if (!raw || typeof raw !== 'object') {
    return { ok: false, errors: ['Test payload must be an object'] };
  }
  const t = raw as Record<string, unknown>;

  const str = (k: string, required = true) => {
    const v = t[k];
    if (v === undefined || v === null || v === '') {
      if (required) errors.push(`Missing required field: ${k}`);
      return '';
    }
    if (typeof v !== 'string') {
      errors.push(`${k} must be a string`);
      return '';
    }
    return v;
  };

  const id = str('id');
  const name = str('name');
  const hypothesis = str('hypothesis');
  const journeySection = str('journeySection');
  const status = str('status') as TestStatus;
  if (status && !TEST_STATUSES.includes(status)) {
    errors.push(`status must be one of ${TEST_STATUSES.join(', ')}`);
  }
  const outcome = str('outcome') as TestOutcome;
  if (outcome && !TEST_OUTCOMES.includes(outcome)) {
    errors.push(`outcome must be one of ${TEST_OUTCOMES.join(', ')}`);
  }

  let uplift: number | null = null;
  if (t.upliftPercentage !== undefined && t.upliftPercentage !== null) {
    const n = Number(t.upliftPercentage);
    if (Number.isNaN(n)) {
      errors.push('upliftPercentage must be a number or null');
    } else {
      uplift = n;
    }
  }

  const metrics = Array.isArray(t.metrics) ? t.metrics : [];
  const recommendations = Array.isArray(t.recommendations)
    ? t.recommendations
    : [];

  if (errors.length) return { ok: false, errors };

  const now = new Date().toISOString();
  const value: ABTest = {
    id,
    name,
    hypothesis,
    journeySection,
    status,
    outcome,
    upliftPercentage: uplift,
    metrics: metrics as ABTest['metrics'],
    recommendations: recommendations as ABTest['recommendations'],
    createdAt: (t.createdAt as string) || now,
    updatedAt: now,
    images: (t.images as ABTest['images']) || {
      control: [],
      variant: [],
      exploration: [],
    },
    workingOn: t.workingOn as ABTest['workingOn'],
    contributor: t.contributor as ABTest['contributor'],
    tags: (t.tags as string[]) || [],
  };
  return { ok: true, value };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .slice(0, 80) || 'test';
}
