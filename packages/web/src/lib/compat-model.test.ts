import { beforeAll, describe, expect, it } from 'vitest';
import type { FullFacts } from '@jyotir/predict/src/api';
import { computeFixture, NEHRU_SHARE } from '../test/nehru-facts';
import { omit } from './utils';
import { compatModel, fmtScore, fmtSpan, mangalSpans } from './compat-model';

let nehru: FullFacts;
let unknownDay: FullFacts;

beforeAll(async () => {
  nehru = await computeFixture();
  // Same date, birth time unknown: the Moon moves ~13° in the day, so the window spans a
  // nakshatra change (Moon in Pushya/Ashlesha region on 14 Nov 1889).
  unknownDay = await computeFixture({ ...omit(NEHRU_SHARE, 'localTime'), timeAccuracy: 'unknown' });
}, 60_000);

describe('compatibility model', () => {
  it('two identical Moons: 28 of 36, Nadi dosha, no Nadi exception (same nakshatra and pada)', () => {
    // Textbook: same nakshatra gives full marks in every koota except Nadi (same nadi = 0).
    const m = compatModel(nehru, nehru);
    expect(m.pairs).toHaveLength(1);
    const r = m.pairs[0]?.result;
    expect(r?.kootas.map((k) => [k.koota, k.score, k.max])).toEqual([
      ['Varna', 1, 1],
      ['Vashya', 2, 2],
      ['Tara', 3, 3],
      ['Yoni', 4, 4],
      ['Graha Maitri', 5, 5],
      ['Gana', 6, 6],
      ['Bhakoot', 7, 7],
      ['Nadi', 0, 8],
    ]);
    expect(r?.total).toBe(28);
    expect(r?.max).toBe(36);
    expect(r?.nadiDosha).toBe(true);
    expect(r?.kootas.find((k) => k.koota === 'Nadi')?.exceptions).toEqual([]);
    expect(m.totals).toEqual([28]);
  });

  it('an unknown birth time gives one result per pair of Moon segments', () => {
    const m = compatModel(nehru, unknownDay);
    expect(unknownDay.avakhada.length).toBeGreaterThan(1);
    expect(m.pairs).toHaveLength(unknownDay.avakhada.length);
    expect(m.totals.length).toBeGreaterThanOrEqual(1);
    for (const p of m.pairs) expect(m.totals).toContain(p.result.total);
  });

  it('mangal spans cover the window in order, with no lagna when the time is unknown', () => {
    const exact = mangalSpans(nehru);
    expect(exact).toHaveLength(1);
    expect(exact[0]?.dosha.classical.state).not.toBe('insufficient');
    const day = mangalSpans(unknownDay);
    expect(day.every((s) => s.dosha.classical.state === 'insufficient')).toBe(true);
    for (let i = 1; i < day.length; i++) expect(day[i]?.fromLocal).toBe(day[i - 1]?.toLocal);
    const m = compatModel(nehru, unknownDay);
    expect(m.mangal.matches.map((x) => x.classical.state)).toEqual(['insufficient']);
  });

  it('formats an exact time as one clock time, a window as a range', () => {
    expect(fmtSpan({ fromLocal: '1889-11-14T23:30:00', toLocal: '1889-11-14T23:30:00' })).toBe(
      '23:30',
    );
    expect(fmtSpan({ fromLocal: '1899-08-01T00:00:00', toLocal: '1899-08-01T01:28:30' })).toBe(
      '00:00–01:28',
    );
  });

  it('formats half points without a percentage', () => {
    expect(fmtScore(24.5)).toBe('24.5');
    expect(fmtScore(26)).toBe('26');
  });
});
