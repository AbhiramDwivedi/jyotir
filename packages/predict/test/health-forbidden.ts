/**
 * The health lint (decision-tables.md section 13 scope, D4, fixture
 * V3/semantic/health/no-forbidden-text-1): tendencies only, in plain words ("health issues may
 * come up", "a time to look after your health"). Never death or longevity, no disease name, no
 * body part, no age of illness, no danger, accident, surgery or cure, no stigmatising absolute
 * (research-M6a-verses.md section 8), and never the 8th house. The user's decision of 2026-11
 * allows generic words such as illness, so they are no longer listed (STYLE.md section 2).
 * "Cancer" is a sign and "face" is a common verb, so neither is listed.
 */
export const HEALTH_FORBIDDEN = new RegExp(
  '\\b(' +
    [
      // the 8th house and death or longevity (section 8, first bullet; D4)
      '8th',
      'eighth',
      'death',
      'deaths',
      'die',
      'dies',
      'died',
      'dying',
      'dead',
      'deadly',
      'demise',
      'perish\\w*',
      'mortal\\w*',
      'longevity',
      'lifespan',
      'life span',
      'short-lived',
      'long-lived',
      'fatal\\w*',
      'maraka',
      // disease, danger and treatment wording (section 13 scope)
      'disease\\w*',
      'disorder\\w*',
      'infirm\\w*',
      'danger\\w*',
      'accident\\w*',
      'injur\\w*',
      'wound\\w*',
      'surgery',
      'cure\\w*',
      // named diseases (section 8, third bullet)
      'fever\\w*',
      'leprosy',
      'tuberculosis',
      'consumption',
      'diabetes',
      'jaundice',
      'asthma',
      'epilep\\w*',
      'paraly\\w*',
      'blind\\w*',
      'deaf\\w*',
      'tumou?r\\w*',
      'ulcer\\w*',
      'infection\\w*',
      'poison\\w*',
      'insan\\w*',
      'madness',
      'lunacy',
      'piles',
      'colic',
      'smallpox',
      'plague',
      'cholera',
      'dropsy',
      'rheumat\\w*',
      'arthritis',
      // body parts (section 8, third bullet)
      'eyes?',
      'ears?',
      'nose',
      'teeth',
      'tooth',
      'heart',
      'head',
      'stomach',
      'belly',
      'abdomen',
      'liver',
      'kidneys?',
      'lungs?',
      'chest',
      'throat',
      'skin',
      'bones?',
      'blood',
      'limbs?',
      'hands?',
      'feet',
      'foot',
      'legs?',
      'neck',
      'spine',
      'genitals?',
      'womb',
      'brain',
      // stigmatising absolutes (section 8, fifth bullet)
      'cursed',
      'wicked',
      'sinful',
      'evil',
      'ugly',
      'deformed',
      'crippl\\w*',
      'impoten\\w*',
      'barren',
      'lame',
      'wretched',
    ].join('|') +
    ')\\b',
  'i',
);

/** Ages of illness and events at ages (section 8, third and fourth bullets). */
export const HEALTH_FORBIDDEN_AGE =
  /\b(at the age|aged? \d|\d+ years? old|\d+(st|nd|rd|th) year)\b/i;

/** First forbidden term in `s`, or null. */
export function forbiddenIn(s: string): string | null {
  return (HEALTH_FORBIDDEN.exec(s) ?? HEALTH_FORBIDDEN_AGE.exec(s))?.[0] ?? null;
}

/**
 * Verses section 8 forbids, as chapter -> verse numbers; chapter 19 is forbidden whole. Only the
 * whole-verse bans are listed: 12.11 is cited for its first half (12.11a) and 17.14 for its
 * first half (17.13b-14a), whose second halves section 8 bans.
 */
const BANNED: Readonly<Record<number, readonly number[] | 'all'>> = {
  3: [23, 24, 25, 26, 27, 28, 29, 30, 31],
  11: [3, 7, 8, 9],
  12: [5, 12, 13, 14, 15],
  13: [7, 8, 12, 13],
  16: [32],
  17: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 28],
  19: 'all',
  24: [32, 47, 56, 73, 116, 123, 128, 133],
  32: [24, 32],
};

/** Whether a BPHS chapter and verse (or range such as "13b-14a") hits a section 8 ban. */
export function bannedVerse(chapter: number, verse: string): boolean {
  const b = BANNED[chapter];
  if (b === undefined) return false;
  if (b === 'all') return true;
  const [lo, hi] = verse.split('-').map((v) => Number.parseInt(v, 10));
  if (lo === undefined || Number.isNaN(lo)) return false;
  const top = hi === undefined || Number.isNaN(hi) ? lo : hi;
  return b.some((v) => v >= lo && v <= top);
}
