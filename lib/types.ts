/**
 * Canonical A/B test record.
 *
 * This schema is the single source of truth for both the ingestion pipeline
 * and the admin interface. It is intentionally designed to be compatible with
 * a future Figma MCP ingestion step: the `images` block separates `control`,
 * `variant`, and `exploration` sets, each of which is an array of objects
 * carrying enough metadata (source, nodeId, figmaFileKey) that an MCP
 * integration can populate them without changing any consumer code.
 */

export type TestStatus = 'proposed' | 'in-progress' | 'completed';
export type TestOutcome = 'win' | 'loss' | 'inconclusive' | 'pending';

export interface TestMetric {
  name: string;
  baseline?: number | string;
  variant?: number | string;
  unit?: string;
  delta?: number | string;
}

export interface TestImage {
  /** Path relative to /public. Populated by the ingestion pipeline. */
  src: string;
  /** Original filename in /data. */
  originalName: string;
  alt?: string;
  /** Figma-MCP compatible fields, optional today. */
  source?: 'manual' | 'figma-mcp';
  figmaFileKey?: string;
  figmaNodeId?: string;
  width?: number;
  height?: number;
}

export interface TestImageSet {
  control: TestImage[];
  variant: TestImage[];
  exploration: TestImage[];
}

export interface TestRecommendation {
  text: string;
  actioned: boolean;
  liveInProduct?: boolean;
  notes?: string;
}

export interface ABTest {
  /** Stable slug – derived from folder name. */
  id: string;
  name: string;
  hypothesis: string;
  journeySection: string;
  status: TestStatus;
  outcome: TestOutcome;
  upliftPercentage: number | null;
  metrics: TestMetric[];
  recommendations: TestRecommendation[];
  /** ISO date. */
  createdAt: string;
  updatedAt: string;
  /** Populated by the ingestion pipeline from the folder contents. */
  images: TestImageSet;
  /** Optional context for V2 "someone is working on this" signalling. */
  workingOn?: { name: string; note?: string }[];
  /** V3 – which squad/team contributed the test. */
  contributor?: { name: string; squad?: string };
  tags?: string[];
}

export const TEST_STATUSES: TestStatus[] = [
  'proposed',
  'in-progress',
  'completed',
];

export const TEST_OUTCOMES: TestOutcome[] = [
  'win',
  'loss',
  'inconclusive',
  'pending',
];

export function emptyTest(id = 'new-test'): ABTest {
  const now = new Date().toISOString();
  return {
    id,
    name: '',
    hypothesis: '',
    journeySection: '',
    status: 'proposed',
    outcome: 'pending',
    upliftPercentage: null,
    metrics: [],
    recommendations: [],
    createdAt: now,
    updatedAt: now,
    images: { control: [], variant: [], exploration: [] },
  };
}
