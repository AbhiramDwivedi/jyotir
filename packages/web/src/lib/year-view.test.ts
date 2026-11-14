/**
 * "This year and next" model, against independent facts: the Saturn, Jupiter, Rahu and Ketu
 * ingress and station dates published in panchangs (as in the engine's transit tests, within one
 * day), and house numbers counted by hand from a Moon in Leo (the chart below).
 *
 * The chart: 1990-01-15 12:00 Asia/Kolkata, Moon in Leo. Counting Leo as the 1st sign: Saturn in
 * Pisces is the 8th, Jupiter in Gemini the 11th and in Cancer the 12th, Rahu in Aquarius the
 * 7th and Ketu in Leo the 1st.
 */
import type { Period, TransitReport } from '@jyotir/predict/src/api';
import { beforeAll, describe, expect, it } from 'vitest';
import { computeWithTransits, NEHRU_SHARE } from '../test/nehru-facts';
import type { DashaChange } from './dasha-view';
import {
  buildTimeline,
  housesPhrase,
  ingressText,
  ordinal,
  sadeSatiSpans,
  saturnStatus,
  slowPlanetRows,
  stationText,
} from './year-view';

const SHARE = {
  ...NEHRU_SHARE,
  localDate: '1990-01-15',
  localTime: '12:00',
  tz: 'Asia/Kolkata',
  asOf: '2025-06-15',
} as const;

let report: TransitReport;
beforeAll(async () => {
  report = (await computeWithTransits(SHARE)).transits;
}, 60_000);

const day = (iso: string): number => Math.floor(Date.parse(iso) / 86_400_000);
const near = (iso: string, published: string): boolean =>
  Math.abs(day(iso) - day(published + 'T00:00:00Z')) <= 1;
const at = (iso: string): number => Date.parse(iso);

const period = (level: Period['level'], lord: string, parents: string[], start: string): Period =>
  ({
    level,
    lord,
    parentLords: parents,
    start: { earliest: start, latest: start },
    end: { earliest: start, latest: start },
  }) as unknown as Period;

describe('ordinal and houses', () => {
  it('writes ordinals', () => {
    expect([1, 2, 3, 4, 10, 11, 12, 13, 21, 22].map(ordinal)).toEqual([
      '1st',
      '2nd',
      '3rd',
      '4th',
      '10th',
      '11th',
      '12th',
      '13th',
      '21st',
      '22nd',
    ]);
  });

  it('words the houses with and without a lagna', () => {
    expect(housesPhrase(4, 10)).toBe('4th from lagna, 10th from Moon');
    expect(housesPhrase(undefined, 8)).toBe('8th from Moon');
  });
});

describe('timeline', () => {
  it('has Saturn entering Pisces on the published date, 8th from a Moon in Leo', () => {
    const i = report.ingresses.find((x) => x.graha === 'Saturn' && x.to === 11);
    expect(i).toBeDefined();
    expect(near(i?.atUtc ?? '', '2025-03-29')).toBe(true);
    expect(i?.houseFromMoon).toBe(8);
    // The lagna house is counted by hand from the natal lagna sign: (Pisces - lagna) + 1.
    const lagna = report.natal.lagnaSign ?? 0;
    expect(i?.houseFromLagna).toBe(((11 - lagna + 12) % 12) + 1);
    expect(ingressText(i as NonNullable<typeof i>)).toBe(
      `Saturn enters Pisces — ${ordinal(((11 - lagna + 12) % 12) + 1)} from lagna, 8th from Moon`,
    );
  });

  it('words Jupiter in Cancer and its retrograde return to Gemini', () => {
    const cancer = report.ingresses.find((x) => x.graha === 'Jupiter' && x.to === 3);
    expect(near(cancer?.atUtc ?? '', '2025-10-18')).toBe(true);
    expect(cancer?.houseFromMoon).toBe(12);
    const back = report.ingresses.find((x) => x.graha === 'Jupiter' && x.to === 2 && x.retrograde);
    expect(near(back?.atUtc ?? '', '2025-12-05')).toBe(true);
    expect(back?.houseFromMoon).toBe(11);
    expect(ingressText(back as NonNullable<typeof back>)).toMatch(
      /^Jupiter moves back into Gemini \(retrograde\) — .* from lagna, 11th from Moon$/,
    );
  });

  it('has Rahu in Aquarius (7th) and Ketu in Leo (1st) from the same instant', () => {
    const rahu = report.ingresses.find((x) => x.graha === 'Rahu' && x.to === 10);
    const ketu = report.ingresses.find((x) => x.graha === 'Ketu' && x.to === 4);
    expect(near(rahu?.atUtc ?? '', '2025-05-18')).toBe(true);
    expect(rahu?.houseFromMoon).toBe(7);
    expect(ketu?.atUtc).toBe(rahu?.atUtc);
    expect(ketu?.houseFromMoon).toBe(1);
  });

  it('has the Saturn stations of 2025', () => {
    const s = (kind: string) =>
      report.stations.find((x) => x.graha === 'Saturn' && x.kind === kind && x.atUtc > '2025');
    expect(near(s('retrograde')?.atUtc ?? '', '2025-07-13')).toBe(true);
    expect(near(s('direct')?.atUtc ?? '', '2025-11-28')).toBe(true);
    expect(stationText(s('retrograde') as NonNullable<ReturnType<typeof s>>)).toBe(
      'Saturn turns retrograde in Pisces',
    );
  });

  it('is sorted, and keeps fast-planet ingresses flagged so the page can hide them', () => {
    const items = buildTimeline([], report);
    for (let k = 1; k < items.length; k++)
      expect(items[k]?.atMs).toBeGreaterThanOrEqual(items[k - 1]?.atMs ?? 0);
    const fast = items.filter((i) => i.kind === 'ingress' && i.fast);
    expect(fast.length).toBeGreaterThan(20); // the Sun alone enters 24 signs in two years
    expect(
      fast.every(
        (i) => i.kind === 'ingress' && ['Sun', 'Mercury', 'Venus'].includes(i.ingress.graha),
      ),
    ).toBe(true);
    // The Moon is never reported; Sun, Mercury and Venus have no station-free entries.
    expect(items.some((i) => i.kind === 'station' && i.station.graha === 'Sun')).toBe(false);
    expect(items.filter((i) => i.kind === 'ingress' && !i.fast).length).toBeGreaterThan(8);
  });

  it('merges dasha changes between the transit entries by date', () => {
    const from = period('AD', 'Venus', ['Saturn'], '2025-08-01T00:00:00.000Z');
    const to = period('AD', 'Sun', ['Saturn'], '2025-08-01T00:00:00.000Z');
    const change: DashaChange = { level: 'AD', at: to.start, from, to };
    const items = buildTimeline([change], report);
    const k = items.findIndex((i) => i.kind === 'dasha');
    // Saturn turns retrograde on 2025-07-13 and Jupiter's next sign change falls after 1 Aug.
    const before = items[k - 1];
    const after = items[k + 1];
    expect(at('2025-08-01T00:00:00.000Z')).toBeGreaterThanOrEqual(before?.atMs ?? Infinity);
    expect(at('2025-08-01T00:00:00.000Z')).toBeLessThanOrEqual(after?.atMs ?? 0);
    expect(items.filter((i) => i.kind === 'dasha')).toHaveLength(1);
  });
});

