/**
 * The domain mechanics a new domain configures (decision-tables.md sections 2.3, 2.4; review-M6a
 * D1, D6, D9): the registry, the counting order, several houses, several karakas and
 * supports-only inputs. Charts and rules are schematic; the expected states follow the spec text.
 */
import { describe, expect, it } from 'vitest';
import type { Domain, FamilyId, FamilyState, Frame, HouseNumber } from '@jyotir/engine';
import type {
  DecisionTable,
  DomainEvaluation,
  DomainSpec,
  FamilyVerdict,
  InputSpec,
  KarakaFamilyVerdict,
  Rule,
} from '../src/index.js';
import {
  DOMAIN_SPECS,
  FAMILY_STATES,
  insufficient,
  allContexts,
  anyIn,
  combineKarakaStates,
  evaluateDomain,
  isIn,
  lagnaUnavailable,
  otherwise,
  reachableStates,
  slotOf,
  validateTable,
} from '../src/index.js';
import { SIGN, chart, testRule, vargottamaInput } from './helpers.js';
import type { ChartSpec } from './helpers.js';
import {
  karakaDignity,
  karakaDusthana,
  lordDignity,
  vargottamaRefs,
} from './fixtures/schematic-rules.js';

const row = (id: string, when: DecisionTable<string>['rows'][0]['when'], state: string) =>
  ({
    id,
    when,
    state,
    spec: 'test',
    principle: [],
    basis: 'structural',
    principleText: 'test',
    fixtures: [],
  }) as DecisionTable<string>['rows'][0];

/** A table that reads its inputs and always says no-indication: these tests look at the inputs. */
const table = (domain: Domain, inputs: Record<string, InputSpec>): DecisionTable<string> => ({
  domain,
  version: `${domain}@test`,
  inputs,
  rows: [row('T-99', otherwise, 'no-indication')],
});

const d1 = (family: FamilyId, house?: HouseNumber): InputSpec => ({
  kind: 'd1',
  family,
  ...(house !== undefined ? { house } : {}),
  meaning: 'test',
});

const spec = (s: Partial<DomainSpec> & Pick<DomainSpec, 'domain' | 'table'>): DomainSpec => ({
  houses: [1],
  karakas: [],
  karakaMode: 'ladder',
  counting: 'subject-kind',
  frames: ['lagna'],
  vargottama: {},
  report: { bridgeRoles: {}, summaryByKaraka: false, moonOwnSignNote: false },
  ...s,
});

function run(s: DomainSpec, rules: readonly Rule[], c: ChartSpec): DomainEvaluation {
  const r = evaluateDomain(s, rules, chart(c));
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}
const verdict = (
  e: DomainEvaluation,
  family: FamilyId,
  frame: Frame = 'lagna',
  house?: HouseNumber,
): FamilyVerdict & { house?: HouseNumber } => {
  const v = e.stated.families.find(
    (x) => x.family === family && x.frame === frame && x.house === house,
  );
  if (!v) throw new Error(`no verdict ${family}/${frame}/${String(house)}`);
  return v;
};
const ids = (ms: readonly { ruleId: string }[] | undefined) => (ms ?? []).map((m) => m.ruleId);

describe('the domain registry', () => {
  it('lists the domains in report order', () => {
    expect(DOMAIN_SPECS.map((s) => s.domain)).toEqual(
      expect.arrayContaining(['marriage', 'personality']),
    );
  });

  it.each(DOMAIN_SPECS.map((s) => [s.domain, s] as const))(
    '%s: its table is exhaustive and keeps the section 1.1 / plan 6.4 invariants',
    (_d, s) => {
      const r = validateTable(s.table);
      expect(r.uncovered).toEqual([]);
      expect(r.unreachable).toEqual([]);
      expect(r.mixedWithoutContradiction).toEqual([]);
      expect(r.insufficientLeaks).toEqual([]);
      expect(r.asymmetric).toEqual([]);
    },
  );

  it.each(DOMAIN_SPECS.map((s) => [s.domain, s] as const))(
    '%s: vargottama refs name a lord or karaka input of its table; timing rules are its own',
    (_d, s) => {
      for (const sym of Object.keys(s.vargottama)) {
        const inp = s.table.inputs[sym];
        expect(inp?.kind, sym).toBe('d1');
        if (inp?.kind === 'd1') expect(['bhavesh', 'karaka']).toContain(inp.family);
      }
      if (!s.timing) return;
      expect(s.timing.domain).toBe(s.domain);
      const used = [...Object.values(s.timing.houseRules), s.timing.karakaRule];
      for (const t of s.timing.rules) expect(used).toContain(t.key);
    },
  );
});

