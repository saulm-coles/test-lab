'use client';

import type { TestOutcome, TestStatus } from '@/lib/types';

export interface FilterState {
  q: string;
  journey: string;
  outcome: TestOutcome | 'all';
  status: TestStatus | 'all';
}

export const emptyFilter: FilterState = {
  q: '',
  journey: 'all',
  outcome: 'all',
  status: 'all',
};

export default function Filters({
  value,
  onChange,
  journeys,
}: {
  value: FilterState;
  onChange: (v: FilterState) => void;
  journeys: string[];
}) {
  const set = <K extends keyof FilterState>(key: K, v: FilterState[K]) =>
    onChange({ ...value, [key]: v });

  return (
    <div className="filters" role="search">
      <input
        type="search"
        placeholder="Search tests, hypotheses, recommendations…"
        value={value.q}
        onChange={(e) => set('q', e.target.value)}
        aria-label="Search tests"
      />
      <select
        value={value.journey}
        onChange={(e) => set('journey', e.target.value)}
        aria-label="Filter by journey section"
      >
        <option value="all">All journey sections</option>
        {journeys.map((j) => (
          <option key={j} value={j}>
            {j}
          </option>
        ))}
      </select>
      <select
        value={value.outcome}
        onChange={(e) => set('outcome', e.target.value as FilterState['outcome'])}
        aria-label="Filter by outcome"
      >
        <option value="all">All outcomes</option>
        <option value="win">Win</option>
        <option value="loss">Loss</option>
        <option value="inconclusive">Inconclusive</option>
        <option value="pending">Pending</option>
      </select>
      <select
        value={value.status}
        onChange={(e) => set('status', e.target.value as FilterState['status'])}
        aria-label="Filter by status"
      >
        <option value="all">All statuses</option>
        <option value="proposed">Proposed</option>
        <option value="in-progress">In progress</option>
        <option value="completed">Completed</option>
      </select>
    </div>
  );
}
