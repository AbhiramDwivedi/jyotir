/**
 * Vimshottari: correctness cases from the definition (V3) and property tests (fast-check):
 * MD/AD/PD partitions with no gaps or overlaps, a full MD cycle of 120 years, AD within MD and PD
 * within AD summing to their parent, half-open intervals, current period lookup.
 */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  DASHA_YEARS,
  NORTH_INDIAN_V1 as P,
  currentAt,
  lordsFrom,
  vimshottari,
  vimshottariBalance,
  type DashaSpan,
} from '../src/index.js';

const YD = P.dasha.yearDays;
const J2000 = 2451545.0;
const lonArb = fc.double({ min: 0, max: 360, maxExcluded: true, noNaN: true });
const jdArb = fc.double({ min: 2378496.5, max: 2488069.5, noNaN: true });

const childrenOf = (spans: readonly DashaSpan[], p: DashaSpan): DashaSpan[] => {
  const level = p.level === 'MD' ? 'AD' : 'PD';
  return spans.filter(
    (s) =>
      s.level === level &&
      s.parentLords.length === p.parentLords.length + 1 &&
      s.parentLords[s.parentLords.length - 1] === p.lord &&
      s.startJd >= p.startJd &&
      s.endJd <= p.endJd,
  );
};

describe('Vimshottari balance (V3, from the definition)', () => {
  it('Moon at 0 deg (start of Ashwini) -> full 7 years of Ketu', () => {
    const b = vimshottariBalance(0);
    expect(b.lord).toBe('Ketu');
    expect(b.years).toBe(7);
    expect(b.elapsedFraction).toBe(0);
  });
  it('Moon halfway through Bharani -> 10 of 20 Venus years left', () => {
    const b = vimshottariBalance(40 / 3 + 20 / 3);
    expect(b.lord).toBe('Venus');
    expect(b.years).toBeCloseTo(10, 12);
  });
  it('Moon at 0 Leo (Magha) -> Ketu again; at 359.999 -> almost nothing of Mercury', () => {
    expect(vimshottariBalance(120).lord).toBe('Ketu');
    const b = vimshottariBalance(359.999);
    expect(b.lord).toBe('Mercury');
    expect(b.years).toBeLessThan(0.01);
  });
  it('MD sequence follows the order from the birth lord', () => {
    expect(lordsFrom('Moon')).toEqual([
      'Moon',
      'Mars',
      'Rahu',
      'Jupiter',
      'Saturn',
      'Mercury',
      'Ketu',
      'Venus',
      'Sun',
    ]);
    const v = vimshottari(0, J2000, P);
    expect(v.spans.filter((s) => s.level === 'MD').map((s) => s.lord)).toEqual([
      'Ketu',
      'Venus',
      'Sun',
      'Moon',
      'Mars',
      'Rahu',
      'Jupiter',
      'Saturn',
      'Mercury',
    ]);
    expect(v.spans[0]?.startJd).toBe(J2000);
  });
  it('AD order within an MD starts with the MD lord (Venus MD: Venus AD 3y4m first)', () => {
    const v = vimshottari(40 / 3, J2000, P); // start of Bharani: full Venus MD
    const venus = v.spans.find((s) => s.level === 'MD' && s.lord === 'Venus');
    if (venus === undefined) throw new Error('no Venus MD');
    const ads = childrenOf(v.spans, venus);
    expect(ads.map((a) => a.lord)).toEqual(lordsFrom('Venus'));
    expect(((ads[0]?.endJd ?? 0) - (ads[0]?.startJd ?? 0)) / YD).toBeCloseTo((20 * 20) / 120, 9);
  });
});

