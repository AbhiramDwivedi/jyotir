import type { FullFacts, Graha, IsoUtc, Period } from '@jyotir/predict/src/api';
import { beforeAll, describe, expect, it } from 'vitest';
import { computeFixture, NEHRU_SHARE } from '../test/nehru-facts';
import type { ShareV1 } from './share-link';
import {
  changeWindow,
  dashaChanges,
  fmtDuration,
  fmtInstant,
  fmtInstantBounds,
  lordChain,
  zonedMidnightMs,
  type Zone,
} from './dasha-view';
import { dashaTree, segmentAt } from './report-model';

/** The standard Vimshottari mahadasha lengths in years (BPHS): they sum to 120. */
const YEARS: Record<string, number> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};
const YEAR_MS = 365.25 * 86_400_000;
const DAY_MS = 86_400_000;

const IST: Zone = { tz: 'Asia/Kolkata', offsetSec: 19_800 };
const FIXED_IST: Zone = { offsetSec: 19_800 };

const DELHI: ShareV1 = {
  ...NEHRU_SHARE,
  name: 'Delhi sample',
  localDate: '1990-05-15',
  localTime: '10:20',
  lat: 28.61,
  lon: 77.21,
  tz: 'Asia/Kolkata',
  asOf: '2026-11-14',
  place: 'Delhi, IN',
};

let delhi: FullFacts;
let periods: readonly Period[];
beforeAll(async () => {
  delhi = await computeFixture(DELHI);
  periods = segmentAt(delhi.dasha.periods, delhi.resolved.utc).value;
}, 60_000);

const period = (level: Period['level'], lords: readonly string[], s: string, e: string): Period => {
  const lord = lords[lords.length - 1] as Graha;
  return {
    level,
    lord,
    parentLords: lords.slice(0, -1) as Graha[],
    start: { earliest: s as IsoUtc, latest: s as IsoUtc },
    end: { earliest: e as IsoUtc, latest: e as IsoUtc },
  };
};

describe('exact date-times in the birth place zone', () => {
  // 2026-11-13T21:42:00Z + 5h30m = 14 Nov 2026 03:12 in India
  const utc = '2026-11-13T21:42:00.000Z';

  it('shows a fixed offset by hand arithmetic, labelled with the offset', () => {
    expect(fmtInstant(utc, FIXED_IST)).toBe('14 Nov 2026, 03:12 UTC+05:30');
    expect(fmtInstant(utc, { offsetSec: 19_800, label: 'LMT' })).toBe('14 Nov 2026, 03:12 LMT');
  });

  it('shows an IANA zone with its abbreviation or offset label', () => {
    expect(fmtInstant(utc, IST)).toMatch(/^14 Nov 2026, 03:12 (IST|UTC\+05:30)$/);
    // 12:00Z in July is 08:00 in New York (UTC-4 in summer time), and 07:00 in winter (UTC-5)
    const ny: Zone = { tz: 'America/New_York', offsetSec: 0 };
    expect(fmtInstant('2026-07-01T12:00:00Z', ny)).toMatch(/^1 Jul 2026, 08:00 (EDT|UTC-04:00)$/);
    expect(fmtInstant('2026-01-01T12:00:00Z', ny)).toMatch(/^1 Jan 2026, 07:00 (EST|UTC-05:00)$/);
  });

  it('truncates seconds to the minute and crosses midnight and year ends', () => {
    expect(fmtInstant('2026-12-31T18:29:59Z', FIXED_IST)).toBe('31 Dec 2026, 23:59 UTC+05:30');
    expect(fmtInstant('2026-12-31T18:30:00Z', FIXED_IST)).toBe('1 Jan 2027, 00:00 UTC+05:30');
  });

  it('keeps the earliest to latest range at the same precision when the time is uncertain', () => {
    const one = { earliest: utc as IsoUtc, latest: utc as IsoUtc };
    expect(fmtInstantBounds(one, FIXED_IST)).toBe('14 Nov 2026, 03:12 UTC+05:30');
    const range = { earliest: utc as IsoUtc, latest: '2026-11-14T00:12:00Z' as IsoUtc };
    expect(fmtInstantBounds(range, FIXED_IST)).toBe(
      '14 Nov 2026, 03:12 UTC+05:30 – 14 Nov 2026, 05:42 UTC+05:30',
    );
  });
});

