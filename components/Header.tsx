'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ColesLogo from './ColesLogo';

export default function Header() {
  const pathname = usePathname() || '/';
  const isDev = process.env.NODE_ENV !== 'production';

  return (
    <header className="sticky top-0 z-20 bg-white border-b border-coles-stroke">
      <div className="max-w-7xl mx-auto px-6 h-14 flex items-center gap-6">
        <Link href="/" className="flex items-center gap-3 no-underline">
          <ColesLogo height={24} />
          <span className="w-px h-5 bg-coles-stroke" />
          <span className="font-bold text-coles-dark text-sm">
            Experiment Results
          </span>
        </Link>
        <nav className="ml-auto flex items-center gap-1 text-sm font-medium">
          <Link
            href="/"
            className={`px-3 py-2 rounded-md ${
              pathname === '/'
                ? 'text-coles-red'
                : 'text-coles-dark hover:bg-coles-surface'
            }`}
          >
            Tests
          </Link>
          {isDev && (
            <Link
              href="/admin"
              className={`px-3 py-2 rounded-md ${
                pathname === '/admin'
                  ? 'text-coles-red'
                  : 'text-coles-dark hover:bg-coles-surface'
              }`}
            >
              Admin
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
