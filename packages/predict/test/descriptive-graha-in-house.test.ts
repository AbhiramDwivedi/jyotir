/**
 * Graha in house (ADR 0030): text coverage, the reader-text lints, and one chart taken from a
 * verse (BPHS 18.8: Jupiter in the 7th house from the lagna).
 */
import { GRAHAS } from '@jyotir/engine';
import type { Graha, HouseNumber, SignIndex } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import text from '../content/en/descriptive/graha-in-house.json';
import { GRAHA_IN_HOUSE_ENTRIES, describeGrahaInHouse } from '../src/descriptive/graha-in-house.js';
import type { FactsView } from '../src/types.js';
import { HEALTH_FORBIDDEN } from './health-forbidden.js';
import { impactProblems } from './lint.js';

const TEXT: Readonly<Record<string, string>> = text;
const LIFE_WORDS =
  /\b(death|deaths|die|dies|died|dead|widow\w*|longevity|long-lived|short-lived|lifespan|life span|long life|short life)\b/i;

/** A chart stated by houses only: the lagna sign and each graha's house from it. */
function chartView(
  lagna: SignIndex | undefined,
  houses: Partial<Record<Graha, HouseNumber>>,
): FactsView {
  const view: Pick<FactsView, 'lagnaSign' | 'houseOf'> = {
    lagnaSign: () => lagna,
    houseOf: (frame, g) =>
      lagna === undefined || frame !== 'lagna' ? undefined : (houses[g] ?? 1),
  };
  return view as FactsView;
}

describe('graha-in-house', () => {
  it('has 107 entries (no Moon in the 8th), each with text, and no text without an entry', () => {
    const ids = GRAHA_IN_HOUSE_ENTRIES.map((e) => e.id);
    expect(new Set(ids).size).toBe(107);
    expect(ids).not.toContain('graha-in-house.moon.8');
    expect(Object.keys(TEXT).sort()).toEqual([...ids].sort());
  });

  it('every text passes the reader lints and names no death, longevity or forbidden health term', () => {
    const problems = Object.entries(TEXT).flatMap(([id, t]) => [
      ...impactProblems(t).map((p) => `${id}: ${p}`),
      ...(HEALTH_FORBIDDEN.test(t)
        ? [`${id}: health-forbidden "${String(HEALTH_FORBIDDEN.exec(t)?.[0])}"`]
        : []),
      ...(LIFE_WORDS.test(t) ? [`${id}: life word`] : []),
    ]);
    expect(problems).toEqual([]);
  });

  it('BPHS 18.8: Jupiter in the 7th house returns the BPHS 18.8 entry', () => {
    const got = describeGrahaInHouse(chartView(0, { Jupiter: 7 }));
    expect(got.map((e) => e.id)).toHaveLength(GRAHAS.length);
    const jupiter = got.find((e) => e.id.startsWith('graha-in-house.jupiter.'));
    expect(jupiter?.id).toBe('graha-in-house.jupiter.7');
    expect(jupiter?.source).toMatchObject({ text: 'BPHS', locator: '18.8' });
  });

  it('returns nothing without a lagna', () => {
    expect(describeGrahaInHouse(chartView(undefined, { Jupiter: 7 }))).toEqual([]);
  });
});
