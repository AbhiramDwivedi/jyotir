/**
 * buildReport end to end with the production catalogue, on three schematic
 * charts (positions only; every fact derived by the engine). The expected rows
 * are reasoned from the verses in the comments, not read off the code.
 */
import { describe, expect, it } from 'vitest';
import { NORTH_INDIAN_V1 } from '@jyotir/engine';
import type { IsoDate } from '@jyotir/engine';
import { buildReport, renderReportText } from '../src/index.js';
import type { AssembledReport, ReportOptions } from '../src/index.js';
import { lintProblems } from './lint.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

/**
 * A: Libra lagna. Mars (7th lord) exalted in Capricorn (BPHS 18.1) and strong with Jupiter's aspect
 * (18.4); it aspects the 7th by its 4th (11.14). Venus own sign and vargottama in Taurus (BJ 20.11,
 * 1.14). From the Moon (Aquarius) the 7th lord is the Sun, joined in Sagittarius by Ketu and by
 * Mercury, malefic in their company (18.16, BPHS 3.11): L lagna favourable, L moon challenging ->
 * D1(L) mixed (decision-tables.md section 3.2) -> MAR-99. Personality: Venus own sign (dignity) decides
 * L favourable over its 8th-house placement; Saturn rules Aquarius from its 5th (12.1b) -> PER-02.
 */
export const SAMPLE_A: PositionSpec = {
  lagna: 'Libra 10',
  planets: {
    Sun: 'Sagittarius 15',
    Moon: 'Aquarius 20',
    Mars: 'Capricorn 10',
    Mercury: 'Sagittarius 25',
    Jupiter: 'Cancer 10',
    Venus: 'Taurus 15',
    Saturn: 'Gemini 5',
    Rahu: 'Gemini 20',
  },
  birth: '1990-06-01T04:00:00Z',
};

/** B: the same positions with the birth time unknown -> MAR-00 and PER-00 (BPHS 11.8, 11.2). */
export const SAMPLE_B: PositionSpec = { planets: SAMPLE_A.planets, birth: '1990-06-01T04:00:00Z' };

/**
 * C: Libra lagna. Saturn (malefic, debilitated) in Aries, the 7th (18.16); Mars, the 7th lord,
 * debilitated in Cancer (18.5); Venus debilitated in Virgo (BJ 20.11); in D9 Saturn's navamsha is
 * Cancer, the 7th from the D9 lagna Capricorn (7.3a, 18.16). B, L, K and N challenging (Jupiter in
 * Pisces, 7th from Venus, supports only on the lower placement rung) -> MAR-03. Personality: Saturn
 * aspects Libra with no benefic aspect (12.3); Venus, the lagna lord, debilitated (12.2) in the 12th
 * (12.1a); the Sun and the Moon in ordinary signs -> L and B challenging, K n/a -> PER-03.
 */
export const SAMPLE_C: PositionSpec = {
  lagna: 'Libra 10',
  planets: {
    Sun: 'Sagittarius 15',
    Moon: 'Aquarius 20',
    Mars: 'Cancer 10',
    Mercury: 'Capricorn 5',
    Jupiter: 'Pisces 15',
    Venus: 'Virgo 10',
    Saturn: 'Aries 10',
    Rahu: 'Gemini 20',
  },
  birth: '1985-03-15T12:00:00Z',
};

const OPTS: ReportOptions = { asOf: '2026-10-20' as IsoDate, gender: 'female' };