describe('Vimshottari properties', () => {
  it('the first MD contains birth and the remaining part equals the balance', () => {
    fc.assert(
      fc.property(lonArb, jdArb, (lon, jd) => {
        const v = vimshottari(lon, jd, P);
        const md = v.spans[0];
        if (md === undefined) throw new Error('empty');
        expect(md.startJd).toBeLessThanOrEqual(jd);
        expect(jd).toBeLessThan(md.endJd + 1e-9);
        expect(Math.abs((md.endJd - jd) / YD - v.balance.years)).toBeLessThan(1e-9);
      }),
    );
  });

  it('MDs partition their span with no gaps or overlaps; one full cycle is 120 years', () => {
    fc.assert(
      fc.property(lonArb, jdArb, (lon, jd) => {
        const mds = vimshottari(lon, jd, P).spans.filter((s) => s.level === 'MD');
        for (let i = 1; i < mds.length; i++) expect(mds[i]?.startJd).toBe(mds[i - 1]?.endJd);
        expect(mds.length).toBeGreaterThanOrEqual(9);
        const cycle = mds.slice(0, 9);
        const days = (cycle[8]?.endJd ?? 0) - (cycle[0]?.startJd ?? 0);
        expect(Math.abs(days / YD - 120)).toBeLessThan(1e-9);
        expect(new Set(cycle.map((m) => m.lord)).size).toBe(9);
        // Covers birth + 120 years.
        expect(mds[mds.length - 1]?.endJd ?? 0).toBeGreaterThanOrEqual(jd + 120 * YD);
        for (const m of mds) expect((m.endJd - m.startJd) / YD).toBeCloseTo(DASHA_YEARS[m.lord], 9);
      }),
      { numRuns: 200 },
    );
  });

  it('ADs partition each MD and PDs partition each AD, proportionally (y * y_sub / 120)', () => {
    fc.assert(
      fc.property(lonArb, jdArb, (lon, jd) => {
        const spans = vimshottari(lon, jd, P).spans;
        for (const parent of spans.filter((s) => s.level !== 'PD')) {
          const kids = childrenOf(spans, parent);
          expect(kids.map((k) => k.lord)).toEqual(lordsFrom(parent.lord));
          expect(kids[0]?.startJd).toBe(parent.startJd);
          expect(kids[8]?.endJd).toBe(parent.endJd);
          for (let i = 1; i < 9; i++) expect(kids[i]?.startJd).toBe(kids[i - 1]?.endJd);
          const len = parent.endJd - parent.startJd;
          let sum = 0;
          for (const k of kids) {
            expect(k.endJd).toBeGreaterThan(k.startJd);
            expect(Math.abs(k.endJd - k.startJd - (len * DASHA_YEARS[k.lord]) / 120)).toBeLessThan(
              1e-6,
            );
            sum += k.endJd - k.startJd;
          }
          expect(Math.abs(sum - len)).toBeLessThan(1e-6);
        }
      }),
      { numRuns: 30 },
    );
  }, 30_000); // heavy: past the 5 s default under whole-suite load

  it('current period: half-open, exactly one MD/AD/PD, nested', () => {
    fc.assert(
      fc.property(lonArb, jdArb, fc.double({ min: 0, max: 119.9, noNaN: true }), (lon, jd, y) => {
        const spans = vimshottari(lon, jd, P).spans;
        const t = jd + y * YD;
        const cur = currentAt(spans, t);
        if (cur === undefined) throw new Error('no current period');
        const [md, ad, pd] = cur;
        for (const s of cur) {
          expect(s.startJd).toBeLessThanOrEqual(t);
          expect(t).toBeLessThan(s.endJd);
        }
        expect(ad.parentLords).toEqual([md.lord]);
        expect(pd.parentLords).toEqual([md.lord, ad.lord]);
      }),
      { numRuns: 50 },
    );
  });

  it('a boundary instant belongs to the period that starts there', () => {
    const spans = vimshottari(0, J2000, P).spans;
    const second = spans.filter((s) => s.level === 'MD')[1];
    if (second === undefined) throw new Error('no second MD');
    expect(currentAt(spans, second.startJd)?.[0].lord).toBe('Venus');
    expect(currentAt(spans, second.startJd - 1e-6)?.[0].lord).toBe('Ketu');
    expect(currentAt(spans, J2000 - 1)).toBeUndefined();
  });

  it('reads the year length from the profile', () => {
    const p360 = { ...P, dasha: { ...P.dasha, yearDays: 360 } };
    const md = vimshottari(0, J2000, p360).spans[0];
    expect((md?.endJd ?? 0) - J2000).toBe(7 * 360);
  });
});
