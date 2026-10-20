'use client';

import { useState } from 'react';
import { t } from '../../i18n';
import { Button } from '../ui/button';

/**
 * Print / Save as PDF (ADR 0007): the browser's own print dialog with the print stylesheet.
 * Waits for the web fonts first so the PDF never falls back to a system font mid-render.
 */
export async function printWhenReady(win: Window = window): Promise<void> {
  try {
    await win.document.fonts.ready;
  } catch {
    // FontFaceSet unsupported: print anyway
  }
  win.print();
}

export function PrintButton() {
  const [busy, setBusy] = useState(false);
  return (
    <Button
      variant="outline"
      size="sm"
      className="no-print"
      disabled={busy}
      data-testid="print-button"
      onClick={() => {
        setBusy(true);
        void printWhenReady().finally(() => {
          setBusy(false);
        });
      }}
    >
      {t('print.button')}
    </Button>
  );
}

/**
 * Shown only on paper: the subject line and the provenance, so a printed page stands alone.
 * The footer note (attribution, disclaimer) is in the layout's print-only block.
 */
export function PrintHeader({
  title,
  details,
  provenance,
}: {
  title: string;
  details: string;
  provenance: string;
}) {
  return (
    <div className="print-only print-header" data-testid="print-header">
      <p className="font-serif text-lg font-semibold">
        {t('print.site')} · {title}
      </p>
      <p className="text-sm">{details}</p>
      <p className="text-xs">{provenance}</p>
    </div>
  );
}
