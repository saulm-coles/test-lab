import './globals.css';
import type { Metadata } from 'next';
import Header from '@/components/Header';

export const metadata: Metadata = {
  title: 'Coles A/B Test Lab',
  description:
    'Internal Coles hub for design and experimentation – browse completed A/B tests, proposed experiments, and actioned recommendations across the customer journey.',
  icons: {
    icon: '/favicon.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <div className="app-shell">
          <Header />
          <main className="site-main">{children}</main>
          <footer className="site-footer">
            Coles A/B Test Lab · Internal tool · Data refreshes whenever{' '}
            <code>npm run rebuild</code> is run.
          </footer>
        </div>
      </body>
    </html>
  );
}