describe('durations', () => {
  it('counts years, months and days of 365.25-day years', () => {
    const t0 = '2000-01-01T00:00:00Z';
    const at = (days: number): string => new Date(Date.parse(t0) + days * DAY_MS).toISOString();
    expect(fmtDuration(t0, at(19 * 365.25))).toBe('19 years');
    expect(fmtDuration(t0, at(1 * 365.25))).toBe('1 year');
    expect(fmtDuration(t0, at(27))).toBe('27 days');
    // Saturn-Mercury: 19 x 17 / 120 = 2.69167 years = 2 years, 8 months (30.4375 days each) and 9 days
    expect(fmtDuration(t0, at((19 * 17 * 365.25) / 120))).toBe('2 years 8 months 9 days');
  });
});

describe('the dasha tree against the standard Vimshottari table', () => {
  it('every full AD lasts MD years x AD years / 120 and the ADs partition their MD', () => {
    const tree = dashaTree(delhi, delhi.resolved.utc).slice(1, -1);
    expect(tree.length).toBeGreaterThanOrEqual(6);
    for (const { md, antardashas } of tree) {
      const mdYears = YEARS[md.lord] as number;
      expect(antardashas).toHaveLength(9);
      let prevEnd = Date.parse(md.start.earliest);
      for (const ad of antardashas) {
        expect(Date.parse(ad.start.earliest)).toBe(prevEnd);
        const len = Date.parse(ad.end.earliest) - Date.parse(ad.start.earliest);
        expect(len / YEAR_MS).toBeCloseTo(((YEARS[ad.lord] as number) * mdYears) / 120, 6);
        prevEnd = Date.parse(ad.end.earliest);
      }
      expect(prevEnd).toBe(Date.parse(md.end.earliest));
    }
  });

  it('every PD lasts MD x AD x PD / 14400 years and the PDs partition their AD exactly', () => {
    const tree = dashaTree(delhi, delhi.resolved.utc).slice(1, -1);
    for (const { md, antardashas, pratyantars } of tree) {
      expect(pratyantars).toHaveLength(9);
      antardashas.forEach((ad, i) => {
        const pds = pratyantars[i] ?? [];
        expect(pds).toHaveLength(9);
        expect(pds[0]?.lord).toBe(ad.lord);
        let prevEnd = Date.parse(ad.start.earliest);
        for (const pd of pds) {
          expect(pd.parentLords).toEqual([md.lord, ad.lord]);
          expect(Date.parse(pd.start.earliest)).toBe(prevEnd);
          const len = Date.parse(pd.end.earliest) - Date.parse(pd.start.earliest);
          const years =
            ((YEARS[md.lord] as number) * (YEARS[ad.lord] as number) * (YEARS[pd.lord] as number)) /
            14_400;
          expect(len / YEAR_MS).toBeCloseTo(years, 6);
          prevEnd = Date.parse(pd.end.earliest);
        }
        expect(prevEnd).toBe(Date.parse(ad.end.earliest));
      });
    }
  });
});

describe('the changes window', () => {
  it('runs from local 1 Jan of the as-of year to the end of 31 Dec of the next (by hand)', () => {
    // 00:00 IST on 1 Jan 2026 is 18:30Z on 31 Dec 2025; the end is 00:00 IST on 1 Jan 2028
    const w = changeWindow('2026-11-14', FIXED_IST);
    expect(new Date(w.fromMs).toISOString()).toBe('2025-12-31T18:30:00.000Z');
    expect(new Date(w.toMs).toISOString()).toBe('2027-12-31T18:30:00.000Z');
    expect(changeWindow('2026-11-14', IST)).toEqual(w);
    // New York: 00:00 EST (UTC-5) on 1 Jan is 05:00Z
    const ny: Zone = { tz: 'America/New_York', offsetSec: 0 };
    expect(new Date(zonedMidnightMs(2027, 1, 1, ny)).toISOString()).toBe(
      '2027-01-01T05:00:00.000Z',
    );
    // and 00:00 EDT (UTC-4) on 1 Jul is 04:00Z
    expect(new Date(zonedMidnightMs(2027, 7, 1, ny)).toISOString()).toBe(
      '2027-07-01T04:00:00.000Z',
    );
  });
});