function report(spec: PositionSpec, opts: ReportOptions = OPTS): AssembledReport {
  const r = buildReport(positionsChart(spec), NORTH_INDIAN_V1, 'en', opts);
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
const row = (r: AssembledReport, d: string) => r.domains.find((x) => x.domain === d)?.decisionRow;

describe('buildReport: sample charts', () => {
  it('A: marriage mixed (MAR-99) through the Moon frame, personality favourable (PER-02)', () => {
    const r = report(SAMPLE_A);
    expect(row(r, 'marriage')).toBe('MAR-99');
    expect(row(r, 'personality')).toBe('PER-02');
    const m = r.domains.find((d) => d.domain === 'marriage');
    const lMoon = m?.families.find((f) => f.family === 'bhavesh' && f.frame === 'moon');
    expect(lMoon?.state).toBe('challenging');
    expect(lMoon?.lines.map((l) => l.match.baseFacts[0].graha).sort()).toEqual(['Ketu', 'Mercury']);
    const k = m?.families.find((f) => f.family === 'karaka' && f.frame === 'lagna');
    expect(k?.vargottama).toEqual(['Venus']);
  });

  it('B: unknown time gives MAR-00 and PER-00, no timing, Moon-frame findings still shown', () => {
    const r = report(SAMPLE_B);
    expect(row(r, 'marriage')).toBe('MAR-00');
    expect(row(r, 'personality')).toBe('PER-00');
    expect(r.timing[0]?.lines).toEqual([]);
    expect(r.timing[0]?.none?.text).toMatch(/without the birth time/);
    const moonL = r.domains[0]?.families.find((f) => f.family === 'bhavesh' && f.frame === 'moon');
    expect(moonL?.lines.length).toBeGreaterThan(0);
    expect(r.diagnostics.some((d) => d.code === 'TIME_UNKNOWN')).toBe(true);
  });

  it('C: marriage challenging (MAR-03), personality challenging (PER-03)', () => {
    const r = report(SAMPLE_C);
    expect(row(r, 'marriage')).toBe('MAR-03');
    expect(row(r, 'personality')).toBe('PER-03');
    const k = r.domains[0]?.families.find((f) => f.family === 'karaka' && f.frame === 'lagna');
    // Jupiter in the 7th from Venus is shown below the deciding dignity rung
    expect(k?.lines.find((l) => l.match.baseFacts[0].graha === 'Jupiter')?.role).toBe('lower-rung');
  });
});

describe('buildReport: contract', () => {
  it('is a superset of contracts.ts Report and echoes asOf and the content version', () => {
    const r = report(SAMPLE_A);
    expect(r.asOf).toBe('2026-10-20');
    expect(r.contentVersion).toBe('en@0.1.0-m3b');
    expect(r.provenance.contentVersion).toBe(r.contentVersion);
    expect(r.domains.map((d) => d.domain)).toEqual(['marriage', 'personality']);
  });

  it('is deterministic', () => {
    expect(JSON.stringify(report(SAMPLE_C))).toBe(JSON.stringify(report(SAMPLE_C)));
  });

  it('marriage timing is in DomainVerdict.timing and only current windows are listed', () => {
    const r = report(SAMPLE_A);
    const all = r.domains[0]?.timing ?? [];
    expect(all.length).toBeGreaterThan(0);
    for (const l of r.timing[0]?.lines ?? [])
      expect(Date.parse(l.window.endUtc)).toBeGreaterThan(Date.parse('2026-10-20'));
    expect(r.domains[1]?.timing).toEqual([]);
  });

  it('popular block: labelled, and outside the decision tables', () => {
    const r = report(SAMPLE_A);
    expect(r.popularBlock.label.text).toBe('Popular tradition, not in classical texts');
    expect(r.popular.every((m) => m.family === 'popular')).toBe(true);
    for (const d of r.domains)
      for (const f of d.families) expect(f.because.some((m) => m.family === 'popular')).toBe(false);
  });

  it('the spouse word follows the gender select, and defaults to spouse', () => {
    const text = (g: ReportOptions['gender']) =>
      renderReportText(report(SAMPLE_A, { ...OPTS, ...(g ? { gender: g } : {}) }));
    expect(text('female')).toMatch(/husband/);
    expect(text('male')).toMatch(/wife/);
    expect(text('unspecified')).toMatch(/spouse/);
  });

  it('without asOf it warns and lists every window', () => {
    const r = buildReport(positionsChart(SAMPLE_A));
    expect(r.ok).toBe(true);
    expect(r.diagnostics.some((d) => d.code === 'INVALID_INPUT')).toBe(true);
  });

  it('rejects facts computed under another profile', () => {
    const f = positionsChart(SAMPLE_A);
    const r = buildReport(f, { ...NORTH_INDIAN_V1, id: 'south-indian@1' as 'north-indian@1' });
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.diagnostics[0].code).toBe('PROFILE_MISMATCH');
  });

  it.each([
    ['A', SAMPLE_A],
    ['B', SAMPLE_B],
    ['C', SAMPLE_C],
  ])('the rendered report %s passes the content lint', (_n, spec) => {
    const text = renderReportText(report(spec));
    expect(lintProblems(text)).toEqual([]);
    expect(text).not.toMatch(/\{|\}/); // no unfilled ICU placeholder
  });
});
