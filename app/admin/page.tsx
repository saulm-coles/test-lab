import AdminShell from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

/**
 * Dev-only admin UI. The page itself renders a production notice if ever
 * loaded outside dev mode, and the API routes it calls are guarded too, so
 * even if this file somehow ended up in the static export nothing would work.
 */
export default function AdminPage() {
  if (process.env.NODE_ENV === 'production') {
    return (
      <div className="prod-notice">
        <h2 style={{ marginBottom: 8 }}>Admin is dev-only</h2>
        <p>
          The admin interface is not deployed. Run{' '}
          <code>npm run dev</code> locally, then open{' '}
          <code>http://localhost:3000/admin</code>.
        </p>
      </div>
    );
  }
  return (
    <>
      <header style={{ marginBottom: 20 }}>
        <h1>Admin</h1>
        <p style={{ color: 'var(--coles-dark-2)', marginTop: 6, maxWidth: 720 }}>
          Create, edit, and maintain A/B test records. Saves write directly
          into <code>/data/tests</code>. Use <b>Rebuild site data</b> to refresh
          the site after changes.
        </p>
      </header>
      <AdminShell />
    </>
  );
}
