import type { Metadata } from 'next';
import { CompatibilityPage } from '../../components/compat/compat-page';
import { t } from '../../i18n';
import { pageMetadata } from '../../lib/seo';

export const metadata: Metadata = pageMetadata({
  path: '/compatibility/',
  title: t('seo.compat.title'),
  description: t('seo.compat.description'),
});

const KOOTAS = [
  t('compat.about.varna'),
  t('compat.about.vashya'),
  t('compat.about.tara'),
  t('compat.about.yoni'),
  t('compat.about.maitri'),
  t('compat.about.gana'),
  t('compat.about.bhakoot'),
  t('compat.about.nadi'),
];

export default function Compatibility() {
  return (
    <div className="flex flex-col gap-8">
      <CompatibilityPage />
      <section
        aria-labelledby="guna-milan"
        className="no-print flex max-w-3xl flex-col gap-2 text-sm"
      >
        <h2 id="guna-milan" className="font-serif text-xl font-semibold">
          {t('compat.about.heading')}
        </h2>
        <p>{t('compat.about.lead')}</p>
        <ol className="list-decimal space-y-1 pl-5">
          {KOOTAS.map((k) => (
            <li key={k}>{k}</li>
          ))}
        </ol>
        <p>{t('compat.about.rules')}</p>
      </section>
    </div>
  );
}
