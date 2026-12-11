/**
 * Twin rules (src/rules/twins.ts): a twin is another domain's copy of a rule under its own id
 * (decision-tables.md section 13 for health, section 15.2 for education). Both rules of a pair
 * are built by one factory, so they must give the same matches on every chart; this checks it
 * on the nine review charts and on the 65 charts of V3/semantic/health/no-forbidden-text-1, and
 * that every twin is registered here.
 */
import { describe, expect, it } from 'vitest';
import type { Frame } from '@jyotir/engine';
import type { FactsSource, Rule } from '../src/index.js';
import { RULES, factsView, isInsufficient, snapshotAt } from '../src/index.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';
import { REVIEW_CHARTS } from './review/charts.js';
import { reviewFacts } from './review/facts.js';

/** [original, twin] rule ids. The twin's domain reuses the original's domain's input. */
const PAIRS: readonly (readonly [string, string])[] = [
  ['personality.bhava.benefic-in-1st', 'health.bhava.benefic-in-1st'],
  ['personality.bhava.benefic-aspects-1st', 'health.bhava.benefic-aspects-1st'],
  [
    'personality.bhava.malefic-aspects-1st-without-benefic',
    'health.bhava.malefic-aspects-1st-without-benefic',
  ],
  ['personality.bhavesh.lord-own-or-exalted', 'health.bhavesh.lord-own-or-exalted'],
  ['personality.bhavesh.lord-debilitated-or-enemy', 'health.bhavesh.lord-debilitated-or-enemy'],
  ['personality.bhavesh.lord-neecha-bhanga', 'health.bhavesh.lord-neecha-bhanga'],
  ['personality.bhavesh.lord-combust', 'health.bhavesh.lord-combust'],
  ['personality.bhavesh.lord-in-kendra-or-trikona', 'health.bhavesh.lord-in-kendra-or-trikona'],
  ['personality.bhavesh.lord-in-dusthana', 'health.bhavesh.lord-in-dusthana'],
  ['personality.bhavesh.lord-with-malefic', 'health.bhavesh.lord-with-malefic'],
  ['children.bhava.benefic-in-5th', 'education.bhava.benefic-in-5th'],
  ['children.bhava.benefic-aspects-5th', 'education.bhava.benefic-aspects-5th'],
];

/**
 * Rules whose id matches a rule of the domain it copies but which are their own input, not a
 * copy: education's L5 dignity rule (section 15.2, BPHS 11.14-15 editorial) reads the D1 dignity
 * (`planets.<lord>.dignity`), children's reads the frame's varga dignity (D1 and D7, owner O10).
 */
const NOT_TWINS: ReadonlySet<string> = new Set([
  'education.bhavesh.5th-lord-own-or-exalted',
  // Its target is education's 5th-lord-debilitated-or-enemy, not children's 5th-lord-debilitated.
  'education.bhavesh.5th-lord-neecha-bhanga',
]);

/** Twin domain -> the domain whose rules it copies. */
const ORIGIN: Readonly<Record<string, string>> = { health: 'personality', education: 'children' };

const rule = (id: string): Rule => {
  const r = RULES.find((x) => x.id === id);
  if (!r) throw new Error(`no rule ${id}`);
  return r;
};
const tail = (id: string): string => id.slice(id.indexOf('.') + 1);

type Planets = PositionSpec['planets'];
// The five planet sets of V3/semantic/health/no-forbidden-text-1 (semantic-health.test.ts).
const LIBRA: Planets = {
  Sun: 'Sagittarius 15',
  Moon: 'Aquarius 20',
  Mars: 'Leo 10',
  Mercury: 'Capricorn 5',
  Jupiter: 'Pisces 15',
  Venus: 'Scorpio 25',
  Saturn: 'Gemini 5',
  Rahu: 'Gemini 20',
};
const H1: Planets = {
  Sun: 'Aries 10',
  Moon: 'Leo 15',
  Mars: 'Aries 20',
  Mercury: 'Pisces 20',
  Jupiter: 'Sagittarius 15',
  Venus: 'Pisces 25',
  Saturn: 'Capricorn 10',
  Rahu: 'Taurus 10',
};
const YOGA: Planets = {
  ...LIBRA,
  Moon: 'Libra 20',
  Venus: 'Virgo 20',
  Mars: 'Pisces 10',
  Jupiter: 'Pisces 15',
  Saturn: 'Gemini 5',
  Rahu: 'Gemini 20',
};
const LOW: Planets = {
  Sun: 'Libra 10',
  Moon: 'Scorpio 5',
  Mars: 'Cancer 10',
  Mercury: 'Libra 15',
  Jupiter: 'Capricorn 10',
  Venus: 'Virgo 10',
  Saturn: 'Aries 10',
  Rahu: 'Taurus 10',
};
const HIGH: Planets = {
  Sun: 'Leo 10',
  Moon: 'Taurus 10',
  Mars: 'Capricorn 20',
  Mercury: 'Virgo 10',
  Jupiter: 'Cancer 5',
  Venus: 'Pisces 10',
  Saturn: 'Libra 20',
  Rahu: 'Aries 10',
};
const SIGNS = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];

