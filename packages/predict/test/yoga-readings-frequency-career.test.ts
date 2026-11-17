/**
 * Frequency gate for the yoga rules of the career and health readings
 * (docs/handoff/yogas-in-readings.md, decision 3 and 4): on the ADR 0027 sample of 3,000 random
 * charts (test/yoga-sample.ts: random lagna, Mercury within 27 degrees of the Sun, Venus within
 * 46, the rest uniform, seeded) each rule must fire in under one chart in seven.
 *
 * The sample carries strength facts with every graha at or above its Shadbala minimum, so the
 * Shadbala clause of a strength gate never removes a chart here: the figures are upper bounds.
 */
import { describe, expect, it } from 'vitest';
import { RULES } from '../src/rules/catalog.js';
import { isInsufficient } from '../src/types.js';
import { SAMPLE_SIZE, sampleViews } from './yoga-sample.js';

const LIMIT = 1 / 7;
const IDS = RULES.filter(
  (r) =>
    /^career\.yoga\.(raja-|yogakaraka|adhi|neecha-bhanga-raja)/.test(r.id) ||
    r.id === 'health.yoga.harsha',
).map((r) => r.id);

describe('yoga readings: each new rule fires in under 1 chart in 7 (ADR 0027 sample)', () => {
  const views = sampleViews();
  it('the sample is the 3,000 charts', () => {
    expect(views).toHaveLength(SAMPLE_SIZE);
  });
  it('the sample covers every new rule', () => {
    expect(IDS.length).toBeGreaterThanOrEqual(9);
  });
  it.each(IDS)(
    '%s',
    (id) => {
      const rule = RULES.find((r) => r.id === id);
      if (!rule) throw new Error(id);
      let fired = 0;
      for (const v of views) {
        const m = rule.evaluate(v, 'lagna');
        expect(isInsufficient(m), 'strength facts are present, so no chart is insufficient').toBe(
          false,
        );
        if (!isInsufficient(m) && m.length > 0) fired++;
      }
      console.log(`FREQ ${id} ${((fired / views.length) * 100).toFixed(1)}%`);
      expect(fired / views.length).toBeLessThan(LIMIT);
    },
    120_000,
  );
});
