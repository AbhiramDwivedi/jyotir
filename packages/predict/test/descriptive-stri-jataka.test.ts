/**
 * Stri jataka (BPHS ch. 80, ADR 0031): the catalogue and its text, and one chart built by hand
 * from BPHS 80.36 ("budhabhe lagnage sutau candrashukrayute": a sign of Mercury rising, with the
 * Moon and Venus in it).
 */
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { STRI_JATAKA_ENTRIES, describeStriJataka } from '../src/descriptive/stri-jataka.js';
import { segmentFacts } from '../src/facts/segments.js';
import { factsView } from '../src/facts/view.js';
import { forbiddenIn } from './health-forbidden.js';
import { impactProblems } from './lint.js';
import { positionsChart } from './positions.js';

const TEXT = JSON.parse(
  readFileSync(
    fileURLToPath(new URL('../content/en/descriptive/stri-jataka.json', import.meta.url)),
    'utf8',
  ),
) as Record<string, string>;
const DEATH =
  /\b(death|die[sd]?|dying|dead|widow\w*|longevity|lifespan|long-lived|husband'?s? life)\b/i;

describe('stri jataka catalogue', () => {
  it('every entry has text and every text has an entry', () => {
    const ids = STRI_JATAKA_ENTRIES.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect([...ids].sort()).toEqual(Object.keys(TEXT).sort());
  });
  it('every text passes the impact lint and names no death, widowhood or forbidden health term', () => {
    for (const [id, t] of Object.entries(TEXT)) {
      expect(impactProblems(t), id).toEqual([]);
      expect(forbiddenIn(t), id).toBeNull();
      expect(DEATH.test(t), id).toBe(false);
    }
  });
});

describe('BPHS 80.36: a sign of Mercury rising with the Moon and Venus in it', () => {
  const view = (lagna: string, moon: string, venus: string) => {
    const facts = positionsChart({
      lagna,
      planets: {
        Sun: 'Leo 10',
        Moon: moon,
        Mars: 'Aries 5',
        Mercury: 'Leo 20',
        Jupiter: 'Sagittarius 14',
        Venus: venus,
        Saturn: 'Capricorn 18',
        Rahu: 'Taurus 25',
      },
    });
    return factsView(segmentFacts(facts)[0].value);
  };
  const ids = (v: ReturnType<typeof view>) => describeStriJataka(v).map((e) => e.id);
  it('Virgo rising, Moon and Venus in Virgo: the verse fires', () => {
    expect(ids(view('Virgo 10', 'Virgo 15', 'Virgo 20'))).toContain(
      'stri-jataka.family.mercury-rising-moon-venus',
    );
  });
  it('near miss: Libra (a sign of Venus) rising with the same pair gives no 80.36', () => {
    expect(ids(view('Libra 10', 'Libra 15', 'Libra 20'))).not.toContain(
      'stri-jataka.family.mercury-rising-moon-venus',
    );
  });
});
