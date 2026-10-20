'use client';

import Link from 'next/link';
import { useState } from 'react';
import { t } from '../../i18n';
import { samePerson, savePerson, type PeopleError } from '../../lib/people';
import type { ShareV1 } from '../../lib/share-link';
import { usePeople } from '../../lib/use-people';
import { Button } from '../ui/button';

export const peopleErrorText = (e: PeopleError): string =>
  e === 'unavailable'
    ? t('people.error.unavailable')
    : e === 'full'
      ? t('people.error.full')
      : t('people.error.corrupt');

/**
 * "Save this person": opt-in, on this device only. Never runs by itself, so opening a shared
 * link saves nothing.
 */
export function SavePerson({ share }: { share: ShareV1 }) {
  const { loaded } = usePeople();
  const [error, setError] = useState<PeopleError | undefined>(undefined);
  const saved = loaded?.people.some((p) => samePerson(p.share, share)) ?? false;
  return (
    <div className="no-print flex flex-col gap-1" data-testid="save-person">
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant={saved ? 'secondary' : 'outline'}
          size="sm"
          disabled={saved || loaded === undefined}
          onClick={() => {
            const r = savePerson(share);
            setError(r.ok ? undefined : r.error);
          }}
        >
          {saved ? t('people.saved') : t('people.save')}
        </Button>
        {saved ? (
          <Link href="/people/" className="text-sm text-primary underline underline-offset-4">
            {t('people.seeAll')}
          </Link>
        ) : null}
      </div>
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {error ? peopleErrorText(error) : saved ? t('people.savedNote') : t('people.saveNote')}
      </p>
    </div>
  );
}
