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
import { DOMAIN_CODED_IDS } from '../src/descriptive/domains.js';
import { catalog } from '../src/report/content.js';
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

describe('a reading against its domain verdict says which wins (ADR 0033)', () => {
  it('codes only ids the catalogue has', () => {
    const cat = catalog('en');
    for (const id of DOMAIN_CODED_IDS) expect(cat.entries.has(id), id).toBe(true);
  });

  // Tagore (Calcutta 1861-05-07): the ruler of the 11th sits in the 6th, and BPHS 24.126 reads
  // illness there, while the health verdict leans favourable.
  it('adds the precedence line after a conflicting reading, and only there', () => {
    const tagore = reviewFacts('tagore');
    const rep = buildReport(tagore, NORTH_INDIAN_V1, 'en', { asOf: '1880-01-01' as never });
    if (!rep.ok) throw new Error('report failed');
    const health = rep.value.domains.find((d) => d.domain === 'health');
    expect(['favourable', 'leans-favourable']).toContain(health?.state);
    const readings = rep.value.placements.groups.flatMap((g) => g.readings);
    const r = readings.find((x) => x.id === 'lord-in-house.11.6');
    expect(r?.precedence?.map((p) => p.text)).toEqual([
      'Your overall reading for health above takes this into account, so go by that.',
    ]);
    // A reading carries at most one such line, however many domains it disagrees with.
    expect(readings.every((x) => (x.precedence?.length ?? 0) <= 1)).toBe(true);
    // Seven readings on this chart disagree with a verdict (five before the -96 lean rows turned
    // two mixed verdicts into leans); the rest stand without the line.
    expect(readings.filter((x) => x.precedence).map((x) => x.id)).toHaveLength(7);
  });
});
