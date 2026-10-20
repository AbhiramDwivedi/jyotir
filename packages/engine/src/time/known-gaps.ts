/**
 * Places and periods where IANA tzdata is known NOT to give the civil time
 * people actually used (plan section 17; ADR 0006). tzdata models one time
 * per zone (railway time for India 1870-1941); some cities kept their own.
 *
 * Matching (documented in docs/handoff/M1b.md): an entry applies when
 *   - the canonical zone is in `zones`, and
 *   - the birth place is inside `bbox` OR `place.label` matches `labelPattern`
 *     (a GeoNames-style place name hint: city name or historical name), and
 *   - the local birth date is within [fromDate, toDate] (inclusive), and
 *   - the tzdb offset at that moment differs from `suggestedOffsetSec`.
 * It never changes the result: it emits TZDATA_KNOWN_GAP with the suggested
 * override so the user can re-run with place.offsetOverrideSec.
 *
 * Every date here is as precise as the cited sources and no more; where they
 * give only a year, the range is marked approximate and says so.
 */

export interface KnownGap {
  readonly id: string;
  readonly name: string;
  readonly zones: readonly string[]; // canonical IANA names
  /** [south, west, north, east] in degrees; inclusive. */
  readonly bbox: readonly [number, number, number, number];
  readonly labelPattern: RegExp;
  readonly fromDate: string; // local ISO date, inclusive
  readonly toDate: string; // local ISO date, inclusive
  readonly approximate: boolean; // range endpoints known only to the year
  readonly suggestedOffsetSec: number;
  readonly note: string;
  readonly sources: readonly string[];
}

export const KNOWN_GAPS: readonly KnownGap[] = [
  {
    id: 'bombay-time',
    name: 'Bombay Time',
    zones: ['Asia/Kolkata'],
    // Bombay island and suburbs (approximate box around Mumbai city)
    bbox: [18.85, 72.75, 19.3, 73.05],
    labelPattern: /\b(bombay|mumbai)\b/i,
    // 1870: railways adopted Madras time but "Calcutta, Bombay, and Karachi,
    // were to be allowed to continue with their local time for civil
    // purposes" (Prasad 2016, quoted in tzdata asia). Bombay Time formalised
    // 1884; kept after IST (1906-01-01) "until 1955" (year only in the source).
    fromDate: '1870-01-01',
    toDate: '1955-12-31',
    approximate: true,
    suggestedOffsetSec: 4 * 3600 + 51 * 60, // +04:51
    note:
      'Bombay kept its own civil time (+04:51) after railways and telegraphs moved to IST in 1906; ' +
      'tzdata uses railway time (MMT +05:21:10 before 1906, IST after). End year 1955 per Wikipedia; ' +
      'the tzdata asia file says only that the dispute "lasted nearly half a century". Exact dates unknown.',
    sources: [
      'https://en.wikipedia.org/w/index.php?title=Bombay_Time&oldid=1309313629',
      'https://data.iana.org/time-zones/releases/tzdata2026e.tar.gz (file asia, India commentary: Beacock 2015, Prasad 2016, Indian Year Book 1936-37)',
      'https://www.theatlantic.com/technology/archive/2015/12/the-creation-of-modern-time/421419/',
      'http://www.thehindu.com/news/cities/chennai/madras-375-when-madras-clocked-the-time/article6339393.ece (cited in tzdata backzone: Bombay and Calcutta civil times from 1884)',
    ],
  },
  {
    id: 'calcutta-time',
    name: 'Calcutta Time',
    zones: ['Asia/Kolkata'],
    // Kolkata and Howrah (approximate box)
    bbox: [22.4, 88.2, 22.7, 88.5],
    labelPattern: /\b(calcutta|kolkata|howrah)\b/i,
    // tzdata already uses +05:53:20 (HMT) until 1870; from 1870 it uses
    // railway time. Calcutta Time "remained in effect until 1948" (year only).
    fromDate: '1870-01-01',
    toDate: '1948-12-31',
    approximate: true,
    suggestedOffsetSec: 5 * 3600 + 53 * 60 + 20, // +05:53:20
    note:
      'Calcutta government/civil time stayed at +05:53:20 (Shanks; the Indian Year Book says +05:54) while ' +
      'tzdata uses railway time from 1870 (MMT, then IST from 1906). Abandoned for IST in 1948 per Wikipedia; ' +
      'exact date unknown. tzdata notes the time "continued to depend on whether you were at the railway ' +
      'station or at government offices".',
    sources: [
      'https://data.iana.org/time-zones/releases/tzdata2026e.tar.gz (file asia, India commentary: Reed & Low, The Indian Year Book 1936-37, pp 27-8, https://archive.org/details/in.ernet.dli.2015.282212)',
      'https://en.wikipedia.org/w/index.php?title=Calcutta_Time&oldid=1333233443',
      'https://doi.org/10.1126/science.23.588.558 (Science, 6 April 1906: Calcutta time 23 min 20 s ahead of IST)',
    ],
  },
];

export interface KnownGapQuery {
  readonly zone: string; // canonical
  readonly lat: number;
  readonly lon: number;
  readonly label?: string;
  readonly localDate: string; // YYYY-MM-DD
  readonly tzdbOffsetSec: number;
}

/** Entries that apply to a tzdb-resolved birth (see the module comment for the rule). */
export function findKnownGaps(
  q: KnownGapQuery,
  table: readonly KnownGap[] = KNOWN_GAPS,
): KnownGap[] {
  return table.filter((g) => {
    if (!g.zones.includes(q.zone)) return false;
    const [s, w, n, e] = g.bbox;
    const inBox = q.lat >= s && q.lat <= n && q.lon >= w && q.lon <= e;
    const byLabel = q.label !== undefined && g.labelPattern.test(q.label);
    if (!inBox && !byLabel) return false;
    if (q.localDate < g.fromDate || q.localDate > g.toDate) return false;
    return q.tzdbOffsetSec !== g.suggestedOffsetSec;
  });
}
