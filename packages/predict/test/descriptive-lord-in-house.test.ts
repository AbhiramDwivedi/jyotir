/**
 * Bhavesha phala (ADR 0028, BPHS 24): text coverage, the content and health lints, and one chart
 * built by hand from the verses' own placements.
 */
import { describe, expect, it } from 'vitest';
import text from '../content/en/descriptive/lord-in-house.json';
import { LORD_IN_HOUSE_ENTRIES, describeLordInHouse } from '../src/descriptive/lord-in-house.js';
import { factsView, snapshotAt } from '../src/index.js';
import { HEALTH_FORBIDDEN } from './health-forbidden.js';
import { SIGN, chart } from './helpers.js';
import { impactProblems } from './lint.js';

const TEXT: Readonly<Record<string, string>> = text;
const DEATH = /\b(death|die[sd]?|dying|dead|widow\w*|longevity|lifespan|long life|short life)\b/i;

describe('lord-in-house content', () => {
  it('has text for every entry and an entry for every text', () => {
    const ids = LORD_IN_HOUSE_ENTRIES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(Object.keys(TEXT).sort());
  });

  it('passes the impact lint and the health lint', () => {
    for (const [id, s] of Object.entries(TEXT)) {
      expect(impactProblems(s), id).toEqual([]);
      expect(HEALTH_FORBIDDEN.exec(s)?.[0], id).toBeUndefined();
      expect(DEATH.exec(s)?.[0], id).toBeUndefined();
    }
  });
});

describe('describeLordInHouse', () => {
  // Aries rising: Mars rules the 1st and the 8th, Saturn the 10th. Both sit in Capricorn, the
  // 10th. BPHS 24.10 (lagna lord in the 10th), 24.94 (8th lord in the 10th), 24.118 (10th lord
  // in the 10th). Venus, the 7th lord, sits in Libra, the 7th (24.79), so no lord falls on the
  // 7th-in-the-3rd placement that has no entry (24.75).
  const planets = {
    Mars: { sign: SIGN.Capricorn },
    Saturn: { sign: SIGN.Capricorn },
    Venus: { sign: SIGN.Libra },
  };

  it('returns the verse for each lord from the lagna', () => {
    const f = chart({ lagna: SIGN.Aries, planets });
    const got = describeLordInHouse(factsView(snapshotAt(f, Date.parse(f.resolved.utc))));
    const by = new Map(got.map((e) => [e.id, e.source.locator]));
    expect(by.get('lord-in-house.1.10')).toBe('24.10');
    expect(by.get('lord-in-house.8.10')).toBe('24.94');
    expect(by.get('lord-in-house.10.10')).toBe('24.118');
    expect(got.length).toBe(12);
  });

  it('returns nothing without a lagna', () => {
    const f = chart({ planets });
    expect(describeLordInHouse(factsView(snapshotAt(f, Date.parse(f.resolved.utc))))).toEqual([]);
  });
});
