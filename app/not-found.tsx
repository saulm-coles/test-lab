import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto py-16 px-6 text-center">
      <h2 className="text-lg font-bold text-coles-dark mb-2">Page not found</h2>
      <p className="text-sm text-coles-dark-2 mb-4">That route doesn't exist.</p>
      <Link href="/" className="inline-flex px-4 py-2 bg-coles-red text-white rounded-md text-sm font-semibold hover:bg-coles-red-hover no-underline">
        Back to tests
      </Link>
    </div>
  );
}