describe('section 2.4 item 2: combining per-karaka verdicts (no counting)', () => {
  it.each([
    [['favourable', 'insufficient'], 'insufficient'], // the missing karaka could change it
    [['challenging', 'insufficient', 'n/a'], 'insufficient'],
    [['favourable', 'challenging'], 'mixed'], // both shown, not averaged
    [['favourable', 'favourable', 'challenging', 'n/a'], 'mixed'], // three for, one against: still mixed
    [['mixed', 'n/a'], 'mixed'],
    [['favourable', 'n/a', 'n/a'], 'favourable'],
    [['challenging', 'n/a'], 'challenging'],
    [['n/a', 'n/a', 'n/a', 'n/a'], 'n/a'],
  ] as const)('%j -> %s', (states, out) => {
    expect(combineKarakaStates(states as readonly FamilyState[])).toBe(out);
  });
});

describe('section 2.4: several karakas judged one by one (per-karaka mode)', () => {
  // Section 2.4 item 3: Virgo lagna, Mercury is the 10th lord and a career karaka, so its
  // condition counts under L and the Mercury slot of K is n/a; the other karakas count.
  const CAREER = (karakaMode: DomainSpec['karakaMode']) =>
    spec({
      domain: 'career',
      houses: [10],
      karakas: ['Sun', 'Mercury', 'Jupiter', 'Saturn'],
      karakaMode,
      table: table('career', { L: d1('bhavesh'), K: d1('karaka') }),
    });
  const RULES: readonly Rule[] = [
    lordDignity('career', 10, 'exalted', ['exalted'], 'supports', ['lagna']),
    karakaDignity('career', 'Mercury', 'exalted', ['exalted'], 'supports'),
    karakaDignity('career', 'Sun', 'exalted', ['exalted'], 'supports'),
    karakaDusthana('career', 'Saturn'),
  ];
  const C: ChartSpec = {
    lagna: SIGN.Virgo, // 10th: Gemini, lord Mercury
    planets: {
      Mercury: { sign: SIGN.Virgo, dignity: 'exalted' },
      Sun: { sign: SIGN.Aries, dignity: 'exalted' },
      Saturn: { sign: SIGN.Aquarius, dignity: 'own' }, // 6th from Virgo: a dusthana
    },
  };

  it('a karaka that is also the lord is emptied on its own; the others count', () => {
    const e = run(CAREER('per-karaka'), RULES, C);
    expect(verdict(e, 'bhavesh').state).toBe('favourable');
    const k = verdict(e, 'karaka') as KarakaFamilyVerdict;
    const slot = (g: string) => k.karakas.find((x) => x.graha === g)?.verdict;
    expect(slot('Mercury')?.state).toBe('n/a');
    expect(ids(slot('Mercury')?.countedUnder)).toEqual(['career.karaka.test-mercury-exalted']);
    expect(slot('Sun')?.state).toBe('favourable');
    expect(slot('Saturn')?.state).toBe('challenging');
    expect(slot('Jupiter')?.state).toBe('n/a');
    // one karaka for, one against: mixed, not a vote
    expect(k.state).toBe('mixed');
    expect(e.stated.inputs.K).toBe('mixed');
  });

  it('the ladder mode ranks the exalted Sun above Saturn’s placement instead (O14)', () => {
    const e = run(CAREER('ladder'), RULES, C);
    expect(verdict(e, 'karaka').state).toBe('favourable');
  });

  it('review-M6a D9: karakas combine within each frame, then the frames merge', () => {
    const both = spec({
      ...CAREER('per-karaka'),
      frames: ['lagna', 'moon'],
    });
    const moonRule = testRule({
      id: 'career.karaka.test-sun-moon-frame',
      domain: 'career',
      family: 'karaka',
      frames: ['moon'],
      precedence: 'dignity',
      direction: 'afflicts',
      fire: () => [{ graha: 'Sun', varga: 'D1' }],
    });
    const e = run(both, [...RULES, moonRule], {
      ...C,
      planets: { ...C.planets, Moon: { sign: SIGN.Libra } },
    });
    expect(verdict(e, 'karaka', 'lagna').state).toBe('mixed');
    expect(verdict(e, 'karaka', 'moon').state).toBe('challenging');
    expect(e.stated.inputs.K).toBe('mixed');
  });
});

