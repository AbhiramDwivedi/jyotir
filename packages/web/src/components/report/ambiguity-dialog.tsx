'use client';

import type { Diagnostic } from '@jyotir/predict/src/api';
import { fmtLocal, fmtOffset } from '../../lib/report-model';
import { Button } from '../ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '../ui/dialog';

export type AmbiguityCode = 'TZ_AMBIGUOUS' | 'TZ_GAP';

export const ambiguityOf = (ds: readonly Diagnostic[]): Diagnostic | undefined =>
  ds.find((d) => d.code === 'TZ_AMBIGUOUS' || d.code === 'TZ_GAP');

const str = (d: Diagnostic, k: string): string => {
  const v = d.data?.[k];
  return typeof v === 'string' ? v : '';
};
const num = (d: Diagnostic, k: string): number => {
  const v = d.data?.[k];
  return typeof v === 'number' ? v : 0;
};

/**
 * The local time occurs twice (clocks went back) or not at all (clocks went forward).
 * The engine never picks one; the user does.
 */
export function AmbiguityDialog({
  diagnostic,
  onChoose,
  onCancel,
}: {
  diagnostic: Diagnostic;
  onChoose: (choice: 'earlier' | 'later') => void;
  onCancel: () => void;
}) {
  const fold = diagnostic.code === 'TZ_AMBIGUOUS';
  const option = (which: 'earlier' | 'later') => {
    const local = str(diagnostic, `${which}Local`);
    const abbr = str(diagnostic, `${which}Abbr`);
    const off = fmtOffset(num(diagnostic, `${which}OffsetSec`));
    return (
      <Button
        key={which}
        variant={which === 'earlier' ? 'default' : 'outline'}
        className="h-auto flex-col items-start whitespace-normal py-3 text-left"
        onClick={() => {
          onChoose(which);
        }}
      >
        <span className="font-semibold">
          {which === 'earlier' ? 'The earlier instant' : 'The later instant'}
        </span>
        <span className="text-sm font-normal">
          {local ? fmtLocal(local) : ''} {abbr} (UTC{off})
        </span>
      </Button>
    );
  };
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) onCancel();
      }}
    >
      <DialogContent>
        <DialogTitle>{fold ? 'This time happened twice' : 'This time did not exist'}</DialogTitle>
        <DialogDescription>
          {fold
            ? 'Clocks were set back at this place on this date, so the birth time occurred twice. Which one was it?'
            : 'Clocks were set forward at this place on this date, so this local time was skipped. The record may use the old or the new offset; which one should we use?'}
        </DialogDescription>
        <p className="text-sm">{diagnostic.message}</p>
        <div className="grid gap-3 sm:grid-cols-2">{[option('earlier'), option('later')]}</div>
        <Button variant="ghost" onClick={onCancel}>
          Go back and check the time
        </Button>
      </DialogContent>
    </Dialog>
  );
}
