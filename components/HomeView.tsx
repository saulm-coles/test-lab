'use client';

import { useMemo, useState } from 'react';
import type { ABTest } from '@/lib/types';
import Filters, { emptyFilter, type FilterState } from './Filters';
import TestCard from './TestCard';
import Lightbox from './Lightbox';

function matches(test: ABTest, f: FilterState) {
  if (f.journey !== 'all' && test.journeySection !== f.journey) return false;
  if (f.outcome !== 'all' && test.outcome !== f.outcome) return false;
  if (f.status !== 'all' && test.status !== f.status) return false;
  if (f.q.trim()) {
    const q = f.q.trim().toLowerCase();
    const hay = [
      test.name,
      test.hypothesis,
      test.journeySection,
      ...test.recommendations.map((r) => r.text),
      ...(test.tags || []),
    ]
      .join(' ')
      .toLowerCase();
    if (!hay.includes(q)) return false;
  }
  return true;
}

export default function HomeView({ tests }: { tests: ABTest[] }) {
  const [filter, setFilter] = useState<FilterState>(emptyFilter);
  const [lightbox, setLightbox] = useState<{ src: string; alt?: string } | null>(
    null,
  );

  const journeys = useMemo(
    () =>
      Array.from(new Set(tests.map((t) => t.journeySection).filter(Boolean))).sort(),
    [tests],
  );

  const filtered = tests.filter((t) => matches(t, filter));
  const upcoming = filtered.filter(
    (t) => t.status === 'proposed' || t.status === 'in-progress',
  );
  const completed = filtered.filter((t) => t.status === 'completed');

  return (
    <>
      <Filters value={filter} onChange={setFilter} journeys={journeys} />

      <section className="section" aria-labelledby="upcoming-heading">
        <header className="section-header">
          <h2 id="upcoming-heading">Proposed &amp; upcoming</h2>
          <span className="section-count">
            {upcoming.length} test{upcoming.length === 1 ? '' : 's'}
          </span>
        </header>
        {upcoming.length === 0 ? (
          <div className="empty">
            No proposed or in-progress tests match the current filters.
          </div>
        ) : (
          <div className="card-grid">
            {upcoming.map((t) => (
              <TestCard
                key={t.id}
                test={t}
                onOpenImage={(src, alt) => setLightbox({ src, alt })}
              />
            ))}
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="completed-heading">
        <header className="section-header">
          <h2 id="completed-heading">Completed</h2>
          <span className="section-count">
            {completed.length} test{completed.length === 1 ? '' : 's'}
          </span>
        </header>
        {completed.length === 0 ? (
          <div className="empty">
            No completed tests match the current filters.
          </div>
        ) : (
          <div className="card-grid">
            {completed.map((t) => (
              <TestCard
                key={t.id}
                test={t}
                onOpenImage={(src, alt) => setLightbox({ src, alt })}
              />
            ))}
          </div>
        )}
      </section>

      <Lightbox
        src={lightbox?.src || null}
        alt={lightbox?.alt}
        onClose={() => setLightbox(null)}
      />
    </>
  );
}
