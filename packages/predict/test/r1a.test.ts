/**
 * R1a pre-release fixes (docs/handoff/R1a.md), from the final editorial review of the built
 * site: one block per item. Charts are the review charts (real ephemeris facts, snapshotted by
 * test/review/generate.review.ts), schematic position charts and a seeded sweep of random
 * position charts. Independent facts: the functional-nature spec (docs/spec/functional-nature.json),
 * the verse texts of the provenance records and BJ 20.11's grades as read in the GRETIL file.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { TYPE, parse } from '@formatjs/icu-messageformat-parser';
import type { MessageFormatElement } from '@formatjs/icu-messageformat-parser';
import { fileURLToPath } from 'node:url';
import { versesSource } from './verses-source';
import { GRAHAS, NORTH_INDIAN_V1, SIGNS } from '@jyotir/engine';
import type {
  Graha,
  IsoDate,
  IsoUtc,
  PlanetFact,
  Segmented,
  SignIndex,
  TimeSegment,
} from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import { buildReport, catalog, glossary, renderReportText } from '../src/index.js';
import { snapshotAt } from '../src/facts/segments.js';
import { factsView } from '../src/facts/view.js';
import type { AssembledReport, ReportFacts, ReportOptions } from '../src/index.js';
import { DOMAIN_TIMING_RULES } from '../src/domain/registry.js';
import { functionalClass, functionalRule } from '../src/timing/period-lines.js';
import { lintProblems } from './lint.js';
import { positionsChart } from './positions.js';
import type { PositionFacts, PositionSpec } from './positions.js';
import { REVIEW_CHARTS } from './review/charts.js';
import { reviewFacts, reviewOptions } from './review/facts.js';
import { fromYielding } from './yielding.js';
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
const REVIEW = new Map(
  await fromYielding(REVIEW_CHARTS.length, (i) => {
    const id = REVIEW_CHARTS[i]?.id ?? '';
    return [id, review(id)] as const;
  }),
);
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
// built with top-level await, yielding to the worker (see yielding.ts)
const SWEEP: readonly AssembledReport[] = await (() => {
  const r = rng(20261021);
  return fromYielding(200, (i) =>
    fromPositions(randomChart(r), {
      asOf: `${String(1930 + (i % 90))}-01-01` as IsoDate,
      gender: GENDERS[i % 3] ?? 'unspecified',
    }),
  );
})();
const ALL: readonly AssembledReport[] = [...REVIEW.values(), ...SWEEP];
const periodLines = (r: AssembledReport) => r.timing.flatMap((t) => t.lines);
/** One domain's period lines: the 7th-house leans and Venus's verse are marriage's own. */
const marriageLines = (r: AssembledReport) =>
  r.timing.filter((t) => t.domain === 'marriage').flatMap((t) => t.lines);

// ------------------------------------------------------------ S1, S2, S6, N5: the periods

describe('S1: every period ruler’s strength is weighed, and both sides are named', () => {
  // M5: "lacking strength" is Shadbala below its minimum (ADR 0013), no longer the dignity
  // proxy, so debilitation alone does not mark a period ruler weak.
  it('Tendulkar: the debilitated Mercury is weak in its periods exactly when its Shadbala falls short', () => {
    const facts = reviewFacts('tendulkar');
    const view = factsView(snapshotAt(facts, Date.parse(facts.resolved.utc)));
    expect(view.dignityIn('lagna', 'Mercury')).toBe('debilitated');
    const sb = view.shadbala('Mercury');
    expect(sb).toBeDefined();
    const merc = periodLines(rev('tendulkar')).filter((l) => l.window.period.lord === 'Mercury');
    expect(merc.length).toBeGreaterThan(0);
    for (const l of merc) {
      expect(l.window.weak).toBe(sb?.meetsMinimum === false ? 'shadbala' : false);
      expect(l.why.text).not.toMatch(/its debilitation/);
    }
  });

  it('Delhi 1974-12-03 09:18: Saturn in the seventh counts against its periods', () => {
    const sat = marriageLines(rev('synthetic-b')).filter((l) => l.window.period.lord === 'Saturn');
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
          expect(l.why.text).toMatch(/its overall strength, below the minimum/);
        }
        if (w.direction === 'supports') expect(l.why.text).toMatch(/In the period's favour: \S/);
        if (w.direction === 'afflicts') expect(l.why.text).toMatch(/Against it: \S/);
        if (w.direction === 'mixed' && w.reasons.for.length > 0 && w.reasons.against.length > 0)
          expect(l.why.text).toMatch(/In its favour: \S.*\. Against it: \S/);
        expect(lintProblems(l.why.text)).toEqual([]);
      }
    expect(weak).toBeGreaterThan(0);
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
    const venus = marriageLines(r).filter((l) => l.window.period.lord === 'Venus');
    expect(venus.length).toBeGreaterThan(0);
    for (const l of venus) expect(l.why.text).not.toMatch(/functional malefic/);
    expect(venus[0]?.why.text).toMatch(
      /mixed by rulership: it rules your lagna, which Parashara counts as especially good, but also your sixth house/,
    );
  });
});

