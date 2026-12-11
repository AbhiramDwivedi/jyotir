/**
 * Assertions added after the first StrykerJS run: each pins behaviour a
 * surviving mutant showed was unchecked (diagnostic content, omitted optional
 * fields, tie-breaks, partial overlaps, validator details).
 */
import { describe, expect, it } from 'vitest';
import type { RuleMatch, TableContext } from '../src/index.js';
import {
  MARRIAGE_TABLE,
  PERSONALITY_TABLE,
  anchorKey,
  applyVargottama,
  compareMatches,
  compareUnevaluated,
  decide,
  evaluateFamily,
  factsView,
  holds,
  snapshotAt,
  splitSameGraha,
  validateTable,
} from '../src/index.js';
import { SIGN, chart, m } from './helpers.js';

describe('decision engine diagnostics', () => {
  it('a missing input fails with INVALID_INPUT naming every missing symbol', () => {
    const r = decide(MARRIAGE_TABLE, {
      lagnaAvailable: true,
      inputs: { B: 'n/a', L: 'n/a' },
    } as unknown as TableContext<'B' | 'L' | 'K' | 'N'>);
    expect(r).toEqual({
      ok: false,
      diagnostics: [
        {
          code: 'INVALID_INPUT',
          severity: 'error',
          message: 'marriage@0.4.0-draft: inputs missing: K, N',
        },
      ],
    });
  });
  it('no matching row fails with INVALID_INPUT and the context', () => {
    const t = {
      ...PERSONALITY_TABLE,
      rows: [PERSONALITY_TABLE.rows[0]],
    } as unknown as typeof PERSONALITY_TABLE;
    const ctx = {
      lagnaAvailable: true,
      inputs: { B: 'n/a', L: 'n/a', K: 'n/a', Y: 'n/a' },
    } as const;
    expect(decide(t, ctx)).toEqual({
      ok: false,
      diagnostics: [
        {
          code: 'INVALID_INPUT',
          severity: 'error',
          message: `personality@0.5.0-draft: no row matches ${JSON.stringify(ctx)}`,
        },
      ],
    });
  });
  it('a decision carries no diagnostics', () => {
    const r = decide(PERSONALITY_TABLE, {
      lagnaAvailable: true,
      inputs: { B: 'n/a', L: 'n/a', K: 'n/a', Y: 'n/a' },
    });
    expect(r.diagnostics).toEqual([]);
  });
  it('condition primitives', () => {
    const ctx = { lagnaAvailable: true, inputs: { A: 'mixed', B: 'n/a' } } as const;
    expect(holds({ op: 'otherwise' }, ctx)).toBe(true);
    expect(holds({ op: 'in', input: 'A', states: ['mixed'] }, ctx)).toBe(true);
    expect(holds({ op: 'in', input: 'A', states: ['n/a'] }, ctx)).toBe(false);
    expect(holds({ op: 'lagnaUnavailable' }, ctx)).toBe(false);
    expect(
      holds({ op: 'count', inputs: ['A', 'B'], states: ['mixed', 'n/a'], min: 2, max: 2 }, ctx),
    ).toBe(true);
    expect(holds({ op: 'count', inputs: ['A', 'B'], states: ['mixed'], min: 2, max: 2 }, ctx)).toBe(
      false,
    );
    expect(holds({ op: 'and', all: [] }, ctx)).toBe(true);
  });
});

