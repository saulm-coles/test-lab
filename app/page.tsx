import { loadTests } from '@/lib/load-tests';
import StatsBanner from '@/components/StatsBanner';
import HomeView from '@/components/HomeView';

export const dynamic = 'force-static';

export default async function HomePage() {
  const tests = await loadTests();

  return (
    <>
      <header style={{ marginBottom: 24 }}>
        <h1>A/B Test Lab</h1>
        <p style={{ color: 'var(--coles-dark-2)', marginTop: 6, maxWidth: 720 }}>
          Proposed experiments, in-flight tests, and completed results across
          the Coles customer journey. Data rebuilds on demand from the{' '}
          <code>/data/tests</code> folder or the local admin interface.
        </p>
      </header>

      <StatsBanner tests={tests} />

      {tests.length === 0 ? (
        <div className="empty">
          No tests yet. Add a folder under <code>/data/tests</code> or open{' '}
          <code>/admin</code> in development mode, then run{' '}
          <code>npm run rebuild</code>.
        </div>
      ) : (
        <HomeView tests={tests} />
      )}
    </>
  );
}
