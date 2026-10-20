/**
 * The FactsView helpers added for the M3b rules. Expected values come from the
 * classical definitions (BPHS 3.11, BJ 2.5b, BPHS 26 graha drishti, BPHS 34 for
 * Taurus), not from the helper code.
 */
import { describe, expect, it } from 'vitest';
import { factsView, naturalNature, signDignity, snapshotAt } from '../src/index.js';
import { SIGN } from './helpers.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

const view = (spec: PositionSpec) => {
  const f = positionsChart(spec);
  return factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
};

// Waxing: Moon 100 deg ahead of the Sun.
const BASE: PositionSpec['planets'] = {
  Sun: 'Aries 10',
  Moon: 'Cancer 20',
  Mars: 'Capricorn 5',
  Mercury: 'Taurus 2',
  Jupiter: 'Pisces 12',
  Venus: 'Gemini 14',
  Saturn: 'Libra 18',
  Rahu: 'Leo 3',
};

describe('signDignity (varga charts: sign level only)', () => {
  it.each([
    ['Venus', SIGN.Pisces, 'exalted'],
    ['Venus', SIGN.Virgo, 'debilitated'],
    ['Venus', SIGN.Libra, 'moolatrikona'],
    ['Venus', SIGN.Taurus, 'own'],
    ['Saturn', SIGN.Aries, 'debilitated'],
    // In D1 these depend on degrees; in a varga sign the exaltation reading wins.
    ['Moon', SIGN.Taurus, 'exalted'],
    ['Mercury', SIGN.Virgo, 'exalted'],
    // Jupiter in Mercury's sign: Mercury is Jupiter's natural enemy.
    ['Jupiter', SIGN.Gemini, 'enemy'],
    ['Mars', SIGN.Leo, 'friend'],
    ['Rahu', SIGN.Taurus, 'exalted'],
    ['Rahu', SIGN.Scorpio, 'debilitated'],
    ['Rahu', SIGN.Leo, 'none'],
  ] as const)('%s in sign %i is %s', (g, sign, want) => {
    expect(signDignity(g, sign)).toBe(want);
  });
});

describe('natural nature', () => {
  const signs = { ...positionsChart({ planets: BASE }).planets };
  const s = Object.fromEntries(
    Object.entries(signs).map(([g, seg]) => [g, seg[0].value.sign]),
  ) as Parameters<typeof naturalNature>[1];

  it('BPHS 3.11: Sun, Mars, Saturn, Rahu, Ketu malefic; Jupiter, Venus benefic', () => {
    for (const g of ['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu'] as const)
      expect(naturalNature(g, s, 'shukla'), g).toBe('malefic');
    for (const g of ['Jupiter', 'Venus'] as const)
      expect(naturalNature(g, s, 'shukla'), g).toBe('benefic');
  });
  it('the waning Moon is malefic in both schemes, the waxing Moon benefic', () => {
    expect(naturalNature('Moon', s, 'krishna')).toBe('malefic');
    expect(naturalNature('Moon', s, 'krishna', 'BJ-2.5')).toBe('malefic');
    expect(naturalNature('Moon', s, 'shukla')).toBe('benefic');
  });
  it('Mercury alone is benefic; joined with a malefic it is malefic', () => {
    expect(naturalNature('Mercury', s, 'shukla')).toBe('benefic');
    expect(naturalNature('Mercury', { ...s, Mercury: s.Saturn }, 'shukla')).toBe('malefic');
    // joined with the waning Moon
    expect(naturalNature('Mercury', { ...s, Mercury: s.Moon }, 'krishna')).toBe('malefic');
    expect(naturalNature('Mercury', { ...s, Mercury: s.Moon }, 'shukla')).toBe('benefic');
  });
  it('BJ 2.5b is silent on the nodes and does not count them as company for Mercury', () => {
    expect(naturalNature('Rahu', s, 'shukla', 'BJ-2.5')).toBeUndefined();
    const withRahu = { ...s, Mercury: s.Rahu };
    expect(naturalNature('Mercury', withRahu, 'shukla', 'BJ-2.5')).toBe('benefic');
    expect(naturalNature('Mercury', withRahu, 'shukla', 'BPHS-3.11')).toBe('malefic');
  });
});

describe('FactsView helpers', () => {
  const v = view({ lagna: 'Taurus 10', planets: BASE });

  it('aspectorsOfSign: Saturn in Libra casts its 3rd, 7th and 10th aspects (BPHS 26)', () => {
    // 3rd from Libra = Sagittarius, 7th = Aries, 10th = Cancer
    expect(v.aspectorsOfSign(SIGN.Sagittarius)).toContain('Saturn');
    expect(v.aspectorsOfSign(SIGN.Aries)).toContain('Saturn');
    expect(v.aspectorsOfSign(SIGN.Cancer)).toContain('Saturn');
    expect(v.aspectorsOfSign(SIGN.Taurus)).not.toContain('Saturn');
  });
  it('aspectorsOfSign: Jupiter in Pisces aspects its 5th (Cancer) and 9th (Scorpio)', () => {
    expect(v.aspectorsOfSign(SIGN.Cancer)).toContain('Jupiter');
    expect(v.aspectorsOfSign(SIGN.Scorpio)).toContain('Jupiter');
    expect(v.aspectorsOfSign(SIGN.Aries)).not.toContain('Jupiter');
  });
  it('aspectorsOfGraha: the Moon in Cancer receives Saturn (10th) and Jupiter (5th), and Mars (7th)', () => {
    expect([...v.aspectorsOfGraha('Moon')].sort()).toEqual(['Jupiter', 'Mars', 'Saturn']);
  });
  it('conjunctWith: grahas in the same sign only', () => {
    expect(v.conjunctWith('Venus')).toEqual([]);
    const w = view({ lagna: 'Taurus 10', planets: { ...BASE, Mercury: 'Gemini 20' } });
    expect(w.conjunctWith('Venus')).toEqual(['Mercury']);
  });
  it('moonWaning: krishna paksha iff the Moon is 180-360 deg ahead of the Sun', () => {
    expect(v.moonWaning()).toBe(false);
    expect(view({ planets: { ...BASE, Moon: 'Libra 20' } }).moonWaning()).toBe(true);
    expect(view({ planets: { ...BASE, Moon: 'Aries 9' } }).moonWaning()).toBe(true);
  });
  it('functionalNature: Taurus lagna, Saturn the yogakaraka is benefic (BPHS 34); unknown time -> undefined', () => {
    expect(v.functionalNature('Saturn')?.class).toBe('benefic');
    expect(view({ planets: BASE }).functionalNature('Saturn')).toBeUndefined();
  });
  it('dignityIn: D1 dignity in lagna/moon frames, the D9 sign dignity in D9', () => {
    // Mars in Capricorn 5: exalted in D1; D9 of 275 deg = navamsa 82 -> sign 82 mod 12 = 10 (Aquarius)
    expect(v.dignityIn('lagna', 'Mars')).toBe('exalted');
    expect(v.signIn('D9', 'Mars')).toBe(SIGN.Aquarius);
    // Aquarius is Saturn's sign; Saturn is neutral to Mars by the natural relationship (BPHS 3)
    expect(v.dignityIn('D9', 'Mars')).toBe('neutral');
  });
});