describe('Saturn status', () => {
  it('is ashtama shani from the published Pisces ingress to the Aries ingress', () => {
    const s = saturnStatus(report, at('2025-06-15T00:00:00Z'));
    expect(s.current?.span.kind).toBe('ashtama');
    expect(near(s.current?.span.fromUtc ?? '', '2025-03-29')).toBe(true);
    expect(near(s.current?.span.toUtc ?? '', '2028-02-23')).toBe(true);
    expect(s.current?.segment?.houseFromMoon).toBe(8);
    expect(s.next).toBeUndefined();
  });

  it('is none before it, with the next span named', () => {
    const s = saturnStatus(report, at('2024-06-15T00:00:00Z'));
    expect(s.current).toBeUndefined();
    expect(s.next?.kind).toBe('ashtama');
    expect(near(s.next?.fromUtc ?? '', '2025-03-29')).toBe(true);
  });

  it('lists the Sade Sati spans of the life in order, each over seven years long', () => {
    const spans = sadeSatiSpans(report);
    expect(spans.length).toBeGreaterThanOrEqual(2);
    for (let k = 0; k < spans.length; k++) {
      const s = spans[k];
      expect(s?.kind).toBe('sade-sati');
      expect(day(s?.toUtc ?? '') - day(s?.fromUtc ?? '')).toBeGreaterThan(7 * 365);
      if (k > 0) expect(day(s?.fromUtc ?? '')).toBeGreaterThan(day(spans[k - 1]?.toUtc ?? ''));
    }
  });
});

describe('slow planets now', () => {
  it('puts Saturn in Pisces, Jupiter in Gemini, Rahu in Aquarius and Ketu in Leo on 15 Jun 2025', () => {
    const rows = slowPlanetRows(report, at('2025-06-15T00:00:00Z'));
    const sign = Object.fromEntries(rows.map((r) => [r.graha, r.segment.sign]));
    expect(sign).toEqual({ Saturn: 11, Jupiter: 2, Rahu: 10, Ketu: 4 });
    const retro = Object.fromEntries(rows.map((r) => [r.graha, r.retro]));
    // Saturn turns retrograde on 13 Jul 2025 and Jupiter on 5 Dec 2025: both direct on 15 Jun.
    expect(retro).toEqual({ Saturn: false, Jupiter: false, Rahu: true, Ketu: true });
    const jupiter = rows.find((r) => r.graha === 'Jupiter');
    expect(jupiter?.segment.houseFromMoon).toBe(11);
    // Jupiter leaves Gemini for Cancer on the published 18 Oct 2025 (retro return is later).
    expect(near(jupiter?.segment.toUtc ?? '', '2025-10-18')).toBe(true);
  });

  it('knows Saturn is retrograde between its stations', () => {
    const rows = slowPlanetRows(report, at('2025-09-01T00:00:00Z'));
    expect(rows.find((r) => r.graha === 'Saturn')?.retro).toBe(true);
  });
});