describe('family diagnostics and optional fields', () => {
  it('RULE_CONFLICT for a cycle: warning, message and data name the rules', () => {
    const a = m('A', 'exception', 'afflicts', ['Mars'], { exceptionOf: 'B@1' });
    const b = m('B', 'exception', 'afflicts', ['Moon'], { exceptionOf: 'A@1' });
    const r = evaluateFamily({ family: 'bhavesh', frame: 'lagna', matches: [b, a] });
    expect(r.diagnostics).toEqual([
      {
        code: 'RULE_CONFLICT',
        severity: 'warning',
        message: 'exceptions form a cycle: A@1, B@1',
        data: { rules: 'A@1,B@1' },
      },
    ]);
  });
  it('RULE_CONFLICT for non-independent disagreement carries rules, family and frame', () => {
    const r = evaluateFamily({
      family: 'karaka',
      frame: 'moon',
      matches: [
        m('x', 'dignity', 'supports', ['Venus'], { family: 'karaka', frame: 'moon' }),
        m('y', 'dignity', 'afflicts', ['Venus'], { family: 'karaka', frame: 'moon' }),
      ],
    });
    expect(r.diagnostics).toEqual([
      {
        code: 'RULE_CONFLICT',
        severity: 'warning',
        message: 'non-independent matches disagree on the dignity rung: x@1 vs y@1',
        data: { rules: 'x@1 vs y@1', family: 'karaka', frame: 'moon' },
      },
    ]);
  });
  it('a resolved chain raises no diagnostic', () => {
    const c = m('C', 'dignity', 'afflicts', ['Mars']);
    const b = m('B', 'exception', 'modifies', ['Moon'], { exceptionOf: 'C@1' });
    const a = m('A', 'exception', 'modifies', ['Jupiter'], { exceptionOf: 'B@1' });
    expect(
      evaluateFamily({ family: 'bhavesh', frame: 'lagna', matches: [a, b, c] }).diagnostics,
    ).toEqual([]);
  });
  it('a non-exception match is never an attacker, whatever it carries', () => {
    const own = m('own', 'dignity', 'supports', ['Venus']);
    const rogue = {
      ...m('r', 'aspect', 'afflicts', ['Sun']),
      exceptionOf: 'own@1',
    } as unknown as RuleMatch;
    const r = evaluateFamily({ family: 'bhavesh', frame: 'lagna', matches: [own, rogue] });
    expect(r.verdict.overriddenBy).toBeUndefined();
    expect(r.verdict.state).toBe('favourable');
  });
  it('omitted inputs give a minimal verdict: no optional fields, mergedFrames []', () => {
    const r = evaluateFamily({
      family: 'bhava',
      frame: 'lagna',
      matches: [m('a', 'aspect', 'supports', ['Jupiter'])],
    });
    expect(r.verdict).toEqual({
      family: 'bhava',
      frame: 'lagna',
      mergedFrames: [],
      state: 'favourable',
      because: [m('a', 'aspect', 'supports', ['Jupiter'])],
    });
  });
  it('empty optional inputs are omitted too; vargottama is de-duplicated and sorted', () => {
    const r = evaluateFamily({
      family: 'karaka',
      frame: 'lagna',
      matches: [],
      unevaluated: [],
      countedUnder: [],
      vargottama: [],
      mergedFrames: ['moon'],
    });
    expect(Object.keys(r.verdict).sort()).toEqual([
      'because',
      'family',
      'frame',
      'mergedFrames',
      'state',
    ]);
    expect(r.verdict.mergedFrames).toEqual(['moon']);
    const v = evaluateFamily({
      family: 'karaka',
      frame: 'lagna',
      matches: [],
      vargottama: ['Venus', 'Mars', 'Venus'],
    });
    expect(v.verdict.vargottama).toEqual(['Mars', 'Venus']);
  });
});