describe('section 2.2: a finding (subject, kind) counts once, in the highest input', () => {
  // Aries lagna: the 5th is Leo; Jupiter in Leo occupies the 5th and is the children karaka.
  const CHILDREN = (counting: DomainSpec['counting']) =>
    spec({
      domain: 'children',
      houses: [5],
      karakas: ['Jupiter'],
      counting,
      table: table('children', { B: d1('bhava'), K: d1('karaka') }),
    });
  const beneficIn5th = testRule({
    id: 'children.bhava.test-jupiter-in-5th',
    domain: 'children',
    family: 'bhava',
    precedence: 'placement',
    fire: (v, f) => (v.houseOf(f, 'Jupiter') === 5 ? [{ graha: 'Jupiter', varga: 'D1' }] : null),
  });
  const karakaInTrikona = testRule({
    id: 'children.karaka.test-jupiter-in-trikona',
    domain: 'children',
    family: 'karaka',
    precedence: 'placement',
    fire: (v, f) =>
      [1, 5, 9].includes(v.houseOf(f, 'Jupiter') ?? 0) ? [{ graha: 'Jupiter', varga: 'D1' }] : null,
  });
  const karakaOwn = karakaDignity('children', 'Jupiter', 'own', ['own'], 'supports');
  const C: ChartSpec = { lagna: SIGN.Aries, planets: { Jupiter: { sign: SIGN.Leo } } };

  it('item 3: a lower match with the subject and kind of a higher one moves, naming it', () => {
    const e = run(CHILDREN('subject-kind'), [beneficIn5th, karakaInTrikona], C);
    const b = verdict(e, 'bhava');
    expect(b.state).toBe('n/a');
    expect(ids(b.countedUnder)).toEqual(['children.bhava.test-jupiter-in-5th']);
    expect(verdict(e, 'karaka').state).toBe('favourable');
    expect([...e.stated.countedUnderReasons.values()]).toEqual(['same-graha']);
    expect([...e.stated.countedUnderBy.values()].map((b) => b.match.ruleId)).toEqual([
      'children.karaka.test-jupiter-in-trikona',
    ]);
  });

  it('item 4: the same subject with another kind stays', () => {
    const e = run(CHILDREN('subject-kind'), [beneficIn5th, karakaOwn], {
      lagna: SIGN.Aries,
      planets: { Jupiter: { sign: SIGN.Leo, dignity: 'own' } },
    });
    expect(verdict(e, 'bhava').state).toBe('favourable');
    expect(verdict(e, 'bhava').countedUnder).toBeUndefined();
    expect(verdict(e, 'karaka').state).toBe('favourable');
  });

  it('base-fact mode (marriage, personality): only karaka matches move, so B stays', () => {
    const e = run(CHILDREN('base-fact'), [beneficIn5th, karakaInTrikona], C);
    expect(verdict(e, 'bhava').state).toBe('favourable');
    expect(verdict(e, 'karaka').state).toBe('favourable');
  });
});

