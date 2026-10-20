/** Family evaluation: decision-tables.md section 2 (precedence, exceptions, insufficient, independence). */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import type { RuleMatch, UnevaluatedRule } from '../src/index.js';
import { evaluateFamily, resolveExceptions, splitSameGraha } from '../src/index.js';
import { m } from './helpers.js';

const fam = (matches: RuleMatch[], unevaluated: UnevaluatedRule[] = []) =>
  evaluateFamily({ family: 'bhavesh', frame: 'lagna', matches, unevaluated });
const ids = (ms: readonly RuleMatch[] | undefined) => (ms ?? []).map((x) => x.ruleId);
const unev = (ruleId: string, precedence: UnevaluatedRule['precedence']): UnevaluatedRule => ({
  ruleId,
  precedence,
  missing: ['strength.shadbala'],
  code: 'FACT_NOT_COMPUTED',
});

describe('section 2 step 3: precedence ladder', () => {
  it('no matches -> n/a', () => {
    const r = fam([]);
    expect(r.verdict.state).toBe('n/a');
    expect(r.decidingRung).toBeUndefined();
  });

  it('one supports -> favourable; one afflicts -> challenging', () => {
    expect(fam([m('a', 'dignity', 'supports', ['Mars'])]).verdict.state).toBe('favourable');
    expect(fam([m('a', 'dignity', 'afflicts', ['Mars'])]).verdict.state).toBe('challenging');
  });

  it('ten aspect afflictions cannot outvote one dignity support; lower rungs stay in because', () => {
    const aspects = ['Sun', 'Saturn', 'Rahu', 'Ketu', 'Mars'].flatMap((g, i) => [
      m(`asp-${String(i)}a`, 'aspect', 'afflicts', [g as 'Sun']),
      m(`asp-${String(i)}b`, 'aspect', 'afflicts', [g as 'Sun']),
    ]);
    const r = fam([...aspects, m('dig', 'dignity', 'supports', ['Venus'])]);
    expect(r.verdict.state).toBe('favourable');
    expect(r.decidingRung).toBe('dignity');
    expect(r.verdict.because).toHaveLength(11);
  });

  it('independent disagreement on the deciding rung -> mixed, no conflict', () => {
    const r = fam([
      m('jup', 'aspect', 'supports', ['Jupiter']),
      m('sat', 'aspect', 'afflicts', ['Saturn']),
    ]);
    expect(r.verdict.state).toBe('mixed');
    expect(r.diagnostics).toEqual([]);
  });

  it('PIN: non-independent disagreement -> still mixed, plus RULE_CONFLICT naming both rules', () => {
    const r = fam([
      m('venus-own', 'dignity', 'supports', ['Venus']),
      m('venus-bad', 'dignity', 'afflicts', ['Venus', 'Mars']),
    ]);
    expect(r.verdict.state).toBe('mixed');
    expect(r.diagnostics).toHaveLength(1);
    expect(r.diagnostics[0]?.code).toBe('RULE_CONFLICT');
    expect(r.diagnostics[0]?.message).toContain('venus-bad@1 vs venus-own@1');
  });

  it('PIN: the frame anchor is not a base fact (section 2.1): (Lagna, D1) shared does not make two lagna-frame matches dependent', () => {
    const r = fam([
      m('a', 'aspect', 'supports', ['Lagna', 'Jupiter']),
      m('b', 'aspect', 'afflicts', ['Lagna', 'Saturn']),
    ]);
    expect(r.diagnostics).toEqual([]);
    // ...but in the Moon frame the anchor is the Moon, so (Lagna, D1) does count there
    const moon = evaluateFamily({
      family: 'bhava',
      frame: 'moon',
      matches: [
        m('a', 'aspect', 'supports', ['Moon', 'Jupiter'], { frame: 'moon', family: 'bhava' }),
        m('b', 'aspect', 'afflicts', ['Moon', 'Saturn'], { frame: 'moon', family: 'bhava' }),
      ],
    });
    expect(moon.diagnostics).toEqual([]);
  });

  it('section 2 step 4: a rung holding only modifies is skipped; nothing else -> n/a', () => {
    expect(fam([m('mod', 'dignity', 'modifies', ['Mars'])]).verdict.state).toBe('n/a');
    const r = fam([
      m('mod', 'dignity', 'modifies', ['Mars']),
      m('pl', 'placement', 'afflicts', ['Mars']),
    ]);
    expect(r.verdict.state).toBe('challenging');
    expect(r.decidingRung).toBe('placement');
  });
});

