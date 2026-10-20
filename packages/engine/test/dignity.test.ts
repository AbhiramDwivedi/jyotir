/**
 * V3 TRADITIONAL FIDELITY (static tables) + mutation-friendly unit tests: every branch of
 * dignityState, relationship, isCombust and isRetrograde, with both sides of each boundary.
 * Expected values come from the classical tables (exaltation/debilitation signs, moolatrikona
 * ranges, natural friendships as in BPHS and reference/python/horoscope/chart.py's table), never
 * from running the code.
 */
import { describe, expect, it } from 'vitest';
import {
  NORTH_INDIAN_V1 as P,
  dignityState,
  exaltationSign,
  isCombust,
  isRetrograde,
  relationship,
  separation,
  type DignityState,
  type Graha,
} from '../src/index.js';

/** Sidereal longitude from sign index and degrees in sign. */
const at = (sign: number, deg: number): number => sign * 30 + deg;
const d = (g: Graha, sign: number, deg: number): DignityState => dignityState(g, at(sign, deg), P);

describe('dignity: exaltation and debilitation (V3-TAB)', () => {
  it.each([
    ['Sun', 0, 6],
    ['Moon', 1, 7],
    ['Mars', 9, 3],
    ['Mercury', 5, 11],
    ['Jupiter', 3, 9],
    ['Venus', 11, 5],
    ['Saturn', 6, 0],
  ] as const)('%s exalted in sign %i, debilitated in sign %i', (g, ex, deb) => {
    expect(exaltationSign(g, P)).toBe(ex);
    expect(d(g, ex, 1)).toBe('exalted');
    expect(d(g, deb, 0)).toBe('debilitated');
    expect(d(g, deb, 29.999)).toBe('debilitated');
  });

  it('Moon is exalted only in Taurus [0, 3); from 3 it is moolatrikona up to 30', () => {
    expect(d('Moon', 1, 0)).toBe('exalted');
    expect(d('Moon', 1, 2.9999)).toBe('exalted');
    expect(d('Moon', 1, 3)).toBe('moolatrikona');
    expect(d('Moon', 1, 29.9999)).toBe('moolatrikona');
  });

  it('Mercury in Virgo: exalted [0, 15), moolatrikona [15, 20), own [20, 30)', () => {
    expect(d('Mercury', 5, 0)).toBe('exalted');
    expect(d('Mercury', 5, 14.9999)).toBe('exalted');
    expect(d('Mercury', 5, 15)).toBe('moolatrikona');
    expect(d('Mercury', 5, 19.9999)).toBe('moolatrikona');
    expect(d('Mercury', 5, 20)).toBe('own');
  });

  it('a graha without an exaltation range is exalted over the whole sign', () => {
    expect(d('Sun', 0, 0)).toBe('exalted');
    expect(d('Sun', 0, 29.9999)).toBe('exalted');
    expect(d('Saturn', 6, 20)).toBe('exalted');
  });
});

describe('dignity: moolatrikona ranges and own signs (V3-TAB)', () => {
  it.each([
    ['Sun', 4, 0, 20],
    ['Mars', 0, 0, 12],
    ['Jupiter', 8, 0, 10],
    ['Venus', 6, 0, 15],
    ['Saturn', 10, 0, 20],
  ] as const)('%s: moolatrikona in sign %i [%i, %i), own sign after', (g, s, lo, hi) => {
    expect(d(g, s, lo)).toBe('moolatrikona');
    expect(d(g, s, hi - 0.0001)).toBe('moolatrikona');
    expect(d(g, s, hi)).toBe('own');
    expect(d(g, s, 29.9999)).toBe('own');
  });

  it.each([
    ['Mars', 7],
    ['Venus', 1],
    ['Mercury', 2],
    ['Moon', 3],
    ['Jupiter', 11],
    ['Saturn', 9],
  ] as const)('%s in its other sign %i is own', (g, s) => {
    expect(d(g, s, 10)).toBe('own');
  });
});