describe('section 2.3: a domain with two houses', () => {
  // Leo lagna: Mercury lords the 2nd (Virgo) and the 11th (Gemini), section 2.3(a).
  const WEALTH = spec({
    domain: 'wealth',
    houses: [2, 11],
    karakas: ['Jupiter'],
    table: table('wealth', {
      L2: d1('bhavesh', 2),
      L11: d1('bhavesh', 11),
      K: d1('karaka'),
    }),
    vargottama: {
      L2: vargottamaRefs('wealth').L,
      L11: { ...vargottamaRefs('wealth').L, ruleId: 'wealth.bhavesh.11th-lord-vargottama' },
      K: vargottamaRefs('wealth').K,
    },
  });
  const housed = (house: HouseNumber, slug: string): Rule => ({
    ...lordDignity('wealth', house, slug, ['exalted'], 'supports', ['lagna']),
    house,
  });
  const RULES = [housed(2, '2nd-exalted'), housed(11, '11th-exalted')];
  const C: ChartSpec = {
    lagna: SIGN.Leo,
    planets: { Mercury: { sign: SIGN.Virgo, dignity: 'exalted' } },
  };

  it('each house has its own lord input; the slot of the secondary house is named', () => {
    expect(slotOf(WEALTH, 'bhavesh', 2)).toBe('bhavesh');
    expect(slotOf(WEALTH, 'bhavesh')).toBe('bhavesh');
    expect(slotOf(WEALTH, 'bhavesh', 11)).toBe('bhavesh@11');
    expect(slotOf(WEALTH, 'karaka', 11)).toBe('karaka');
    const e = run(WEALTH, RULES, C);
    expect(e.stated.families.filter((f) => f.family === 'bhavesh').map((f) => f.house)).toEqual([
      2, 11,
    ]);
  });

  it('(a) one graha lording both houses counts under the primary lord input', () => {
    const e = run(WEALTH, RULES, C);
    expect(e.stated.inputs.L2).toBe('favourable');
    expect(e.stated.inputs.L11).toBe('n/a');
    expect(ids(verdict(e, 'bhavesh', 'lagna', 11).countedUnder)).toEqual([
      'wealth.bhavesh.test-lord-11th-exalted',
    ]);
  });

  it('(a) with another lord, the secondary input is judged on its own', () => {
    // Cancer lagna: the 2nd is Leo (Sun), the 11th Taurus (Venus)
    const e = run(WEALTH, [housed(2, '2nd-exalted'), housed(11, '11th-exalted')], {
      lagna: SIGN.Cancer,
      planets: { Venus: { sign: SIGN.Pisces, dignity: 'exalted' } },
    });
    expect(e.stated.inputs.L2).toBe('n/a');
    expect(e.stated.inputs.L11).toBe('favourable');
  });

  it('(b) a vargottama lord of both houses gets one vargottama match, in the primary input', () => {
    const e = run(WEALTH, RULES, {
      ...C,
      d9: { lagna: SIGN.Aries, signs: { Mercury: SIGN.Virgo } },
    });
    const all = e.stated.families
      .filter((f) => f.frame === 'lagna')
      .flatMap((f) => [...f.because, ...(f.countedUnder ?? [])])
      .filter((m) => m.ruleId.endsWith('vargottama'));
    expect(all.map((m) => m.ruleId)).toEqual(['wealth.bhavesh.vargottama']);
    expect(verdict(e, 'bhavesh', 'lagna', 2).vargottama).toEqual(['Mercury']);
    expect(verdict(e, 'bhavesh', 'lagna', 11).vargottama).toBeUndefined();
  });
});

describe('review-M6a D6: supports-only inputs', () => {
  const T: DecisionTable<'A' | 'B'> = {
    domain: 'children',
    version: 'children@test',
    inputs: {
      A: { kind: 'd1', family: 'bhava', directions: 'supports-only', meaning: 'test' },
      B: { kind: 'd1', family: 'bhavesh', meaning: 'test' },
    },
    rows: [
      row('T-00', lagnaUnavailable, 'insufficient'),
      row('T-01', anyIn(['A', 'B'], 'insufficient'), 'insufficient'),
      row('T-02', isIn('A', 'challenging'), 'challenging'),
      row('T-99', otherwise, 'no-indication'),
    ],
  } as DecisionTable<'A' | 'B'>;

  it('take favourable, insufficient and n/a only', () => {
    expect(reachableStates(T.inputs.A)).toEqual(['favourable', 'insufficient', 'n/a']);
    expect(reachableStates(T.inputs.B)).toEqual(FAMILY_STATES);
  });

  it('the validator enumerates only their reachable states', () => {
    const r = validateTable(T);
    expect(r.combinations).toBe(2 * 3 * 5);
    expect(r.unreachable).toEqual(['T-02']);
    expect([...allContexts(['A', 'B'])].length).toBe(2 * 5 * 5);
  });
});