describe('section 2 step 2: exceptions', () => {
  it('V3/semantic/marriage/cancellation-1 (section 6.6): modifies cancels debilitation, the next rung decides', () => {
    const r = fam([
      m('marriage.bhavesh.7th-lord-debilitated', 'dignity', 'afflicts', ['Mars']),
      m('neecha-bhanga', 'exception', 'modifies', ['Mars', 'Moon'], {
        exceptionOf: 'marriage.bhavesh.7th-lord-debilitated@1',
      }),
      m('kendra', 'placement', 'supports', ['Mars']),
    ]);
    expect(r.verdict.state).toBe('favourable');
    expect(r.decidingRung).toBe('placement');
    expect(ids(r.verdict.overriddenBy)).toEqual(['marriage.bhavesh.7th-lord-debilitated']);
    // the modifier stays visible but never decides
    expect(ids(r.verdict.because)).toEqual(['neecha-bhanga', 'kendra']);
  });

  it('V3/semantic/marriage/combust-own-sign-1: own sign overridden, combustion decides on the exception rung', () => {
    const r = fam([
      m('marriage.bhavesh.7th-lord-own-or-exalted', 'dignity', 'supports', ['Venus']),
      m('marriage.bhavesh.7th-lord-combust', 'exception', 'afflicts', ['Venus', 'Sun'], {
        exceptionOf: 'marriage.bhavesh.7th-lord-own-or-exalted@1',
      }),
      m('kendra', 'placement', 'supports', ['Venus']),
    ]);
    expect(r.verdict.state).toBe('challenging');
    expect(r.decidingRung).toBe('exception');
    expect(ids(r.verdict.overriddenBy)).toEqual(['marriage.bhavesh.7th-lord-own-or-exalted']);
  });

  it('an exception whose target did not fire still decides from the exception rung', () => {
    const r = fam([
      m('combust', 'exception', 'afflicts', ['Venus', 'Sun'], { exceptionOf: 'own@1' }),
      m('kendra', 'placement', 'supports', ['Venus']),
    ]);
    expect(r.verdict.state).toBe('challenging');
    expect(r.verdict.overriddenBy).toBeUndefined();
  });

  it('PIN: exceptionOf names `<ruleId>@<version>`; a bare id or another version cancels nothing', () => {
    const own = m('own', 'dignity', 'supports', ['Venus']);
    expect(
      fam([own, m('x', 'exception', 'modifies', ['Sun'], { exceptionOf: 'own' })]).verdict.state,
    ).toBe('favourable');
    expect(
      fam([own, m('x', 'exception', 'modifies', ['Sun'], { exceptionOf: 'own@2' })]).verdict.state,
    ).toBe('favourable');
    expect(
      fam([own, m('x', 'exception', 'modifies', ['Sun'], { exceptionOf: 'own@1' })]).verdict.state,
    ).toBe('n/a');
  });

  it('PIN: chains resolve as a fixed point: A cancels B, so B cannot cancel C', () => {
    const c = m('C', 'dignity', 'afflicts', ['Mars']);
    const b = m('B', 'exception', 'modifies', ['Moon'], { exceptionOf: 'C@1' });
    const a = m('A', 'exception', 'modifies', ['Jupiter'], { exceptionOf: 'B@1' });
    for (const order of [
      [a, b, c],
      [c, b, a],
      [b, c, a],
    ]) {
      const res = resolveExceptions(order);
      expect(ids(res.overridden)).toEqual(['B']);
      expect(fam(order).verdict.state).toBe('challenging');
    }
  });

  it('PIN: a cycle of exceptions removes nothing and raises RULE_CONFLICT', () => {
    const a = m('A', 'exception', 'afflicts', ['Mars'], { exceptionOf: 'B@1' });
    const b = m('B', 'exception', 'afflicts', ['Moon'], { exceptionOf: 'A@1' });
    const r = fam([a, b]);
    expect(r.verdict.overriddenBy).toBeUndefined();
    expect(r.verdict.state).toBe('challenging');
    expect(r.diagnostics.map((d) => d.code)).toEqual(['RULE_CONFLICT']);
  });
});

