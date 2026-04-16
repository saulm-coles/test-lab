'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import ColesLogo from './ColesLogo';

/**
 * Sticky header with brand lock-up and primary nav.
 * The "Admin" link is only rendered in development so the static export
 * doesn't advertise it.
 */
export default function Header() {
  const pathname = usePathname() || '/';
  const isDev = process.env.NODE_ENV !== 'production';

  const links: { href: string; label: string }[] = [
    { href: '/', label: 'Overview' },
  ];
  if (isDev) links.push({ href: '/admin', label: 'Admin' });

  return (
    <header className="site-header">
      <div className="site-header-inner">
        <Link href="/" className="brand" aria-label="Coles A/B Test Lab home">
          <span className="brand-logo">
            <ColesLogo height={28} />
          </span>
          <span className="brand-divider" aria-hidden />
          <span>
            A/B Test Lab <span className="brand-subtitle">· Design &amp; Experimentation</span>
          </span>
        </Link>
        <nav className="site-nav" aria-label="Primary">
          {links.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={active ? 'active' : ''}
                aria-current={active ? 'page' : undefined}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
