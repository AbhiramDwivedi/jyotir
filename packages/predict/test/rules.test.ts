/** The production catalogue's example rule, end to end. */
import { describe, expect, it } from 'vitest';
import {
  MARRIAGE,
  RULES,
  SEVENTH_LORD_OWN_OR_EXALTED,
  evaluateDomain,
  factsView,
  isInsufficient,
  ruleKey,
  snapshotAt,
} from '../src/index.js';
import { SIGN, chart } from './helpers.js';
import { RULE_FIXTURES } from './fixtures/rule-fixtures.js';

const viewOf = (c: Parameters<typeof chart>[0]) => {
  const f = chart(c);
  return factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
};

describe('marriage.bhavesh.7th-lord-own-or-exalted@1 fixtures', () => {
  it.each(Object.entries(RULE_FIXTURES))('%s', (_id, fx) => {
    const rule = RULES.find((r) => `${r.id}@${String(r.version)}` === fx.rule);
    expect(rule).toBeDefined();
    if (!rule) return;
    const out = rule.evaluate(viewOf(fx.chart), fx.frame);
    if (fx.expect === 'insufficient') {
      expect(isInsufficient(out)).toBe(true);
      return;
    }
    if (isInsufficient(out)) throw new Error('unexpected insufficient');
    if (fx.expect === 'none') {
      expect(out).toEqual([]);
      return;
    }
    expect(out).toHaveLength(1);
    const match = out[0];
    expect(match).toMatchObject({
      ruleId: rule.id,
      ruleVersion: 1,
      family: 'bhavesh',
      frame: fx.frame,
      direction: 'supports',
      precedence: 'dignity',
      baseFacts: [{ graha: fx.expect.fires.lord, varga: 'D1' }],
      provenance: SEVENTH_LORD_OWN_OR_EXALTED.provenanceRef,
    });
    expect(match?.facts).toContainEqual({
      path: `planets.${fx.expect.fires.lord}.dignity`,
      value: fx.expect.fires.dignity,
    });
  });

  it('Moon frame: the 7th from the Moon (BPHS 12.11)', () => {
    // Moon in Leo: 7th Aquarius, lord Saturn, own sign
    const v = viewOf({
      lagna: SIGN.Aries,
      planets: { Moon: { sign: SIGN.Leo }, Saturn: { sign: SIGN.Aquarius, dignity: 'own' } },
    });
    const out = SEVENTH_LORD_OWN_OR_EXALTED.evaluate(v, 'moon');
    expect(isInsufficient(out) ? out : out.map((x) => x.baseFacts)).toEqual([
      [{ graha: 'Saturn', varga: 'D1' }],
    ]);
  });

  it('exalted fires; friend sign does not', () => {
    const fires = (dignity: 'exalted' | 'friend') =>
      SEVENTH_LORD_OWN_OR_EXALTED.evaluate(
        viewOf({ lagna: SIGN.Libra, planets: { Mars: { sign: SIGN.Capricorn, dignity } } }),
        'lagna',
      );
    expect(fires('exalted')).toHaveLength(1);
    expect(fires('friend')).toEqual([]);
  });

  it('time unknown: the lagna frame is insufficient (TIME_UNKNOWN), the Moon frame still evaluates', () => {
    const v = viewOf({
      planets: { Moon: { sign: SIGN.Leo }, Saturn: { sign: SIGN.Aquarius, dignity: 'own' } },
    });
    const out = SEVENTH_LORD_OWN_OR_EXALTED.evaluate(v, 'lagna');
    expect(out).toEqual({ kind: 'insufficient', code: 'TIME_UNKNOWN', missing: ['lagnaFrame'] });
    expect(SEVENTH_LORD_OWN_OR_EXALTED.evaluate(v, 'moon')).toHaveLength(1);
  });

  it('end to end with the production catalogue: L favourable alone -> MAR-98 leans-favourable', () => {
    const r = evaluateDomain(
      MARRIAGE,
      RULES,
      chart({ lagna: SIGN.Libra, planets: { Mars: { sign: SIGN.Capricorn, dignity: 'exalted' } } }),
    );
    expect(r.ok).toBe(true);
    if (!r.ok) return;
    expect(r.value.stated.inputs).toEqual({ B: 'n/a', L: 'favourable', K: 'n/a', N: 'n/a' });
    expect(r.value.verdict.decisionRow).toBe('MAR-98');
    expect(r.value.verdict.state).toBe('leans-favourable');
    const l = r.value.verdict.families.find((f) => f.family === 'bhavesh' && f.frame === 'lagna');
    expect(l?.because.map(ruleKey)).toEqual(['marriage.bhavesh.7th-lord-own-or-exalted@1']);
  });
});
