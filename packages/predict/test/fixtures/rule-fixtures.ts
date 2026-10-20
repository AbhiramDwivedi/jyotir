/**
 * Rule fixtures named by provenance records' `tests` ids. Written from the
 * verse (BPHS 18.1: 7th lord in own sign or exaltation) and the record's
 * interpretation (moolatrikona counts as own), not from the rule code.
 */
import type { DignityState, Frame } from '@jyotir/engine';
import { SIGN } from '../helpers.js';
import type { ChartSpec } from '../helpers.js';

export interface RuleFixture {
  readonly rule: string; // rule key
  readonly chart: ChartSpec;
  readonly frame: Frame;
  /** Expected: fires with this lord and dignity, does not fire, or insufficient. */
  readonly expect:
    { readonly fires: { lord: string; dignity: DignityState } } | 'none' | 'insufficient';
}

const KEY = 'marriage.bhavesh.7th-lord-own-or-exalted@1';

export const RULE_FIXTURES: Readonly<Record<string, RuleFixture>> = {
  // Libra lagna: the 7th is Aries, lord Mars; Mars in Scorpio, its other own sign.
  'V3/rules/marriage/7th-lord-own-or-exalted/positive-1': {
    rule: KEY,
    chart: { lagna: SIGN.Libra, planets: { Mars: { sign: SIGN.Scorpio, dignity: 'own' } } },
    frame: 'lagna',
    expect: { fires: { lord: 'Mars', dignity: 'own' } },
  },
  // Libra lagna, Mars in Cancer: debilitated. The rule must stay silent (the affliction is another rule).
  'V3/rules/marriage/7th-lord-own-or-exalted/negative-1': {
    rule: KEY,
    chart: { lagna: SIGN.Libra, planets: { Mars: { sign: SIGN.Cancer, dignity: 'debilitated' } } },
    frame: 'lagna',
    expect: 'none',
  },
  // Capricorn lagna: the 7th is Cancer, lord the Moon; the Moon in Taurus 4 deg: moolatrikona (Taurus 4-30).
  // Boundary of the interpretation: moolatrikona counts as own sign.
  'V3/rules/marriage/7th-lord-own-or-exalted/boundary-1': {
    rule: KEY,
    chart: {
      lagna: SIGN.Capricorn,
      planets: { Moon: { sign: SIGN.Taurus, dignity: 'moolatrikona', deg: 4 } },
    },
    frame: 'lagna',
    expect: { fires: { lord: 'Moon', dignity: 'moolatrikona' } },
  },
};
