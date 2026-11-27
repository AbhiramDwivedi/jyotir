import { glossary } from '@jyotir/predict/src/api';
import type { Metadata } from 'next';
import { GlossaryList } from '../../components/readings/glossary-list';
import type { ReactNode } from 'react';
import { t } from '../../i18n';
import { pageMetadata } from '../../lib/seo';
import { SOURCE_URL } from '../../lib/site';

export const metadata: Metadata = pageMetadata({
  path: '/about/',
  title: t('about.title'),
  description: t('seo.about.description'),
});

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-serif text-2xl font-semibold">{title}</h2>
      <div className="flex flex-col gap-3 text-base">{children}</div>
    </section>
  );
}

export default function AboutPage() {
  return (
    <div className="flex max-w-3xl flex-col gap-10">
      <header className="flex flex-col gap-2">
        <h1 className="font-serif text-4xl font-semibold">{t('about.heading')}</h1>
        <p className="text-lg">{t('about.lead')}</p>
      </header>

      <Section title={t('about.method')}>
        <p>{t('about.method.1')}</p>
        <p>{t('about.method.2')}</p>
        <p>{t('about.method.3')}</p>
        <p>{t('about.method.4')}</p>
      </Section>

      <Section title={t('about.sources')}>
        <p>{t('about.sources.1')}</p>
      </Section>

      <Section title={t('about.disclaimer')}>
        <p>{t('about.disclaimer.1')}</p>
      </Section>

      <Section title={t('about.glossary')}>
        <p>{t('glossary.intro')}</p>
        {/* Rendered at build time from predict's glossary: no glossary data in the page's JS. */}
        <GlossaryList entries={glossary('en')} />
      </Section>

      <Section title={t('about.privacy')}>
        <p>{t('about.privacy.1')}</p>
        <p>{t('about.privacy.2')}</p>
      </Section>

      <Section title={t('about.licences')}>
        <ul className="list-disc pl-5">
          <li>
            {t('about.lic.code')}{' '}
            <a href={SOURCE_URL} className="text-primary underline underline-offset-4">
              {t('about.lic.sourceLink')}
            </a>
          </li>
          <li>{t('about.lic.content')}</li>
          <li>{t('about.lic.se')}</li>
          <li>{t('about.lic.places')}</li>
          <li>{t('about.lic.tz')}</li>
          <li>{t('about.lic.fonts')}</li>
        </ul>
      </Section>
    </div>
  );
}
