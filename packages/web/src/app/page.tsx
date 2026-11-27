import type { Metadata } from 'next';
import { BASE_PATH } from '../lib/base-path';
import Link from 'next/link';
import { Button } from '../components/ui/button';
import { t } from '../i18n';

export const metadata: Metadata = { alternates: { canonical: `${BASE_PATH}/` } };

export default function Home() {
  return (
    <div className="flex flex-col gap-12 py-8">
      <section className="flex flex-col items-start gap-5">
        <p className="text-sm font-medium uppercase tracking-wide text-primary">
          {t('home.overline')}
        </p>
        <h1 className="font-serif text-4xl font-semibold leading-tight sm:text-5xl">
          {t('home.title1')}
          <br />
          {t('home.title2')}
        </h1>
        <p className="max-w-2xl text-lg">{t('home.lead')}</p>
        <Button asChild size="lg">
          <Link href="/generate/">{t('home.cta')}</Link>
        </Button>
      </section>
      <section className="grid gap-4 sm:grid-cols-3">
        {[
          [t('home.private'), t('home.private.text')],
          [t('home.careful'), t('home.careful.text')],
          [t('home.sourced'), t('home.sourced.text')],
        ].map(([t, d]) => (
          <div key={t} className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-1 font-serif text-lg font-semibold">{t}</h2>
            <p className="text-sm">{d}</p>
          </div>
        ))}
      </section>
    </div>
  );
}
