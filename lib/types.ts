export type TestStatus = 'proposed' | 'in-progress' | 'completed';

export interface TestMetric {
  label: string;
  value: string;
}

export interface TestImages {
  thumbnail?: string;
  control?: string;
  variant?: string;
  explorations: string[];
}

export interface ABTest {
  testNumber: string;
  name: string;
  shortBlurb: string;
  productArea: string;
  status: TestStatus;
  jiraUrl?: string;
  hypothesis: string;
  description: string;
  metrics: TestMetric[];
  summary: string;
  results: string;
  recommendation: string;
  images: TestImages;
  /** Figma MCP fields for future integration. */
  figmaFileKey?: string;
  figmaNodeId?: string;
  source?: 'manual' | 'figma-mcp';
}

export const TEST_STATUSES: TestStatus[] = ['proposed', 'in-progress', 'completed'];
export const DISPLAY_STATUSES: TestStatus[] = ['in-progress', 'completed'];

export function emptyTest(): Omit<ABTest, 'images'> {
  return {
    testNumber: '',
    name: '',
    shortBlurb: '',
    productArea: '',
    status: 'in-progress',
    jiraUrl: '',
    hypothesis: '',
    description: '',
    metrics: [],
    summary: '',
    results: '',
    recommendation: '',
  };
}
