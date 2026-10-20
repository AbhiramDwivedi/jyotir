'use client';

import { useEffect, useMemo, useState } from 'react';
import { t } from '../../i18n';
import { encodePair, type PairV1 } from '../../lib/pair-link';
import { disclosedFields } from '../../lib/share-link';
import { omit } from '../../lib/utils';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';

/** Share link for the pair, with the same disclosure as a single chart (plan section 10). */
export function PairShareCard({ pair }: { pair: PairV1 }) {
  const [withNames, setWithNames] = useState(true);
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const hasName = pair.groom.name !== undefined || pair.bride.name !== undefined;
  const payload = useMemo<PairV1>(
    () => (withNames ? pair : { groom: omit(pair.groom, 'name'), bride: omit(pair.bride, 'name') }),
    [pair, withNames],
  );
  const fields = [
    ...new Set([...disclosedFields(payload.groom), ...disclosedFields(payload.bride)]),
  ];
  useEffect(() => {
    let live = true;
    void encodePair(payload).then((hash) => {
      if (live) setUrl(`${window.location.origin}${window.location.pathname}${hash}`);
    });
    return () => {
      live = false;
    };
  }, [payload]);
  return (
    <Card className="no-print">
      <CardHeader>
        <CardTitle>{t('compat.shareTitle')}</CardTitle>
        <CardDescription>
          {t('compat.shareDisclosure', { fields: fields.join(', ') })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {hasName ? (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={withNames}
              onChange={(e) => {
                setWithNames(e.target.checked);
                setCopied(false);
              }}
              className="size-4 accent-primary"
            />
            {t('compat.includeNames')}
          </label>
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            readOnly
            value={url}
            aria-label={t('compat.shareLinkLabel')}
            className="h-10 w-full rounded-md border border-input bg-muted px-3 text-sm"
          />
          <Button
            disabled={url === ''}
            onClick={() => {
              void navigator.clipboard.writeText(url).then(() => {
                setCopied(true);
              });
            }}
          >
            {copied ? t('share.copied') : t('share.copy')}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
