/**
 * R2: the report reads impact-first (docs/handoff/R2.md). Each domain opens with a plain
 * headline, "What this means for you" (one paragraph from the deciding findings and the row), and for marriage "When" (the periods in plain words, merged where they read the same);
 * the technical text follows behind a chevron. Charts: the review charts and a seeded sweep of
 * random position charts. Independent checks: the jargon list (STYLE.md section 6) and the
 * report's own technical layer, which each plain sentence must trace back to.
 */
import { GRAHAS, NORTH_INDIAN_V1, SIGNS } from '@jyotir/engine';
import type { IsoDate } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import {
  CHEVRON,
  IMPACT_MAX_FINDINGS,
  WHEN_SHOWN,
  buildReport,
  catalog,
  domainImpact,
  easeSelect,
  familyLineOrder,
  lowerInitial,
  render,
  renderImpact,
  renderReportText,
  traceRenders,
  whenFolded,
  whenLines,
} from '../src/index.js';
import type {
  AssembledReport,
  FamilyReport,
  ReportFacts,
  ReportOptions,
  TimingLine,
} from '../src/index.js';
import {
  IMPACT_MAX_PARAGRAPH_WORDS,
  IMPACT_MIN_WORDS,
  JARGON,
  LONG_IMPACT_DOMAINS,
  LONG_PARAGRAPHS_TODO,
  impactProblems,
  nowProblems,
  PLAIN_DOMAINS,
  plainDomainProblems,
  plainProblems,
  plainTimingProblems,
  planetNameProblems,
  sentences,
  whenProblems,
  wordCount,
} from './lint.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';
import { REVIEW_CHARTS } from './review/charts.js';
import { reviewFacts, reviewOptions } from './review/facts.js';
import { fromYielding } from './yielding.js';

