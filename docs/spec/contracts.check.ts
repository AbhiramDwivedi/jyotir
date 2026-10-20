/**
 * Compile-time checks that contracts.ts rejects what the review asked it to
 * reject. Every @ts-expect-error line must fail to type-check; if a constraint
 * is lost, tsc reports "Unused '@ts-expect-error' directive" and the check fails.
 *
 * Check: npx -p typescript@5.9 tsc --noEmit -p docs/spec/tsconfig.json
 */
import type { Aspect, BirthTime, Karana, LocalClock, Result, Segmented, IsoUtc, Degrees } from './contracts.ts';

declare const clock: LocalClock;
declare const t0: IsoUtc;

export const exact: BirthTime = { timeAccuracy: 'exact', localTime: clock };
// @ts-expect-error unknown time may not carry a clock time
export const unknownWithTime: BirthTime = { timeAccuracy: 'unknown', localTime: clock };
// @ts-expect-error a window needs plusMinusMin
export const windowNoWidth: BirthTime = { timeAccuracy: 'window', localTime: clock };

export const failed: Result<number> = {
  ok: false,
  diagnostics: [{ code: 'INVALID_INPUT', severity: 'error', message: 'bad date' }],
};
// @ts-expect-error a failed Result needs at least one diagnostic
export const failedSilently: Result<number> = { ok: false, diagnostics: [] };

export const bava: Karana = { halfTithi: 9, name: 'Bava' };
// @ts-expect-error half-tithi 9 is Bava, not Vishti
export const wrongKarana: Karana = { halfTithi: 9, name: 'Vishti' };

export const aspect: Aspect = { from: 'Jupiter', kind: 5, target: { kind: 'sign', sign: 3 } };
// @ts-expect-error an aspect must have a target
export const noTarget: Aspect = { from: 'Jupiter', kind: 5 };

export const oneSegment: Segmented<number> = [{ fromUtc: t0, toUtc: t0, value: 1 }];
// @ts-expect-error segments are non-empty
export const noSegments: Segmented<number> = [];

// @ts-expect-error a plain string is not an IsoUtc
export const plainUtc: IsoUtc = '2026-10-20T00:00:00Z';
// @ts-expect-error a plain number is not Degrees
export const plainDeg: Degrees = 12;
