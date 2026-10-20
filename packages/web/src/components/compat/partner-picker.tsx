'use client';

import { useId, useState } from 'react';
import { t } from '../../i18n';
import type { SavedPerson } from '../../lib/people';
import type { ShareV1 } from '../../lib/share-link';
import { BirthForm } from '../form/birth-form';
import { personDetail, personTitle } from '../people/people-manager';
import { birthLine } from '../report/report-view';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';

const selectClass =
  'h-10 w-full rounded-md border border-input bg-card px-3 text-base focus-visible:outline-2 focus-visible:outline-ring';

/**
 * One partner: a saved person (if any are saved in this browser) or details typed inline with
 * the same form component as /generate. Choosing here never saves anything.
 */
export function PartnerPicker({
  role,
  value,
  saved,
  onChange,
}: {
  role: 'groom' | 'bride';
  value: ShareV1 | undefined;
  saved: readonly SavedPerson[];
  onChange: (s: ShareV1 | undefined) => void;
}) {
  const uid = useId();
  const [mode, setMode] = useState<'saved' | 'form' | undefined>(undefined);
  const title = role === 'groom' ? t('compat.groom') : t('compat.bride');
  // default to the saved list once storage has been read (it loads after mount)
  const effectiveMode = saved.length === 0 ? 'form' : (mode ?? 'saved');
  return (
    <Card data-testid={`partner-${role}`} aria-labelledby={`${uid}-title`}>
      <CardHeader>
        <CardTitle id={`${uid}-title`}>{title}</CardTitle>
        {value ? (
          <CardDescription>{t('compat.chosen')}</CardDescription>
        ) : (
          <CardDescription>
            {role === 'groom' ? t('compat.groomHint') : t('compat.brideHint')}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        {value ? (
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-col">
              <span className="font-serif text-lg font-semibold" data-testid={`chosen-${role}`}>
                {value.name ?? t('people.unnamed')}
              </span>
              <span className="text-sm text-muted-foreground">{birthLine(value)}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="no-print"
              aria-label={t('compat.changeAria', { role: title })}
              onClick={() => {
                onChange(undefined);
              }}
            >
              {t('compat.change')}
            </Button>
          </div>
        ) : (
          <>
            {saved.length > 0 ? (
              <div role="group" aria-label={t('compat.source')} className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant={effectiveMode === 'saved' ? 'default' : 'outline'}
                  aria-pressed={effectiveMode === 'saved'}
                  onClick={() => {
                    setMode('saved');
                  }}
                >
                  {t('compat.fromSaved')}
                </Button>
                <Button
                  size="sm"
                  variant={effectiveMode === 'form' ? 'default' : 'outline'}
                  aria-pressed={effectiveMode === 'form'}
                  onClick={() => {
                    setMode('form');
                  }}
                >
                  {t('compat.enterDetails')}
                </Button>
              </div>
            ) : null}
            {effectiveMode === 'saved' ? (
              <div className="flex flex-col gap-1.5">
                <label htmlFor={`${uid}-saved`} className="text-sm font-medium">
                  {t('compat.savedLabel')}
                </label>
                <select
                  id={`${uid}-saved`}
                  className={selectClass}
                  value=""
                  onChange={(e) => {
                    const p = saved.find((x) => x.id === e.target.value);
                    if (p) onChange(p.share);
                  }}
                >
                  <option value="" disabled>
                    {t('compat.savedPlaceholder')}
                  </option>
                  {saved.map((p) => (
                    <option key={p.id} value={p.id}>
                      {`${personTitle(p)} — ${personDetail(p)}`}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <BirthForm
                submitLabel={t('compat.useDetails', { role: title })}
                onShare={(s) => {
                  onChange(s);
                }}
              />
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}