describe('dashaChanges on constructed periods', () => {
  const pds = [
    period('PD', ['Saturn', 'Mercury', 'Venus'], '2026-01-01T00:00:00Z', '2026-03-01T00:00:00Z'),
    period('PD', ['Saturn', 'Mercury', 'Sun'], '2026-03-01T00:00:00Z', '2026-05-01T00:00:00Z'),
    period('PD', ['Saturn', 'Ketu', 'Ketu'], '2026-05-01T00:00:00Z', '2026-07-01T00:00:00Z'),
    period('PD', ['Saturn', 'Ketu', 'Venus'], '2026-07-01T00:00:00Z', '2026-08-01T00:00:00Z'),
    period('PD', ['Rahu', 'Rahu', 'Rahu'], '2026-08-01T00:00:00Z', '2030-01-01T00:00:00Z'),
  ];
  const utcZone: Zone = { offsetSec: 0 };

  it('names the highest level that changes and the lords on both sides', () => {
    const c = dashaChanges(pds, '2026-02-01', utcZone);
    expect(c.map((x) => x.level)).toEqual(['PD', 'AD', 'PD', 'MD']);
    expect(c.map((x) => `${lordChain(x.from)} -> ${lordChain(x.to)}`)).toEqual([
      'Saturn–Mercury–Venus -> Saturn–Mercury–Sun',
      'Saturn–Mercury–Sun -> Saturn–Ketu–Ketu',
      'Saturn–Ketu–Ketu -> Saturn–Ketu–Venus',
      'Saturn–Ketu–Venus -> Rahu–Rahu–Rahu',
    ]);
  });

  it('leaves out changes before the birth date (the report starts at the birth)', () => {
    // born 15 Jun 2026: the March and May changes come before the birth, July and August after
    const c = dashaChanges(pds, '2026-06-15', utcZone, '2026-06-15');
    expect(c.map((x) => x.at.earliest)).toEqual(['2026-07-01T00:00:00Z', '2026-08-01T00:00:00Z']);
  });

  it('leaves out changes outside the window and treats the end as exclusive', () => {
    // as-of 2024: the window is 2024 and 2025, ending before 1 Jan 2026
    expect(dashaChanges(pds, '2024-06-01', utcZone)).toEqual([]);
    // 2026 boundaries are all inside the 2026-2027 window; a change exactly at 1 Jan 2028 is not
    const edge = [
      ...pds.slice(0, 1),
      period('PD', ['Saturn', 'Mercury', 'Sun'], '2028-01-01T00:00:00Z', '2028-02-01T00:00:00Z'),
    ];
    expect(dashaChanges(edge, '2026-06-01', utcZone)).toEqual([]);
  });
});

describe('uncertain birth times and LMT offsets', () => {
  const utcZone: Zone = { offsetSec: 0 };
  const range = (e: string, l: string): Period => ({
    ...period('PD', ['Rahu', 'Rahu', 'Rahu'], e, '2030-01-01T00:00:00Z'),
    start: { earliest: e as IsoUtc, latest: l as IsoUtc },
  });
  const before = period(
    'PD',
    ['Saturn', 'Ketu', 'Venus'],
    '2025-01-01T00:00:00Z',
    '2025-12-20T00:00:00Z',
  );

  it('keeps a change whose bounds straddle the window start or end', () => {
    // moves between 20 Dec and 5 Jan: in the 2026-2027 window for some birth times
    const edgeStart = range('2025-12-20T00:00:00Z', '2026-01-05T00:00:00Z');
    expect(dashaChanges([before, edgeStart], '2026-06-01', utcZone)).toHaveLength(1);
    // entirely before the window: left out
    const wholly = range('2025-12-20T00:00:00Z', '2025-12-31T23:59:00Z');
    expect(dashaChanges([before, wholly], '2026-06-01', utcZone)).toHaveLength(0);
    // moves between 30 Dec 2027 and 3 Jan 2028: starts inside the window for early birth times
    const edgeEnd = range('2027-12-30T00:00:00Z', '2028-01-03T00:00:00Z');
    expect(dashaChanges([before, edgeEnd], '2026-06-01', utcZone)).toHaveLength(1);
    const after = range('2028-01-01T00:00:00Z', '2028-01-03T00:00:00Z');
    expect(dashaChanges([before, after], '2026-06-01', utcZone)).toHaveLength(0);
  });

  it('keeps LMT offset seconds in window boundaries, also west of Greenwich', () => {
    // 4h56m02s west: local 00:00 on 1 Jan 2027 is 04:56:02 UTC
    const west: Zone = { offsetSec: -(4 * 3600 + 56 * 60 + 2) };
    expect(new Date(zonedMidnightMs(2027, 1, 1, west)).toISOString()).toBe(
      '2027-01-01T04:56:02.000Z',
    );
    // 5h27m24s east (Allahabad LMT): local 00:00 on 1 Jan 2027 is 18:32:36 UTC on 31 Dec
    const east: Zone = { offsetSec: 5 * 3600 + 27 * 60 + 24 };
    expect(new Date(zonedMidnightMs(2027, 1, 1, east)).toISOString()).toBe(
      '2026-12-31T18:32:36.000Z',
    );
    // and the wall clock still floors to the minute
    expect(fmtInstant('2027-01-01T04:56:01Z', west)).toBe('31 Dec 2026, 23:59 UTC-04:56:02');
  });
});