describe('canonical ordering', () => {
  it('ties on rung and id break on version, frame, direction, base facts, facts, exceptionOf', () => {
    const a = m('r', 'exception', 'afflicts', ['Mars'], { exceptionOf: 'a@1' });
    const b = m('r', 'exception', 'afflicts', ['Mars'], { exceptionOf: 'b@1' });
    expect(compareMatches(a, b)).toBeLessThan(0);
    expect(compareMatches(b, a)).toBeGreaterThan(0);
    expect(compareMatches(a, a)).toBe(0);
    const plain = m('r', 'dignity', 'afflicts', ['Mars']);
    expect(compareMatches(plain, { ...plain })).toBe(0);
    expect(compareMatches(plain, { ...plain, ruleVersion: 2 })).toBeLessThan(0);
    expect(compareMatches(plain, { ...plain, frame: 'moon' })).toBeLessThan(0);
    expect(compareMatches(plain, { ...plain, direction: 'supports' })).toBeLessThan(0);
    expect(compareMatches(plain, m('r', 'dignity', 'afflicts', ['Venus']))).toBeLessThan(0);
    expect(compareMatches(plain, { ...plain, facts: [{ path: 'x', value: 1 }] })).toBeLessThan(0);
  });
  it('unevaluated rules order by rung, id, code, then missing paths', () => {
    const u = {
      ruleId: 'u',
      precedence: 'dignity',
      missing: ['a', 'b'],
      code: 'FACT_NOT_COMPUTED',
    } as const;
    expect(compareUnevaluated(u, { ...u, missing: ['a', 'c'] })).toBeLessThan(0);
    expect(compareUnevaluated(u, { ...u, missing: ['ab'] })).toBeLessThan(0);
    expect(compareUnevaluated(u, { ...u, code: 'TIME_UNKNOWN' })).toBeLessThan(0);
    expect(compareUnevaluated(u, { ...u })).toBe(0);
  });
  it('frame anchors', () => {
    expect(['lagna', 'moon', 'D9', 'D10'].map((f) => anchorKey(f as 'lagna'))).toEqual([
      'Lagna/D1',
      'Moon/D1',
      'Lagna/D9',
      'Lagna/D10',
    ]);
  });
});

describe('same graha: partial overlaps', () => {
  it('one overlapping bhavesh match among several is enough; one shared base fact is enough', () => {
    const k = m('k', 'dignity', 'supports', ['Venus', 'Jupiter'], { family: 'karaka' });
    const s = splitSameGraha(
      [k],
      [m('l1', 'dignity', 'supports', ['Mars']), m('l2', 'placement', 'supports', ['Venus'])],
    );
    expect(s.countedUnder.map((x) => x.ruleId)).toEqual(['k']);
  });
});

describe('vargottama: what counts as the D9 dignity match', () => {
  const view = () => {
    const f = chart({
      lagna: SIGN.Libra,
      planets: { Venus: { sign: SIGN.Taurus, dignity: 'own' } },
      d9: { signs: { Venus: SIGN.Taurus } },
    });
    return factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
  };
  it('only D9-frame, dignity-rung matches with (graha, D9) among several base facts are dropped', () => {
    const multi = m('multi', 'dignity', 'supports', ['Jupiter', 'Venus'], {
      frame: 'D9',
      family: 'karaka',
      varga: 'D9',
    });
    const d1Fact = m('d1fact', 'dignity', 'supports', ['Venus'], {
      frame: 'D9',
      family: 'karaka',
      varga: 'D1',
    });
    const lagnaFrame = m('lagnaframe', 'dignity', 'supports', ['Venus'], {
      frame: 'lagna',
      family: 'karaka',
      varga: 'D9',
    });
    const r = applyVargottama(view(), [], [multi, d1Fact, lagnaFrame], {});
    expect(r.droppedD9.map((x) => x.ruleId)).toEqual(['multi']);
    expect(r.keptD9.map((x) => x.ruleId)).toEqual(['d1fact', 'lagnaframe']);
  });
  it('the added match records its facts', () => {
    const ref = {
      ruleId: 'v',
      ruleVersion: 1,
      provenance: { ruleId: 'v', ruleVersion: 1, locator: 'T', reviewStatus: 'draft' },
    } as const;
    const r = applyVargottama(view(), [{ family: 'karaka', graha: 'Venus' }], [], { karaka: ref });
    expect(r.added[0]?.facts).toEqual([
      { path: 'vargas.D9.vargottama', value: 'Venus' },
      { path: 'planets.Venus.dignity', value: 'own' },
    ]);
  });
});

