import { BASE_PATH } from '../../lib/base-path';
import type { Metadata } from 'next';
import { BirthForm } from '../../components/form/birth-form';
import { t } from '../../i18n';

export const metadata: Metadata = {
  title: t('generate.title'),
  alternates: { canonical: `${BASE_PATH}/generate/` },
};

export default function GeneratePage() {
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold">{t('generate.heading')}</h1>
        <p className="text-base text-muted-foreground">{t('generate.intro')}</p>
      </header>
      <BirthForm />
    </div>
  );
}
