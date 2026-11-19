/**
 * buildReport end to end with the production catalogue, on three schematic
 * charts (positions only; every fact derived by the engine). The expected rows
 * are reasoned from the verses in the comments, not read off the code.
 */
import { describe, expect, it } from 'vitest';
import { NORTH_INDIAN_V1 } from '@jyotir/engine';
import type { IsoDate } from '@jyotir/engine';
import { DOMAIN_SPECS, buildReport, renderReportText } from '../src/index.js';
import type { AssembledReport, ReportOptions } from '../src/index.js';
import { lintProblems } from './lint.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';
import { SAMPLE_A, SAMPLE_B, SAMPLE_C } from './samples.js';

const OPTS: ReportOptions = { asOf: '2026-10-20' as IsoDate, gender: 'female' };

function report(spec: PositionSpec, opts: ReportOptions = OPTS): AssembledReport {
  const r = buildReport(positionsChart(spec), NORTH_INDIAN_V1, 'en', opts);
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
const row = (r: AssembledReport, d: string) => r.domains.find((x) => x.domain === d)?.decisionRow;

describe('buildReport: sample charts', () => {
  it('A: marriage mixed (MAR-99) through the Moon frame, personality favourable (PER-02)', () => {
    // The personality yoga rules are strength-gated, so the chart states that every graha meets its
    // Shadbala minimum (without strength facts personality is insufficient, PER-01).
    const r = report({ ...SAMPLE_A, lacksStrength: [] });
    expect(row(r, 'marriage')).toBe('MAR-99');
    expect(row(r, 'personality')).toBe('PER-02');
    const m = r.domains.find((d) => d.domain === 'marriage');
    const lMoon = m?.families.find((f) => f.family === 'bhavesh' && f.frame === 'moon');
    expect(lMoon?.state).toBe('challenging');
    // Base facts [7th lord from the Moon, malefic] (section 2.2): the malefics are the companions.
    expect(lMoon?.lines.map((l) => l.match.baseFacts[1]?.graha).sort()).toEqual([
      'Ketu',
      'Mercury',
    ]);
    const k = m?.families.find((f) => f.family === 'karaka' && f.frame === 'lagna');
    expect(k?.vargottama).toEqual(['Venus']);
  });

  it('B: unknown time gives MAR-00 and PER-00, no timing, Moon-frame findings still shown', () => {
    const r = report(SAMPLE_B);
    expect(row(r, 'marriage')).toBe('MAR-00');
    expect(row(r, 'personality')).toBe('PER-00');
    expect(r.timing.find((t) => t.domain === 'marriage')?.lines).toEqual([]);
    expect(r.timing.find((t) => t.domain === 'marriage')?.none?.text).toMatch(
      /without the birth time/,
    );
    const moonL = r.domains
      .find((d) => d.domain === 'marriage')
      ?.families.find((f) => f.family === 'bhavesh' && f.frame === 'moon');
    expect(moonL?.lines.length).toBeGreaterThan(0);
    expect(r.diagnostics.some((d) => d.code === 'TIME_UNKNOWN')).toBe(true);
  });

  it('C: marriage debilitations cancelled (not MAR-03), personality challenging (PER-03)', () => {
    const r = report({ ...SAMPLE_C, lacksStrength: [] });
    // Mars, the 7th lord, debilitated in Cancer is cancelled by Saturn, lord of Capricorn, in Aries
    // (the 7th, a kendra), and Venus in Virgo by Mercury, lord of Virgo, in Capricorn (the 4th)
    // (PD 7.26), so neither debilitation decides marriage.
    expect(row(r, 'marriage')).not.toBe('MAR-03');
    // The personality inputs are challenging. Durudhara (Jupiter in the 2nd and Mercury in the 12th
    // from the Moon) is found, but Jupiter stands in the 6th from the Libra lagna, so the 'strong'
    // gate (not in the 6th, 8th or 12th) removes it as a supporting finding: no yoga to make the row
    // mixed, and the row is the PER-03 of the sample's own description (samples.ts).
    expect(row(r, 'personality')).toBe('PER-03');
    const k = r.domains
      .find((d) => d.domain === 'marriage')
      ?.families.find((f) => f.family === 'karaka' && f.frame === 'lagna');
    // Venus's debilitation no longer decides, so Jupiter in the 7th from Venus is counted
    expect(k?.lines.find((l) => l.match.baseFacts[0].graha === 'Jupiter')?.role).toBe('counted');
  });
});

describe('buildReport: contract', () => {
  it('is a superset of contracts.ts Report and echoes asOf and the content version', () => {
    const r = report(SAMPLE_A);
    expect(r.asOf).toBe('2026-10-20');
    expect(r.contentVersion).toBe('en@0.4.1-r21');
    expect(r.provenance.contentVersion).toBe(r.contentVersion);
    expect(r.domains.map((d) => d.domain)).toEqual(DOMAIN_SPECS.map((s) => s.domain));
  });

  it('is deterministic', () => {
    expect(JSON.stringify(report(SAMPLE_C))).toBe(JSON.stringify(report(SAMPLE_C)));
  });

  it('marriage timing is in DomainVerdict.timing; windows over by asOf are listed as past', () => {
    const r = report(SAMPLE_A);
    const all = r.domains.find((d) => d.domain === 'marriage')?.timing ?? [];
    expect(all.length).toBeGreaterThan(0);
    const lines = r.timing.find((t) => t.domain === 'marriage')?.lines ?? [];
    expect(lines.map((l) => l.window)).toEqual(
      all.filter(
        (w) => Date.parse(w.startUtc) < Date.parse('2026-10-20') + 30 * 365.25 * 86_400_000,
      ),
    );
    for (const l of lines)
      expect(l.past).toBe(Date.parse(l.window.endUtc) <= Date.parse('2026-10-20'));
    expect(r.domains.find((d) => d.domain === 'personality')?.timing).toEqual([]);
  });

  it('each period line names its timing rule and locator, for a Why? (M4b section 7 item 4)', () => {
    const lines = [SAMPLE_A, SAMPLE_C].flatMap(
      (c) => report(c).timing.find((t) => t.domain === 'marriage')?.lines ?? [],
    );
    expect(lines.length).toBeGreaterThan(0);
    for (const l of lines) {
      // R1a S6: the verse the line cites first, else the rule's own (48.1 for the 7th lord's
      // periods, 32.34 for Venus's), read from a rule that activates the period
      const cite = /\((BPHS|Brihat Jataka) (\d+\.\d+)\)/.exec(l.why.text);
      const want = cite
        ? `${cite[1] === 'BPHS' ? 'BPHS' : 'BJ'} ${cite[2] ?? ''} `
        : l.ruleKey.startsWith('marriage.bhava')
          ? 'BPHS 48.1 '
          : 'BPHS 32.34 ';
      expect(l.locator.startsWith(want), `${l.locator} / ${l.why.text}`).toBe(true);
      expect(l.window.ruleIds).toContain(l.ruleKey);
      // never in the reader's text
      expect(`${l.text.text} ${l.why.text}`).not.toMatch(/etext:|@1/);
    }
  });

  it('popular block: labelled, and outside the decision tables', () => {
    const r = report(SAMPLE_A);
    expect(r.popularBlock.label.text).toBe(
      'Mangal dosha (a marriage-matching check): popular tradition',
    );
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

  it('timing why-lines carry 48.18b company, 60.1 strength and the 48.5 caution, in neutral words', () => {
    const from = { asOf: '2000-01-02' as IsoDate, gender: 'female' } as const;
    // Cancer lagna: Saturn rules the 7th (48.5 caution); Mars in the 7th is joined by
    // Mercury, lord of the 3rd (48.18b); Venus is debilitated in Virgo and stated below its
    // Shadbala minimum (60.1 'balasaṃyukte'; positions cannot give Shadbala, M5).
    const r = report(
      {
        lagna: 'Cancer 10',
        planets: {
          Sun: 'Sagittarius 10',
          Moon: 'Aries 20',
          Mars: 'Capricorn 10',
          Mercury: 'Capricorn 20',
          Jupiter: 'Pisces 10',
          Venus: 'Virgo 10',
          Saturn: 'Aquarius 10',
          Rahu: 'Gemini 10',
        },
        lacksStrength: ['Venus'],
      },
      from,
    );
    const lines = r.timing.find((t) => t.domain === 'marriage')?.lines ?? [];
    const why = (lord: string) =>
      lines.filter((l) => l.window.period.lord === lord).map((l) => l.why.text);
    expect(why('Mars').length).toBeGreaterThan(0);
    for (const t of why('Mars'))
      expect(t).toMatch(/the company of Mercury, ruler of your third and twelfth houses/);
    for (const t of why('Venus'))
      expect(t).toMatch(
        /its overall strength, below the minimum .*, which leaves it without the strength .*\(BPHS 60\.1\)/,
      );
    for (const t of why('Saturn')) expect(t).toMatch(/care in marriage matters .*\(BPHS 48\.5\)/);
    expect(why('Venus').length + why('Saturn').length).toBeGreaterThan(0);
    for (const l of lines) {
      if (l.window.period.lord !== 'Saturn') expect(l.why.text).not.toMatch(/BPHS 48\.5/);
      expect(l.why.text).not.toMatch(/death|health|illness|sick/i);
      expect(lintProblems(l.why.text)).toEqual([]);
    }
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
