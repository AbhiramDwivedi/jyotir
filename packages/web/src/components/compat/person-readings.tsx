'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { encodeShare, type ShareV1 } from '../../lib/share-link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { t } from '../../i18n';

/**
 * Links to each person's own report, where predict's marriage reading for that chart is.
 * Matching itself has no combined reading beyond the kootas and mangal shown above.
 */
export function PersonReadings({
  pair,
  names,
}: {
  pair: { readonly groom: ShareV1; readonly bride: ShareV1 };
  names: readonly [string, string];
}) {
  const [hrefs, setHrefs] = useState<readonly [string, string] | undefined>(undefined);
  useEffect(() => {
    let live = true;
    void Promise.all([encodeShare(pair.groom), encodeShare(pair.bride)]).then(([g, b]) => {
      if (live) setHrefs([`/report/${g}`, `/report/${b}`]);
    });
    return () => {
      live = false;
    };
  }, [pair]);
  return (
    <Card className="no-print" data-testid="person-readings">
      <CardHeader>
        <CardTitle>{t('compat.readingsTitle')}</CardTitle>
        <CardDescription>{t('compat.readingsNote')}</CardDescription>
      </CardHeader>
      <CardContent>
        <ul className="flex flex-col gap-2">
          {names.map((name, i) => (
            <li key={i}>
              {hrefs ? (
                <Link
                  href={hrefs[i] ?? '/report/'}
                  className="text-primary underline underline-offset-2"
                >
                  {t('compat.readingLink', { name })}
                </Link>
              ) : (
                <span className="text-muted-foreground">{t('compat.readingLink', { name })}</span>
              )}
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
