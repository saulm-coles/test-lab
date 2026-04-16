import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="empty" style={{ padding: '64px 24px' }}>
      <h2 style={{ marginBottom: 8 }}>Page not found</h2>
      <p style={{ marginBottom: 16 }}>
        That route doesn’t exist in the A/B Test Lab.
      </p>
      <Link href="/" className="btn btn-primary">
        Back to overview
      </Link>
    </div>
  );
}
