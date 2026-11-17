/**
 * Union frequency of the yoga support rules of the career, personality and wealth readings on the
 * real-sky sample (test/real-sky-sample.ts: 2,000 charts from the engine with real Shadbala).
 * The union is the share of charts in which any `<domain>.yoga.*` rule that supports (and is not a
 * precedence exception) matches in any frame. Personality leaves out the older
 * `benefic-lagna-lord-in-kendra-or-trikona`, which the yoga handoff did not add.
 *
 * The caps below are regression guards, not independent targets. Each is set just above the
 * union measured on this sample: career 29.1% (cap 30%), personality 30.6% (cap 31%; it was 29.3%
 * until the durudhara gate changed from every forming graha strong to one strong graha on each
 * side of the Moon), wealth 15.9% (cap 20%). The plan's original targets (career 20%,
 * personality 30%) were set before any real-sky measurement; with the strength gates and the
 * 10th-house relevance cut career measures 29.1%, and cutting further would mean dropping core
 * BPHS ch. 34 raja yogas. The sampler of test/yoga-sample.ts gives every graha its Shadbala
 * minimum, so strength gates cannot bite there; it is not the basis for these.
 */
import { beforeAll, describe, expect, it } from 'vitest';
import { RULES } from '../src/rules/catalog.js';
import type { FactsView } from '../src/types.js';
import { isInsufficient } from '../src/types.js';
import { REAL_SKY_SIZE, realSkyViews } from './real-sky-sample.js';

const OLDER = 'personality.yoga.benefic-lagna-lord-in-kendra-or-trikona';
const GRAHAS = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;

let views: FactsView[] = [];
beforeAll(async () => {
  views = await realSkyViews();
}, 300_000);

const union = (domain: string): number => {
  const rules = RULES.filter(
    (r) =>
      r.id.startsWith(`${domain}.yoga.`) &&
      r.id !== OLDER &&
      r.direction === 'supports' &&
      r.precedence !== 'exception',
  );
  let n = 0;
  for (const v of views) {
    const hit = rules.some((r) =>
      r.frames.some((f) => {
        const o = r.evaluate(v, f);
        return !isInsufficient(o) && o.length > 0;
      }),
    );
    if (hit) n++;
  }
  console.log(`UNION ${domain} ${((100 * n) / views.length).toFixed(1)}%`);
  return n / views.length;
};

describe('yoga readings on the real sky', () => {
  it('the sample is 2,000 charts with realistic strength', () => {
    expect(views).toHaveLength(REAL_SKY_SIZE);
    let meet = 0;
    let total = 0;
    for (const v of views)
      for (const g of GRAHAS) {
        const s = v.shadbala(g);
        if (s === undefined) continue;
        total++;
        if (s.meetsMinimum) meet++;
      }
    expect(total).toBe(views.length * 7);
    // Measured 78.2%: strength gates must have something to cut.
    expect(meet / total).toBeGreaterThan(0.6);
    expect(meet / total).toBeLessThan(0.9);
  });
  it('career yoga union is at most 30%', () => {
    expect(union('career')).toBeLessThanOrEqual(0.3);
  });
  it('personality yoga union is at most 31%', () => {
    expect(union('personality')).toBeLessThanOrEqual(0.31);
  });
  it('wealth yoga union is at most 20%', () => {
    expect(union('wealth')).toBeLessThanOrEqual(0.2);
  });
});