describe('S6: a period line’s Why? opens the verse the line cites', () => {
  const sourcesRead = new Map<string, string[]>();
  const RECORD_SOURCES = (key: string): string[] => {
    const known = sourcesRead.get(key);
    if (known) return known;
    const read = readSources(key);
    sourcesRead.set(key, read);
    return read;
  };
  const readSources = (key: string): string[] =>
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
    const venus = marriageLines(rev('tendulkar')).filter((l) => l.window.period.lord === 'Venus');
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
    for (const t of DOMAIN_TIMING_RULES) {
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

// ------------------------------------------------------------ S3: summaries from what is shown

const dom = (r: AssembledReport, d: string) => {
  const x = r.domains.find((y) => y.domain === d);
  if (!x) throw new Error(d);
  return x;
};
type Fam = AssembledReport['domains'][number]['families'][number];
/** The directions of a summary part's shown deciding lines. */
function partDirs(r: AssembledReport, d: string, phrase: string): Set<string> {
  const fams = dom(r, d).families;
  const pick = (f: Fam): boolean => {
    const d1 = f.frame === 'lagna' || f.frame === 'moon';
    if (phrase === 'your navamsa') return f.frame === 'D9';
    if (phrase === 'your seventh house' || phrase === 'your lagna')
      return d1 && f.family === 'bhava';
    if (phrase === 'the lord of your seventh house' || phrase === 'your lagna lord')
      return d1 && f.family === 'bhavesh';
    return d1 && f.family === 'karaka';
  };
  const graha = /^the (Sun|Moon) \(/.exec(phrase)?.[1];
  const dirs = new Set<string>();
  for (const f of fams.filter(pick))
    for (const l of f.lines)
      // a `modifies` line (a neecha bhanga) is on neither side: it never decides (section 2 step 2)
      if (
        l.role === 'counted' &&
        l.match.direction !== 'modifies' &&
        (!graha || l.match.baseFacts[0].graha === graha)
      )
        dirs.add(l.match.direction);
  return dirs;
}
const PARTS =
  /your seventh house|the lord of your seventh house|Venus|your navamsa|your lagna lord|your lagna|the two karakas \(the Sun and the Moon\)|the Sun \(karaka of the self\)|the Moon \(karaka of the mind\)/g;

describe('S3: summaries are built from the findings shown', () => {
  it('Tendulkar: only the Sun is named as speaking well, not both karakas', () => {
    const s = dom(rev('tendulkar'), 'personality').summary.text;
    expect(s).not.toMatch(/the two karakas/);
    expect(s).toMatch(/The Sun \(karaka of the self\) is good for your constitution/);
  });

  it('over every chart: each part is on the side its shown findings are', () => {
    let n = 0;
    for (const r of ALL)
      for (const d of r.domains) {
        const m = /\. (.*)\. The findings below/.exec(d.summary.text);
        if (!m || !/(is|are) good for|(is|are) weak\b|pulls? both ways/.test(m[1] ?? '')) continue;
        for (const clause of (m[1] ?? '').split('; ')) {
          const side = /(is|are) good for/.test(clause)
            ? 'good'
            : /(is|are) weak\b/.test(clause)
              ? 'strain'
              : 'mixed';
          // a part may itself be the subject of a capitalised clause start
          const parts = (clause.charAt(0).toLowerCase() + clause.slice(1)).match(PARTS) ?? [];
          for (const p of parts.filter(
            (x, i, a) => !(x === 'your lagna' && a[i + 1] === 'your lagna lord'),
          )) {
            const dirs = partDirs(r, d.domain, p === 'your lagna lord' ? p : p);
            n++;
            const want =
              side === 'good'
                ? ['supports']
                : side === 'strain'
                  ? ['afflicts']
                  : ['afflicts', 'supports'];
            expect([...dirs].sort(), `${d.domain}: ${clause} / ${p}`).toEqual(want);
          }
        }
      }
    expect(n).toBeGreaterThan(50);
  });
});

// ------------------------------------------------------------ S4: one bridging clause

describe('S4: a planet malefic for a reason of the chart, and also in favour, says so in the line', () => {
  it('Synthetic B: Mercury beside the Sun is a malefic by company and, exalted, also in favour', () => {
    // The Sun, Mercury, Mars and Rahu in Virgo: Mars and Rahu make Mercury a malefic beside the
    // Sun (BPHS 3.11; the Sun, the planet Mercury is beside, is not named as the reason), and
    // Mercury, a karaka of work exalted, counts in favour.
    const lines = dom(rev('synthetic-b'), 'career').families.flatMap((f) => f.lines);
    expect(lines.map((l) => l.text.text).join('\n')).toMatch(
      /The Sun, a karaka \(significator\) of work, shares a sign with Mercury; Mercury, in the company of Mars and Rahu, takes on its nature and counts as a malefic here \(BPHS 3\.11\), though, as a karaka of work exalted, it also counts in favour\./,
    );
  });

  it("Mahatma Gandhi: Mercury, karaka of work, beside Mars names Mars, not Mercury's own nature", () => {
    // Libra lagna, Mercury, Mars and Venus in Libra: the karaka line names the malefic beside
    // Mercury, so Mercury's own BPHS 3.11 nature, and a clause about it, does not belong there.
    const lines = dom(rev('m-gandhi'), 'career').families.flatMap((f) => f.lines);
    const merc = lines.filter(
      (l) =>
        l.ruleKey === 'career.karaka.with-malefic@1' && l.match.baseFacts[0].graha === 'Mercury',
    );
    expect(merc.length).toBeGreaterThan(0);
    for (const l of merc)
      expect(l.text.text).toMatch(
        /^Mercury, a karaka \(significator\) of work, shares a sign with Mars, a malefic\. /,
      );
  });

  it('Mahatma Gandhi: the waning Moon, lord of the tenth, is the lord, not the malefic beside it', () => {
    // Moon in Cancer, the 10th from Libra: the 3.11 clause explains the companion, never the lord.
    const lines = dom(rev('m-gandhi'), 'career').families.flatMap((f) => f.lines);
    const moon = lines.find((l) => l.ruleKey === 'career.bhavesh.10th-lord-with-malefic@1');
    expect(moon?.text.text).toMatch(
      /^The Moon, lord of the tenth house from your lagna, shares a sign with Rahu, a malefic\. /,
    );
  });

  it('Nehru: the waning Moon in the lagna is the lagna lord, so it is counted once, under the lord', () => {
    // Cancer lagna with the Moon in it: the Moon owns Cancer, so its malefic-in-1st match has
    // the lagna lord's subject and is counted under its bhavesh match (section 2.2 item 5, the
    // bhavesh input ranks above the bhava input); the S4 clause belongs to a counted line only.
    const lines = dom(rev('nehru'), 'personality').families.flatMap((f) => f.lines);
    const moon = lines.find((l) => l.ruleKey === 'personality.bhava.malefic-in-1st@1');
    expect(moon?.role).toBe('counted-under');
    expect(moon?.text.text).toBe(
      'The Moon also rules your lagna, so it is read under "Lagna lord, in the birth chart" and not counted again here.',
    );
  });

  it('a planet counted under a house it only aspects says so, and names that heading', () => {
    // Libra lagna: the 7th is Aries, ruled by Mars. Jupiter in Leo aspects Aries by its ninth
    // aspect and stands in the 7th from Venus in Aquarius. Jupiter is neither the 7th lord nor the
    // karaka, so its karaka match is counted under the house (section 2.2), which it aspects.
    const r = fromPositions({
      lagna: 'Libra 10',
      planets: {
        Sun: 'Aquarius 20',
        Moon: 'Taurus 10',
        Mars: 'Capricorn 10',
        Mercury: 'Capricorn 20',
        Jupiter: 'Leo 10',
        Venus: 'Aquarius 10',
        Saturn: 'Gemini 10',
        Rahu: 'Cancer 10',
      },
    });
    const moved = dom(r, 'marriage')
      .families.filter((f) => f.family === 'karaka')
      .flatMap((f) => f.lines)
      .filter((l) => l.role === 'counted-under')
      .map((l) => l.text.text);
    expect(moved).toContain(
      'Jupiter also aspects the seventh house, so it is read under "Seventh house, from the lagna" and not counted again here.',
    );
  });

  it('over every chart: such a line always carries the clause', () => {
    for (const r of ALL)
      for (const d of r.domains) {
        const lines = d.families.flatMap((f) => f.lines);
        for (const l of lines) {
          if (l.role === 'alternative') continue;
          // The planet the BPHS 3.11 clause explains: the subject, or the companion of a text
          // that names it.
          const m = /; (the Moon, waning|Mercury, in the company)/.exec(l.text.text);
          if (!m) continue;
          const g = m[1]?.startsWith('the Moon') ? 'Moon' : 'Mercury';
          const favour = lines.some(
            (x) =>
              x !== l &&
              (x.role === 'counted' || x.role === 'lower-rung') &&
              x.match.direction === 'supports' &&
              /lord-own|lord-in-kendra|lord-in-or-aspecting|with-benefic|dignified|vargottama|yoga\.(?!(ruchaka|bhadra|hamsa|malavya|shasha|durudhara|kemadruma|pravrajya|dhana-yoga|raja-exalted|daridra))/.test(
                x.ruleKey,
              ) &&
              (x.match.facts.find((f) => f.path.endsWith('.lord'))?.value ??
                x.match.baseFacts[0].graha) === g,
          );
          if (favour)
            expect(l.text.text, l.text.text).toMatch(/, though, as .*, it also counts in favour/);
        }
      }
  });

  it('a combust Venus that sets the classical mangal dosha aside says so', () => {
    expect(rev('synthetic-b').popularBlock.text.text).toMatch(
      /Venus beside it sets it aside \(BPHS 80\.47\)\. The rule asks only for a benefic's company or aspect, so this holds though Venus is combust\./,
    );
  });

  it('the BPHS 12.5 line does not call a Mercury in malefic company "a natural benefic"', () => {
    for (const r of ALL)
      for (const l of dom(r, 'personality').families.flatMap((f) => f.lines))
        if (
          l.ruleKey.startsWith('personality.yoga.') &&
          /Mercury, in the company/.test(JSON.stringify(r))
        )
          expect(l.text.text).not.toMatch(/^Mercury, a natural benefic/);
  });
});

// ------------------------------------------------------------ S5: dignity wording

const GRADED =
  /^(marriage\.karaka\.venus-dignified|personality\.bhavesh\.lord-own-or-exalted|personality\.karaka\.sun-or-moon-dignified)@1$/;
describe('S5: dignity wording follows BJ 20.11, once per placement', () => {
  it('BJ 20.11 grades, as read in the GRETIL file: full, three-quarters, half', () => {
    const verses = versesSource();
    expect(verses).toContain('BJ_20.11b/.śubhaṃ.sampūrṇa.pāda.ūna.dala.pāda.alpa.niṣphalam//');
    for (const r of ALL)
      for (const d of r.domains)
        for (const l of d.families.flatMap((f) => f.lines))
          if (GRADED.test(l.ruleKey) && l.role !== 'outweighed' && l.role !== 'counted-under') {
            const dig = String(
              l.match.facts.find(
                (f) => f.path.startsWith('dignity.') || f.path.endsWith('.dignity'),
              )?.value,
            );
            const varga = l.match.frame === 'D9';
            const want =
              dig === 'exalted'
                ? /its full good/
                : dig === 'moolatrikona' && !varga
                  ? /three-quarters of its good/
                  : /half of its good/;
            if (!l.collapsed) expect(l.text.text, `${dig} ${l.text.text}`).toMatch(want);
            expect(l.text.text).not.toMatch(/much of its good/);
          }
  });

  it('no "moolatrikona" in the navamsa: Indira Gandhi’s Venus is in its own sign there', () => {
    const k = dom(rev('indira-gandhi'), 'marriage').families.find(
      (f) => f.family === 'karaka' && f.frame === 'D9',
    );
    expect(k?.lines[0]?.text.text).toMatch(
      /is in its own sign in your navamsa\..*half of its good/,
    );
    for (const r of ALL)
      for (const d of r.domains)
        for (const f of d.families.filter((x) => x.frame === 'D9'))
          for (const l of f.lines) expect(l.text.text).not.toMatch(/moolatrikona/);
  });

  it('M. Gandhi: Venus in the navamsa’s seventh is counted once there, as its lord, not again as an occupant', () => {
    const b = dom(rev('m-gandhi'), 'marriage').families.find(
      (f) => f.family === 'bhava' && f.frame === 'D9',
    );
    const venus = b?.lines.filter((l) => /^Venus/.test(l.text.text)) ?? [];
    expect(venus.map((l) => l.ruleKey)).toEqual(['marriage.bhava.lord-in-or-aspecting-7th@1']);
    for (const r of ALL)
      for (const d of r.domains)
        for (const f of d.families) {
          const lordIn = f.lines.filter(
            (l) =>
              l.ruleKey === 'marriage.bhava.lord-in-or-aspecting-7th@1' &&
              /occupies its own house/.test(l.text.text),
          );
          for (const l of lordIn) {
            const g = l.match.facts.find((x) => x.path.endsWith('.lord'))?.value;
            expect(
              f.lines.some(
                (x) =>
                  x.ruleKey === 'marriage.bhava.benefic-in-7th@1' &&
                  x.role === l.role &&
                  x.match.baseFacts[0].graha === g,
              ),
            ).toBe(false);
          }
        }
  });
});

// ------------------------------------------------------------ S10, S11: labels and boilerplate

describe('S10: labels', () => {
  it('a lower-rung line reads "Already outweighed by the finding above."', () => {
    let n = 0;
    for (const r of ALL)
      for (const d of r.domains)
        for (const l of d.families.flatMap((f) => f.lines))
          if (l.role === 'lower-rung') {
            n++;
            expect(l.roleLabel?.text).toBe('Already outweighed by the finding above.');
          }
    expect(n).toBeGreaterThan(0);
  });

  it('a state that depends on the birth time says so, with the alternatives below it', () => {
    const fams = dom(rev('synthetic-a-window'), 'marriage').families;
    const alt = fams.filter((f) => f.stateNote);
    expect(alt.length).toBeGreaterThan(0);
    for (const f of alt) {
      expect(f.stateLabel.text).toBe('Depends on your exact birth time');
      expect(f.stateNote?.text).toMatch(
        /^At the time you gave: [a-z ]+\. At another time within your birth-time range: [a-z ]+\.$/,
      );
    }
    for (const r of ALL)
      for (const d of r.domains)
        for (const f of d.families)
          expect(f.stateLabel.text).not.toMatch(/, depending on your exact birth time/);
  });
});

describe('S11: no stock sentences', () => {
  it('no summary carries the stock advice; the -99 citation stays in the technical text', () => {
    let cited = 0;
    for (const r of ALL)
      for (const d of r.domains) {
        expect(d.summary.text).not.toMatch(/expect (support|ease) where/);
        const cites = /Parashara weighs each factor on its own \(BPHS (11\.14|12\.1)\)/.test(
          d.summary.text,
        );
        expect(cites, d.summary.text).toBe(d.decisionRow.endsWith('-99'));
        if (cites) cited++;
        for (const i of d.impact) expect(i.text.text).not.toMatch(/weighs each factor/);
      }
    expect(cited).toBeGreaterThan(0);
  });

  it('Varahamihira’s grading is said in full at most once per report', () => {
    for (const r of ALL) {
      const t = r.domains
        .flatMap((d) => d.families.flatMap((f) => f.lines.map((l) => l.text.text)))
        .join('\n');
      expect(t.match(/Varahamihira grades a planet/g)?.length ?? 0).toBeLessThanOrEqual(1);
    }
  });

  it('findings at another birth time that differ only in the planet are said once', () => {
    const b = dom(rev('synthetic-a-window'), 'marriage').families.find(
      (f) => f.family === 'bhava' && f.frame === 'D9',
    );
    const alts =
      b?.lines.filter(
        (l) => l.role === 'alternative' && l.ruleKey === 'marriage.bhava.malefic-in-7th@1',
      ) ?? [];
    expect(alts.map((l) => l.text.text)).toEqual(
      expect.arrayContaining([
        expect.stringMatching(
          /^At another time within your birth-time range, the Sun, Rahu, Mars, Saturn or Ketu occupies the seventh house of your navamsa\./,
        ),
      ]),
    );
    for (const r of ALL)
      for (const d of r.domains)
        for (const f of d.families) {
          const plain = f.lines.filter(
            (l) =>
              l.role === 'alternative' &&
              !l.alternatives &&
              !/; (the Moon, waning|Mercury, in the company)/.test(l.text.text),
          );
          const seen = new Set<string>();
          for (const l of plain) {
            const k = `${l.ruleKey}|${l.text.text.replace(/^At another time within your birth-time range, [^ ]+( [A-Z][a-z]+)?/, '')}`;
            if (/grahaKey/.test(l.ruleKey)) continue;
            expect(seen.has(k), l.text.text).toBe(false);
            seen.add(k);
          }
        }
  });
});

/**
 * A birth-time window over position charts: each spec holds for an equal share of an hour from
 * 06:00 UTC, the first at the time given. The dasha is the first chart's.
 */
function windowChart(specs: readonly Omit<PositionSpec, 'birth'>[]): ReportFacts {
  const start = Date.parse('2000-01-01T06:00:00Z');
  const step = 3_600_000 / specs.length;
  const t = (i: number) => new Date(start + i * step).toISOString().replace('.000Z', 'Z') as IsoUtc;
  const charts = specs.map((s, i) => positionsChart({ ...s, birth: t(i) }));
  const base = charts[0];
  if (!base) throw new Error('no chart');
  const spliced = <T>(pick: (c: PositionFacts) => Segmented<T> | undefined): Segmented<T> => {
    const segs = charts.map((c, i): TimeSegment<T> => {
      const v = pick(c)?.[0]?.value;
      if (v === undefined) throw new Error('missing series');
      return { fromUtc: t(i), toUtc: t(i + 1), value: v };
    });
    const [first, ...rest] = segs;
    if (!first) throw new Error('no segment');
    return [first, ...rest];
  };
  return {
    ...base,
    resolved: { ...base.resolved, window: [t(0), t(specs.length)] },
    lagnaFrame: spliced((c) => c.lagnaFrame),
    planets: Object.fromEntries(GRAHAS.map((g) => [g, spliced((c) => c.planets[g])])) as Record<
      Graha,
      Segmented<PlanetFact>
    >,
    vargas: {
      D7: spliced((c) => c.vargas.D7),
      D9: spliced((c) => c.vargas.D9),
      D10: spliced((c) => c.vargas.D10),
    },
    aspects: spliced((c) => c.aspects),
    conjunctions: spliced((c) => c.conjunctions),
    paksha: spliced((c) => c.paksha),
  };
}

describe('R1a S11: an alternative names one varying planet', () => {
  // Venus with Saturn in Capricorn, Mars with Rahu in Leo, all fixed; only the lagna moves. At
  // the time given (Pisces lagna) the 7th lord is Mercury, with the Sun. Later in the window: Aries
  // lagna, 7th lord Venus joined by Saturn; Taurus lagna, 7th lord Mars joined by Rahu. Both
  // the lord and the companion differ, so the two are said apart, never as "Saturn or Rahu
  // shares a sign with Venus".
  const planets = {
    Sun: 'Sagittarius 5',
    Moon: 'Gemini 10',
    Mars: 'Leo 10',
    Mercury: 'Sagittarius 20',
    Jupiter: 'Pisces 10',
    Venus: 'Capricorn 10',
    Saturn: 'Capricorn 20',
    Rahu: 'Leo 20',
  } as const;
  const r = build(
    windowChart([
      { lagna: 'Pisces 25', planets },
      { lagna: 'Aries 15', planets },
      { lagna: 'Taurus 5', planets },
    ]),
  );
  const lines = dom(r, 'marriage')
    .families.filter((f) => f.family === 'bhavesh' && f.frame === 'lagna')
    .flatMap((f) => f.lines)
    .filter((l) => l.ruleKey === 'marriage.bhavesh.7th-lord-with-malefic@2');
  it('says each lord with its own companion', () => {
    const texts = lines.map((l) => l.text.text);
    expect(texts).toEqual(
      expect.arrayContaining([
        expect.stringMatching(
          /^At another time within your birth-time range, Saturn shares a sign with Venus, lord of the seventh house from your lagna/,
        ),
        expect.stringMatching(
          /^At another time within your birth-time range, Rahu shares a sign with Mars, lord of the seventh house from your lagna/,
        ),
      ]),
    );
    for (const x of texts) expect(x).not.toMatch(/ or /);
  });
  it('names every lord, and the one companion once, when only the lord varies', () => {
    // Venus, Jupiter and Rahu in Capricorn: Aries lagna, 7th lord Venus; Virgo lagna, 7th lord
    // Jupiter; Rahu joins both.
    const p = {
      ...planets,
      Jupiter: 'Capricorn 5',
      Saturn: 'Libra 10',
      Rahu: 'Capricorn 20',
    } as const;
    const w = build(
      windowChart([
        { lagna: 'Pisces 25', planets: p },
        { lagna: 'Aries 15', planets: p },
        { lagna: 'Virgo 5', planets: p },
      ]),
    );
    const texts = dom(w, 'marriage')
      .families.filter((f) => f.family === 'bhavesh' && f.frame === 'lagna')
      .flatMap((f) => f.lines)
      .filter((l) => l.ruleKey === 'marriage.bhavesh.7th-lord-with-malefic@2')
      .map((l) => l.text.text);
    expect(texts).toEqual(
      expect.arrayContaining([
        expect.stringMatching(
          /^At another time within your birth-time range, Rahu shares a sign with Venus or Jupiter, lord of the seventh house from your lagna/,
        ),
      ]),
    );
  });
});

// ------------------------------------------------------------ S8: gendered words

const GENDERED = /\b(wife|wife's|wives|husband|husband's|husbands)\b/i;
/** The literal text of an ICU message reachable when `gender` is `g` (other selects: every branch). */
function textFor(els: readonly MessageFormatElement[], g: string): string {
  return els
    .map((el) => {
      if (el.type === TYPE.literal) return el.value;
      if (el.type === TYPE.select) {
        if (el.value === 'gender')
          return textFor((el.options[g] ?? el.options.other)?.value ?? [], g);
        return Object.values(el.options)
          .map((o) => textFor(o.value, g))
          .join(' ');
      }
      if (el.type === TYPE.plural)
        return Object.values(el.options)
          .map((o) => textFor(o.value, g))
          .join(' ');
      return '';
    })
    .join('');
}

describe('S8: "wife" or "husband" only when the reader’s gender is known and matches', () => {
  const cat = catalog('en');
  const gendered = [...cat.entries.values()].filter((e) => GENDERED.test(e.text));

  it('the catalogue has gendered entries, all behind the gender select', () => {
    expect(gendered.length).toBeGreaterThan(3);
  });

  it.each(gendered.map((e) => [e.id, e.text] as const))('%s, in all three genders', (_id, text) => {
    const ast = parse(text);
    expect(textFor(ast, 'other')).not.toMatch(GENDERED);
    expect(textFor(ast, 'male')).not.toMatch(/\bhusbands?('s)?\b/i);
    expect(textFor(ast, 'female')).not.toMatch(/\b(wife('s)?|wives)\b/i);
  });

  it('the glossary and every reader note say "spouse"', () => {
    for (const g of glossary('en')) expect(`${g.term} ${g.text}`).not.toMatch(GENDERED);
    for (const f of readdirSync(fileURLToPath(new URL('../provenance-reader/', import.meta.url))))
      expect(
        (
          JSON.parse(
            readFileSync(
              fileURLToPath(new URL(`../provenance-reader/${f}`, import.meta.url)),
              'utf8',
            ),
          ) as { noteEn: string }
        ).noteEn,
        f,
      ).not.toMatch(GENDERED);
  });

  it('every rendered report: no wife or husband for an unspecified reader, the matching word otherwise', () => {
    for (const [i, r] of SWEEP.entries()) {
      const t = renderReportText(r);
      const g = GENDERS[i % 3];
      if (g === 'unspecified') expect(t).not.toMatch(GENDERED);
      if (g === 'male') expect(t).not.toMatch(/\bhusbands?\b/i);
      if (g === 'female') expect(t).not.toMatch(/\b(wife|wives)\b/i);
    }
  });
});

// ------------------------------------------------------------ S14: glossary

describe('S14: the glossary', () => {
  const g = glossary('en');
  const byId = new Map(g.map((x) => [x.id, x]));

  it('has the terms the review asked for', () => {
    for (const id of [
      'mangal-dosha',
      'combust',
      'moolatrikona',
      'rahu-ketu',
      'nakshatra',
      'retrograde',
      'dignity',
      'paksha',
    ])
      expect(byId.has(`glossary.${id}`), id).toBe(true);
    expect(byId.get('glossary.combust')?.sanskrit).toMatch(/asta/);
    expect(byId.get('glossary.retrograde')?.sanskrit).toMatch(/vakri/);
    expect(byId.get('glossary.paksha')?.sanskrit).toMatch(/shukla paksha.*krishna paksha/);
  });

  it('the Sanskrit/Hindi field holds Sanskrit or Hindi terms only', () => {
    const ENGLISH =
      /\b(the|of|by|a|an|its|it|rules?|planet|role|houses?|sign|good|bad|which|planets?)\b/i;
    for (const x of g) {
      expect(x.sanskrit, x.id).not.toMatch(ENGLISH);
      expect(x.sanskrit, x.id).toMatch(/[ऀ-ॿ]/);
    }
    expect(byId.get('glossary.functional')?.sanskrit).toMatch(/kendradhipati dosha.*yogakaraka/);
  });

  it('a numbered house is glossed with what that house governs', () => {
    const ORD = [
      'first',
      'second',
      'third',
      'fourth',
      'fifth',
      'sixth',
      'seventh',
      'eighth',
      'ninth',
      'tenth',
      'eleventh',
      'twelfth',
    ];
    ORD.forEach((o, i) => {
      const e = byId.get(`glossary.house-${String(i + 1)}`);
      expect(e?.term).toBe(`${o.charAt(0).toUpperCase()}${o.slice(1)} house`);
      expect(e?.text).toMatch(new RegExp(`^The ${o} house (governs|is)`));
      expect(e?.match.some((m) => new RegExp(m, 'i').test(`your ${o} house`))).toBe(true);
      expect(lintProblems(e?.text ?? '')).toEqual([]);
    });
    expect(byId.get('glossary.house-7')?.text).toMatch(/is about marriage and partnership/);
    expect(byId.get('glossary.house-8')?.text).not.toMatch(/longevity|life|death/i);
    const r = rev('tendulkar');
    expect(r.glossary).toContain('glossary.house-7');
    const md = dom(r, 'marriage');
    const terms = [md.summary, ...md.families.flatMap((f) => f.lines.map((l) => l.text))].flatMap(
      (t) => t.terms ?? [],
    );
    expect(terms.some((t) => t.id === 'glossary.house-7')).toBe(true);
    expect(terms.some((t) => t.id === 'glossary.house')).toBe(false);
  });
});
