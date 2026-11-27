import type { Metadata, Viewport } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { PrintPreparation } from '../components/print/print-prep';
import { LocaleSwitch } from '../components/site/locale-switch';
import { ServiceWorkerRegistration } from '../components/site/sw-register';
import { t } from '../i18n';
import { rich } from '../i18n/rich';
import {
  CC_BY_SA_URL,
  CC_BY_URL,
  GEONAMES_URL,
  SITE_URL,
  SOURCE_URL,
  SWISSEPH_URL,
} from '../lib/site';
import { OG_IMAGE } from '../lib/seo';
import { devanagari, lora, sans } from './fonts';
import './globals.css';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: t('site.title'), template: t('site.titleTemplate') },
  description: t('site.description'),
  referrer: 'no-referrer',
  openGraph: { type: 'website', siteName: t('site.name'), locale: 'en', images: [OG_IMAGE] },
  twitter: { card: 'summary_large_image', images: [OG_IMAGE] },
};

export const viewport: Viewport = { themeColor: '#f8f9f6', width: 'device-width', initialScale: 1 };

const NAV = [
  { href: '/generate/', label: t('nav.birthChart') },
  { href: '/compatibility/', label: t('nav.compatibility') },
  { href: '/people/', label: t('nav.people') },
  { href: '/about/', label: t('nav.about') },
] as const;

const link = (href: string) =>
  function A(text: string) {
    return (
      <a href={href} className="underline underline-offset-2 hover:text-primary">
        {text}
      </a>
    );
  };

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
          {t('nav.skip')}
        </a>
        <header className="no-print border-b border-border bg-card/70">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3">
            <Link href="/" className="font-serif text-xl font-semibold text-primary">
              {t('site.name')}
            </Link>
            <div className="flex flex-wrap items-center gap-4">
              <nav aria-label={t('nav.main')}>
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
              <LocaleSwitch />
            </div>
          </div>
        </header>
        <main id="main" tabIndex={-1} className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
          {children}
        </main>
        <footer
          className="no-print border-t border-border text-sm text-muted-foreground"
          data-testid="site-footer"
        >
          <div className="mx-auto flex max-w-5xl flex-col gap-1.5 px-4 py-6">
            <p>{t('footer.privacy')}</p>
            <p>{t('footer.disclaimer')}</p>
            <p>
              {rich('footer.code', { src: link(SOURCE_URL), se: link(SWISSEPH_URL) })}{' '}
              {rich('footer.content', { lic: link(CC_BY_SA_URL) })}{' '}
              <Link href="/about/" className="underline underline-offset-2 hover:text-primary">
                {t('footer.sources')}
              </Link>
            </p>
            <p data-testid="geonames-credit">
              {rich('footer.places', { geo: link(GEONAMES_URL), lic: link(CC_BY_URL) })}
            </p>
          </div>
        </footer>
        <footer className="print-only print-footer text-xs" data-testid="print-footer">
          <p>{t('print.footer', { url: SOURCE_URL })}</p>
          <p>{t('footer.disclaimer')}</p>
          <p>{rich('footer.places', {})}</p>
        </footer>
        <ServiceWorkerRegistration />
        <PrintPreparation />
      </body>
    </html>
  );
}