describe('section 2 step 1: insufficient', () => {
  it('an unevaluated rule at the deciding rung -> insufficient', () => {
    const r = fam([m('own', 'dignity', 'supports', ['Mars'])], [unev('strength', 'dignity')]);
    expect(r.verdict.state).toBe('insufficient');
    expect(r.verdict.unevaluated).toHaveLength(1);
  });

  it('an unevaluated rule above the deciding rung -> insufficient', () => {
    expect(
      fam([m('pl', 'placement', 'supports', ['Mars'])], [unev('x', 'exception')]).verdict.state,
    ).toBe('insufficient');
  });

  it('V3/semantic/personality/insufficient-below-rung-1: unevaluated aspect rule below a dignity verdict -> favourable, listed', () => {
    const r = fam([m('own', 'dignity', 'supports', ['Moon'])], [unev('asp', 'aspect')]);
    expect(r.verdict.state).toBe('favourable');
    expect(r.verdict.unevaluated?.map((u) => u.ruleId)).toEqual(['asp']);
  });

  it('no deciding rung: every unevaluated rule counts, even on the lowest rung', () => {
    expect(fam([], [unev('asp', 'aspect')]).verdict.state).toBe('insufficient');
    expect(
      fam([m('mod', 'dignity', 'modifies', ['Mars'])], [unev('asp', 'aspect')]).verdict.state,
    ).toBe('insufficient');
  });

  it('PIN: insufficient wins over mixed when an unevaluated rule sits at the deciding rung', () => {
    const r = fam(
      [m('jup', 'aspect', 'supports', ['Jupiter']), m('sat', 'aspect', 'afflicts', ['Saturn'])],
      [unev('asp', 'aspect')],
    );
    expect(r.verdict.state).toBe('insufficient');
  });
});

describe('section 2.2: same graha as lord and karaka', () => {
  it('karaka matches overlapping a bhavesh match in the same frame move to countedUnder', () => {
    const lordOwn = m('lord-own', 'dignity', 'supports', ['Venus']);
    const karakaOwn = m('k-own', 'dignity', 'supports', ['Venus'], { family: 'karaka' });
    const seventhFromVenus = m('k-7th', 'placement', 'supports', ['Jupiter'], { family: 'karaka' });
    const otherFrame = m('k-moon', 'dignity', 'supports', ['Venus'], {
      family: 'karaka',
      frame: 'moon',
    });
    const s = splitSameGraha([karakaOwn, seventhFromVenus, otherFrame], [lordOwn]);
    expect(ids(s.countedUnder)).toEqual(['k-own']);
    expect(ids(s.kept)).toEqual(['k-7th', 'k-moon']);
  });

  it('PIN: the frame anchor does not create an overlap', () => {
    const s = splitSameGraha(
      [m('k', 'aspect', 'supports', ['Lagna', 'Jupiter'], { family: 'karaka' })],
      [m('l', 'dignity', 'supports', ['Lagna', 'Mars'])],
    );
    expect(s.countedUnder).toEqual([]);
  });
});

// ------------------------------------------------------------------ properties

const GR = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;
const arbMatch = fc
  .record({
    id: fc.constantFrom('r1', 'r2', 'r3', 'r4', 'r5', 'r6'),
    precedence: fc.constantFrom('exception', 'dignity', 'placement', 'aspect'),
    direction: fc.constantFrom('supports', 'afflicts', 'modifies'),
    grahas: fc.subarray([...GR], { minLength: 1, maxLength: 3 }),
    target: fc.constantFrom('r1@1', 'r2@1', 'r3@1', 'r4@1', 'r5@1', 'r6@1'),
  })
  .map((x) =>
    m(x.id, x.precedence as 'dignity', x.direction as 'supports', x.grahas, {
      exceptionOf: x.target,
    }),
  );
const arbUnev = fc
  .record({
    id: fc.constantFrom('u1', 'u2'),
    precedence: fc.constantFrom('exception', 'dignity', 'placement', 'aspect'),
  })
  .map((x) => unev(x.id, x.precedence as 'dignity'));

describe('properties', () => {
  it('family evaluation is independent of the order of its input matches', () => {
    fc.assert(
      fc.property(
        fc
          .array(arbMatch, { maxLength: 8 })
          .chain((ms) =>
            fc.tuple(fc.constant(ms), fc.shuffledSubarray(ms, { minLength: ms.length })),
          ),
        fc.array(arbUnev, { maxLength: 2 }),
        ([matches, shuffled], unevaluated) => {
          const a = fam(matches, unevaluated);
          const b = fam(shuffled, [...unevaluated].reverse());
          expect(b.verdict).toEqual(a.verdict);
          expect(b.decidingRung).toEqual(a.decidingRung);
          expect(b.diagnostics).toEqual(a.diagnostics);
        },
      ),
      { numRuns: 500 },
    );
  });

  it('a family never grows its influence with rule count: duplicating every match changes nothing', () => {
    fc.assert(
      fc.property(fc.array(arbMatch, { maxLength: 6 }), (matches) => {
        expect(fam([...matches, ...matches]).verdict.state).toBe(fam(matches).verdict.state);
      }),
      { numRuns: 300 },
    );
  });
});