describe('validator details', () => {
  const pick = (xs: readonly { inputs: object }[], inputs: object, lagna = true) =>
    xs.some((x) => JSON.stringify(x) === JSON.stringify({ lagnaAvailable: lagna, inputs }));
  it('mixed without contradiction: one-sided favourable counts, fav + chal does not', () => {
    const t = {
      ...PERSONALITY_TABLE,
      rows: [PERSONALITY_TABLE.rows[9]],
    } as unknown as typeof PERSONALITY_TABLE;
    const r = validateTable(t);
    expect(
      pick(r.mixedWithoutContradiction, { B: 'favourable', L: 'n/a', K: 'n/a', Y: 'n/a' }),
    ).toBe(true);
    expect(
      pick(r.mixedWithoutContradiction, { B: 'favourable', L: 'challenging', K: 'n/a', Y: 'n/a' }),
    ).toBe(false);
    expect(pick(r.mixedWithoutContradiction, { B: 'mixed', L: 'n/a', K: 'n/a', Y: 'n/a' })).toBe(
      false,
    );
    expect(r.tailOrderOk).toBe(false);
  });
  it('insufficient leak with the lagna available; asymmetry entries always have a mirror state', () => {
    const t = {
      ...PERSONALITY_TABLE,
      rows: PERSONALITY_TABLE.rows.filter((x) => x.id !== 'PER-01'),
    } as unknown as typeof PERSONALITY_TABLE;
    const r = validateTable(t);
    expect(pick(r.insufficientLeaks, { B: 'insufficient', L: 'n/a', K: 'n/a', Y: 'n/a' })).toBe(
      true,
    );
    // mirrors that no row covers are not reported as asymmetric (they are uncovered)
    const only02 = {
      ...PERSONALITY_TABLE,
      rows: [PERSONALITY_TABLE.rows[2]],
    } as unknown as typeof PERSONALITY_TABLE;
    expect(validateTable(only02).asymmetric).toEqual([]);
    const with99 = {
      ...PERSONALITY_TABLE,
      rows: [PERSONALITY_TABLE.rows[2], PERSONALITY_TABLE.rows[9]],
    } as unknown as typeof PERSONALITY_TABLE;
    expect(validateTable(with99).asymmetric).toContainEqual({
      ctx: {
        lagnaAvailable: true,
        inputs: { B: 'favourable', L: 'favourable', K: 'favourable', Y: 'favourable' },
      },
      state: 'favourable',
      mirrorState: 'mixed',
    });
  });
  it('tail order needs the four fallbacks in order and otherwise last', () => {
    const rows = PERSONALITY_TABLE.rows;
    const swapped = {
      ...PERSONALITY_TABLE,
      rows: [...rows.slice(0, 7), rows[8], rows[7], rows[9]],
    } as unknown as typeof PERSONALITY_TABLE;
    expect(validateTable(swapped).tailOrderOk).toBe(false);
    const last = rows[9];
    if (!last) throw new Error('fixture');
    const notOtherwise = {
      ...PERSONALITY_TABLE,
      rows: [...rows.slice(0, 9), { ...last, when: { op: 'and', all: [] } }],
    } as unknown as typeof PERSONALITY_TABLE;
    expect(validateTable(notOtherwise).tailOrderOk).toBe(false);
  });
  it('a classical row without a principle is reported', () => {
    const rows = PERSONALITY_TABLE.rows.map((x) =>
      x.id === 'PER-02' ? { ...x, principle: [] } : x,
    );
    expect(
      validateTable({ ...PERSONALITY_TABLE, rows } as unknown as typeof PERSONALITY_TABLE)
        .rowsWithoutBasis,
    ).toEqual(['PER-02']);
  });
  it('overlaps are sorted by row then shadowing row', () => {
    const o = validateTable(PERSONALITY_TABLE).overlaps.map((x) => x.row + x.shadowedBy);
    expect(o).toEqual([...o].sort());
    expect(validateTable(PERSONALITY_TABLE).firesFor['PER-97']).toBe(1);
  });
});
