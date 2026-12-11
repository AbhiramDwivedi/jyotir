/**
 * M3c editorial review fixes (docs/handoff/M3c.md): one block per finding,
 * M1..M10 and S1..S8, plus the voice and glossary checks. Charts are the review
 * charts (real ephemeris facts, snapshotted by test/review/generate.review.ts),
 * schematic position charts, and a seeded sweep of random position charts.
 */
import { versesSource } from './verses-source';
import { TYPE, parse } from '@formatjs/icu-messageformat-parser';
import type { MessageFormatElement } from '@formatjs/icu-messageformat-parser';
import { GRAHAS, NORTH_INDIAN_V1, SIGNS } from '@jyotir/engine';
import type { DignityState, FamilyState, IsoDate, RuleMatch } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import {
  DOMAIN_SPECS,
  allContexts,
  buildReport,
  catalog,
  companionOf,
  decide,
  glossary,
  houseKind,
  matchArgs,
  render,
  renderReportText,
  summaryClauses,
  reachableStates,
  traceRenders,
} from '../src/index.js';
import type {
  Args,
  AssembledReport,
  GlossaryEntry,
  ReportFacts,
  ReportOptions,
  Text,
} from '../src/index.js';
import { familyLineOrder } from '../src/report/order.js';
import { doubledWord, lintProblems } from './lint.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';
import { REVIEW_CHARTS } from './review/charts.js';
import { reviewFacts, reviewOptions } from './review/facts.js';
import { eachYielding, fromYielding } from './yielding.js';
import { SAMPLE_A, SAMPLE_B, SAMPLE_C } from './samples.js';

const cat = catalog('en');
const entries = [...cat.entries.values()];
const OPTS: ReportOptions = { asOf: '2026-10-20' as IsoDate, gender: 'unspecified' };

