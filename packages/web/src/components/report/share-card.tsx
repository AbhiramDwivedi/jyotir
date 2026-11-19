'use client';

import { useEffect, useMemo, useState } from 'react';
import { disclosedFields, encodeShare, type ShareV1 } from '../../lib/share-link';
import { omit } from '../../lib/utils';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { t } from '../../i18n';

/** Share link with its disclosure (plan section 10): exactly which fields go in, name-free option. */
export function ShareCard({ share }: { share: ShareV1 }) {
  const [withName, setWithName] = useState(true);
  const [url, setUrl] = useState('');
  const [copied, setCopied] = useState(false);
  const payload = useMemo<ShareV1>(() => {
    return withName ? share : omit(share, 'name');
  }, [share, withName]);
  useEffect(() => {
    let live = true;
    void encodeShare(payload).then((hash) => {
      if (live) setUrl(`${window.location.origin}${window.location.pathname}${hash}`);
    });
    return () => {
      live = false;
    };
  }, [payload]);
  return (
    <Card className="no-print">
      <CardHeader>
        <CardTitle as="h3">{t('share.title')}</CardTitle>
        <CardDescription>
          {t('share.disclosure', { fields: disclosedFields(payload).join(', ') })}
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {share.name !== undefined ? (
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={withName}
              onChange={(e) => {
                setWithName(e.target.checked);
                setCopied(false);
              }}
              className="size-4 accent-primary"
            />
            {t('share.includeName')}
          </label>
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            readOnly
            value={url}
            aria-label={t('share.linkLabel')}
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
