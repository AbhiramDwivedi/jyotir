'use client';

import { useEffect, useMemo, useState } from 'react';
import { disclosedFields, encodeShare, type ShareV1 } from '../../lib/share-link';
import { omit } from '../../lib/utils';
import { Button } from '../ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';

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
        <CardTitle>Share this chart</CardTitle>
        <CardDescription>
          Links reveal birth date, time and place. The link carries:{' '}
          {disclosedFields(payload).join(', ')}. Nothing is stored on a server; opening a link saves
          nothing.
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
            Include the name
          </label>
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            readOnly
            value={url}
            aria-label="Share link"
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
            {copied ? 'Copied' : 'Copy link'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
