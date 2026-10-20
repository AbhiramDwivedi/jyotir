import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { devanagari, lora, sans } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  title: { default: 'Jyotir — Vedic birth charts', template: '%s · Jyotir' },
  description:
    'Vedic (Jyotish) birth charts computed in your browser: Lahiri sidereal positions, North and South Indian charts, Vimshottari dasha, panchang. No data leaves your device.',
  referrer: 'no-referrer',
};

export const viewport: Viewport = { themeColor: '#f8f9f6', width: 'device-width', initialScale: 1 };

const NAV = [
  { href: '/generate/', label: 'Birth chart' },
  { href: '/compatibility/', label: 'Compatibility' },
  { href: '/about/', label: 'About' },
] as const;

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      data-theme="light"
      className={`${sans.variable} ${lora.variable} ${devanagari.variable}`}
    >
      <body className="flex min-h-dvh flex-col">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-card focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <header className="no-print border-b border-border bg-card/70">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="font-serif text-xl font-semibold text-primary">
              Jyotir
            </Link>
            <nav aria-label="Main">
              <ul className="flex flex-wrap gap-4 text-sm">
                {NAV.map((n) => (
                  <li key={n.href}>
                    <Link href={n.href} className="hover:text-primary hover:underline">
                      {n.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          </div>
        </header>
        <main id="main" className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer className="no-print border-t border-border text-sm text-muted-foreground">
          <div className="mx-auto flex max-w-5xl flex-col gap-1 px-4 py-6">
            <p>
              Everything is computed in your browser; nothing is sent to a server. Readings are
              traditional, not scientifically validated.
            </p>
            <p>
              Code AGPL-3.0 · content CC BY-SA 4.0 ·{' '}
              <Link href="/about/" className="underline">
                sources and licences
              </Link>
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
