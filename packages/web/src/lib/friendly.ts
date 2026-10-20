import type { Diagnostic } from '@jyotir/predict/src/api';

/** A plain-words message for an engine failure diagnostic. */
export function friendlyError(d: Diagnostic): string {
  switch (d.code) {
    case 'TZ_UNKNOWN_ZONE':
      return `We do not know the time zone "${String(d.data?.tz ?? '')}". Please check the spelling (for example Asia/Kolkata), or enter a UTC offset instead.`;
    case 'INVALID_INPUT':
      return `Some of the birth details could not be read: ${d.message}.`;
    case 'ASOF_BEFORE_BIRTH':
      return 'The as-of date is before the birth. Please check the date of birth.';
    case 'ASOF_BEYOND_DASHA':
      return 'The as-of date is beyond the 120-year dasha cycle computed for this birth.';
    case 'DATE_OUT_OF_RANGE':
      return `This date is outside the supported range: ${d.message}.`;
    case 'MOSHIER_NOT_USED':
    case 'SE_ERROR':
      return `The ephemeris reported a problem: ${d.message}.`;
    default:
      return d.message;
  }
}
