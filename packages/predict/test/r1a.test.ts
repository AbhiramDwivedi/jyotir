/**
 * R1a pre-release fixes (docs/handoff/R1a.md), from the final editorial review of the built
 * site: one block per item. Charts are the review charts (real ephemeris facts, snapshotted by
 * test/review/generate.review.ts), schematic position charts and a seeded sweep of random
 * position charts. Independent facts: the functional-nature spec (docs/spec/functional-nature.json),
 * the verse texts of the provenance records and BJ 20.11's grades as read in the GRETIL file.
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { GRAHAS, NORTH_INDIAN_V1, SIGNS } from '@jyotir/engine';
import type { Graha, IsoDate, SignIndex } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import { buildReport } from '../src/index.js';
import { snapshotAt } from '../src/facts/segments.js';
import { factsView } from '../src/facts/view.js';
import type { AssembledReport, ReportFacts, ReportOptions } from '../src/index.js';
import { TIMING_RULES, functionalClass, functionalRule } from '../src/timing/marriage.js';
import { lintProblems } from './lint.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';
import { REVIEW_CHARTS } from './review/charts.js';
import { reviewFacts, reviewOptions } from './review/facts.js';
import { repoFile } from './spec-text.js';

const OPTS: ReportOptions = { asOf: '2026-10-20' as IsoDate, gender: 'unspecified' };
function build(facts: ReportFacts, opts: ReportOptions = OPTS): AssembledReport {
  const r = buildReport(facts, NORTH_INDIAN_V1, 'en', opts);
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
const fromPositions = (spec: PositionSpec, opts: ReportOptions = OPTS) =>
  build(positionsChart(spec), opts);
const review = (id: string) => build(reviewFacts(id), reviewOptions(id));
const REVIEW = new Map(REVIEW_CHARTS.map((c) => [c.id, review(c.id)] as const));
const rev = (id: string): AssembledReport => {
  const r = REVIEW.get(id);
  if (!r) throw new Error(id);
  return r;
};

function rng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 2 ** 32;
  };
}
const pos = (r: () => number): string =>
  `${SIGNS[Math.floor(r() * 12)] ?? 'Aries'} ${(r() * 29.9).toFixed(2)}`;
function randomChart(r: () => number): PositionSpec {
  const planets = Object.fromEntries(
    GRAHAS.filter((g) => g !== 'Ketu').map((g) => [g, pos(r)]),
  ) as PositionSpec['planets'];
  const year = 1900 + Math.floor(r() * 120);
  return {
    ...(r() < 0.9 ? { lagna: pos(r) } : {}),
    planets,
    birth: `${String(year)}-0${String(1 + Math.floor(r() * 9))}-15T06:00:00Z`,
  };
}
const GENDERS = ['male', 'female', 'unspecified'] as const;
const SWEEP: readonly AssembledReport[] = (() => {
  const r = rng(20261021);
  return Array.from({ length: 200 }, (_, i) =>
    fromPositions(randomChart(r), {
      asOf: `${String(1930 + (i % 90))}-01-01` as IsoDate,
      gender: GENDERS[i % 3] ?? 'unspecified',
    }),
  );
})();
const ALL: readonly AssembledReport[] = [...REVIEW.values(), ...SWEEP];
const periodLines = (r: AssembledReport) => r.timing.flatMap((t) => t.lines);

// ------------------------------------------------------------ S1, S2, S6, N5: the periods

describe('S1: every period ruler’s strength is weighed, and both sides are named', () => {
  it('Tendulkar: the debilitated Mercury’s periods are not simply "more supported"', () => {
    const merc = periodLines(rev('tendulkar')).filter((l) => l.window.period.lord === 'Mercury');
    expect(merc.length).toBeGreaterThan(0);
    for (const l of merc) {
      expect(l.window.direction).toBe('mixed');
      expect(l.why.text).toMatch(/In its favour: .*a kendra\. Against it: its debilitation/);
    }
  });

  it('Delhi 1974-12-03 09:18: Saturn in the seventh counts against its periods', () => {
    const sat = periodLines(rev('synthetic-b')).filter((l) => l.window.period.lord === 'Saturn');
    expect(sat.length).toBeGreaterThan(0);
    for (const l of sat) {
      expect(l.window.direction).toBe('mixed');
      expect(l.why.text).toMatch(/In its favour: its place in your seventh house, a kendra\./);
      expect(l.why.text).toMatch(/Against it: a natural malefic in your seventh house/);
    }
  });

  it('over every chart: a weak ruler never reads "more supported", and each verdict gives its reasons', () => {
    let weak = 0;
    for (const r of ALL)
      for (const l of periodLines(r)) {
        const w = l.window;
        if (w.weak !== false) {
          weak++;
          expect(w.direction).not.toBe('supports');
          expect(l.why.text).toMatch(/its (debilitation|place in an enemy's sign|combustion)/);
        }
        if (w.direction === 'supports') expect(l.why.text).toMatch(/In the period's favour: \S/);
        if (w.direction === 'afflicts') expect(l.why.text).toMatch(/Against it: \S/);
        if (w.direction === 'mixed' && w.reasons.for.length > 0 && w.reasons.against.length > 0)
          expect(l.why.text).toMatch(/In its favour: \S.*\. Against it: \S/);
        expect(lintProblems(l.why.text)).toEqual([]);
      }
    expect(weak).toBeGreaterThan(10);
  });
});

const SPEC = JSON.parse(
  readFileSync(repoFile('docs/spec/functional-nature.json'), 'utf8'),
) as Record<string, { grahas: Record<string, { class: string; houses: number[] }> }>;
const SEVEN: readonly Graha[] = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

describe('S2: the period line states the actual houses and rule', () => {
  it('no stock "third, sixth or eleventh" or "whatever its nature" wording anywhere', () => {
    for (const r of ALL)
      for (const l of periodLines(r))
        expect(l.why.text).not.toMatch(/third, sixth or eleventh house|whatever its nature/);
  });

  it('Tendulkar: Jupiter is a natural benefic ruling angles; Mars rules the third and eighth', () => {
    const jup = periodLines(rev('tendulkar')).find((l) => l.window.period.lord === 'Jupiter');
    expect(jup?.why.text).toMatch(
      /a functional malefic: a natural benefic, it rules angles, your fourth and seventh houses, and Parashara says a benefic ruling an angle does not give good results/,
    );
    expect(jup?.why.text).toMatch(/the company of Mars, ruler of your third and eighth houses/);
  });

  it.each(SIGNS.map((s, i) => [s, i] as const))(
    '%s: the lagna lord is never a functional malefic, and the houses match the spec',
    (sign, i) => {
      const facts = positionsChart({
        lagna: `${sign} 10`,
        planets: {
          Sun: 'Aries 1',
          Moon: 'Aries 2',
          Mars: 'Aries 3',
          Mercury: 'Aries 4',
          Jupiter: 'Aries 5',
          Venus: 'Aries 6',
          Saturn: 'Aries 7',
          Rahu: 'Aries 8',
        },
      });
      const view = factsView(snapshotAt(facts, Date.parse(facts.resolved.utc)));
      expect(view.lagnaSign()).toBe(i as SignIndex);
      const spec = SPEC[sign];
      if (!spec) throw new Error(sign);
      for (const g of SEVEN) {
        const e = spec.grahas[g];
        if (!e) throw new Error(g);
        const isLord = e.houses.includes(1);
        const cls = functionalClass(view, g);
        if (isLord) {
          expect(cls).not.toBe('malefic');
          expect(['lagna', 'lagnamixed']).toContain(functionalRule(view, g));
        } else expect(cls).toBe(e.class);
        expect(view.functionalNature(g)?.houses).toEqual(e.houses);
      }
    },
  );

  it('Taurus: Venus, lagna and sixth lord, reads as mixed, never as a functional malefic', () => {
    const r = fromPositions(
      {
        lagna: 'Taurus 10',
        planets: {
          Sun: 'Leo 1',
          Moon: 'Leo 2',
          Mars: 'Leo 3',
          Mercury: 'Leo 4',
          Jupiter: 'Leo 5',
          Venus: 'Scorpio 6',
          Saturn: 'Leo 7',
          Rahu: 'Leo 8',
        },
        birth: '1990-01-15T06:00:00Z',
      },
      { asOf: '1990-01-16' as IsoDate },
    );
    const venus = periodLines(r).filter((l) => l.window.period.lord === 'Venus');
    expect(venus.length).toBeGreaterThan(0);
    for (const l of venus) expect(l.why.text).not.toMatch(/functional malefic/);
    expect(venus[0]?.why.text).toMatch(
      /mixed by rulership: it rules your lagna, which Parashara counts as especially good, but also your sixth house/,
    );
  });
});

describe('S6: a period line’s Why? opens the verse the line cites', () => {
  const RECORD_SOURCES = (key: string): string[] =>
    (
      JSON.parse(
        readFileSync(
          fileURLToPath(new URL(`../provenance-reader/${key}.json`, import.meta.url)),
          'utf8',
        ),
      ) as { sources: { text: string; locator: { chapter: number; verse: string } }[] }
    ).sources.map(
      (s) =>
        `${s.text === 'Brihat Jataka' ? 'BJ' : 'BPHS'} ${String(s.locator.chapter)}.${s.locator.verse}`,
    );

  it('combust Venus opens BPHS 60.1, not 32.34', () => {
    const venus = periodLines(rev('tendulkar')).filter((l) => l.window.period.lord === 'Venus');
    expect(venus.length).toBeGreaterThan(0);
    for (const l of venus) {
      expect(l.why.text).toMatch(/\(BPHS 60\.1\)/);
      expect(l.locator).toMatch(/^BPHS 60\.1 \(etext:/);
      expect(l.ruleKey).toBe('marriage.karaka.dasha-of-venus@1');
    }
  });

  it('over every chart: the locator is the first verse the line cites, and its record holds it', () => {
    for (const r of ALL)
      for (const l of periodLines(r)) {
        const m = /\((BPHS|Brihat Jataka) (\d+\.\d+)\)/.exec(`${l.text.text} ${l.why.text}`);
        const cite = m ? `${m[1] === 'BPHS' ? 'BPHS' : 'BJ'} ${m[2] ?? ''}` : undefined;
        const at = l.locator.replace(/ \(.*$/, '');
        if (cite) expect(at).toBe(cite);
        expect(RECORD_SOURCES(l.ruleKey).some((s) => s === at || s.startsWith(`${at}a`))).toBe(
          true,
        );
      }
  });

  it('each timing rule’s citable verses are among its record’s sources', () => {
    for (const t of TIMING_RULES) {
      const src = RECORD_SOURCES(t.key);
      for (const c of t.cites) expect(src, `${t.key} ${c}`).toContain(c);
    }
  });
});

describe('N5: period lines do not assume the reader is unmarried', () => {
  it('no "married life" or "your marriage" in the periods', () => {
    for (const r of ALL)
      for (const t of r.timing) {
        const text = [
          t.intro?.text,
          t.none?.text,
          ...t.lines.flatMap((l) => [l.text.text, l.why.text]),
        ].join(' ');
        expect(text).not.toMatch(
          /\bmarried life\b|\byour marriage\b|\bwhen you marry\b|\bNo marriage periods\b/,
        );
      }
  });
});
