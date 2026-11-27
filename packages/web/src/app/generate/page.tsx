import type { Metadata } from 'next';
import { BirthForm } from '../../components/form/birth-form';
import { t } from '../../i18n';
import { pageMetadata } from '../../lib/seo';

export const metadata: Metadata = pageMetadata({
  path: '/generate/',
  title: t('seo.generate.title'),
  description: t('seo.generate.description'),
});

const SHOWS = [
  t('generate.about.charts'),
  t('generate.about.planets'),
  t('generate.about.dasha'),
  t('generate.about.panchang'),
  t('generate.about.time'),
];

export default function GeneratePage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold">{t('generate.heading')}</h1>
        <p className="text-base text-muted-foreground">{t('generate.intro')}</p>
      </header>
      <BirthForm />
      <section aria-labelledby="chart-shows" className="no-print flex flex-col gap-2 pt-4 text-sm">
        <h2 id="chart-shows" className="font-serif text-xl font-semibold">
          {t('generate.about.heading')}
        </h2>
        <p>{t('generate.about.lead')}</p>
        <ul className="list-disc space-y-1 pl-5">
          {SHOWS.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
