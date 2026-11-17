/**
 * Frequency of the yoga findings in the wealth and personality readings
 * (docs/handoff/yogas-in-readings.md, unit U2): each rule that supports or afflicts is found in
 * under 1 chart in 7 (ADR 0027 sample, cut to 1,500 seeded `positionsChart` charts because 3,000
 * took 21 s; random lagna,
 * Mercury within 27 degrees of the Sun and Venus within 46, the rest uniform). Kemadruma is
 * counted net of its cancellation, as the reading asserts it.
 */
import { describe, expect, it } from 'vitest';
import { factsView, isInsufficient, RULES, snapshotAt } from '../src/index.js';
import type { Rule } from '../src/index.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';

const N = 1500;
const LIMIT = 1 / 7;
const SIGN_NAMES = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
];

/** A seeded linear congruential generator in [0, 1). */
function lcg(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** "Sign deg" from an absolute longitude, degrees floored to 2 decimals and kept under 30. */
function fmt(lon: number): string {
  const l = ((lon % 360) + 360) % 360;
  const sign = Math.floor(l / 30);
  const deg = Math.min(Math.floor((l - sign * 30) * 100) / 100, 29.99);
  return `${SIGN_NAMES[sign] ?? 'Aries'} ${deg.toFixed(2)}`;
}

function spec(rand: () => number): PositionSpec {
  const any = () => rand() * 360;
  const near = (from: number, max: number) => from + (rand() * 2 - 1) * max;
  const sun = any();
  return {
    lagna: fmt(any()),
    planets: {
      Sun: fmt(sun),
      Moon: fmt(any()),
      Mars: fmt(any()),
      Mercury: fmt(near(sun, 27)),
      Jupiter: fmt(any()),
      Venus: fmt(near(sun, 46)),
      Saturn: fmt(any()),
      Rahu: fmt(any()),
    },
    lacksStrength: [],
  };
}

/** The yoga rules of unit U2 (U1's neecha bhanga and the older yoga rules are not counted). */
const NEW =
  /^(wealth\.yoga\.(dhana-yoga|raja-exalted-in-2nd|daridra-)|personality\.yoga\.(ruchaka|bhadra|hamsa|malavya|shasha|durudhara|kemadruma|pravrajya))/;
const ids = (r: Rule): boolean => NEW.test(r.id);
const COUNTED = RULES.filter(
  (r) => ids(r) && r.precedence !== 'exception' && r.direction !== 'modifies',
);
const KEMADRUMA = RULES.find((r) => r.id === 'personality.yoga.kemadruma');
const CANCEL = RULES.find((r) => r.id === 'personality.yoga.kemadruma-cancelled');

const found = (rule: Rule, view: ReturnType<typeof factsView>): boolean =>
  rule.frames.some((f) => {
    const out = rule.evaluate(view, f);
    return !isInsufficient(out) && out.length > 0;
  });

describe('yoga findings in wealth and personality: frequency', () => {
  it('each supporting or afflicting rule is found in under 1 chart in 7', () => {
    expect(COUNTED.length).toBeGreaterThanOrEqual(17);
    expect(KEMADRUMA && CANCEL).toBeTruthy();
    const rand = lcg(20261116);
    const hits = new Map<string, number>(COUNTED.map((r) => [r.id, 0]));
    let kemadrumaRaw = 0;
    for (let i = 0; i < N; i++) {
      const f = positionsChart(spec(rand));
      const view = factsView(snapshotAt(f, Date.parse(f.resolved.utc)));
      for (const r of COUNTED) {
        if (r.id === 'personality.yoga.kemadruma') {
          const raw = found(r, view);
          if (raw) kemadrumaRaw++;
          if (raw && !(CANCEL && found(CANCEL, view))) hits.set(r.id, (hits.get(r.id) ?? 0) + 1);
        } else if (found(r, view)) hits.set(r.id, (hits.get(r.id) ?? 0) + 1);
      }
    }
    const lines = [...hits].map(
      ([id, n]) => `${id.padEnd(48)} ${((100 * n) / N).toFixed(1).padStart(5)}%`,
    );
    console.log(
      `yoga frequency, ${String(N)} charts (kemadruma raw ${((100 * kemadrumaRaw) / N).toFixed(1)}%)\n${lines.join('\n')}`,
    );
    for (const [id, n] of hits) expect(n / N, id).toBeLessThan(LIMIT);
  }, 60_000);
});
