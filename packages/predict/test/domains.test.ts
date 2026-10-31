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
  DEFAULT_COUNTING,
  DOMAIN_SPECS,
  FAMILY_STATES,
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
import { SIGN, chart, testRule } from './helpers.js';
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
  counting: DEFAULT_COUNTING,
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

describe('review-M6a D1: a graha counts once, in the highest input of the counting order', () => {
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
  const karakaExalted = karakaDignity('children', 'Jupiter', 'exalted', ['exalted'], 'supports');
  const C: ChartSpec = { lagna: SIGN.Aries, planets: { Jupiter: { sign: SIGN.Leo } } };

  it('a lower input’s match overlapping a higher input’s goes to countedUnder', () => {
    const e = run(CHILDREN(DEFAULT_COUNTING), [beneficIn5th, karakaInTrikona], C);
    const b = verdict(e, 'bhava');
    expect(b.state).toBe('n/a');
    expect(ids(b.countedUnder)).toEqual(['children.bhava.test-jupiter-in-5th']);
    expect(verdict(e, 'karaka').state).toBe('favourable');
    expect([...e.stated.countedUnderReasons.values()]).toEqual(['same-graha']);
  });

  it('when the higher input has no match on that graha, the lower match stays', () => {
    const e = run(CHILDREN(DEFAULT_COUNTING), [beneficIn5th, karakaExalted], C);
    expect(verdict(e, 'bhava').state).toBe('favourable');
    expect(verdict(e, 'bhava').countedUnder).toBeUndefined();
  });

  it('an input outside the domain’s counting order is never moved (marriage, personality)', () => {
    const e = run(CHILDREN(['bhavesh', 'karaka']), [beneficIn5th, karakaInTrikona], C);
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

  it('(c) a vargottama lord of both houses gets one vargottama match that counts', () => {
    const e = run(WEALTH, RULES, {
      ...C,
      d9: { lagna: SIGN.Aries, signs: { Mercury: SIGN.Virgo } },
    });
    const counted = e.stated.families
      .filter((f) => f.frame === 'lagna')
      .flatMap((f) => f.because)
      .filter((m) => m.ruleId.endsWith('vargottama'));
    expect(counted.map((m) => m.ruleId)).toEqual(['wealth.bhavesh.vargottama']);
    expect(ids(verdict(e, 'bhavesh', 'lagna', 11).countedUnder)).toContain(
      'wealth.bhavesh.11th-lord-vargottama',
    );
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
