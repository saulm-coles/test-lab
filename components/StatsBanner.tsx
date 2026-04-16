import type { ABTest } from '@/lib/types';

/**
 * Derives automated performance stats across all tests:
 * - average uplift across wins with a numeric uplift
 * - biggest single lift
 * - count of unactioned recommendations + highlight of the top one
 * - live-in-product vs pending recommendation split
 */
function computeStats(tests: ABTest[]) {
  const completed = tests.filter((t) => t.status === 'completed');
  const wins = completed.filter(
    (t) => t.outcome === 'win' && typeof t.upliftPercentage === 'number',
  );

  const avgUplift = wins.length
    ? wins.reduce((sum, t) => sum + (t.upliftPercentage || 0), 0) / wins.length
    : null;

  const biggest = wins.reduce<ABTest | null>((best, t) => {
    if (!best) return t;
    return (t.upliftPercentage || 0) > (best.upliftPercentage || 0) ? t : best;
  }, null);

  const allRecs = tests.flatMap((t) =>
    t.recommendations.map((r) => ({ ...r, testName: t.name, testId: t.id })),
  );
  const unactioned = allRecs.filter((r) => !r.actioned);
  const live = allRecs.filter((r) => r.liveInProduct).length;
  const pending = allRecs.length - live;

  return {
    total: tests.length,
    completedCount: completed.length,
    winsCount: wins.length,
    avgUplift,
    biggest,
    unactionedCount: unactioned.length,
    topUnactioned: unactioned[0] || null,
    live,
    pending,
  };
}

export default function StatsBanner({ tests }: { tests: ABTest[] }) {
  const s = computeStats(tests);
  const fmt = (n: number | null) =>
    n === null ? '—' : `${n > 0 ? '+' : ''}${n.toFixed(1)}%`;

  return (
    <section className="stats-banner" aria-label="Programme performance">
      <div className="stat">
        <div className="stat-label">Avg uplift (wins)</div>
        <div className="stat-value positive">{fmt(s.avgUplift)}</div>
        <div className="stat-sub">
          {s.winsCount} winning test{s.winsCount === 1 ? '' : 's'} of{' '}
          {s.completedCount} completed
        </div>
      </div>
      <div className="stat">
        <div className="stat-label">Biggest lift</div>
        <div className="stat-value positive">
          {s.biggest ? fmt(s.biggest.upliftPercentage) : '—'}
        </div>
        <div className="stat-sub">
          {s.biggest ? s.biggest.name : 'No wins yet'}
        </div>
      </div>
      <div className="stat">
        <div className="stat-label">Recs live in product</div>
        <div className="stat-value">{s.live}</div>
        <div className="stat-sub">{s.pending} still pending</div>
      </div>
      <div className="stat">
        <div className="stat-label">Top unactioned rec</div>
        <div
          className="stat-value"
          style={{ fontSize: 15, lineHeight: 1.35, fontWeight: 600 }}
        >
          {s.topUnactioned ? s.topUnactioned.text : 'Nothing outstanding'}
        </div>
        <div className="stat-sub">
          {s.unactionedCount} unactioned across the programme
        </div>
      </div>
    </section>
  );
}
