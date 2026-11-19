/**
 * The kemadruma `route` select (BPHS 37.11-12): the text of the finding and of its relief names
 * the route that formed it. Charts are Libra-lagna positions (kendras from the lagna: Libra,
 * Capricorn, Aries, Cancer), the Moon in Aquarius; the expected words are read from the verse, not
 * from the code's output.
 */
import type { Graha } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import { segmentFacts } from '../src/facts/segments.js';
import { factsView } from '../src/facts/view.js';
import { catalog, matchArgs, render } from '../src/index.js';
import { KEMADRUMA, KEMADRUMA_CANCELLED } from '../src/rules/personality/catalog.js';
import { isInsufficient } from '../src/types.js';
import { positionsChart } from './positions.js';

const BASE: Record<Graha, string> = {
  Sun: 'Sagittarius 15',
  Moon: 'Aquarius 20',
  Mars: 'Leo 10',
  Mercury: 'Capricorn 5',
  Jupiter: 'Pisces 15',
  Venus: 'Scorpio 25',
  Saturn: 'Gemini 5',
  Rahu: 'Gemini 20',
  Ketu: 'Sagittarius 20',
};

const cat = catalog('en');

function lines(over: Partial<Record<Graha, string>>): { rule: string; relief: string } {
  const facts = positionsChart({ lagna: 'Libra 10', planets: { ...BASE, ...over } });
  const [seg] = segmentFacts(facts);
  const view = factsView(seg.value);
  const pick = (r: typeof KEMADRUMA, id: string): string => {
    const ms = r.evaluate(view, 'moon');
    if (isInsufficient(ms) || ms.length !== 1) throw new Error(`${id}: expected one match`);
    return render(cat, `rule.${id}@1`, matchArgs(ms[0] as never, 'other')).text;
  };
  return {
    rule: pick(KEMADRUMA, 'personality.yoga.kemadruma'),
    relief: pick(KEMADRUMA_CANCELLED, 'personality.yoga.kemadruma-cancelled'),
  };
}

const LAGNA_FIRST =
  /^No planet other than the Moon, leaving aside Rahu and Ketu, stands in an angle from your lagna/;

describe('kemadruma route text', () => {
  it('moon route only (Mercury in Cancer, a lagna kendra, blocks the lagna route)', () => {
    const t = lines({ Jupiter: 'Gemini 10', Mercury: 'Cancer 5' });
    expect(t.rule).toContain('stands in the second or twelfth house from your Moon');
    expect(t.rule).not.toContain('your lagna');
    expect(t.relief).toMatch(/^The Moon stands without a planet beside it/);
  });
  it('lagna route only (Venus with the Moon blocks the moon route)', () => {
    const t = lines({ Jupiter: 'Gemini 10', Mercury: 'Scorpio 5', Venus: 'Aquarius 5' });
    expect(t.rule).toMatch(LAGNA_FIRST);
    expect(t.relief).toMatch(LAGNA_FIRST);
    expect(t.relief).toContain('yet a planet stands in an angle from the Moon');
  });
  it('both routes', () => {
    const t = lines({ Jupiter: 'Gemini 10', Mercury: 'Scorpio 5' });
    expect(t.rule).toMatch(
      /^Leaving aside Rahu and Ketu, no planet but the Sun is beside your Moon, and none but the Moon stands in an angle from your lagna\./,
    );
    expect(t.relief).toMatch(/^The Moon stands without a planet beside it/);
  });
});
