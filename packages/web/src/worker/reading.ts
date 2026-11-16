/**
 * The readings for one chart, built where the engine runs (the worker): predict's
 * buildReport for the profile the facts were computed under, plus the glossary entries the
 * report's text uses, so the page needs neither the rules nor the catalogue.
 */
import {
  buildReport,
  glossary,
  NORTH_INDIAN_V1,
  type BirthInput,
  type FullFacts,
} from '@jyotir/predict/src/api';
import type { ReadingResult } from '../lib/engine-client';

/** The place's IANA zone when the chart was cast with it; undefined for LMT or an offset override. */
export function ianaZoneOf(place: BirthInput['place']): string | undefined {
  return place.offsetOverrideSec !== undefined || place.lmt === true ? undefined : place.tz;
}

/**
 * Today's date in the browser's own calendar, as lib/birth-form's localToday (not imported, so
 * the worker does not pull in the page's i18n).
 */
function localToday(now: Date): string {
  const p = (n: number): string => String(n).padStart(2, '0');
  return `${String(now.getFullYear())}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
}

export function readingFor(
  facts: FullFacts,
  input: Pick<BirthInput, 'asOf' | 'gender'> & { readonly place?: BirthInput['place'] },
  now: Date = new Date(),
): ReadingResult {
  try {
    const r = buildReport(facts, NORTH_INDIAN_V1, 'en', {
      asOf: input.asOf,
      // The 'now' line under When counts back "ago" only when asOf is today (predict reads no clock).
      asOfIsToday: input.asOf === localToday(now),
      ...(input.gender !== undefined ? { gender: input.gender } : {}),
      // The IANA zone only when the chart used it (not LMT or a fixed offset), as the page does.
      zone: input.place ? ianaZoneOf(input.place) : undefined,
    });
    if (!r.ok) return { ok: false, error: r.diagnostics.map((d) => d.message).join('; ') };
    const ids = new Set(r.value.glossary);
    return {
      ok: true,
      report: r.value,
      glossary: glossary(r.value.locale).filter((g) => ids.has(g.id)),
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? `${err.name}: ${err.message}` : String(err) };
  }
}