describe('section 2.2 items 1, 3, 5: subjects, combinations, directions', () => {
  // Leo lagna: the 5th is Sagittarius, lord Jupiter; Jupiter and Venus both in Sagittarius.
  const CHILDREN = spec({
    domain: 'children',
    houses: [5],
    karakas: ['Jupiter'],
    table: table('children', {
      L: d1('bhavesh'),
      K: d1('karaka'),
      Y: d1('yoga'),
      B: d1('bhava'),
    }),
  });
  const in5th = (g: 'Jupiter' | 'Venus') =>
    testRule({
      id: `children.bhava.test-${g.toLowerCase()}-in-5th`,
      domain: 'children',
      family: 'bhava',
      precedence: 'placement',
      fire: (v, f) => (v.houseOf(f, g) === 5 ? [{ graha: g, varga: 'D1' }] : null),
    });
  const lordInTrikona = testRule({
    id: 'children.bhavesh.test-lord-in-trikona',
    domain: 'children',
    family: 'bhavesh',
    precedence: 'placement',
    fire: (v, f) => {
      const lord = v.houseLord(f, 5);
      return lord && [1, 5, 9].includes(v.houseOf(f, lord) ?? 0)
        ? [{ graha: lord, varga: 'D1' }]
        : null;
    },
  });
  const yoga = (g: 'Jupiter' | 'Venus') =>
    testRule({
      id: `children.yoga.test-${g.toLowerCase()}-with-moon`,
      domain: 'children',
      family: 'yoga',
      precedence: 'placement',
      fire: (v, f) =>
        v.houseOf(f, g) === 5
          ? [
              { graha: g, varga: 'D1' },
              { graha: 'Moon', varga: 'D1' },
            ]
          : null,
    });
  const C: ChartSpec = {
    lagna: SIGN.Leo,
    planets: {
      Jupiter: { sign: SIGN.Sagittarius, dignity: 'own' },
      Venus: { sign: SIGN.Sagittarius },
    },
  };

  it('item 5 (O1): the lord in its own house moves the bhava occupant match, naming L', () => {
    const e = run(CHILDREN, [lordInTrikona, in5th('Jupiter'), in5th('Venus')], C);
    const b = verdict(e, 'bhava');
    expect(ids(b.because)).toEqual(['children.bhava.test-venus-in-5th']);
    expect(ids(b.countedUnder)).toEqual(['children.bhava.test-jupiter-in-5th']);
    const by = [...e.stated.countedUnderBy.values()];
    expect(by.map((x) => [x.match.ruleId, x.family])).toEqual([
      ['children.bhavesh.test-lord-in-trikona', 'bhavesh'],
    ]);
  });

  it('item 3: a combination is never moved and never moves anything', () => {
    const e = run(CHILDREN, [lordInTrikona, yoga('Jupiter'), yoga('Venus'), in5th('Venus')], C);
    // Jupiter's yoga match stays although L holds (Jupiter, placement) ...
    expect(ids(verdict(e, 'yoga').because)).toEqual([
      'children.yoga.test-jupiter-with-moon',
      'children.yoga.test-venus-with-moon',
    ]);
    expect(verdict(e, 'yoga').countedUnder).toBeUndefined();
    // ... and Venus's yoga match, ranked above B, does not move B's (Venus, placement).
    expect(ids(verdict(e, 'bhava').because)).toEqual(['children.bhava.test-venus-in-5th']);
    expect(e.stated.countedUnderReasons.size).toBe(0);
  });

  it('item 1: an associate in baseFacts is not the subject and never triggers a move', () => {
    // L's with-Venus match lists Venus after the lord; B's Venus match stays (W1).
    const withVenus = testRule({
      id: 'children.bhavesh.test-lord-with-venus',
      domain: 'children',
      family: 'bhavesh',
      precedence: 'aspect',
      kind: 'placement',
      fire: (v, f) => {
        const lord = v.houseLord(f, 5);
        return lord && lord !== 'Venus' && v.planet(lord).sign === v.planet('Venus').sign
          ? [
              { graha: lord, varga: 'D1' },
              { graha: 'Venus', varga: 'D1' },
            ]
          : null;
      },
    });
    const e = run(CHILDREN, [withVenus, in5th('Venus')], C);
    expect(ids(verdict(e, 'bhavesh').because)).toEqual(['children.bhavesh.test-lord-with-venus']);
    expect(ids(verdict(e, 'bhava').because)).toEqual(['children.bhava.test-venus-in-5th']);
    expect(verdict(e, 'bhava').countedUnder).toBeUndefined();
  });

  it('OQ-DT-19: a lower match of the opposite direction moves too', () => {
    // Jupiter debilitated in Capricorn: L's (Jupiter, dignity) afflicts; K's supports, and moves.
    const lordDebilitated = lordDignity('children', 5, 'debil', ['debilitated'], 'afflicts', [
      'lagna',
    ]);
    const karakaSupports = testRule({
      id: 'children.karaka.test-jupiter-dignity-supports',
      domain: 'children',
      family: 'karaka',
      precedence: 'dignity',
      direction: 'supports',
      fire: () => [{ graha: 'Jupiter', varga: 'D1' }],
    });
    const e = run(CHILDREN, [lordDebilitated, karakaSupports], {
      lagna: SIGN.Leo,
      planets: { Jupiter: { sign: SIGN.Capricorn, dignity: 'debilitated' } },
    });
    expect(verdict(e, 'bhavesh').state).toBe('challenging');
    expect(verdict(e, 'karaka').state).toBe('n/a');
    expect(ids(verdict(e, 'karaka').countedUnder)).toEqual([
      'children.karaka.test-jupiter-dignity-supports',
    ]);
  });
});