describe('dignity: natural relationship with the sign lord (BPHS naisargika)', () => {
  it.each([
    // [graha, sign, expected] - lord of the sign in comments
    ['Sun', 3, 'friend'], // Moon
    ['Sun', 2, 'neutral'], // Mercury
    ['Sun', 1, 'enemy'], // Venus
    ['Sun', 9, 'enemy'], // Saturn (Capricorn)
    ['Moon', 4, 'friend'], // Sun
    ['Moon', 0, 'neutral'], // Mars
    ['Moon', 10, 'neutral'], // Saturn: the Moon has no enemies
    ['Mars', 4, 'friend'], // Sun
    ['Mars', 2, 'enemy'], // Mercury
    ['Mars', 1, 'neutral'], // Venus
    ['Mercury', 1, 'friend'], // Venus
    ['Mercury', 3, 'enemy'], // Moon
    ['Mercury', 0, 'neutral'], // Mars
    ['Jupiter', 0, 'friend'], // Mars
    ['Jupiter', 2, 'enemy'], // Mercury
    ['Jupiter', 6, 'enemy'], // Venus (Libra)
    ['Jupiter', 10, 'neutral'], // Saturn
    ['Venus', 2, 'friend'], // Mercury
    ['Venus', 4, 'enemy'], // Sun
    ['Venus', 3, 'enemy'], // Moon
    ['Venus', 0, 'neutral'], // Mars
    ['Saturn', 2, 'friend'], // Mercury
    ['Saturn', 4, 'enemy'], // Sun
    ['Saturn', 7, 'enemy'], // Mars (Scorpio)
    ['Saturn', 8, 'neutral'], // Jupiter
  ] as const)('%s in sign %i: %s', (g, s, want) => {
    expect(d(g, s, 10)).toBe(want);
  });

  it('relationship is not symmetric (Moon-Mercury)', () => {
    expect(relationship('Moon', 'Mercury')).toBe('friend');
    expect(relationship('Mercury', 'Moon')).toBe('enemy');
  });
});

describe('dignity: nodes (profile convention: Rahu Taurus, Ketu Scorpio)', () => {
  it.each([
    ['Rahu', 1, 'exalted'],
    ['Rahu', 7, 'debilitated'],
    ['Rahu', 0, 'none'],
    ['Rahu', 6, 'none'],
    ['Ketu', 7, 'exalted'],
    ['Ketu', 1, 'debilitated'],
    ['Ketu', 3, 'none'],
  ] as const)('%s in sign %i: %s', (g, s, want) => {
    expect(d(g, s, 15)).toBe(want);
  });

  it('nodes never take own sign, moolatrikona or a relationship', () => {
    for (let s = 0; s < 12; s++) {
      expect(['exalted', 'debilitated', 'none']).toContain(d('Rahu', s, 5));
      expect(['exalted', 'debilitated', 'none']).toContain(d('Ketu', s, 5));
    }
  });

  it('reads the node exaltation from the profile', () => {
    const alt = { ...P, nodeExaltation: { Rahu: 2, Ketu: 8 } };
    expect(dignityState('Rahu', at(2, 1), alt)).toBe('exalted');
    expect(dignityState('Rahu', at(1, 1), alt)).toBe('none');
    expect(dignityState('Ketu', at(2, 1), alt)).toBe('debilitated');
  });

  it('normalises longitudes outside [0, 360)', () => {
    expect(dignityState('Sun', 360 + 10, P)).toBe('exalted');
    expect(dignityState('Sun', -350, P)).toBe('exalted');
  });
});

describe('combustion (orbs from reference/python chart.py, strict <)', () => {
  it.each([
    ['Moon', 12, 12],
    ['Mars', 17, 17],
    ['Mercury', 14, 12],
    ['Jupiter', 11, 11],
    ['Venus', 10, 8],
    ['Saturn', 15, 15],
  ] as const)('%s: direct orb %i, retrograde orb %i', (g, direct, retro) => {
    const sun = 100;
    expect(isCombust(g, sun + direct - 1e-9, sun, false, P)).toBe(true);
    expect(isCombust(g, sun + direct, sun, false, P)).toBe(false);
    expect(isCombust(g, sun - direct + 1e-9, sun, false, P)).toBe(true);
    expect(isCombust(g, sun + retro - 1e-9, sun, true, P)).toBe(true);
    expect(isCombust(g, sun + retro, sun, true, P)).toBe(false);
  });

  it('Mercury and Venus use the smaller orb when retrograde', () => {
    expect(isCombust('Mercury', 113, 100, false, P)).toBe(true);
    expect(isCombust('Mercury', 113, 100, true, P)).toBe(false);
    expect(isCombust('Venus', 109, 100, false, P)).toBe(true);
    expect(isCombust('Venus', 109, 100, true, P)).toBe(false);
  });

  it('the Sun and the nodes are never combust', () => {
    for (const g of ['Sun', 'Rahu', 'Ketu'] as const) {
      expect(isCombust(g, 100, 100, false, P)).toBe(false);
      expect(isCombust(g, 100, 100, true, P)).toBe(false);
    }
  });

  it('measures the separation across 0 Aries', () => {
    expect(separation(355, 5)).toBe(10);
    expect(separation(5, 355)).toBe(10);
    expect(separation(0, 180)).toBe(180);
    expect(isCombust('Moon', 355, 5, false, P)).toBe(true);
    expect(isCombust('Moon', 350, 5, false, P)).toBe(false);
  });
});

describe('retrogression', () => {
  it('nodes are always retrograde; others when speed < 0', () => {
    expect(isRetrograde('Rahu', 0.1)).toBe(true);
    expect(isRetrograde('Ketu', 0)).toBe(true);
    expect(isRetrograde('Mars', -1e-9)).toBe(true);
    expect(isRetrograde('Mars', 0)).toBe(false);
    expect(isRetrograde('Saturn', 0.03)).toBe(false);
  });
});