describe('dashaChanges on a real chart (Delhi, as of 14 Nov 2026, India time)', () => {
  const w = (): { fromMs: number; toMs: number } => changeWindow(DELHI.asOf, IST);

  it('is chronological with no gaps: each change starts where the previous one ended', () => {
    const changes = dashaChanges(periods, DELHI.asOf, IST);
    // Over 2 years the shortest PDs are weeks long and the longest months: dozens of changes
    expect(changes.length).toBeGreaterThan(10);
    for (let i = 1; i < changes.length; i++) {
      const prev = changes[i - 1] as (typeof changes)[number];
      const cur = changes[i] as (typeof changes)[number];
      expect(Date.parse(cur.at.earliest)).toBeGreaterThan(Date.parse(prev.at.earliest));
      expect(lordChain(cur.from)).toBe(lordChain(prev.to));
      expect(cur.from.end.earliest).toBe(cur.at.earliest);
    }
  });

  it('covers exactly 1 Jan 2026 to 31 Dec 2027: nothing earlier or later is skipped or included', () => {
    const changes = dashaChanges(periods, DELHI.asOf, IST);
    const first = changes[0] as (typeof changes)[number];
    const last = changes[changes.length - 1] as (typeof changes)[number];
    const win = w();
    expect(Date.parse(first.at.earliest)).toBeGreaterThanOrEqual(win.fromMs);
    // the period before the first change was already running at the window start
    expect(Date.parse(first.from.start.earliest)).toBeLessThan(win.fromMs);
    expect(Date.parse(last.at.earliest)).toBeLessThan(win.toMs);
    // the period after the last change runs past the window end
    expect(Date.parse(last.to.end.earliest)).toBeGreaterThanOrEqual(win.toMs);
  });

  it('every MD and AD boundary in the window is listed at its level', () => {
    const win = w();
    const changes = dashaChanges(periods, DELHI.asOf, IST);
    const tree = dashaTree(delhi, delhi.resolved.utc);
    const inWin = (iso: string): boolean => {
      const t = Date.parse(iso);
      return t >= win.fromMs && t < win.toMs;
    };
    for (const { md, antardashas } of tree) {
      for (const ad of antardashas) {
        const isMd = ad.start.earliest === md.start.earliest;
        if (!inWin(ad.start.earliest)) continue;
        const hit = changes.find((c) => c.at.earliest === ad.start.earliest);
        expect(hit?.level).toBe(isMd ? 'MD' : 'AD');
      }
    }
  });

  it('the as-of period (14 Nov 2026) is the PD that the last change before then led to', () => {
    const cur = segmentAt(delhi.dasha.currentAsOf, delhi.resolved.utc).value;
    const asOfMs = Date.parse('2026-11-14T00:00:00Z') - 19_800_000;
    expect(Date.parse(cur[2].start.earliest)).toBeLessThanOrEqual(asOfMs + DAY_MS);
    const before = dashaChanges(periods, DELHI.asOf, IST).filter(
      (c) => Date.parse(c.at.earliest) <= asOfMs + DAY_MS,
    );
    expect(lordChain(before[before.length - 1]?.to as Period)).toBe(lordChain(cur[2]));
  });
});