function build(facts: ReportFacts, opts: ReportOptions = OPTS): AssembledReport {
  const r = buildReport(facts, NORTH_INDIAN_V1, 'en', opts);
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
const fromPositions = (spec: PositionSpec, opts: ReportOptions = OPTS) =>
  build(positionsChart(spec), opts);
const review = (id: string) => build(reviewFacts(id), reviewOptions(id));
const REVIEW = await fromYielding(REVIEW_CHARTS.length, (i) => {
  const id = REVIEW_CHARTS[i]?.id ?? '';
  return [id, review(id)] as const;
});
const domain = (r: AssembledReport, d: string) => {
  const x = r.domains.find((y) => y.domain === d);
  if (!x) throw new Error(`no ${d}`);
  return x;
};
const words = (s: string): number => s.split(/\s+/).filter(Boolean).length;

/** Every rendered string of a report, as a reader sees it. */
function texts(r: AssembledReport): string[] {
  const out = [renderReportText(r)];
  for (const d of r.domains) {
    out.push(d.summary.text);
    for (const f of d.families) out.push(...f.lines.map((l) => l.text.text));
  }
  return out;
}

// ------------------------------------------------------------ a seeded sweep of random charts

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
const gender = (i: number) => GENDERS[i % 3] ?? 'unspecified';
// built with top-level await, yielding to the worker (see yielding.ts)
const SWEEP: readonly AssembledReport[] = await (() => {
  const r = rng(20261020);
  return fromYielding(240, (i) =>
    fromPositions(randomChart(r), {
      asOf: `${String(1930 + (i % 90))}-01-01` as IsoDate,
      gender: gender(i),
    }),
  );
})();

// ------------------------------------------------------------ M1

interface SelectEl {
  readonly arg: string;
  readonly keys: readonly string[];
}
function selects(els: readonly MessageFormatElement[], out: SelectEl[] = []): SelectEl[] {
  for (const el of els)
    if (el.type === TYPE.select || el.type === TYPE.plural) {
      if (el.type === TYPE.select) out.push({ arg: el.value, keys: Object.keys(el.options) });
      for (const o of Object.values(el.options)) selects(o.value, out);
    }
  return out;
}
/** The selects of an entry's text and of its plain reading (R2 impact: `frame`, `again`, ...). */
const entrySelects = (e: { readonly text: string; readonly impact?: string }): SelectEl[] => [
  ...selects(parse(e.text)),
  ...(e.impact === undefined ? [] : selects(parse(e.impact))),
];
const loose = (s: string): string =>
  s
    .toLowerCase()
    .replace(/^the\s+/, '')
    .replace(/[^a-z0-9]/g, '');

/** Every (entry, args) the report renders at run time, over all charts used here. */
async function capture(reports: () => Promise<void>): Promise<Map<string, Args[]>> {
  const seen = new Map<string, Args[]>();
  traceRenders((id, args) => {
    const list = seen.get(id) ?? [];
    list.push(args);
    seen.set(id, list);
  });
  try {
    await reports();
  } finally {
    traceRenders(undefined);
  }
  return seen;
}

/** Synthetic rule matches: every graha as base fact and lord, every dignity, every house. */
function syntheticRuleArgs(): Args[] {
  const out: Args[] = [];
  const DIGNITIES: DignityState[] = [
    'exalted',
    'moolatrikona',
    'own',
    'friend',
    'neutral',
    'enemy',
    'debilitated',
  ];
  for (const g of GRAHAS)
    for (const frame of ['lagna', 'moon', 'D9'] as const)
      for (const [i, d] of DIGNITIES.entries()) {
        const m = {
          ruleId: 'x',
          ruleVersion: 1,
          family: 'karaka',
          frame,
          direction: 'supports',
          precedence: 'dignity',
          facts: [
            { path: `frames.${frame}.houses.7.lord`, value: g },
            { path: `planets.${g}.dignity`, value: d },
            { path: `frames.${frame}.planetHouses.${g}`, value: i + 1 },
          ],
          baseFacts: [{ graha: g, varga: 'D1' }],
          provenance: { ruleId: 'x', ruleVersion: 1, locator: 'x', reviewStatus: 'draft' },
        } as unknown as RuleMatch;
        for (const gender of ['male', 'female', 'other']) out.push(matchArgs(m, gender));
      }
  return out;
}

/** Arguments that carry display text: never valid as select keys. */
const DISPLAY_ARGS = new Set([
  'graha',
  'Graha',
  'lord',
  'Lord',
  'parentName',
  'grahas',
  'Grahas',
  'associate',
  'start',
  'end',
  'from',
  'house',
  'houses',
  'frames',
  'reason',
  'by',
  'heading',
  'text',
  'alts',
  'clauses',
  'parts',
  'conj',
  'asp',
]);

// Captured with top-level await, not in the describe body (collect), so it can yield (yielding.ts).
const M1_SEEN = await capture(async () => {
  const r = rng(7);
  const builds: (() => unknown)[] = [
    ...REVIEW_CHARTS.map((c) => () => review(c.id)),
    ...[SAMPLE_A, SAMPLE_B, SAMPLE_C].flatMap((s) =>
      GENDERS.map((g) => () => fromPositions(s, { ...OPTS, gender: g })),
    ),
    ...Array.from(
      { length: 120 },
      (_, i) => () => fromPositions(randomChart(r), { ...OPTS, gender: gender(i) }),
    ),
  ];
  await eachYielding(builds, (b) => {
    b();
  });
});

describe('M1: every select takes the branch meant for its runtime value', () => {
  const seen = M1_SEEN;
  const synthetic = syntheticRuleArgs();

  it('no select switches on a display argument', () => {
    for (const e of entries)
      for (const s of entrySelects(e))
        expect(DISPLAY_ARGS.has(s.arg), `${e.id} selects on display arg ${s.arg}`).toBe(false);
  });

  it.each(entries.map((e) => [e.id] as const))('%s', (id) => {
    const e = cat.entries.get(id);
    if (!e) throw new Error(id);
    const sels = entrySelects(e);
    if (sels.length === 0) return;
    const runtime = [...(seen.get(id) ?? []), ...(id.startsWith('rule.') ? synthetic : [])];
    for (const args of runtime)
      for (const s of sels) {
        const v = args[s.arg];
        if (v === undefined) continue; // an argument only an inner branch reads
        const value = String(v);
        expect(value, `${id}: ${s.arg}=${value} is not a raw key`).toMatch(/^\w+$/);
        if (s.keys.includes(value)) continue;
        const meant = s.keys.find((k) => k !== 'other' && loose(k) === loose(value));
        expect(
          meant,
          `${id}: ${s.arg}=${value} falls to 'other' though branch ${String(meant)} exists`,
        ).toBeUndefined();
      }
  });

  it('the Sun and the Moon get their own karaka text (the old bug)', () => {
    const sun = render(cat, 'rule.personality.karaka.sun-or-moon-dignified@1', {
      ...synthetic[0],
      grahaKey: 'Sun',
      Graha: 'The Sun',
      dignity: 'exalted',
    }).text;
    expect(sun).toMatch(/^The Sun, karaka \(significator\) of the self, is exalted/);
    const reports = REVIEW.map(([, r]) => r);
    const karakaLines = reports.flatMap((r) =>
      domain(r, 'personality')
        .families.filter((f) => f.family === 'karaka')
        .flatMap((f) => f.lines.filter((l) => l.role !== 'counted-under')),
    );
    for (const l of karakaLines.filter((x) => /sun-or-moon/.test(x.ruleKey))) {
      const g = l.match.baseFacts[0].graha;
      expect(l.text.text, l.text.text).toMatch(
        g === 'Sun' ? /the Sun, karaka/i : /the Moon, karaka/i,
      );
    }
    expect(karakaLines.some((l) => l.match.baseFacts[0].graha === 'Sun')).toBe(true);
  });
});

// ------------------------------------------------------------ M2

describe('M2: no doubled words, articles right in the timing lines', () => {
  it('no rendered text contains a doubled word (review charts and the sweep)', () => {
    for (const r of [...REVIEW.map(([, x]) => x), ...SWEEP])
      for (const t of texts(r)) expect(doubledWord(t), t).toBeUndefined();
  });
  it('an antardasha within the Sun or the Moon mahadasha reads "the mahadasha of the Sun"', () => {
    const all = [...REVIEW.map(([, x]) => x), ...SWEEP].flatMap((r) =>
      r.timing.flatMap((t) => t.lines.map((l) => l.text.text)),
    );
    const sunAd = all.filter((t) => /within the mahadasha of the (Sun|Moon)/.test(t));
    expect(sunAd.length).toBeGreaterThan(0);
    for (const t of all) expect(t).not.toMatch(/the the\b/i);
  });
});

// ------------------------------------------------------------ M3

const D9_SAME_GRAHA: PositionSpec = {
  // D9 lagna Aries (Aries 0-3.33): its 7th is Libra, lord Venus, which is also the karaka.
  // Venus Aries 5 has its navamsa in Taurus (own sign), not its D1 sign: not vargottama.
  lagna: 'Aries 1',
  planets: {
    Sun: 'Leo 10',
    Moon: 'Gemini 10',
    Mars: 'Virgo 10',
    Mercury: 'Leo 20',
    Jupiter: 'Sagittarius 10',
    Venus: 'Aries 5',
    Saturn: 'Aquarius 10',
    Rahu: 'Gemini 20',
  },
  birth: '1990-06-01T04:00:00Z',
};
const D9_VARGOTTAMA: PositionSpec = {
  // Venus Taurus 15 is in the Taurus navamsa: vargottama; D9 lagna Leo (Cancer 5), 7th lord Saturn.
  ...D9_SAME_GRAHA,
  lagna: 'Cancer 5',
  planets: { ...D9_SAME_GRAHA.planets, Venus: 'Taurus 15' },
};

describe('M3: the counted-once label follows the reason the match was dropped', () => {
  const karakaD9 = (r: AssembledReport) =>
    domain(r, 'marriage').families.find((f) => f.family === 'karaka' && f.frame === 'D9');
  it('same graha as lord and karaka (section 2.2): not called vargottama', () => {
    const f = karakaD9(fromPositions(D9_SAME_GRAHA));
    const l = f?.lines.find((x) => x.role === 'counted-under');
    expect(l, 'a counted-under line').toBeDefined();
    expect(l?.text.text).toMatch(
      /Venus also rules the seventh house, so it is read under "Lord of the seventh, in the navamsa"/,
    );
    expect(l?.roleLabel).toBeUndefined();
    expect(JSON.stringify(f?.lines)).not.toMatch(/vargottama/);
  });
  it('vargottama (section 3.3): labelled vargottama', () => {
    const f = karakaD9(fromPositions(D9_VARGOTTAMA));
    const l = f?.lines.find((x) => x.role === 'counted-under');
    expect(l?.roleLabel?.text).toBe('Counted once, as vargottama, in the birth chart');
  });
});

// ------------------------------------------------------------ M4

/** Claim -> the input states it needs; a claim must hold for every context its row fires for. */
type Ctx = Readonly<Record<string, FamilyState>>;
const fav = (c: Ctx, s: string) => c[s] === 'favourable';
const chal = (c: Ctx, s: string) => c[s] === 'challenging';
const CLAIMS: readonly (readonly [RegExp, (c: Ctx) => boolean])[] = [
  [
    /seventh house, its lord and Venus.{0,40} are all well disposed/,
    (c) => ['B', 'L', 'K'].every((s) => fav(c, s)),
  ],
  [
    /All three main indicators.{0,80} are under strain/,
    (c) => ['B', 'L', 'K'].every((s) => chal(c, s)),
  ],
  [/at least two are under strain/, (c) => ['B', 'L', 'K'].filter((s) => chal(c, s)).length >= 2],
  [
    /Two of the three main indicators.{0,60} are well disposed/,
    (c) => ['B', 'L', 'K'].filter((s) => fav(c, s)).length === 2,
  ],
  [/the third is silent/, (c) => ['B', 'L', 'K'].filter((s) => c[s] === 'n/a').length === 1],
  // Families decide on their top rung; a lower-rung finding may still speak the other way.
  [/\bnone speaks (in favour|against)/, () => false],
  [/navamsa.{0,60}does not contradict/, (c) => c.N === 'favourable' || c.N === 'n/a'],
  [
    /none of the deciding findings (speaks|goes) against/,
    (c) => Object.values(c).every((s) => s !== 'challenging' && s !== 'mixed'),
  ],
  [
    /none of the deciding findings (speaks in favour|favours)/,
    (c) => Object.values(c).every((s) => s !== 'favourable' && s !== 'mixed'),
  ],
  [/navamsa.{0,40} confirms/, (c) => chal(c, 'N')],
  [/navamsa.{0,40} agrees/, (c) => fav(c, 'N')],
  [/navamsa.{0,40} does not overturn/, (c) => !chal(c, 'N') && c.N !== 'insufficient'],
  [/navamsa.{0,40} does not offset/, (c) => !fav(c, 'N')],
  [/Your lagna lord is well disposed/, (c) => fav(c, 'L')],
  [/Your lagna lord is (under strain|weak)/, (c) => chal(c, 'L')],
  [/Your lagna and its lord are/, () => false],
  [
    /nothing on the lagna itself (speaks|goes) against/,
    (c) => c.B !== 'challenging' && c.B !== 'mixed',
  ],
  [/nothing on the lagna itself outweighs/, (c) => c.B !== 'favourable' && c.B !== 'mixed'],
  [/the Sun and the Moon do not contradict/, (c) => c.K !== 'challenging'],
  [/Sun and (the )?Moon findings show which parts of your nature remain steady/, () => false],
  [/lagna lord in a kendra|kendra or trikona/, () => false], // a placement no state guarantees
  [/benefics on the lagna/, () => false],
  [/Neither the lagna nor its lord shows/, (c) => c.B === 'n/a' && c.L === 'n/a'],
  [/the Sun and the Moon are in ordinary signs/, (c) => c.K === 'n/a'],
  [/None of the classical indicators read here/, (c) => Object.values(c).every((s) => s === 'n/a')],
];

describe('M4: row summaries claim only what every firing context guarantees', () => {
  for (const { table } of DOMAIN_SPECS) {
    const symbols = Object.keys(table.inputs);
    it.each(table.rows.map((r) => [r.id] as const))('%s', (id) => {
      const text = render(cat, `row.${id}`, { gender: 'other', clauses: 'X speaks well' }).text;
      for (const ctx of allContexts(symbols, (s) => reachableStates(table.inputs[s]))) {
        const d = decide(table, ctx as never);
        if (!d.ok || d.value.row.id !== id) continue;
        for (const [re, ok] of CLAIMS)
          if (re.test(text))
            expect(ok(ctx.inputs), `${id} claims ${String(re)} for ${JSON.stringify(ctx)}`).toBe(
              true,
            );
      }
    });
  }
  it('the claim map catches the old PER-02 wording', () => {
    const old =
      'Your lagna and its lord are well disposed. The texts say that a lagna lord in a kendra or trikona gives ease of body.';
    expect(CLAIMS.filter(([re]) => re.test(old)).length).toBeGreaterThan(0);
  });
});

// ------------------------------------------------------------ M5

const args = (over: Partial<Record<string, string>>): Args => ({
  graha: 'Mars',
  Graha: 'Mars',
  grahaKey: 'Mars',
  lord: 'Mars',
  Lord: 'Mars',
  lordKey: 'Mars',
  dignity: 'debilitated',
  house: 'sixth',
  houseKind: 'none',
  houseKey: '6',
  frame: 'lagna',
  gender: 'other',
  bj: 'first',
  hasBridge: 'no',
  bridge: '',
  route: 'none',
  how: 'joins',
  nature: 'natural',
  companion: 'Saturn',
  Companion: 'Saturn',
  companionKey: 'Saturn',
  companionNature: 'natural',
  companionHow: 'joins',
  associate: '',
  ...over,
});

describe('M5: rule lines say which frame and which kind of house', () => {
  it('7th lord in a dusthana: the house is counted from the frame', () => {
    const t = (frame: string) =>
      render(cat, 'rule.marriage.bhavesh.7th-lord-in-dusthana@1', args({ frame })).text;
    expect(t('lagna')).toMatch(/sits in the sixth house counted from your lagna/);
    expect(t('moon')).toMatch(/sits in the sixth house counted from your Moon/);
  });
  it('D9 variants say "in the navamsa"', () => {
    expect(
      render(cat, 'rule.marriage.bhavesh.7th-lord-debilitated-or-enemy@1', args({ frame: 'D9' }))
        .text,
    ).toMatch(/is debilitated there, in the navamsa\./);
    expect(
      render(
        cat,
        'rule.marriage.bhavesh.d9-7th-lord-own-or-exalted@1',
        args({ frame: 'D9', dignity: 'own' }),
      ).text,
    ).toMatch(/in its own sign there, in the navamsa/);
    expect(
      render(cat, 'rule.marriage.karaka.venus-dignified@1', args({ frame: 'D9', dignity: 'own' }))
        .text,
    ).toMatch(/in your navamsa/);
  });
  it.each([
    [1, /both a kendra \(one of the four angles\) and a trikona \(one of the houses of fortune\)/],
    [4, /a kendra, one of the four angles/],
    [10, /a kendra, one of the four angles/],
    [5, /a trikona, one of the houses of fortune/],
    [9, /a trikona, one of the houses of fortune/],
  ])('lagna lord in house %i names which', (h, re) => {
    const a = args({ house: 'x', houseKind: houseKind(h) });
    expect(render(cat, 'rule.personality.bhavesh.lord-in-kendra-or-trikona@1', a).text).toMatch(re);
    expect(
      render(cat, 'rule.personality.yoga.benefic-lagna-lord-in-kendra-or-trikona@1', a).text,
    ).toMatch(re);
  });
});

// ------------------------------------------------------------ M6

describe('M6: uncertain birth time is carried to each line', () => {
  const r = review('synthetic-a-window');
  const facts = reviewFacts('synthetic-a-window');
  it('the window chart is time-sensitive and says so once per domain', () => {
    const m = domain(r, 'marriage');
    expect(m.certainty).toBe('time-sensitive');
    expect(m.timeSensitive?.text).toMatch(
      /^The overall picture here could be different if your birth time is off/,
    );
  });
  it('a line that holds in only part of the window is qualified; other-segment findings are given too', () => {
    const lines = r.domains.flatMap((d) => d.families.flatMap((f) => f.lines));
    const partial = lines.filter(
      (l) => l.certainty === 'time-sensitive' && l.role !== 'alternative',
    );
    const alt = lines.filter((l) => l.role === 'alternative');
    expect(partial.length).toBeGreaterThan(0);
    expect(alt.length).toBeGreaterThan(0);
    for (const l of partial) expect(l.text.text).toMatch(/^Depending on your exact birth time, /);
    for (const l of alt)
      expect(l.text.text).toMatch(/^At another time within your birth-time range, /);
    for (const l of lines.filter((x) => x.certainty === 'stable'))
      expect(l.text.text).not.toMatch(/Depending on your exact birth time|At another time/);
  });
  it('an exact birth time has no qualified line', () => {
    const lines = review('synthetic-a').domains.flatMap((d) => d.families.flatMap((f) => f.lines));
    expect(lines.every((l) => l.certainty === 'stable' && l.role !== 'alternative')).toBe(true);
    expect(facts.resolved.window[0]).not.toBe(facts.resolved.window[1]);
  });
  it('"needs the birth time" is said once per domain, not per family', () => {
    const c = review('synthetic-c');
    for (const d of c.domains) {
      expect(d.timeNeeded?.text).toMatch(/need the birth time/);
      for (const f of d.families)
        for (const u of f.unevaluatedLabels) expect(u.text).not.toMatch(/birth time/);
    }
    const text = renderReportText(c);
    expect(c.domains.length).toBe(DOMAIN_SPECS.length);
    expect(text.match(/need the birth time/g)?.length).toBe(c.domains.length);
  });
});

// ------------------------------------------------------------ M7

describe('M7: the Moon and Mercury say why they count as malefics (BPHS 3.11)', () => {
  it('Mercury in a malefic company names it (M. Gandhi: Mercury with Mars)', () => {
    const lines = review('m-gandhi').domains.flatMap((d) => d.families.flatMap((f) => f.lines));
    // The planet the clause explains: the subject, or the companion of a text that names it.
    const merc = lines.filter((l) => {
      const names = cat.entries.get(`rule.${l.ruleKey}`)?.text.includes('{companionNature,');
      const g = names ? companionOf(l.match) : l.match.baseFacts[0].graha;
      return g === 'Mercury' && /malefic/.test(l.text.text);
    });
    expect(merc.length).toBeGreaterThan(0);
    for (const l of merc)
      expect(l.text.text).toMatch(
        /Mercury, in the company of Mars, takes on its nature and counts as a malefic here \(BPHS 3\.11\)/,
      );
  });
  it('the waning Moon in the seventh says it is waning', () => {
    // Moon Aries 10, Sun Leo 0: Moon - Sun = 250 degrees, krishna paksha.
    const r = fromPositions({
      ...SAMPLE_A,
      lagna: 'Libra 10',
      planets: { ...SAMPLE_A.planets, Moon: 'Aries 10', Sun: 'Leo 1' },
    });
    const l = domain(r, 'marriage')
      .families.flatMap((f) => f.lines)
      .find(
        (x) =>
          x.ruleKey === 'marriage.bhava.malefic-in-7th@1' && x.match.baseFacts[0].graha === 'Moon',
      );
    expect(l?.text.text).toMatch(
      /the Moon, waning at your birth, counts as a malefic here \(BPHS 3\.11\)/,
    );
  });
  it('natural malefics carry no BPHS 3.11 clause', () => {
    for (const [, r] of REVIEW)
      for (const l of r.domains.flatMap((d) => d.families.flatMap((f) => f.lines))) {
        // A text that names the companion (the malefic beside the lord) gives its reason.
        const names = cat.entries.get(`rule.${l.ruleKey}`)?.text.includes('{companionNature,');
        const g = names ? companionOf(l.match) : l.match.baseFacts[0].graha;
        if (g !== 'Moon' && g !== 'Mercury') expect(l.text.text).not.toMatch(/BPHS 3\.11/);
      }
  });
  it('BPHS 3.11 is in the verse table at the lines checked against the e-text (L111-112)', () => {
    const src = versesSource();
    expect(src).toMatch(/'BPHS 3\.11': \{[^}]*lines: '111-112'/s);
    expect(src).toMatch(/क्रूरः क्रूरयुतो बुधः/);
  });
});

// ------------------------------------------------------------ M8

describe('M8: no statement about a spouse’s health', () => {
  it('the 18.5, 18.2 and MAR-03 lines read as STYLE.md asks', () => {
    expect(cat.entries.get('rule.marriage.bhavesh.7th-lord-debilitated-or-enemy@1')?.text).toMatch(
      /The texts read this as a weakness in what marriage brings, so married life may need more patience and support \(BPHS 18\.5\)\./,
    );
    expect(cat.entries.get('rule.marriage.bhavesh.7th-lord-in-dusthana@1')?.text).toMatch(
      /The texts read this as strain in married life, often from circumstances outside the home \(BPHS 18\.2\)\./,
    );
    expect(cat.entries.get('row.MAR-03')?.text).toMatch(/strain in married life/);
  });
  it('no entry, in any gender, and no rendered report has health near a spouse word', () => {
    for (const e of entries)
      for (const gender of ['male', 'female', 'other'])
        if (e.id.startsWith('rule.') || e.id.startsWith('row.'))
          expect(
            lintProblems(render(cat, e.id, { ...args({}), gender, clauses: 'X' }).text).filter(
              (p) => p.startsWith('spouse health'),
            ),
          ).toEqual([]);
    for (const r of [...REVIEW.map(([, x]) => x), ...SWEEP])
      expect(
        lintProblems(renderReportText(r)).filter((p) => p.startsWith('spouse health')),
      ).toEqual([]);
  });
});

// ------------------------------------------------------------ M9

describe('M9: the popular mangal block states the houses and the classical reason', () => {
  it('M. Gandhi: the three houses, the cancellation and its reason, the calm sentence', () => {
    const t = review('m-gandhi').popularBlock.text.text;
    expect(t).toMatch(
      /^Mars is in the first house from your lagna, the fourth from your Moon and the first from Venus\./,
    );
    expect(t).toMatch(/Counted from three points, most charts have it from at least one\./);
    expect(t).toMatch(/but Venus beside it and the aspect of Jupiter set it aside \(BPHS 80\.47\)/);
  });
  it('without a birth time only the Moon and Venus are counted, and the classical rule needs the time', () => {
    const r = [
      review('synthetic-c'),
      ...SWEEP.filter(
        (x) => x.domains.find((d) => d.domain === 'marriage')?.decisionRow === 'MAR-00',
      ),
    ].find((x) => x.popularBlock.mangal.present);
    const t = r?.popularBlock.text.text ?? '';
    expect(t).not.toMatch(/from your lagna/);
    expect(t).toMatch(/which needs the birth time/);
  });
  it('"present" wording is neutral: popular tradition is never said to be classical', () => {
    for (const r of SWEEP) {
      if (!r.popularBlock.mangal.present) continue;
      const t = r.popularBlock.text.text;
      expect(t).toMatch(/^Mars is in the /);
      expect(t).toMatch(/Popular tradition counts mangal dosha/);
      if (r.popularBlock.mangal.classical === 'absent' && !r.popularBlock.mangal.inMangalHouse)
        expect(t).toMatch(/does not have it/);
    }
  });
  it('absent from every point: the neutral catalogue line, never an empty block (M4b section 7 item 5)', () => {
    const absent = SWEEP.filter((r) => !r.popularBlock.mangal.present);
    expect(absent.length).toBeGreaterThan(0);
    for (const r of absent) {
      const t = r.popularBlock.text;
      expect(t.id).toBe('popular.mangal.absent');
      expect(t.text).toMatch(
        /^Mars is not in the first, fourth, seventh, eighth or twelfth house counted from your /,
      );
      if (r.popularBlock.mangal.raw.some((x) => x.frame === 'lagna'))
        expect(t.text).toMatch(
          /neither Parashara's classical rule \(BPHS 80\.47\) nor the popular/,
        );
      else expect(t.text).toMatch(/which needs the birth time/);
      expect(lintProblems(t.text)).toEqual([]);
    }
  });
});

// ------------------------------------------------------------ M10

describe('M10: mixed summaries name the families, briefly', () => {
  it('names which side each family is on', () => {
    expect(
      summaryClauses(cat, 'marriage', {
        B: 'favourable',
        L: 'challenging',
        K: 'favourable',
        N: 'n/a',
      }),
    ).toBe(
      'Your seventh house and Venus are good for marriage; the lord of your seventh house is weak',
    );
    expect(
      summaryClauses(cat, 'personality', { B: 'mixed', L: 'favourable', K: 'challenging' }),
    ).toBe(
      'Your lagna lord is good for your constitution; the two karakas (the Sun and the Moon) are weak; your lagna pulls both ways',
    );
  });
  it('MAR-99 and PER-99 stay within about 70 words, without filler', () => {
    for (const r of [...REVIEW.map(([, x]) => x), ...SWEEP])
      for (const d of r.domains)
        if (/-99$/.test(d.decisionRow)) {
          expect(words(d.summary.text), d.summary.text).toBeLessThanOrEqual(75);
          expect(d.summary.text).not.toMatch(/average it away|both are real/);
        }
    const m = domain(review('m-gandhi'), 'marriage').summary.text;
    expect(m).toMatch(/Venus is good for marriage; the lord of your seventh house is weak/);
  });
});

// ------------------------------------------------------------ S1-S8

const COMBUST_LORD: PositionSpec = {
  // Libra lagna: Mars, the 7th lord, own sign in Aries and combust (Sun 2 degrees away).
  ...SAMPLE_A,
  planets: { ...SAMPLE_A.planets, Mars: 'Aries 10', Sun: 'Aries 12', Mercury: 'Taurus 20' },
};
const LORD_WITH_TWO_MALEFICS: PositionSpec = {
  // Libra lagna, Venus own sign in Libra (decides), joined by Mars and Saturn (lower rung).
  ...SAMPLE_A,
  planets: {
    ...SAMPLE_A.planets,
    Venus: 'Libra 12',
    Mars: 'Libra 20',
    Saturn: 'Libra 5',
    Sun: 'Capricorn 1',
    Mercury: 'Capricorn 5',
  },
};

describe('S1: lower-rung and outweighed lines', () => {
  it('lower rung reads "Counted for less"', () => {
    expect(render(cat, 'label.lowerRung').text).toBe('Already outweighed by the finding above.');
  });
  it('an outweighed line names what outweighs it', () => {
    const f = domain(fromPositions(COMBUST_LORD), 'marriage').families.find(
      (x) => x.family === 'bhavesh' && x.frame === 'lagna',
    );
    const l = f?.lines.find((x) => x.role === 'outweighed');
    expect(l?.roleLabel?.text).toBe("Outweighed by Mars's combustion");
  });
  it('several lower-rung lines of one rule are one sentence', () => {
    const f = domain(fromPositions(LORD_WITH_TWO_MALEFICS), 'personality').families.find(
      (x) => x.family === 'bhavesh' && x.frame === 'lagna',
    );
    const l = f?.lines.filter((x) => x.ruleKey === 'personality.bhavesh.lord-with-malefic@2');
    expect(l?.length).toBe(1);
    expect(l?.[0]?.collapsed?.length).toBe(2);
    expect(l?.[0]?.text.text).toMatch(
      /^(Saturn and Mars|Mars and Saturn) also share a sign with Venus, lord of your lagna \(BPHS 12\.1\)\.$/,
    );
  });
});

describe('S2-S5: functional gloss, headings, tautologies, timing', () => {
  const g = review('m-gandhi');
  const timingText = g.timing
    .flatMap((t) => t.lines.map((l) => `${l.text.text} ${l.why.text}`))
    .join('\n');
  it("S2: each ruler's functional rule is said once, and the intro says a period depends on its ruler’s role", () => {
    // R1a S11: the rule is said the first time a planet rules a period, then referred back
    for (const lord of new Set(
      g.timing.find((t) => t.domain === 'marriage')?.lines.map((l) => l.window.period.lord),
    )) {
      const whys = (g.timing.find((t) => t.domain === 'marriage')?.lines ?? [])
        .filter((l) => l.window.period.lord === lord)
        .map((l) => l.why.text);
      expect(whys.filter((t) => /For your rising sign it is [^.]*: /.test(t)).length).toBe(1);
      expect(whys.slice(1).every((t) => /, as said above\./.test(t))).toBe(true);
    }
    expect(timingText).not.toMatch(/whatever its nature/);
    expect(g.timing.find((t) => t.domain === 'marriage')?.intro?.text).toMatch(
      /depends on its ruler's role for your rising sign/,
    );
  });
  it('S3: headings per domain; karaka families "in the birth chart"; merge note once per domain', () => {
    const titles = (r: AssembledReport, d: string) =>
      domain(r, d).families.map((f) => `${f.title.text}, ${f.frameLabel.text}`);
    expect(titles(g, 'marriage')).toEqual(
      expect.arrayContaining([
        'Seventh house, from the lagna',
        'Lord of the seventh, from the lagna',
        'Venus, karaka of marriage, in the birth chart',
      ]),
    );
    expect(titles(g, 'personality')).toEqual(
      expect.arrayContaining([
        'Lagna (rising sign), in the birth chart',
        'Lagna lord, in the birth chart',
        'Sun and Moon, in the birth chart',
      ]),
    );
    const merged = fromPositions({
      ...SAMPLE_A,
      planets: { ...SAMPLE_A.planets, Moon: 'Libra 20' },
    });
    for (const d of merged.domains)
      expect(d.mergeNote?.text).toMatch(/readings from the lagna and from the Moon are the same/);
    const text = renderReportText(merged);
    expect(merged.domains.length).toBe(DOMAIN_SPECS.length);
    expect(text.match(/are the same\. They are shown once, under the lagna/g)?.length).toBe(
      merged.domains.length,
    );
    for (const d of merged.domains)
      for (const f of d.families) expect(f.frameLabel.text).not.toMatch(/both readings/);
  });
  it('S4: the Moon ruling the Moon sign gives a note, not a repeated line', () => {
    const f = domain(g, 'personality').families.find(
      (x) => x.family === 'bhavesh' && x.frame === 'moon',
    );
    expect(f?.lines).toEqual([]);
    expect(f?.notes[0]?.text).toMatch(/The Moon rules your Moon sign/);
  });
  it('S5: single-year periods, citation in the intro, plain window wording, no intro without periods', () => {
    expect(timingText).toMatch(/, in 1900:/);
    expect(timingText).not.toMatch(/1900 to 1900|testing|BPHS 34\.2/);
    expect(g.timing.find((t) => t.domain === 'marriage')?.intro?.text).toMatch(/BPHS 34\.2/);
    for (const l of g.timing.find((t) => t.domain === 'marriage')?.lines ?? [])
      expect(l.text.text).toMatch(
        /a period in which marriage matters are read as (more supported|asking more patience|both supported and asking more patience)/,
      );
    const none = fromPositions(SAMPLE_A, { asOf: '2400-01-01' as IsoDate });
    // every period is over by then: they are listed as earlier ones, none shows
    const nt = none.timing.find((t) => t.domain === 'marriage');
    expect(nt?.lines.every((l) => l.past)).toBe(true);
    expect(nt?.when.some((w) => w.shown)).toBe(false);
    expect(Boolean(nt?.intro)).toBe((nt?.lines.length ?? 0) > 0);
    expect(none.timing.find((t) => t.domain === 'marriage')?.none?.text).toMatch(/No period/);
  });
});

describe('S6-S8, voice: wording across the catalogue', () => {
  const all = entries.map((e) => e.text).join('\n');
  it.each([
    'plainer looks',
    'not a sentence passed',
    'ease of body',
    'the engine',
    'computed',
    'margin of error',
    'People tend to find you approachable and dependable',
    'a temperament that turns inward under pressure',
    'a home that grows steadier with the years',
    'testing for marriage',
  ])('no "%s"', (p) => {
    expect(all).not.toContain(p);
  });
  it('S6: malefic on the lagna reads "taking something from bodily ease and comfort (BPHS 12.4)"', () => {
    expect(cat.entries.get('rule.personality.bhava.malefic-in-1st@1')?.text).toMatch(
      /taking something from bodily ease and comfort \(BPHS 12\.4\)/,
    );
    expect(all).toMatch(/not a fixed fate/);
  });
  it('voice: most rule lines name their author instead of "The texts"', () => {
    const rules = entries.filter((e) => e.id.startsWith('rule.'));
    const named = rules.filter((e) => /\b(Parashara|Varahamihira)\b/.test(e.text));
    expect(named.length / rules.length).toBeGreaterThanOrEqual(0.8);
  });
});

// ------------------------------------------------------------ glossary, locators

describe('glossary and reader text', () => {
  const g = glossary('en');
  it('has the terms the review asked for, each with a Sanskrit term and one plain line', () => {
    const ids = g.map((x) => x.id.replace(/^glossary\./, ''));
    for (const id of [
      'lagna',
      'rashi',
      'house',
      'lord',
      'karaka',
      'benefic-malefic',
      'functional',
      'exalted',
      'debilitated',
      'own-sign',
      'moolatrikona',
      'friend-enemy',
      'combust',
      'aspect',
      'navamsa',
      'vargottama',
      'kendra',
      'trikona',
      'dasha',
      'bphs',
      'brihat-jataka',
    ])
      expect(ids).toContain(id);
    for (const x of g) {
      expect(x.sanskrit.length, x.id).toBeGreaterThan(0);
      expect(x.status).toBe('draft');
      expect(lintProblems(x.text), x.id).toEqual([]);
      for (const m of x.match) expect(() => new RegExp(m, 'i')).not.toThrow();
    }
  });
  it('the report lists the glossary ids its text uses', () => {
    const r = review('m-gandhi');
    expect(r.glossary).toEqual(
      expect.arrayContaining([
        'glossary.lagna',
        'glossary.navamsa',
        'glossary.functional',
        'glossary.bphs',
      ]),
    );
    const known = new Set(g.map((x) => x.id));
    for (const id of r.glossary) expect(known.has(id)).toBe(true);
    expect(review('synthetic-c').glossary).not.toContain('glossary.functional');
  });
  it('reader-facing text prints no e-text locator, row id or software talk; the data keeps the locator', () => {
    for (const [, r] of REVIEW) {
      const t = renderReportText(r);
      expect(t).not.toMatch(/etext:|raw_etexts|GRETIL|MAR-\d|PER-\d|marriage@|personality@/);
      expect(lintProblems(t)).toEqual([]);
      expect(
        r.domains
          .find((d) => d.domain === 'marriage')
          ?.families.flatMap((f) => f.lines)
          .every((l) => l.locator.includes('etext:')),
      ).toBe(true);
    }
  });
});

describe('M3e item 3: a family with no deciding finding is never "Silent"', () => {
  const families = REVIEW.flatMap(([id, r]) =>
    r.domains.flatMap((d) => d.families.map((f) => [id, d.domain, f] as const)),
  );

  it('n/a reads "Counted elsewhere" when its findings are counted under another heading, else "No deciding finding"', () => {
    const na = families.filter(([, , f]) => f.state === 'n/a');
    expect(na.length).toBeGreaterThan(0);
    for (const [id, d, f] of na) {
      const elsewhere = f.notes.length > 0 || f.lines.some((l) => l.role === 'counted-under');
      // R1a S10: a state that depends on the birth time is said under the label
      const own = f.stateNote
        ? (/^At the time you gave: ([^.]+)\./.exec(f.stateNote.text)?.[1] ?? '')
        : f.stateLabel.text.toLowerCase();
      expect(own, `${id} ${d} ${f.family} ${f.frame}`).toBe(
        elsewhere ? 'counted elsewhere' : 'no deciding finding',
      );
    }
    for (const [, , f] of families) expect(f.stateLabel.text).not.toMatch(/Silent/);
  });

  it('Nehru: the Sun and Moon (lagna) are counted under the lagna lord, so "Counted elsewhere"', () => {
    const f = families.find(
      ([id, d, x]) =>
        id === 'nehru' && d === 'personality' && x.family === 'karaka' && x.frame === 'lagna',
    )?.[2];
    expect(f?.state).toBe('n/a');
    expect(f?.stateLabel.text).toBe('Counted elsewhere');
    expect(f?.lines.map((l) => l.text.text).join(' ')).toMatch(
      /read under "Lagna lord, in the birth chart" and not counted again here/,
    );
  });

  it('Mahatma Gandhi: Jupiter in the seventh is stated by the house and counted once, not called its lord', () => {
    // Libra lagna: the 7th is Aries, ruled by Mars. Jupiter in Aries is a benefic in the 7th from
    // the lagna and, with Venus in Libra, in the 7th from Venus. Jupiter is neither the 7th lord
    // nor the karaka, so section 2.2 counts it under the bhava input, the house itself.
    const of = (family: string) =>
      families.find(
        ([id, d, x]) =>
          id === 'm-gandhi' && d === 'marriage' && x.family === family && x.frame === 'lagna',
      )?.[2];
    expect(of('bhava')?.lines.map((l) => l.text.text)).toContain(
      'Jupiter occupies the seventh house from your lagna. Parashara counts a benefic in a house as support for its affairs, here married happiness (BPHS 11.14).',
    );
    const moved = of('karaka')?.lines.find((l) => l.role === 'counted-under');
    expect(moved?.text.text).toBe(
      'Jupiter also occupies the seventh house, so it is read under "Seventh house, from the lagna" and not counted again here.',
    );
  });

  it('a family with no finding at all reads "No deciding finding"', () => {
    const f = families.find(
      ([id, d, x]) =>
        id === 'nehru' && d === 'marriage' && x.family === 'bhava' && x.frame === 'lagna',
    )?.[2];
    expect(f?.lines).toEqual([]);
    expect(f?.stateLabel.text).toBe('No deciding finding');
  });
});

describe('M3e item 6: glossary terms marked by predict at their first use', () => {
  const g = glossary('en');
  const byId = new Map(g.map((x) => [x.id, x]));
  /** The texts of each part of a report (a domain, the periods, the popular block), in reading order. */
  function sections(r: AssembledReport): Text[][] {
    const out: Text[][] = [];
    for (const d of r.domains) {
      const s: Text[] = [];
      for (const t of [d.timeSensitive, d.grounds, d.driver, d.summary, d.mergeNote, d.timeNeeded])
        if (t) s.push(t);
      for (const f of d.families) {
        const { deciding, more } = familyLineOrder(f);
        s.push(...deciding.map((l) => l.text), ...f.notes, ...more.map((l) => l.text));
      }
      out.push(s);
    }
    for (const t of r.timing) {
      const s: Text[] = [];
      if (t.intro) s.push(t.intro);
      if (t.none) s.push(t.none);
      for (const l of t.lines) s.push(l.text, l.why);
      out.push(s);
    }
    out.push([r.popularBlock.text]);
    // the career card's away-from-home block (section 11.7), classical then popular
    const p = r.pravasa;
    const s: Text[] = [p.label];
    if (p.impact) s.push(p.impact);
    s.push(...p.findings);
    if (p.whenLead) s.push(p.whenLead);
    for (const w of p.when) s.push(w.text, ...w.reasons);
    if (p.popular) s.push(p.popular.label, ...p.popular.impact, ...p.popular.findings);
    out.push(s);
    return out;
  }
  const all = [...REVIEW.map(([, r]) => r), ...SWEEP.slice(0, 60)];
  /** The entry occurs in the text somewhere not covered by a term marked there. */
  const freeUse = (e: GlossaryEntry | undefined, t: Text): boolean =>
    (e?.match ?? []).some((m) =>
      [...t.text.matchAll(new RegExp(m, 'gi'))].some(
        (r) => !(t.terms ?? []).some((u) => r.index < u.end && u.start < r.index + r[0].length),
      ),
    );

  it('each marked term is the words of its entry, once per part, and the first use in reading order', () => {
    for (const r of all)
      for (const s of sections(r)) {
        const seen = new Set<string>();
        s.forEach((t, i) => {
          let at = 0;
          for (const u of t.terms ?? []) {
            const e = byId.get(u.id);
            expect(e, u.id).toBeDefined();
            const words = t.text.slice(u.start, u.end);
            expect(
              e?.match.some((m) => new RegExp(`^(?:${m})$`, 'i').test(words)),
              `${u.id}: "${words}"`,
            ).toBe(true);
            expect(u.start).toBeGreaterThanOrEqual(at);
            at = u.end;
            expect(seen.has(u.id), `${u.id} marked twice`).toBe(false);
            seen.add(u.id);
            // no earlier text of this part uses the term where it is free to be marked
            for (const earlier of s.slice(0, i))
              expect(freeUse(e, earlier), `${u.id} occurs before its mark`).toBe(false);
          }
        });
      }
  });

  it('every text a reader sees carries its terms, and report.glossary is their union in glossary order', () => {
    for (const r of all) {
      const ids = new Set(
        sections(r).flatMap((s) => s.flatMap((t) => (t.terms ?? []).map((u) => u.id))),
      );
      for (const s of sections(r)) for (const t of s) expect(t.terms, t.id).toBeDefined();
      expect(r.glossary).toEqual(g.map((x) => x.id).filter((id) => ids.has(id)));
    }
  });

  it('house and lord are glossed only as a numbered house and a house lord, not every use', () => {
    const house = byId.get('glossary.house');
    const lord = byId.get('glossary.lord');
    const hit = (e: GlossaryEntry | undefined, s: string) =>
      e?.match.some((m) => new RegExp(m, 'i').test(s)) ?? false;
    // R1a S14: a numbered house is glossed by its own entry; the general entry marks nothing
    expect(hit(byId.get('glossary.house-7'), 'Saturn sits in your seventh house')).toBe(true);
    expect(hit(house, 'Saturn sits in your seventh house')).toBe(false);
    expect(hit(house, 'it rules good houses whatever its nature')).toBe(false);
    expect(hit(house, 'Mars is in such a house from it')).toBe(false);
    expect(hit(lord, 'the lord of your seventh house is under strain')).toBe(true);
    expect(hit(lord, 'your lagna lord')).toBe(true);
    expect(hit(lord, 'the period of the seventh lord')).toBe(true);
    expect(hit(lord, 'the lord of the period')).toBe(false);
    expect(hit(byId.get('glossary.bphs'), 'Parashara says')).toBe(false);
    expect(hit(byId.get('glossary.bphs'), '(BPHS 18.1)')).toBe(true);
  });
});