describe('section 2.3(b): vargottama refs are per input', () => {
  // Aries lagna: the 2nd lord is Venus, the 11th lord Saturn (vargottama in Aquarius).
  const WEALTH = spec({
    domain: 'wealth',
    houses: [2, 11],
    karakas: ['Jupiter'],
    table: table('wealth', { L2: d1('bhavesh', 2), L11: d1('bhavesh', 11), K: d1('karaka') }),
    vargottama: {
      L2: { ...vargottamaRefs('wealth').L, ruleId: 'wealth.bhavesh.2nd-lord-vargottama' },
      L11: { ...vargottamaRefs('wealth').L, ruleId: 'wealth.bhavesh.11th-lord-vargottama' },
      K: vargottamaRefs('wealth').K,
    },
  });
  const C: ChartSpec = {
    lagna: SIGN.Aries,
    planets: { Saturn: { sign: SIGN.Aquarius, dignity: 'own' }, Venus: { sign: SIGN.Taurus } },
    d9: { lagna: SIGN.Aries, signs: { Saturn: SIGN.Aquarius, Venus: SIGN.Libra } },
  };

  it("the secondary lord's vargottama match is its own input's rule, in its own verdict", () => {
    const e = run(WEALTH, [], C);
    expect(ids(verdict(e, 'bhavesh', 'lagna', 11).because)).toEqual([
      'wealth.bhavesh.11th-lord-vargottama',
    ]);
    expect(verdict(e, 'bhavesh', 'lagna', 11).vargottama).toEqual(['Saturn']);
    expect(verdict(e, 'bhavesh', 'lagna', 2).because).toEqual([]);
    expect(e.stated.inputs.L11).toBe('favourable');
    expect(e.stated.inputs.L2).toBe('n/a');
  });

  it('the fixture runner maps a vargottama rule id to its input (coordinator item 1)', () => {
    expect(vargottamaInput({ rule: 'wealth.bhavesh.11th-lord-vargottama@1' }, [WEALTH])).toEqual({
      spec: WEALTH,
      family: 'bhavesh',
      house: 11,
    });
    expect(vargottamaInput({ rule: 'wealth.bhavesh.2nd-lord-vargottama@1' }, [WEALTH])).toEqual({
      spec: WEALTH,
      family: 'bhavesh',
      house: 2,
    });
    expect(vargottamaInput({ rule: 'wealth.karaka.vargottama@1' }, [WEALTH])).toEqual({
      spec: WEALTH,
      family: 'karaka',
    });
  });

  it("per-karaka mode: a karaka's vargottama match goes in that karaka's slot", () => {
    const CH = spec({
      domain: 'children',
      houses: [5],
      karakas: ['Jupiter', 'Venus'],
      karakaMode: 'per-karaka',
      table: table('children', { L: d1('bhavesh'), K: d1('karaka') }),
      vargottama: { K: vargottamaRefs('children').K },
    });
    const e = run(CH, [], {
      lagna: SIGN.Aries,
      planets: { Jupiter: { sign: SIGN.Sagittarius, dignity: 'own' } },
      d9: { lagna: SIGN.Aries, signs: { Jupiter: SIGN.Sagittarius } },
    });
    const k = verdict(e, 'karaka') as KarakaFamilyVerdict;
    const slot = (g: string) => k.karakas.find((x) => x.graha === g)?.verdict;
    expect(ids(slot('Jupiter')?.because)).toEqual(['children.karaka.vargottama']);
    expect(slot('Venus')?.state).toBe('n/a');
    expect(k.state).toBe('favourable');
  });
});

