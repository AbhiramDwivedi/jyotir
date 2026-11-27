import type { Metadata } from 'next';
import { PeopleManager } from '../../components/people/people-manager';
import { t } from '../../i18n';
import { NOINDEX } from '../../lib/seo';

export const metadata: Metadata = { title: t('people.pageTitle'), robots: NOINDEX };

export default function PeoplePage() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <header className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl font-semibold">{t('people.heading')}</h1>
        <p className="text-base text-muted-foreground">{t('people.intro')}</p>
      </header>
      <PeopleManager />
    </div>
  );
}
