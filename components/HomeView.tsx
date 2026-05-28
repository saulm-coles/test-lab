'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import type { ABTest, TestStatus } from '@/lib/types';
import { DISPLAY_STATUSES } from '@/lib/types';
import StatusPill from './StatusPill';
import ProductAreaBadge from './ProductAreaBadge';

function matches(test: ABTest, status: TestStatus | 'all', area: string, q: string) {
  if (status !== 'all' && test.status !== status) return false;
  if (area !== 'all' && test.productArea !== area) return false;
  if (q.trim()) {
    const hay = [test.name, test.shortBlurb, test.testNumber]
      .join(' ')
      .toLowerCase();
    if (!hay.includes(q.trim().toLowerCase())) return false;
  }
  return true;
}

export default function HomeView({ tests }: { tests: ABTest[] }) {
  const [status, setStatus] = useState<TestStatus | 'all'>('all');
  const [area, setArea] = useState('all');
  const [q, setQ] = useState('');

  const areas = useMemo(
    () => Array.from(new Set(tests.map((t) => t.productArea).filter(Boolean))).sort(),
    [tests],
  );

  const displayTests = tests.filter((t) => DISPLAY_STATUSES.includes(t.status));
  const filtered = displayTests.filter((t) => matches(t, status, area, q));

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { all: displayTests.length };
    for (const s of DISPLAY_STATUSES) {
      counts[s] = displayTests.filter((t) => t.status === s).length;
    }
    return counts;
  }, [displayTests]);

  return (
    <div className="max-w-7xl mx-auto px-6 py-8 flex gap-8">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 hidden lg:block">
        <div className="sticky top-[72px]">
          <div className="mb-6">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2 mb-3">
              Status
            </h3>
            <div className="flex flex-col gap-1">
              {[
                { value: 'all' as const, label: 'All tests' },
                { value: 'in-progress' as const, label: 'In progress' },
                { value: 'completed' as const, label: 'Completed' },
              ].map((opt) => (
                <button
                  key={opt.value}
                  onClick={() => setStatus(opt.value)}
                  className={`text-left px-3 py-2 rounded-md text-sm font-medium flex justify-between items-center ${
                    status === opt.value
                      ? 'bg-coles-surface text-coles-red'
                      : 'text-coles-dark hover:bg-coles-surface'
                  }`}
                >
                  {opt.label}
                  <span className="text-xs text-coles-dark-2">
                    {statusCounts[opt.value] || 0}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-coles-dark-2 mb-3">
              Product area
            </h3>
            <div className="flex flex-col gap-1">
              <button
                onClick={() => setArea('all')}
                className={`text-left px-3 py-2 rounded-md text-sm font-medium ${
                  area === 'all'
                    ? 'bg-coles-surface text-coles-red'
                    : 'text-coles-dark hover:bg-coles-surface'
                }`}
              >
                All areas
              </button>
              {areas.map((a) => (
                <button
                  key={a}
                  onClick={() => setArea(a)}
                  className={`text-left px-3 py-2 rounded-md text-sm font-medium ${
                    area === a
                      ? 'bg-coles-surface text-coles-red'
                      : 'text-coles-dark hover:bg-coles-surface'
                  }`}
                >
                  {a}
                </button>
              ))}
            </div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0">
        <input
          type="search"
          placeholder="Search by test name, blurb, or number…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="w-full mb-6 px-4 py-2.5 border border-coles-stroke rounded-lg text-sm focus:outline-none focus:border-coles-dark"
        />

        {filtered.length === 0 ? (
          <div className="border border-dashed border-coles-stroke rounded-lg p-12 text-center text-coles-dark-2 text-sm">
            No tests match the current filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filtered.map((test) => (
              <Link
                key={test.testNumber}
                href={`/test/${encodeURIComponent(test.testNumber)}`}
                className="group border border-coles-stroke rounded-lg overflow-hidden hover:shadow-md transition-shadow no-underline"
              >
                {test.images.thumbnail ? (
                  <div className="aspect-[16/9] bg-coles-surface overflow-hidden">
                    <img
                      src={test.images.thumbnail}
                      alt={test.name}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                      loading="lazy"
                    />
                  </div>
                ) : (
                  <div className="aspect-[16/9] bg-coles-surface flex items-center justify-center text-coles-dark-2 text-xs">
                    No thumbnail
                  </div>
                )}
                <div className="p-4 flex flex-col gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-mono text-coles-dark-2">
                      {test.testNumber}
                    </span>
                    <StatusPill status={test.status} />
                    <ProductAreaBadge area={test.productArea} />
                  </div>
                  <h3 className="text-sm font-bold text-coles-dark leading-snug">
                    {test.name}
                  </h3>
                  {test.shortBlurb && (
                    <p className="text-xs text-coles-dark-2 leading-relaxed line-clamp-2">
                      {test.shortBlurb}
                    </p>
                  )}
                  {test.metrics.length > 0 && (
                    <div className="flex gap-3 mt-1">
                      {test.metrics.slice(0, 2).map((m) => (
                        <span
                          key={m.label}
                          className="text-xs font-semibold px-2 py-0.5 rounded-full bg-coles-surface text-coles-dark border border-coles-stroke"
                        >
                          {m.label}: {m.value}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
