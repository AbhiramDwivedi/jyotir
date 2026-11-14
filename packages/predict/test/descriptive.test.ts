/**
 * Group D wiring: describeChart fills every module, and stri jataka (BPHS 80) appears only when
 * the chart is marked a woman's. The module tests (descriptive-*.test.ts) check the readings.
 */
import { NORTH_INDIAN_V1 } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import {
  DESCRIPTIVE_MODULES,
  buildReport,
  describeChart,
  factsView,
  snapshotAt,
} from '../src/index.js';
import { reviewFacts } from './review/facts.js';

// Indira Gandhi (Allahabad 1917-11-19 23:11, exact time): every module has a reading.
const facts = reviewFacts('indira-gandhi');
const view = factsView(snapshotAt(facts, Date.parse(facts.resolved.utc)));

describe('describeChart', () => {
  it('fills each module on a woman’s chart', () => {
    const r = describeChart(facts, view, { gender: 'female' });
    for (const m of DESCRIPTIVE_MODULES) expect(r[m].length, m).toBeGreaterThan(0);
    expect(r.grahaInSign).toHaveLength(7);
    expect(r.panchangBirth).toHaveLength(3);
  });

  it('leaves stri jataka out unless the chart is marked a woman’s', () => {
    for (const gender of ['male', 'unspecified', undefined] as const) {
      expect(describeChart(facts, view, { gender }).striJataka).toEqual([]);
      const rep = buildReport(facts, NORTH_INDIAN_V1, 'en', {
        asOf: '2026-10-20' as never,
        ...(gender ? { gender } : {}),
      });
      if (!rep.ok) throw new Error(rep.diagnostics.map((d) => d.message).join('; '));
      expect(rep.value.placements.groups.map((g) => g.module)).not.toContain('striJataka');
    }
    const her = buildReport(facts, NORTH_INDIAN_V1, 'en', {
      asOf: '2026-10-20' as never,
      gender: 'female',
    });
    if (!her.ok) throw new Error('report failed');
    expect(her.value.placements.groups.map((g) => g.module)).toEqual([...DESCRIPTIVE_MODULES]);
  });
});