/** The 9 review charts, then 5 planet sets x (12 lagnas + birth time unknown). */
const CHARTS: readonly (readonly [string, FactsSource])[] = [
  ...REVIEW_CHARTS.map((c) => [c.id, reviewFacts(c.id)] as const),
  ...(
    [
      ['LIBRA', LIBRA],
      ['H1', H1],
      ['YOGA', YOGA],
      ['LOW', LOW],
      ['HIGH', HIGH],
    ] as const
  ).flatMap(([name, planets]) =>
    [...SIGNS.map((s) => `${s} 10`), null].map(
      (lagna) => [`${name} ${String(lagna)}`, positionsChart({ lagna, planets })] as const,
    ),
  ),
];

/** What a rule gives in one frame, without its identity: facts and base facts per match. */
function outcome(r: Rule, f: FactsSource, frame: Frame): unknown {
  const out = r.evaluate(factsView(snapshotAt(f, Date.parse(f.resolved.utc))), frame);
  if (isInsufficient(out)) return out;
  return out.map((m) => ({ facts: m.facts, baseFacts: m.baseFacts }));
}

describe('V3/semantic/twins/equivalence-1', () => {
  it('the chart set is the 10 review charts and the 65 health charts', () => {
    expect(REVIEW_CHARTS).toHaveLength(10);
    expect(CHARTS).toHaveLength(10 + 65);
  });

  it('every rule whose id matches a rule of the domain it copies is a registered twin', () => {
    const registered = new Set(PAIRS.map(([, t]) => t));
    const unregistered = RULES.filter((r) => {
      const from = ORIGIN[r.domain];
      return (
        from !== undefined &&
        !registered.has(r.id) &&
        !NOT_TWINS.has(r.id) &&
        RULES.some((o) => o.domain === from && tail(o.id) === tail(r.id))
      );
    }).map((r) => r.id);
    expect(unregistered).toEqual([]);
  });

  it.each(PAIRS)('%s and its twin %s differ only in identity', (a, b) => {
    const o = rule(a);
    const t = rule(b);
    expect(ORIGIN[t.domain]).toBe(o.domain);
    expect(tail(t.id)).toBe(tail(o.id));
    const shape = (r: Rule) => ({
      family: r.family,
      kind: r.kind,
      precedence: r.precedence,
      direction: r.direction,
      exceptionOf: r.exceptionOf === undefined ? undefined : tail(r.exceptionOf),
    });
    // The provenance locator is identity: health's benefic aspect leads with BPHS 11.14
    // (section 13.2) where personality cites 12.4.
    expect(shape(t)).toEqual(shape(o));
    // The twin's exception points into its own domain, not back at the rule it copies.
    for (const r of [o, t])
      if (r.exceptionOf !== undefined) expect(r.exceptionOf.split('.')[0], r.id).toBe(r.domain);
    // children's benefic-in-5th alone is also read in the D7 frame (owner O10).
    const extra = o.frames.filter((f) => !t.frames.includes(f));
    expect(extra).toEqual(a === 'children.bhava.benefic-in-5th' ? ['D7'] : []);
    expect(t.frames.filter((f) => !o.frames.includes(f))).toEqual([]);
  });

  it.each(PAIRS)('%s and its twin %s give the same facts and base facts per frame', (a, b) => {
    const o = rule(a);
    const t = rule(b);
    let fired = 0;
    for (const [label, f] of CHARTS)
      for (const frame of t.frames) {
        const x = outcome(o, f, frame);
        expect(outcome(t, f, frame), `${label} ${frame}`).toEqual(x);
        if (Array.isArray(x)) fired += x.length;
      }
    // The comparison is not vacuous: the pair matches somewhere in the set.
    expect(fired).toBeGreaterThan(0);
  });
});
