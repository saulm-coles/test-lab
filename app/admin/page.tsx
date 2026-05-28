import AdminShell from '@/components/admin/AdminShell';

export const dynamic = 'force-dynamic';

export default function AdminPage() {
  if (process.env.NODE_ENV === 'production') {
    return (
      <div className="max-w-lg mx-auto py-16 px-6 text-center text-coles-dark-2">
        <h2 className="text-lg font-bold mb-2">Admin is dev-only</h2>
        <p className="text-sm">
          Run <code className="bg-coles-surface px-1 rounded">npm run dev</code> locally, then open <code className="bg-coles-surface px-1 rounded">/admin</code>.
        </p>
      </div>
    );
  }
  return <AdminShell />;
}
