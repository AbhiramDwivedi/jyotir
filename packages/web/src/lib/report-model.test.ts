import type { BoundaryEvent, Diagnostic, FullFacts } from '@jyotir/predict/src/api';
import { beforeAll, describe, expect, it } from 'vitest';
import { computeFixture, NEHRU_SHARE } from '../test/nehru-facts';
import {
  chartModel,
  dashaTree,
  describeEvent,
  fmtDate,
  fmtDeg,
  fmtOffset,
  lagnaRow,
  notices,
  planetRows,
  segmentAt,
} from './report-model';

const ev = (e: Partial<BoundaryEvent>): BoundaryEvent =>
  ({
    kind: 'lagna-sign',
    graha: 'Lagna',
    atUtc: '',
    atLocal: '2000-01-15T06:12:41.5',
    from: 'Leo',
    to: 'Virgo',
    ...e,
  }) as BoundaryEvent;

describe('formatting', () => {
  it('describes boundary events in plain words', () => {
    expect(describeEvent(ev({}), '2000-01-15')).toBe('Lagna changes from Leo to Virgo at 06:12');
    expect(describeEvent(ev({}), '2000-01-14')).toBe(
      'Lagna changes from Leo to Virgo at 15 Jan 2000, 06:12',
    );
    expect(
      describeEvent(
        ev({ kind: 'navamsa-sign', graha: 'Moon', from: 'Aries', to: 'Taurus' }),
        '2000-01-15',
      ),
    ).toBe('Moon navamsa (D9) sign changes from Aries to Taurus at 06:12');
    expect(
      describeEvent(
        ev({ kind: 'tithi', from: 'Pratipada (shukla)', to: 'Dwitiya (shukla)' }),
        '2000-01-15',
      ),
    ).toMatch(/^Tithi changes/);
  });

  it('formats degrees, offsets and dates', () => {
    expect(fmtDeg(12.5)).toBe('12°30′');
    expect(fmtDeg(29.9999)).toBe('29°59′');
    expect(fmtDeg(0)).toBe('0°00′');
    expect(fmtOffset(19800)).toBe('+05:30');
    expect(fmtOffset(19644)).toBe('+05:27:24');
    expect(fmtOffset(-18000)).toBe('-05:00');
    expect(fmtDate('1889-11-14')).toBe('14 Nov 1889');
  });

  it('shows warnings politely and drops routine info', () => {
    const d = (
      code: string,
      severity: Diagnostic['severity'],
      extra: Partial<Diagnostic> = {},
    ): Diagnostic => ({ code, severity, message: `${code} message`, ...extra }) as Diagnostic;
    const n = notices([
      d('TZDATA_KNOWN_GAP', 'warning'),
      d('FACT_SEGMENTED', 'info'),
      d('LMT_USED', 'info'),
      d('LMT_USED', 'info'),
    ]);
    expect(n.map((x) => x.code)).toEqual(['TZDATA_KNOWN_GAP', 'LMT_USED']);
    expect(n[0]?.text).toMatch(/may not match the local clock/);
    expect(n[0]?.tone).toBe('warning');
  });
});

describe('view model on the Nehru fixture', () => {
  let f: FullFacts;
  beforeAll(async () => {
    f = await computeFixture();
  }, 30_000);

  it('lagna and Moon in Cancer (published chart)', () => {
    expect(lagnaRow(f, f.resolved.utc)?.sign).toBe('Cancer');
    expect(planetRows(f, f.resolved.utc).find((r) => r.graha === 'Moon')).toMatchObject({
      sign: 'Cancer',
      house: 1,
    });
  });

  it('placements list every graha once; D1 retro labels carry (R), nodes never do', () => {
    const m = chartModel(f, 'D1', f.resolved.utc);
    const labels = Object.values(m.placements).flat();
    expect(labels).toHaveLength(9);
    expect(labels.some((l) => l.startsWith('Ra(') || l.startsWith('Ke('))).toBe(false);
    for (const r of planetRows(f, f.resolved.utc)) {
      const p = segmentAt(f.planets[r.graha], f.resolved.utc).value;
      if (r.graha !== 'Rahu' && r.graha !== 'Ketu')
        expect(labels.some((l) => l.endsWith('(R)') && l.startsWith(r.graha.slice(0, 2)))).toBe(
          p.retro,
        );
    }
  });

  it('dasha tree: nine MDs from birth covering 120 years, each with nine ADs inside it', () => {
    const tree = dashaTree(f, f.resolved.utc);
    expect(tree.length).toBeGreaterThanOrEqual(9);
    for (const { md, antardashas } of tree.slice(1, -1)) {
      expect(antardashas).toHaveLength(9);
      expect(antardashas[0]?.lord).toBe(md.lord);
      expect(antardashas[0]?.start.earliest).toBe(md.start.earliest);
      expect(antardashas[8]?.end.earliest).toBe(md.end.earliest);
    }
    expect(NEHRU_SHARE.asOf).toBe('1989-11-14');
  });
});