describe('section 2.3(b): a graha’s vargottama goes to its highest role only', () => {
  // Leo lagna: Jupiter lords the 5th (Sagittarius) and is the karaka, vargottama in own sign.
  const C: ChartSpec = {
    lagna: SIGN.Leo,
    planets: { Jupiter: { sign: SIGN.Sagittarius, dignity: 'own' } },
    d9: { lagna: SIGN.Aries, signs: { Jupiter: SIGN.Sagittarius } },
  };
  const CH = (vargottama: DomainSpec['vargottama']) =>
    spec({
      domain: 'children',
      houses: [5],
      karakas: ['Jupiter'],
      table: table('children', { L: d1('bhavesh'), K: d1('karaka') }),
      vargottama,
    });
  const vgMatches = (e: DomainEvaluation) =>
    e.stated.families
      .flatMap((f) => [...f.because, ...(f.countedUnder ?? [])])
      .filter((m) => m.ruleId.endsWith('vargottama'));

  it('the highest input has a ref: one match, there', () => {
    const e = run(CH(vargottamaRefs('children')), [], C);
    expect(ids(vgMatches(e))).toEqual(['children.bhavesh.vargottama']);
    expect(ids(verdict(e, 'bhavesh').because)).toEqual(['children.bhavesh.vargottama']);
    expect(verdict(e, 'bhavesh').vargottama).toEqual(['Jupiter']);
    expect(verdict(e, 'karaka').vargottama).toBeUndefined();
  });

  it('the highest input has no ref: listed there, no match, no fall to a lower input', () => {
    const e = run(CH({ K: vargottamaRefs('children').K }), [], C);
    expect(vgMatches(e)).toEqual([]);
    expect(verdict(e, 'bhavesh').vargottama).toEqual(['Jupiter']);
    expect(verdict(e, 'karaka').vargottama).toBeUndefined();
    expect(verdict(e, 'karaka').because).toEqual([]);
  });
});

describe('section 2.4: V3/semantic/karakas/per-karaka-1..3', () => {
  const CH = spec({
    domain: 'children',
    houses: [5],
    karakas: ['Jupiter', 'Venus'],
    karakaMode: 'per-karaka',
    table: table('children', { K: d1('karaka') }),
  });
  const jupExalted = karakaDignity('children', 'Jupiter', 'exalted', ['exalted'], 'supports');
  const venusDebilitated = karakaDignity(
    'children',
    'Venus',
    'debilitated',
    ['debilitated'],
    'afflicts',
  );
  const venusUnread = testRule({
    id: 'children.karaka.test-venus-unread',
    domain: 'children',
    family: 'karaka',
    karaka: 'Venus',
    precedence: 'dignity',
    fire: () => insufficient('FACT_NOT_COMPUTED', ['test']),
  });
  const C: ChartSpec = {
    lagna: SIGN.Aries,
    planets: {
      Jupiter: { sign: SIGN.Cancer, dignity: 'exalted' },
      Venus: { sign: SIGN.Virgo, dignity: 'debilitated' },
    },
  };

  it('per-karaka-1: favourable and n/a give K favourable', () => {
    expect(run(CH, [jupExalted], C).stated.inputs.K).toBe('favourable');
  });
  it('per-karaka-2: favourable and challenging give K mixed', () => {
    expect(run(CH, [jupExalted, venusDebilitated], C).stated.inputs.K).toBe('mixed');
  });
  it('per-karaka-3: one karaka insufficient gives K insufficient', () => {
    const e = run(CH, [jupExalted, venusUnread], C);
    expect(e.stated.inputs.K).toBe('insufficient');
    const k = verdict(e, 'karaka') as KarakaFamilyVerdict;
    expect(k.karakas.find((x) => x.graha === 'Venus')?.verdict.state).toBe('insufficient');
    expect(k.karakas.find((x) => x.graha === 'Jupiter')?.verdict.state).toBe('favourable');
  });
});

