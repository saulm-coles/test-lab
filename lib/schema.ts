import type { ABTest, TestStatus } from './types';
import { TEST_STATUSES } from './types';

export function validateTest(raw: unknown): {
  ok: true;
  value: Omit<ABTest, 'images'>;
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

  const testNumber = str('testNumber');
  const name = str('name');
  const shortBlurb = str('shortBlurb', false);
  const productArea = str('productArea');
  const status = str('status') as TestStatus;
  if (status && !TEST_STATUSES.includes(status)) {
    errors.push(`status must be one of ${TEST_STATUSES.join(', ')}`);
  }
  const jiraUrl = str('jiraUrl', false);
  const hypothesis = str('hypothesis', false);
  const description = str('description', false);
  const summary = str('summary', false);
  const results = str('results', false);
  const recommendation = str('recommendation', false);

  const metrics = Array.isArray(t.metrics) ? t.metrics : [];

  if (errors.length) return { ok: false, errors };

  return {
    ok: true,
    value: {
      testNumber,
      name,
      shortBlurb,
      productArea,
      status,
      jiraUrl,
      hypothesis,
      description,
      metrics: metrics as ABTest['metrics'],
      summary,
      results,
      recommendation,
    },
  };
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '')
    .slice(0, 80) || 'test';
}
