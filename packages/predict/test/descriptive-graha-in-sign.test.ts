/**
 * Graha in sign (ADR 0029). The catalogue and the JSON match one to one, every text passes the
 * impact lint and the health lint, and a chart built from one verse returns that verse.
 */
import type { Graha, SignIndex } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import text from '../content/en/descriptive/graha-in-sign.json';
import { describeGrahaInSign, GRAHA_IN_SIGN_ENTRIES } from '../src/descriptive/graha-in-sign.js';
import type { FactsView } from '../src/types.js';
import { forbiddenIn } from './health-forbidden.js';
import { impactProblems } from './lint.js';

const TEXT: Record<string, string> = text;
const DEATH = /\b(death|die[sd]?|dying|dead|widow\w*|longevity|long-lived|lifespan|maraka)\b/i;

describe('graha-in-sign catalogue', () => {
  it('has 84 entries, each with text, and no orphan text', () => {
    const ids = GRAHA_IN_SIGN_ENTRIES.map((e) => e.id);
    expect(ids).toHaveLength(84);
    expect(new Set(ids).size).toBe(84);
    expect(Object.keys(TEXT).sort()).toEqual([...ids].sort());
  });

  it('passes the impact lint and the health lint', () => {
    const problems = Object.entries(TEXT).flatMap(([id, t]) => [
      ...impactProblems(t).map((p) => `${id}: ${p}`),
      ...[forbiddenIn(t)].filter((x) => x !== null).map((x) => `${id}: health "${x}"`),
      ...(DEATH.test(t) ? [`${id}: death word`] : []),
    ]);
    expect(problems).toEqual([]);
  });

  it('reads Jupiter in Cancer from Brihat Jataka 18.13', () => {
    // BJ 18.13: Jupiter in Cancer brings gems, sons, wealth, a wife, influence, intelligence
    // and comfort. Every other graha is put in Aries.
    const signs: Partial<Record<Graha, SignIndex>> = { Jupiter: 3 };
    const view = {
      planet: (g: Graha) => ({ sign: signs[g] ?? 0 }),
    } as unknown as FactsView;
    const got = describeGrahaInSign(view);
    expect(got.map((e) => e.id)).toEqual([
      'graha-in-sign.sun.aries',
      'graha-in-sign.moon.aries',
      'graha-in-sign.mars.aries',
      'graha-in-sign.mercury.aries',
      'graha-in-sign.jupiter.cancer',
      'graha-in-sign.venus.aries',
      'graha-in-sign.saturn.aries',
    ]);
    expect(got[4]?.source).toEqual({
      text: 'Brihat Jataka',
      locator: '18.13',
      locatorChecked: true,
    });
  });
});