function build(facts: ReportFacts, opts: ReportOptions): AssembledReport {
  const r = buildReport(facts, NORTH_INDIAN_V1, 'en', opts);
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
const REVIEW = new Map(
  await fromYielding(REVIEW_CHARTS.length, (i) => {
    const id = REVIEW_CHARTS[i]?.id ?? '';
    return [id, build(reviewFacts(id), reviewOptions(id))] as const;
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
  const r = rng(20261022);
  return fromYielding(200, (i) =>
    build(positionsChart(randomChart(r)), {
      asOf: `${String(1930 + (i % 90))}-01-01` as IsoDate,
      gender: GENDERS[i % 3] ?? 'unspecified',
    }),
  );
})();
const ALL: readonly AssembledReport[] = [...REVIEW.values(), ...SWEEP];
const cat = catalog('en');
/** A When line said again short: the full sentence is given once per kind. */
const isShort = (x: { id: string }): boolean => x.id === 'timing.again';
/**
 * A When line's years and its direction head, without the planet and the longer wording. A
 * plain domain's line (PLAIN_DOMAINS) is "years: head. what helps."; the others name the period
 * first, then "A stretch ...: what helps".
 */
const gist = (s: string): string =>
  `${s.split(': ')[0] ?? ''}: ${/\. (A [^:.]+):/.exec(s)?.[1] ?? /^[^:]+: ([^.]+)\./.exec(s)?.[1] ?? ''}`;

describe('R2 headline: the state in plain words', () => {
  it('every domain has a plain headline of its own, one per state', () => {
    // Each topic words its headline for itself (the user, 2026-12-11: "Give each topic its own
    // heading ... Stop repeating one heading across topics"), still with no planet and no jargon.
    const byDomainState = new Map<string, string>();
    for (const r of ALL)
      for (const d of r.domains) {
        expect(impactProblems(d.headline.text), d.headline.text).toEqual([]);
        expect(planetNameProblems(d.headline.text), d.headline.text).toEqual([]);
        const key = `${d.domain}:${d.state}`;
        const prior = byDomainState.get(key);
        if (prior) expect(d.headline.text).toBe(prior);
        byDomainState.set(key, d.headline.text);
      }
    expect(byDomainState.get('marriage:mixed')).toBe('Married life has its good and hard times');
    // no two domains share a headline, and no two states of one domain do (the states that read
    // nothing, no indication and too little to judge, keep one wording everywhere)
    const read = [...byDomainState]
      .filter(([k]) => !/:(no-indication|insufficient)$/.test(k))
      .map(([, v]) => v);
    expect(new Set(read).size).toBe(read.length);
  });
});

describe('R2 "What this means for you"', () => {
  it('plain sentences per domain, at most IMPACT_MAX_FINDINGS findings, the row line last', () => {
    for (const r of ALL)
      for (const d of r.domains) {
        const text = d.impact.map((i) => i.text.text).join(' ');
        const n = sentences(text).length;
        expect(n, text).toBeGreaterThanOrEqual(2);
        const findings = d.impact.filter((i) => i.side !== 'overall');
        // one rule read for several planets takes one place
        const slots = new Set(findings.map((i) => i.from[0]));
        expect(slots.size, text).toBeLessThanOrEqual(IMPACT_MAX_FINDINGS);
        expect(impactProblems(text), text).toEqual([]);
        expect(d.impact[d.impact.length - 1]?.side).toBe('overall');
        expect(d.impact[d.impact.length - 1]?.from).toEqual([d.decisionRow]);
      }
  });

  // The user's length decision (2026-11, STYLE.md section 6): one real paragraph of about
  // 90-180 words. Checked on the review charts for the domains written at the new length.
  it('is one real paragraph on the review charts (LONG_IMPACT_DOMAINS)', () => {
    let checked = 0;
    const long: string[] = [];
    for (const [id, r] of REVIEW)
      for (const d of r.domains) {
        if (!LONG_IMPACT_DOMAINS.includes(d.domain)) continue;
        const text = d.impact.map((i) => i.text.text).join(' ');
        expect(wordCount(text), text).toBeGreaterThanOrEqual(IMPACT_MIN_WORDS);
        if (wordCount(text) > IMPACT_MAX_PARAGRAPH_WORDS) long.push(`${id}:${d.domain}`);
        checked++;
      }
    expect(checked).toBeGreaterThan(0);
    // known to be long until the next content leg (LONG_PARAGRAPHS_TODO), and only those
    expect(long).toEqual(LONG_PARAGRAPHS_TODO);
  });

  // The user's decision (2026-11-16, STYLE.md section 6): the paragraph names no planet, in
  // any domain. One test per domain, so a content leg can run its own (-t 'names no planet').
  it.each([...new Set(ALL.flatMap((r) => r.domains.map((d) => d.domain)))])(
    'names no planet in the %s paragraph',
    (domain) => {
      for (const r of ALL)
        for (const d of r.domains) {
          if (d.domain !== domain) continue;
          const text = d.impact.map((i) => i.text.text).join(' ');
          expect(planetNameProblems(text), text).toEqual([]);
        }
    },
  );

  // Plain language (owner's feedback, 2026-11-18; STYLE.md section 6): for the domains in
  // PLAIN_DOMAINS, what a reader sees on a card (the paragraph, the Now line and the shown When
  // lines) passes the plain lint, with no repeated openings and few "tends to".
  it.each([...PLAIN_DOMAINS])('reads plainly on the review charts: %s', (domain) => {
    let checked = 0;
    for (const [id, r] of REVIEW)
      for (const d of r.domains) {
        if (d.domain !== domain) continue;
        const paragraph = d.impact.map((i) => i.text.text).join(' ');
        const t = r.timing.find((x) => x.domain === domain);
        const lines = [
          ...(t?.now ? [t.now.text] : []),
          ...(t?.when.filter((w) => w.shown).map((w) => w.text) ?? []),
        ];
        for (const i of d.impact)
          expect(plainProblems(i.text.text), `${id}: ${i.text.text}`).toEqual([]);
        for (const l of lines)
          expect(plainTimingProblems(l.text, isShort(l)), `${id}: ${l.text}`).toEqual([]);
        // the quiet line is one fixed, muted sentence pair by design, so it is left out of the
        // repeated-opening count (it is still linted line by line above)
        const varied = [
          ...(t?.now ? [t.now.text.text] : []),
          ...(t?.when.filter((w) => w.shown && !w.quiet).map((w) => w.text.text) ?? []),
        ];
        expect(plainDomainProblems(paragraph, varied), `${id}: ${paragraph}`).toEqual([]);
        checked++;
      }
    expect(checked).toBeGreaterThan(0);
  });

  it('each sentence traces to a deciding finding on the same side, or to the row', () => {
    for (const r of ALL)
      for (const d of r.domains) {
        const deciding = d.families.flatMap((f) =>
          familyLineOrder(f).deciding.filter((l) => l.role === 'counted'),
        );
        for (const i of d.impact) {
          if (i.side === 'overall') continue;
          for (const k of i.from) {
            const l = deciding.find((x) => x.ruleKey === k && x.match.direction === i.side);
            expect(l, `${k} ${i.side} in ${d.domain}`).toBeDefined();
          }
          const entry = cat.entries.get(`rule.${i.from[0] ?? ''}`);
          expect(entry?.impact, i.from[0]).toBeTruthy();
        }
      }
  });

  it('what helps comes first, then what needs care; with findings on both sides both are said', () => {
    for (const r of ALL)
      for (const d of r.domains) {
        const sides = d.impact.map((i) => i.side);
        const firstA = sides.indexOf('afflicts');
        if (firstA >= 0) expect(sides.slice(firstA)).not.toContain('supports');
        const counted = d.families
          .flatMap((f) => familyLineOrder(f).deciding)
          .filter((l) => l.role === 'counted');
        const has = (dir: string) => counted.some((l) => l.match.direction === dir);
        if (has('supports')) expect(sides, d.domain).toContain('supports');
        if (has('afflicts')) expect(sides, d.domain).toContain('afflicts');
      }
  });

  it('a sentence is said once however many findings give it (Nehru: two seventh lords)', () => {
    const m = rev('nehru').domains.find((d) => d.domain === 'marriage');
    // No planet is named, so the second lord is kept only because the finer-chart frame gives a
    // distinct 'more' continuation; the rule's opening line is said once.
    const care = m?.impact.filter((i) => i.side === 'afflicts') ?? [];
    expect(care).toHaveLength(2);
    expect(care[0]?.text.text).toMatch(
      /^Married life may need more patience and give and take from both of you\. Kindness /,
    );
    expect(care[1]?.text.text).toMatch(/^This may show more as the years go on/);
    for (const c of care)
      expect(c.from).toEqual(['marriage.bhavesh.7th-lord-debilitated-or-enemy@1']);
    for (const r of ALL)
      for (const d of r.domains) {
        const texts = d.impact.map((i) => i.text.text);
        expect(new Set(texts).size).toBe(texts.length);
      }
  });

  it('a finding that depends on the birth time says so, once for the paragraph', () => {
    const LEAD =
      'Some of what follows depends on your exact birth time, so take it with some caution.';
    let leads = 0;
    for (const r of ALL)
      for (const d of r.domains) {
        const counted = d.families
          .flatMap((f) => familyLineOrder(f).deciding)
          .filter((l) => l.role === 'counted');
        // A rule read for several planets has one reading per planet, each with its own
        // certainty, so a reading is checked against the certainties its rules' lines have.
        const certainties = (i: (typeof d.impact)[number]) =>
          new Set(
            counted
              .filter((l) => i.from.includes(l.ruleKey) && l.match.direction === i.side)
              .map((l) => l.certainty),
          );
        const perPlanet = (i: (typeof d.impact)[number]) =>
          d.impact.filter((x) => x.from[0] === i.from[0]).length > 1;
        const unsure = (i: (typeof d.impact)[number]) =>
          i.side !== 'overall' &&
          (perPlanet(i)
            ? certainties(i).has('time-sensitive')
            : [...certainties(i)].every((c) => c === 'time-sensitive'));
        const findings = d.impact.filter((i) => i.side !== 'overall');
        const hasLead = d.impact[0]?.text.text === LEAD;
        if (hasLead) {
          leads++;
          expect(findings.some(unsure)).toBe(true);
        } else
          for (const i of findings) if (!perPlanet(i)) expect(unsure(i), i.text.text).toBe(false);
        // The novice review (2026-11-19): no reading opens on the birth-time qualifier.
        for (const i of findings)
          expect(i.text.text.startsWith('Depending on your exact birth time, '), i.text.text).toBe(
            false,
          );
      }
    // synthetic-a-window: every deciding finding of marriage holds over part of the window, so
    // one lead says it for all (the other domains' findings there need not, and the loop above
    // covers them).
    const win = (d: string) => rev('synthetic-a-window').domains.find((x) => x.domain === d);
    expect(win('marriage')?.impact[0]?.text.text).toBe(LEAD);
    // Personality: the supporting Hamsa yoga now takes the first place (Jupiter in its own sign
    // Sagittarius, a kendra from the Gemini lagna that holds 22:55 to 00:55 of the window). Bhadra
    // is out under the strong gate: Mercury is combust all window (Sun 78.5, Mercury 69.7 degrees,
    // 8.8 apart, inside Mercury's 14). The two places that follow go to the strain: a malefic in
    // the lagna and the combust lagna lord. None of the three depends on the birth time, so each
    // is said plainly (the lord in a malefic's company no longer fits the cap of three).
    const per = (win('personality')?.impact ?? []).filter((i) => i.side !== 'overall');
    expect(per.map((i) => i.from[0])).toEqual([
      'personality.yoga.hamsa@1',
      'personality.bhava.malefic-in-1st@1',
      'personality.bhavesh.lord-combust@1',
    ]);
    expect(per.map((i) => i.text.text.startsWith('Depending on your exact birth time, '))).toEqual([
      false,
      false,
      false,
    ]);
    expect(leads).toBeGreaterThan(0);
  });
});

describe('R2 review fixes: the findings cap and the bridge', () => {
  const line = (ruleKey: string, direction: 'supports' | 'afflicts') => ({
    ruleKey,
    role: 'counted',
    certainty: 'time-sensitive',
    match: { direction },
    text: { id: `rule.${ruleKey}`, text: '' },
  });
  it('findings on both sides, all time-sensitive: at most IMPACT_MAX_FINDINGS findings, both sides said', () => {
    // These lines carry no finding arguments, so the rules are ones whose text needs none
    // (the planet-naming marriage rules need `grahaKey` and `frame`).
    const fam = {
      lines: [
        line('marriage.karaka.vargottama@1', 'supports'),
        line('children.karaka.vargottama@1', 'supports'),
        line('marriage.karaka.venus-combust@1', 'afflicts'),
        line('marriage.yoga.moon-7th-lord-12th-weak-karaka@1', 'afflicts'),
        line('children.karaka.jupiter-combust@1', 'afflicts'),
      ],
    } as unknown as FamilyReport;
    const impact = domainImpact(cat, 'MAR-97', [fam], 'unspecified');
    const sides = impact.map((i) => i.side);
    expect(sides.filter((x) => x !== 'overall').length).toBeLessThanOrEqual(IMPACT_MAX_FINDINGS);
    expect(sides).toContain('supports');
    expect(sides).toContain('afflicts');
    expect(sides[sides.length - 1]).toBe('overall');
  });

  it('a line that says "it also counts in favour" has that favour in the plain layer', () => {
    let bridged = 0;
    for (const r of ALL)
      for (const d of r.domains) {
        const lines = d.families.flatMap((f) => f.lines);
        if (
          !lines.some(
            (l) => l.role !== 'alternative' && /it also counts in favour/.test(l.text.text),
          )
        )
          continue;
        bridged++;
        expect(
          d.impact.some((i) => i.side === 'supports'),
          `${d.domain}: ${d.impact.map((i) => i.text.text).join(' ')}`,
        ).toBe(true);
      }
    expect(bridged).toBeGreaterThan(0);
  });
});

describe('R2 long-form fixes: names, the same planet again, the Now line', () => {
  it('the birth-time prefix lowers the reading it opens (no reading opens on a name)', () => {
    expect(lowerInitial('Married life may ask for patience.')).toBe(
      'married life may ask for patience.',
    );
    expect(
      render(cat, 'label.dependsOnTime', { text: lowerInitial('Plans may move slowly.') }).text,
    ).toBe('Depending on your exact birth time, plans may move slowly.');
  });

  it('the same planet read again from the other side gets again=yes (Tendulkar, children)', () => {
    const seen: { grahaKey: unknown; again: unknown }[] = [];
    traceRenders((id, args) => {
      if (id.startsWith('rule.') && args.again !== undefined)
        seen.push({ grahaKey: args.grahaKey, again: args.again });
    });
    let impact: AssembledReport['domains'][number]['impact'] = [];
    try {
      impact =
        build(reviewFacts('tendulkar'), reviewOptions('tendulkar')).domains.find(
          (d) => d.domain === 'children',
        )?.impact ?? [];
    } finally {
      traceRenders(undefined);
    }
    expect(seen).toContainEqual({ grahaKey: 'Jupiter', again: 'yes' });
    // the first reading of Jupiter is not marked
    const first = seen.findIndex((s) => s.grahaKey === 'Jupiter');
    expect(seen[first]?.again).toBe('no');
    expect(impact.filter((i) => i.side === 'supports').length).toBeGreaterThan(0);
    expect(impact.filter((i) => i.side === 'afflicts').length).toBeGreaterThan(0);
  });

  it('a running period whose line reads like the Now line is not listed again', () => {
    let checked = 0;
    for (const r of ALL)
      for (const t of r.timing) {
        const n = t.now;
        if (!n || n.neutral) continue;
        for (const [level, p] of [
          ['MD', n.md],
          ['AD', n.ad],
        ] as const)
          for (const w of t.when)
            if (
              w.startUtc === p.startUtc &&
              w.endUtc === p.endUtc &&
              !w.past &&
              // the line reads this period itself (a merged line of two antardashas can span a
              // mahadasha that began before birth once both are clamped to birth)
              w.periods.some((i) => {
                const period = t.lines[i]?.window.period;
                return period?.level === level && period.lord === p.lord;
              })
            ) {
              checked++;
              expect(w.direction, `${t.domain}: ${w.text.text}`).not.toBe(n.direction);
            }
      }
    // synthetic-a wealth: the Now line reads the Jupiter mahadasha; its line goes, the lines
    // that read otherwise inside it still show.
    const t = rev('synthetic-a').timing.find((x) => x.domain === 'wealth');
    // a plain domain's Now line names no period, so the period it reads is checked by its index
    expect(t?.now?.text.text).toMatch(/^Right now, until 21 Aug 2034: /);
    expect(
      t?.now?.periods.map((i) => {
        const p = t.lines[i]?.window.period;
        return `${p?.level ?? ''} ${p?.lord ?? ''}`;
      }),
    ).toContain('MD Jupiter');
    expect(
      t?.when.some(
        (w) =>
          w.current &&
          w.periods.some((i) => {
            const p = t.lines[i]?.window.period;
            return p?.level === 'MD' && p.lord === 'Jupiter';
          }),
      ),
    ).toBe(false);
    expect(t?.when.some((w) => w.within && w.shown)).toBe(true);
    // Tendulkar wealth: the Moon antardasha is read; the Jupiter mahadasha around it reads the
    // same, so its line goes too.
    const tw = rev('tendulkar').timing.find((x) => x.domain === 'wealth');
    expect(tw?.when.some((w) => w.current)).toBe(false);
    expect(checked).toBeGreaterThanOrEqual(0);
  });

  it('health: the Now line keeps the "feels lighter from" of the stretch it folds in', () => {
    // no review chart has a strained running period followed by a supported one, so synthetic
    const period = (startUtc: string, endUtc: string, direction: string) =>
      ({
        window: {
          startUtc,
          endUtc,
          direction,
          approximate: false,
          period: { level: 'MD', lord: 'Saturn', parentLords: [] },
          roles: [],
          activates: ['karaka'],
        },
      }) as unknown as TimingLine;
    // a strained mahadasha 2020-2030, read by the Now line (asOf 2025), then a supported one
    const lines = [
      period('2020-01-01T00:00:00Z', '2030-06-01T00:00:00Z', 'afflicts'),
      period('2030-06-01T00:00:00Z', '2040-01-01T00:00:00Z', 'supports'),
    ];
    const asOf = Date.parse('2025-01-01T00:00:00Z');
    const r = whenFolded(cat, 'health', lines, asOf, undefined, 0);
    expect(r.folded.easeFrom).toBe('2030');
    expect(r.when.flatMap((w) => w.periods)).toEqual([1]);
    // unfolded, the When line ends in 2030 itself, so it says "after that" (owner's feedback,
    // 2026-11: the date is not said twice)
    const unfolded = whenLines(cat, 'health', lines, asOf)[0]?.text.text;
    expect(unfolded).toMatch(/^2020 to 2030 \(now\): .*Life often feels lighter after that\.$/);
    expect(unfolded).not.toContain('lighter from');
    const now = (ease: string) =>
      renderImpact(cat, 'timing.health.now', {
        Lord: 'Saturn',
        grahaKey: 'Saturn',
        role: 'karaka',
        roleHouse: 'none',
        karakaToo: 'no',
        md: 'Saturn',
        mdSince: '5 years',
        mdEnd: '2030',
        ad: 'Saturn',
        adSince: '1 year',
        adEnd: '2023',
        until: '2030',
        within: 'none',
        withinEnd: '',
        reading: 'MD',
        direction: 'afflicts',
        approx: 'no',
        ease,
        easeFrom: '2030',
      }).text;
    expect(now('yes')).toContain('Life often feels lighter from 2030');
    expect(now('same')).toMatch(/^Right now, until 2030: .*Life often feels lighter after that\.$/);
    expect(now('no')).not.toContain('feels lighter');
  });

  // Owner's feedback, 2026-11: when the easing date is the line's own last date, the line says
  // "after that" instead of repeating it; a different date is kept.
  describe('the easing date is not said twice', () => {
    it('easeSelect: the same date is "same", a different one "yes", none "no"', () => {
      expect(easeSelect('1907', '1907')).toBe('same');
      expect(easeSelect('20 Jan 1911', '20 Jan 1911')).toBe('same');
      expect(easeSelect('2034', '2030')).toBe('yes');
      expect(easeSelect('1911', '20 Jan 1911')).toBe('yes');
      expect(easeSelect(undefined, '2030')).toBe('no');
      expect(easeSelect('', '2030')).toBe('no');
    });

    it('a single-year short line says "after that"', () => {
      const t = renderImpact(cat, 'timing.again', {
        start: '1907',
        end: '1907',
        single: 'yes',
        current: 'no',
        within: 'no',
        kind: 'afflicts',
        domain: 'education',
        approx: 'no',
        ease: easeSelect('1907', '1907'),
        easeFrom: '1907',
      }).text;
      expect(t).toBe('1907: another harder time. Life often feels lighter after that.');
    });

    it('a day-dated Now line says "after that"; one inside a longer hard time keeps its date', () => {
      const now = (args: Record<string, string>) =>
        renderImpact(cat, 'timing.marriage.now', {
          Lord: 'Saturn',
          grahaKey: 'Saturn',
          role: 'karaka',
          roleHouse: 'none',
          karakaToo: 'no',
          md: 'Ketu',
          mdSince: '5 years',
          mdEnd: '1912',
          ad: 'Saturn',
          adSince: '1 month',
          adEnd: '20 Jan 1911',
          until: '20 Jan 1911',
          within: 'none',
          withinEnd: '',
          reading: 'AD',
          direction: 'afflicts',
          approx: 'no',
          easeFrom: '20 Jan 1911',
          ease: easeSelect('20 Jan 1911', '20 Jan 1911'),
          ...args,
        }).text;
      const same = now({});
      expect(same).toMatch(
        /^Right now, until 20 Jan 1911: .*Life often feels lighter after that\.$/,
      );
      expect(same.match(/20 Jan 1911/g)).toHaveLength(1);
      // a good time inside a longer hard one that lasts to 2034, easing from a day in 2034: the
      // line names the longer time's end as a year, so the day is a different date and is kept
      const kept = now({
        direction: 'supports',
        within: 'afflicts',
        withinEnd: '2034',
        easeFrom: '15 Mar 2034',
        ease: easeSelect('15 Mar 2034', '2034'),
      });
      expect(kept).toContain('It is part of a longer, harder time that lasts to 2034.');
      expect(kept).toContain('Life often feels lighter from 15 Mar 2034.');
    });
  });

  // Owner's feedback, 2026-11: every hard line says when it is likely to get lighter, only when
  // an easier time (good or ordinary) follows, once per hard run, and never past the horizon.
  describe('a hard line says when it gets lighter', () => {
    const at = (y: number) => `${String(y)}-06-01T00:00:00Z`;
    const period = (from: number, to: number, direction: string, level = 'MD') =>
      ({
        window: {
          startUtc: at(from),
          endUtc: at(to),
          direction,
          approximate: false,
          period: { level, lord: 'Saturn', parentLords: [] },
          roles: [],
          activates: ['karaka'],
        },
      }) as unknown as TimingLine;
    const asOf = Date.parse('2010-01-01T00:00:00Z');
    const texts = (domain: Parameters<typeof whenLines>[1], lines: TimingLine[]) =>
      whenLines(cat, domain, lines, asOf).map((w) => w.text.text);
    // the easing date is the line's own end in every case below, so it says "after that"
    const LIGHTER = /Life often feels lighter (?:from (\d{4})|after that)\./;
    const AFTER = 'Life often feels lighter after that.';

    it.each(['marriage', 'children', 'education', 'wealth', 'health', 'career'] as const)(
      '%s: after a hard line followed by a good one, or by an ordinary time',
      (domain) => {
        const good = texts(domain, [
          period(2020, 2030, 'afflicts'),
          period(2030, 2040, 'supports'),
        ]);
        expect(good[0]).toMatch(/^2020 to 2030/);
        expect(good[0]).toContain(AFTER);
        expect(good[1]).not.toMatch(LIGHTER);
        // nothing listed after it: an ordinary time follows
        const quiet = texts(domain, [
          period(2020, 2030, 'afflicts'),
          period(2035, 2040, 'supports'),
        ]);
        expect(quiet[0]).toContain(AFTER);
      },
    );

    it('not after a hard line followed by ups and downs', () => {
      const t = texts('marriage', [period(2020, 2030, 'afflicts'), period(2030, 2040, 'modifies')]);
      expect(t.join(' ')).not.toMatch(LIGHTER);
    });

    it('back to back hard lines say when the whole run ends, once, on its last line', () => {
      // a good time nested in the first keeps the two hard lines apart
      const t = texts('marriage', [
        period(2020, 2030, 'afflicts'),
        period(2024, 2026, 'supports', 'AD'),
        period(2030, 2036, 'afflicts'),
        period(2036, 2045, 'supports'),
      ]);
      expect(t).toHaveLength(4);
      expect(t[0]).not.toMatch(LIGHTER);
      expect(t[1]).not.toMatch(LIGHTER);
      expect(t[2]).toMatch(/^2030 to 2036/);
      expect(t[2]).toContain(AFTER);
      expect(t.join(' ').match(new RegExp(LIGHTER.source, 'g'))).toHaveLength(1);
    });

    it('a nested hard line inside a good time says when it ends', () => {
      const t = texts('wealth', [
        period(2020, 2040, 'supports'),
        period(2025, 2028, 'afflicts', 'AD'),
      ]);
      expect(t[1]).toContain('(part of the time above)');
      expect(t[1]).toMatch(/^2025 to 2028/);
      expect(t[1]).toContain(AFTER);
    });

    it('not when no end is known in the years shown', () => {
      // the hard time runs past the horizon (HORIZON_YEARS after asOf), where no line is listed
      const t = texts('health', [period(2020, 2060, 'afflicts')]);
      expect(t.join(' ')).not.toMatch(LIGHTER);
    });

    it('the short form keeps it, for every domain', () => {
      for (const domain of ['marriage', 'wealth', 'health', 'career'])
        expect(
          renderImpact(cat, 'timing.again', {
            start: '2041',
            end: '2044',
            single: 'no',
            current: 'no',
            within: 'no',
            kind: 'afflicts',
            domain,
            approx: 'no',
            ease: 'yes',
            easeFrom: '2044',
          }).text,
        ).toMatch(/: another .*\. Life often feels lighter from 2044\.$/);
    });
  });
});

describe('R2 "When": the periods in plain words', () => {
  it('every period is in exactly one plain line, and a merged line reads one way', () => {
    for (const r of ALL)
      for (const t of r.timing) {
        const idx = [...t.when.flatMap((w) => w.periods), ...(t.now?.periods ?? [])].sort(
          (a, b) => a - b,
        );
        expect(idx).toEqual(t.lines.map((_, i) => i));
        for (const w of t.when) {
          if (w.quiet) {
            expect(w.periods).toEqual([]);
            expect(nowProblems(w.text.text), w.text.text).toEqual([]);
            continue;
          }
          for (const i of w.periods) {
            const l = t.lines[i];
            expect(l?.window.direction).toBe(w.direction);
            expect(Date.parse(l?.window.startUtc ?? '')).toBeGreaterThanOrEqual(
              Date.parse(w.startUtc),
            );
            expect(Date.parse(l?.window.endUtc ?? '')).toBeLessThanOrEqual(Date.parse(w.endUtc));
          }
          // a plain domain's When line has its own, shorter shape (plainTimingProblems)
          if (!PLAIN_DOMAINS.includes(t.domain))
            expect(whenProblems(w.text.text), w.text.text).toEqual([]);
          else expect(plainTimingProblems(w.text.text, isShort(w.text)), w.text.text).toEqual([]);
        }
      }
  });

  it('the current lines and the next ones show, at most three; nothing earlier than shown hides', () => {
    for (const r of ALL)
      for (const t of r.timing) {
        // quiet lines show between the shown period lines but never count toward the three
        const periodLines = t.when.filter((w) => !w.quiet);
        const shown = periodLines.filter((w) => w.shown);
        const current = periodLines.filter((w) => w.current);
        for (const c of t.when.filter((w) => w.current)) expect(c.shown).toBe(true);
        expect(shown.length).toBeLessThanOrEqual(Math.max(WHEN_SHOWN, current.length));
        // the current line may be folded into the Now line, leaving only earlier ones
        if (periodLines.some((w) => !w.past)) expect(shown.length).toBeGreaterThan(0);
        if (periodLines.filter((w) => !w.past).length >= WHEN_SHOWN)
          expect(shown.length).toBeGreaterThanOrEqual(WHEN_SHOWN);
        const lastShown = Math.max(...shown.map((w) => Date.parse(w.startUtc)));
        for (const w of t.when.filter((x) => !x.shown && !x.past))
          expect(Date.parse(w.startUtc)).toBeGreaterThan(lastShown);
      }
  });

  it('periods over by asOf are listed first, from birth, never current or shown', () => {
    let past = 0;
    for (const r of ALL)
      for (const t of r.timing) {
        const asOf = Date.parse(r.asOf);
        const firstLater = t.when.findIndex((w) => !w.past);
        t.when.forEach((w, i) => {
          expect(w.past).toBe(Date.parse(w.endUtc) <= asOf);
          if (firstLater >= 0) expect(w.past).toBe(i < firstLater);
          if (!w.past) return;
          past++;
          expect(w.current).toBe(false);
          expect(w.shown).toBe(false);
          expect(w.text.text).not.toMatch(/current/);
          for (const p of w.periods) expect(t.lines[p]?.past).toBe(true);
        });
        // a past period nested in a later line that reads the same is part of it
        for (const w of t.when.filter((x) => !x.past))
          for (const p of w.periods.filter((i) => t.lines[i]?.past))
            expect(t.lines[p]?.window.direction).toBe(w.direction);
        for (const l of t.lines) expect(l.past).toBe(Date.parse(l.window.endUtc) <= asOf);
      }
    expect(past).toBeGreaterThan(0);
  });

  it('a period that ended before asOf is a past line, apart from the lines from asOf on', () => {
    const period = (startUtc: string, endUtc: string, direction: string) =>
      ({
        window: {
          startUtc,
          endUtc,
          direction,
          approximate: false,
          period: { level: 'MD', lord: 'Venus', parentLords: [] },
          roles: [],
          activates: ['karaka'],
        },
      }) as unknown as TimingLine;
    // a supported mahadasha 1990-2000 that ended before asOf (2000-06), then a supported
    // mahadasha 2000-2010 starting the year it ends: without asOf they would be one line
    const w = whenLines(
      cat,
      'marriage',
      [
        period('1990-01-01T00:00:00Z', '2000-03-01T00:00:00Z', 'supports'),
        period('2000-03-01T00:00:00Z', '2010-01-01T00:00:00Z', 'supports'),
      ],
      Date.parse('2000-06-01T00:00:00Z'),
    );
    expect(w.map((x) => [gist(x.text.text), x.past, x.current, x.shown, x.periods])).toEqual([
      ['1990 to 2000: a good time for married life', true, false, false, [0]],
      ['2000 to 2010 (now): a good time for married life', false, true, true, [1]],
    ]);
    // the whole line: the dates, what the time is like, what helps; no period or planet name
    expect(w[0]?.text.text).toBe(
      '1990 to 2000: a good time for married life. Affection and agreement come more easily, and plans you make together are more likely to hold.',
    );
  });

  it('two lines in a row read the same only when a year or more lies between them', () => {
    const y = (iso: string) => new Date(iso).getUTCFullYear();
    let merged = 0;
    for (const r of ALL)
      for (const t of r.timing)
        t.when.forEach((w, i) => {
          if (w.periods.length > 1) merged++;
          const prev = t.when[i - 1];
          if (!prev || w.within || prev.within || prev.past !== w.past) return;
          // the line of a running period said in the 'now' line instead still parts the two
          const between = (t.now?.periods ?? []).some((p) => {
            const s = Date.parse(t.lines[p]?.window.startUtc ?? '');
            return Date.parse(prev.startUtc) <= s && s < Date.parse(w.startUtc);
          });
          if (prev.direction === w.direction && !between)
            expect(
              y(w.startUtc),
              `${t.domain}: ${prev.text.text} | ${w.text.text}`,
            ).toBeGreaterThan(y(prev.endUtc));
        });
    expect(merged).toBeGreaterThan(0);
  });

  it('synthetic-b: the Mercury and Venus antardashas of the Sun, 2041 to 2043, are one line', () => {
    const t = rev('synthetic-b').timing.find((t) => t.domain === 'marriage');
    const w = t?.when.find((x) => x.text.text.startsWith('2041 to 2043'));
    expect(w?.text.text).toBe(
      // the 'now' line says a slower, harder time in full first, so this line says it short
      '2041 to 2043: another slower, harder time. Life often feels lighter after that.',
    );
    expect(w?.periods.map((i) => t?.lines[i]?.window.period.lord)).toEqual(['Mercury', 'Venus']);
  });

  it('Nehru: the Venus antardasha of 1912 is part of the Venus mahadasha line', () => {
    const t = rev('nehru').timing.find((t) => t.domain === 'marriage');
    // the running Saturn antardasha, 11 Dec 1909 to 20 Jan 1911, is said in the 'now' line
    expect(t?.now?.text.text).toMatch(
      /^Right now, until 20 Jan 1911: a slower, harder time for married life\. [^.]+\. Life often feels lighter after that\.$/,
    );
    expect(t?.now?.periods.map((i) => t.lines[i]?.window.period.lord)).toEqual(['Saturn']);
    expect(t?.when.filter((w) => w.shown && !w.quiet).map((w) => gist(w.text.text))).toEqual([
      '1912 to 1932: a time of ups and downs for married life',
      // the 'now' line says a slower, harder time in full first: these say it short
      '1924 to 1928 (part of the time above): another slower, harder time',
      '1934 to 1935: another slower, harder time',
    ]);
    // the years between the Now line and the Venus line, and between 1932 and 1934, are
    // listed as quiet so the list leaves no gap
    expect(t?.when.filter((w) => w.shown && w.quiet).map((w) => w.text.text)).toEqual([
      '20 Jan 1911 to 17 Jan 1912: an ordinary time for married life. Nothing about this time pushes it one way or the other.',
      '1932 to 1934: an ordinary time.',
    ]);
    const venus = t?.when.find((w) => w.text.text.startsWith('1912 to 1932'));
    expect(venus?.periods.map((i) => t?.lines[i]?.window.period.level)).toEqual(['MD', 'AD']);
  });

  it('a line inside another is not stretched past the stretch it sits in', () => {
    const period = (startUtc: string, endUtc: string, direction: string) =>
      ({
        window: {
          startUtc,
          endUtc,
          direction,
          approximate: false,
          period: { level: 'MD', lord: 'Venus', parentLords: [] },
          roles: [],
          activates: ['karaka'],
        },
      }) as unknown as TimingLine;
    // a mixed mahadasha 2000-2010; inside it a strained antardasha 2008-2010; then a strained
    // mahadasha 2010-2020 that starts the year the antardasha ends
    const w = whenLines(
      cat,
      'marriage',
      [
        period('2000-01-01T00:00:00Z', '2010-06-01T00:00:00Z', 'mixed'),
        period('2008-01-01T00:00:00Z', '2010-06-01T00:00:00Z', 'afflicts'),
        period('2010-06-01T00:00:00Z', '2020-01-01T00:00:00Z', 'afflicts'),
      ],
      Date.parse('1990-01-01T00:00:00Z'),
    );
    expect(w.map((x) => [gist(x.text.text), x.periods])).toEqual([
      ['2000 to 2010: a time of ups and downs for married life', [0]],
      ['2008 to 2010 (part of the time above): a slower, harder time for married life', [1]],
      ['2010 to 2020: a slower, harder time for married life', [2]],
    ]);
    for (const x of w.filter((y) => y.within))
      expect(w.some((o) => !o.within && o.startUtc <= x.startUtc && x.endUtc <= o.endUtc)).toBe(
        true,
      );
  });

  it('no birth time: one plain line says the times need it', () => {
    const none = ALL.flatMap((r) => r.timing).filter((t) => t.none);
    expect(none.length).toBeGreaterThan(0);
    for (const t of none) {
      expect(t.whenNone, t.none?.id).toBeDefined();
      expect(impactProblems(t.whenNone?.text ?? ''), t.whenNone?.text).toEqual([]);
    }
  });
});

describe('R2 "When": the running periods come first', () => {
  it('every domain with a birth time has a "Now:" line naming the running periods', () => {
    for (const r of REVIEW.values())
      for (const t of r.timing)
        if (t.none?.id.endsWith('.none') !== true) expect(t.now).toBeDefined();
    for (const r of ALL)
      for (const t of r.timing) {
        const n = t.now;
        if (!n) continue;
        // a plain domain's Now line names no period: the dates and what the time is like
        if (PLAIN_DOMAINS.includes(t.domain))
          expect(n.text.text).toMatch(/^Right now, until [^:]+: /);
        else
          expect(n.text.text).toMatch(
            new RegExp(
              `^Now: the mahadasha of (the )?${n.md.lord}, which began .+ Within it, the antardasha of (the )?${n.ad.lord} began `,
            ),
          );
        expect(nowProblems(n.text.text), n.text.text).toEqual([]);
        expect(n.neutral).toBe(n.reason !== undefined);
        // its periods are said nowhere else
        for (const w of t.when) for (const p of n.periods) expect(w.periods).not.toContain(p);
      }
  });

  it('synthetic-a health: a running period that does not bear on the domain says so, neutrally', () => {
    const t = rev('synthetic-a').timing.find((x) => x.domain === 'health');
    expect(t?.now?.neutral).toBe(true);
    // a plain domain (PLAIN_DOMAINS): the end date and an ordinary time, no period named
    expect(t?.now?.text.text).toMatch(
      /^Right now, until \d+ \w{3} \d{4}: an ordinary time for your health\. Nothing about this time pushes it one way or the other\.$/,
    );
    // the technical reason cites the domain's verse, for the chevron
    expect(t?.now?.reason?.text).toMatch(
      /^Antardasha of Venus within the mahadasha of Jupiter, .*: neither Venus nor Jupiter owns or occupies your lagna or is the Sun, .*\(BPHS 48\.2\)\.$/,
    );
    expect(t?.now?.periods).toEqual([]);
  });

  it('synthetic-a marriage: a running period that bears on it is read in the "Now:" line', () => {
    const t = rev('synthetic-a').timing.find((x) => x.domain === 'marriage');
    expect(t?.now?.neutral).toBe(false);
    expect(t?.now?.reason).toBeUndefined();
    expect(t?.now?.direction).toBe('afflicts');
    expect(t?.now?.text.text).toMatch(
      /^Right now, until [^:]+: a slower, harder time for married life\. [^.]+\.$/,
    );
    // its own line is folded in, not repeated below; so is the longer mahadasha line around it,
    // which reads otherwise and is said in the same line (one current line per domain)
    expect(t?.now?.text.text).toMatch(
      / It is part of a longer time of ups and downs that lasts to \d{4}\.$/,
    );
    expect(t?.now?.periods.length).toBeGreaterThan(0);
    for (const p of t?.now?.periods ?? [])
      expect([t?.now?.ad.lord, t?.now?.md.lord]).toContain(t?.lines[p]?.window.period.lord);
    expect(t?.when.some((w) => w.current && !w.within)).toBe(false);
  });

  it('counts back from asOf, saying "ago" only when asOf is today', () => {
    // Every domain's plain Now line now leaves out when the running periods began, so this reads
    // the 'since' arguments the 'now' entries are rendered with (the technical layer).
    const domain = rev('synthetic-a').timing.find((x) => x.now)?.domain;
    expect(domain).toBeDefined();
    const since = (asOfIsToday: boolean): string => {
      const seen: string[] = [];
      traceRenders((id, args) => {
        if (id === `timing.${String(domain)}.now`)
          seen.push(`${String(args.mdSince)} | ${String(args.adSince)}`);
      });
      try {
        build(reviewFacts('synthetic-a'), { ...reviewOptions('synthetic-a'), asOfIsToday });
      } finally {
        traceRenders(undefined);
      }
      return seen.join('\n');
    };
    const before = since(false);
    const today = since(true);
    expect(before).toMatch(/before 20 Oct 2026/);
    expect(today).not.toMatch(/before 20 Oct 2026/);
    expect(today).toMatch(/^8 years ago \| 4 months ago$/m);
  });
});

describe('R2 popular block: a plain sentence first', () => {
  it('says the classical result and the popular one, without jargon', () => {
    for (const r of ALL) {
      const p = r.popularBlock;
      expect(impactProblems(p.impact.text), p.impact.text).toEqual([]);
      expect(p.impact.text).toMatch(/mangal dosha/);
      if (p.mangal.present) expect(p.impact.text).toMatch(/popular method/);
    }
    expect(rev('nehru').popularBlock.impact.text).toBe(
      'By the classical rule you do not have mangal dosha, a point many families check when matching for marriage. A popular method finds it, as it does for most people, so it is set aside here and is no cause for worry.',
    );
  });
});

describe('R2 renderReportText: impact first, technical text after the chevron', () => {
  const beforeChevrons = (text: string): string[] =>
    text
      .split(/\n(?=## )/)
      .filter((s) => s.startsWith('## '))
      .map((s) => s.split('\n▸ ')[0] ?? '');

  it('each section before its first chevron has no jargon and no citation', () => {
    for (const r of ALL) {
      // "Your placements" names each placement (group D): its labels say "house" and "ruler"
      // on purpose, beside readings that keep to the plain layer.
      const p = r.placements;
      const labels = [
        ...p.groups.flatMap((g) => [g.title.text, ...g.readings.map((x) => x.placement.text)]),
        ...(p.timeNeeded ? [p.timeNeeded.text] : []),
      ];
      // the "Now:" line and the When lines are the plain lines that name the mahadasha and
      // antardasha (the user's length decision, 2026-11)
      const now = r.timing.flatMap((t) => [
        ...(t.now ? [`- ${t.now.text.text}`] : []),
        ...t.when.map((w) => w.text.text),
      ]);
      for (const n of now) expect(nowProblems(n), n).toEqual([]);
      // "In your chart" and "Period now" name the placements, yogas and periods on purpose,
      // with their verses (grounds.ts); the rest of the plain layer stays free of them.
      const grounds = r.domains.flatMap((d) => [
        ...(d.grounds ? [d.grounds.text] : []),
        ...(d.driver ? [d.driver.text] : []),
      ]);
      for (const part of beforeChevrons(renderReportText(r))) {
        const body = [...labels, ...now, ...grounds].reduce(
          (s, l) => s.split(l).join(''),
          part.split('\n').slice(1).join('\n'),
        );
        expect(JARGON.exec(body)?.[0], body).toBeUndefined();
        expect(body).not.toMatch(/BPHS|Brihat Jataka|\d+\.\d+/);
      }
    }
  });

  it('the technical text is all still there, behind the chevrons', () => {
    for (const r of ALL) {
      const text = renderReportText(r);
      for (const d of r.domains) {
        expect(text).toContain(d.summary.text);
        for (const f of d.families) {
          for (const l of f.lines) expect(text).toContain(l.text.text);
          if (f.stateNote && (f.lines.length > 0 || f.notes.length > 0))
            expect(text).toContain(f.stateNote.text);
        }
      }
      for (const t of r.timing) {
        for (const l of t.lines) expect(text).toContain(l.why.text);
        if (t.none && t.whenNone) {
          // the plain line under "When", then the technical reason behind the chevron
          const plain = text.indexOf(t.whenNone.text);
          const tech = text.indexOf(t.none.text, plain);
          expect(plain).toBeGreaterThan(-1);
          expect(tech, t.none.text).toBeGreaterThan(text.indexOf(`▸ ${CHEVRON.why}`, plain));
        }
      }
      expect(text).toContain(r.popularBlock.text.text);
      expect(text.indexOf(r.popularBlock.impact.text)).toBeLessThan(
        text.indexOf(r.popularBlock.text.text),
      );
    }
  });
});

describe('"When" starts at birth and leaves no gap (user feedback, 2026-11)', () => {
  // Independent facts: the published birth data of the review charts (test/review/charts.ts).
  const BIRTHS = [
    // Tendulkar 1973-04-24 16:20 IST = 10:50 UTC
    { id: 'tendulkar', birthUtc: '1973-04-24T10:50:00Z', asOfYear: 2026 },
    // Nehru 1889-11-14 23:30 LMT at 81.85E (UTC+5:27:24) = 18:02:36 UTC
    { id: 'nehru', birthUtc: '1889-11-14T18:02:36Z', asOfYear: 1910 },
  ] as const;
  const years = (text: string): number[] =>
    [...text.matchAll(/\b(1[89]\d\d|20\d\d)\b/g)].map((m) => Number(m[1]));

  for (const { id, birthUtc } of BIRTHS)
    it(`${id}: no When line, period line or Now period starts before birth`, () => {
      const birth = Date.parse(birthUtc);
      const birthYear = new Date(birth).getUTCFullYear();
      // a minute of slack for the rounding of a birth time given to the minute
      const atBirth = (iso: string) => Date.parse(iso) >= birth - 60_000;
      for (const t of rev(id).timing) {
        for (const w of t.when) {
          expect(atBirth(w.startUtc), `${t.domain}: ${w.text.text}`).toBe(true);
          for (const y of years(w.text.text))
            expect(y, w.text.text).toBeGreaterThanOrEqual(birthYear);
        }
        for (const l of t.lines) {
          expect(atBirth(l.window.startUtc), `${t.domain}: ${l.window.startUtc}`).toBe(true);
          expect(Date.parse(l.window.endUtc)).toBeGreaterThan(birth);
        }
        if (t.now) {
          expect(atBirth(t.now.md.startUtc)).toBe(true);
          expect(atBirth(t.now.ad.startUtc)).toBe(true);
          for (const y of years(t.now.text.text))
            expect(y, t.now.text.text).toBeGreaterThanOrEqual(birthYear);
        }
      }
    });

  for (const { id, birthUtc, asOfYear } of BIRTHS)
    it(`${id}: every year from birth to the horizon is in some When line or the Now line`, () => {
      const birthYear = new Date(Date.parse(birthUtc)).getUTCFullYear();
      // HORIZON_YEARS = 30 after asOf; the last year may hold only part of a period
      const lastYear = asOfYear + 29;
      for (const t of rev(id).timing) {
        if (t.when.length === 0 && !t.now) continue;
        const spans: (readonly [string, string])[] = t.when.map((w) => [w.startUtc, w.endUtc]);
        if (t.now) {
          spans.push([t.now.md.startUtc, t.now.md.endUtc], [t.now.ad.startUtc, t.now.ad.endUtc]);
          for (const i of t.now.periods) {
            const l = t.lines[i];
            if (l) spans.push([l.window.startUtc, l.window.endUtc]);
          }
        }
        const yearSpans = spans.map(([s, e]) => [
          new Date(Date.parse(s)).getUTCFullYear(),
          new Date(Date.parse(e)).getUTCFullYear(),
        ]);
        // a domain with no line after asOf says so in one sentence instead; check up to its
        // last line then
        const last = t.when.some((w) => !w.past)
          ? lastYear
          : Math.max(asOfYear, ...yearSpans.map(([, e]) => e ?? 0));
        for (let y = birthYear; y <= last; y++)
          expect(
            yearSpans.some(([s, e]) => (s ?? 0) <= y && y <= (e ?? 0)),
            `${id} ${t.domain}: ${String(y)} is in no line`,
          ).toBe(true);
      }
    });

  it('the lines that are not inside another are in order and do not overlap', () => {
    for (const r of ALL)
      for (const t of r.timing) {
        // with an uncertain birth time a window runs from its earliest start to its latest
        // end, so neighbours overlap by the uncertainty: check only the order then
        const exact = t.lines.every((l) => !l.window.approximate);
        for (const group of [t.when.filter((w) => w.past), t.when.filter((w) => !w.past)]) {
          const top = group.filter((w) => !w.within);
          for (let i = 1; i < top.length; i++) {
            const a = top[i - 1];
            const b = top[i];
            if (!a || !b) continue;
            const msg = `${t.domain}: ${a.text.text} / ${b.text.text}`;
            expect(Date.parse(b.startUtc), msg).toBeGreaterThan(Date.parse(a.startUtc));
            if (exact)
              expect(Date.parse(b.startUtc), msg).toBeGreaterThanOrEqual(
                Date.parse(a.endUtc) - 1000,
              );
          }
        }
      }
  });

  it('a quiet line names no period, reads plainly and is not counted among the three shown', () => {
    let quiet = 0;
    for (const r of [...REVIEW.values()])
      for (const t of r.timing)
        for (const w of t.when)
          if (w.quiet) {
            quiet++;
            expect(w.periods).toEqual([]);
            expect(w.direction).toBe('none');
            expect(w.within).toBe(false);
            expect(nowProblems(w.text.text), w.text.text).toEqual([]);
            if (PLAIN_DOMAINS.includes(t.domain))
              expect(plainTimingProblems(w.text.text, isShort(w.text)), w.text.text).toEqual([]);
          }
    expect(quiet).toBeGreaterThan(0);
  });
});

describe('"When": one line per kind of time (user feedback, 2026-11)', () => {
  const plain = (t: { domain: string }): boolean => PLAIN_DOMAINS.includes(t.domain);
  const kind = (w: { quiet?: boolean; direction: string }): string =>
    w.quiet ? 'none' : w.direction;

  it('a plain domain has one current line: the Now line takes over the running lines', () => {
    let within = 0;
    for (const r of ALL)
      for (const t of r.timing.filter(plain)) {
        if (!t.now) continue;
        const current = t.when.filter((w) => w.current && !w.within);
        expect(
          current.map((w) => w.text.text),
          t.now.text.text,
        ).toEqual([]);
        if (/ It is part of a longer\b/.test(t.now.text.text)) within++;
      }
    // a short period that reads otherwise than the long one around it says both in one line
    expect(within).toBeGreaterThan(0);
  });

  it('nehru health: the ordinary time around the running periods is said once, in the Now line', () => {
    const t = rev('nehru').timing.find((x) => x.domain === 'health');
    expect(t?.now?.text.text).toMatch(/^Right now, until \d+ \w{3} 1912: an ordinary time/);
    expect(t?.when.filter((w) => w.current)).toEqual([]);
  });

  it('a range inside another shown range is always marked', () => {
    // synthetic-b wealth: 2030 to 2033 sits inside the time the Now line runs to (2037)
    const t = rev('synthetic-b').timing.find((x) => x.domain === 'wealth');
    expect(t?.when.find((w) => w.text.text.startsWith('2030 to 2033'))?.text.text).toMatch(
      /^2030 to 2033 \(part of the time above\): /,
    );
    for (const r of ALL)
      for (const t of r.timing.filter(plain))
        for (const w of t.when)
          expect(/\((now, )?part of the time above\)/.test(w.text.text), w.text.text).toBe(
            w.within,
          );
  });

  it('the full sentence is given once per kind, later lines of that kind say it short', () => {
    let short = 0;
    for (const r of ALL)
      for (const t of r.timing.filter(plain)) {
        const order = [
          ...t.when.filter((w) => w.shown),
          ...t.when.filter((w) => w.past),
          ...t.when.filter((w) => !w.shown && !w.past),
        ];
        const said = new Set<string>();
        const now = t.now;
        if (now && !/ It is part of a longer\b/.test(now.text.text))
          said.add(now.neutral ? 'none' : (now.direction ?? 'none'));
        for (const w of order) {
          const k = kind(w);
          expect(isShort(w.text), `${t.domain}: ${w.text.text}`).toBe(said.has(k));
          if (isShort(w.text)) short++;
          said.add(k);
        }
      }
    expect(short).toBeGreaterThan(0);
  });

  it('"When:" is printed once per domain, and only with lines under it', () => {
    for (const r of REVIEW.values()) {
      const text = renderReportText(r);
      for (const section of text.split(/^## /m)) {
        const lines = section.split('\n');
        const at = lines.flatMap((l, i) => (l === 'When:' ? [i] : []));
        expect(at.length, section.slice(0, 60)).toBeLessThanOrEqual(1);
        for (const i of at) expect(lines[i + 1] ?? '', section.slice(0, 60)).not.toBe('');
      }
      // the period reasons after the plain lists have a label of their own
      if (text.includes(`▸ ${CHEVRON.periods}`)) expect(text).toContain(`${CHEVRON.reasons}:`);
    }
  });
});
