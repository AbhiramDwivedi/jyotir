/**
 * The ADR 0027 sample: random charts built with `positionsChart`: a random lagna, Mercury within
 * 27 degrees of the Sun, Venus within 46, every other graha uniform. Seeded, so it is deterministic.
 * `lacksStrength: []` gives the chart strength facts with every graha at or above its Shadbala
 * minimum, so a strength gate never removes a finding here: a measured frequency is an upper bound.
 */
import { SIGNS } from '@jyotir/engine';
import { segmentFacts } from '../src/facts/segments.js';
import { factsView } from '../src/facts/view.js';
import type { FactsView } from '../src/types.js';
import { positionsChart } from './positions.js';

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const wrap = (x: number): number => ((x % 360) + 360) % 360;
const pos = (lon: number): string => {
  const l = Math.floor(wrap(lon) * 1000) / 1000;
  const sign = Math.floor(l / 30);
  return `${String(SIGNS[sign])} ${(l - sign * 30).toFixed(3)}`;
};

export const SAMPLE_SIZE = 3000;

export function sampleViews(n = SAMPLE_SIZE, seed = 27): FactsView[] {
  const r = mulberry32(seed);
  const out: FactsView[] = [];
  for (let i = 0; i < n; i++) {
    const sun = r() * 360;
    const facts = positionsChart({
      lagna: pos(r() * 360),
      planets: {
        Sun: pos(sun),
        Moon: pos(r() * 360),
        Mars: pos(r() * 360),
        Mercury: pos(sun + (r() * 2 - 1) * 27),
        Jupiter: pos(r() * 360),
        Venus: pos(sun + (r() * 2 - 1) * 46),
        Saturn: pos(r() * 360),
        Rahu: pos(r() * 360),
      },
      lacksStrength: [],
    });
    const [seg] = segmentFacts(facts);
    out.push(factsView(seg.value));
  }
  return out;
}