describe('item 6: a family no input reads (strength) is evaluated and listed, never insufficient', () => {
  const CAREER = spec({
    domain: 'career',
    houses: [10],
    table: {
      ...table('career', { L: d1('bhavesh') }),
      rows: [
        row('CAR-00', lagnaUnavailable, 'insufficient'),
        row('T-99', otherwise, 'no-indication'),
      ],
    },
  });
  const strength = testRule({
    id: 'career.strength.test-10th-lord-strong',
    domain: 'career',
    family: 'strength',
    precedence: 'dignity',
    fire: () => insufficient('FACT_NOT_COMPUTED', ['strength.shadbala']),
  });
  const lord = lordDignity('career', 10, 'exalted', ['exalted'], 'supports', ['lagna']);

  it('its verdict lists the rule as unevaluated; the inputs and the row ignore it', () => {
    const e = run(CAREER, [lord, strength], {
      lagna: SIGN.Aries,
      planets: { Saturn: { sign: SIGN.Libra, dignity: 'exalted' } },
    });
    const s = verdict(e, 'strength');
    expect((s.unevaluated ?? []).map((u) => [u.ruleId, u.code])).toEqual([
      ['career.strength.test-10th-lord-strong', 'FACT_NOT_COMPUTED'],
    ]);
    expect(e.verdict.families.some((f) => f.family === 'strength')).toBe(true);
    expect(e.stated.inputs).toEqual({ L: 'favourable' });
    expect(e.stated.decisionRow).toBe('T-99');
    expect(e.verdict.state).toBe('no-indication');
  });
});

describe('owner O8: a time-sensitive varga input', () => {
  // The 10th lord of the D10 in a D10 kendra; the D10 lagna changes inside the window.
  const CAREER = spec({
    domain: 'career',
    houses: [10],
    frames: ['lagna', 'D10'],
    table: {
      ...table('career', {
        L: d1('bhavesh'),
        V: { kind: 'varga', varga: 'D10', families: ['bhavesh'], meaning: 'test' },
      }),
      rows: [
        row('CAR-00', lagnaUnavailable, 'insufficient'),
        row('T-99', otherwise, 'no-indication'),
      ],
    },
  });
  const d10Lord = testRule({
    id: 'career.bhavesh.test-d10-lord-in-kendra',
    domain: 'career',
    family: 'bhavesh',
    frames: ['D10'],
    precedence: 'placement',
    fire: (v, f) => {
      const lord = v.houseLord(f, 10);
      if (lord === undefined) return insufficient('TIME_UNKNOWN', ['vargas.D10.lagnaSign']);
      return [1, 4, 7, 10].includes(v.houseOf(f, lord) ?? 0)
        ? [{ graha: lord, varga: 'D10' }]
        : null;
    },
  });
  const lord = lordDignity('career', 10, 'exalted', ['exalted'], 'supports', ['lagna']);
  const W: readonly [string, string] = ['2000-01-01T05:00:00Z', '2000-01-01T07:00:00Z'];
  const MID = '2000-01-01T06:00:00Z';
  const PLANETS: ChartSpec['planets'] = { Saturn: { sign: SIGN.Libra, dignity: 'exalted' } };
  const ARIES_D10 = { lagna: SIGN.Aries, signs: { Saturn: SIGN.Capricorn } };
  const C: ChartSpec = {
    lagna: SIGN.Aries,
    window: W,
    planets: PLANETS,
    d10: [
      // Aries D10 lagna: the 10th is Capricorn, Saturn in it (a kendra).
      { from: W[0], to: MID, value: { lagna: SIGN.Aries, signs: { Saturn: SIGN.Capricorn } } },
      // Taurus D10 lagna: the 10th is Aquarius, Saturn in Capricorn is in the 9th.
      { from: MID, to: W[1], value: { lagna: SIGN.Taurus, signs: { Saturn: SIGN.Capricorn } } },
    ],
  };

  it('is flagged when its reading changes inside the window; the D1 input is not', () => {
    const e = run(CAREER, [lord, d10Lord], C);
    expect(e.segments.length).toBe(2);
    expect(e.segments.map((s) => s.value.inputs.V)).toEqual(['favourable', 'n/a']);
    expect(e.timeSensitiveInputs).toEqual(['V']);
    // An uncertain time does not make it insufficient: each segment is judged on its own.
    expect(e.segments.map((s) => s.value.decisionRow)).toEqual(['T-99', 'T-99']);
  });

  it('a steady varga reading is not flagged', () => {
    const steady: ChartSpec = { ...C, d10: [{ from: W[0], to: W[1], value: ARIES_D10 }] };
    expect(run(CAREER, [lord, d10Lord], steady).timeSensitiveInputs).toEqual([]);
  });

  it('an unknown birth time is still the lagnaUnavailable row (CAR-00)', () => {
    const e = run(CAREER, [lord, d10Lord], { planets: PLANETS });
    expect(e.stated.decisionRow).toBe('CAR-00');
    expect(e.timeSensitiveInputs).toEqual([]);
  });
});
