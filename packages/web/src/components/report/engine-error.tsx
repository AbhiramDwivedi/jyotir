'use client';

import { useState } from 'react';
import { Alert } from '../ui/alert';
import { Button } from '../ui/button';
import { t } from '../../i18n';

/**
 * A friendly error with a "copy debug info" button. Nothing is sent anywhere (no telemetry):
 * the user may paste the text into a bug report themselves.
 */
export function EngineError({
  title,
  message,
  debug,
}: {
  title: string;
  message: string;
  debug: unknown;
}) {
  const [copied, setCopied] = useState(false);
  const text = JSON.stringify(debug, null, 2);
  return (
    <Alert tone="error" className="flex flex-col gap-3">
      <p className="font-semibold">{title}</p>
      <p>{message}</p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            void navigator.clipboard.writeText(text).then(
              () => {
                setCopied(true);
              },
              () => {
                setCopied(false);
              },
            );
          }}
        >
          {copied ? t('engine.copied') : t('engine.copyDebug')}
        </Button>
      </div>
      <details className="text-xs">
        <summary className="cursor-pointer text-sm">{t('engine.showDebug')}</summary>
        <pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-all">{text}</pre>
      </details>
    </Alert>
  );
}
