/**
 * Panchang birth readings (ADR 0032): every entry has text and every text passes the reader
 * lints; one panchang taken from Jatakabharanam tithiphala 14 (Chaturdashi), yogaphala 27
 * (Vaidhriti) and karanaphala 7 (Vishti) returns those readings.
 */
import { readFileSync } from 'node:fs';
import type { IsoUtc, Panchang, Segmented } from '@jyotir/engine';
import { describe, expect, it } from 'vitest';
import {
  PANCHANG_BIRTH_ENTRIES,
  describePanchangBirth,
} from '../src/descriptive/panchang-birth.js';
import { HEALTH_FORBIDDEN } from './health-forbidden.js';
import { impactProblems } from './lint.js';

const TEXT = JSON.parse(
  readFileSync(new URL('../content/en/descriptive/panchang-birth.json', import.meta.url), 'utf8'),
) as Record<string, string>;
const DEATH = /\b(death|die[sd]?|dying|dead|widow\w*|longevity|long-lived|long life|lifespan)\b/i;

describe('panchang-birth content', () => {
  it('has one text per entry and one entry per text', () => {
    expect(new Set(Object.keys(TEXT))).toEqual(new Set(PANCHANG_BIRTH_ENTRIES.map((e) => e.id)));
    expect(PANCHANG_BIRTH_ENTRIES).toHaveLength(16 + 27 + 11);
  });

  it('passes the impact lint and names no health, death or longevity term', () => {
    const problems = Object.entries(TEXT).flatMap(([id, t]) => [
      ...impactProblems(t).map((p) => `${id}: ${p}`),
      ...(HEALTH_FORBIDDEN.test(t) ? [`${id}: health term`] : []),
      ...(DEATH.test(t) ? [`${id}: death term`] : []),
    ]);
    expect(problems).toEqual([]);
  });
});

describe('describePanchangBirth', () => {
  const at = (s: string): IsoUtc => s as IsoUtc;
  // The first half of the dark-fortnight Chaturdashi (tithi 29) is half-tithi 57, Vishti.
  const chaturdashi = (yoga: number): Panchang => ({
    tithi: { index: 29, paksha: 'krishna', endsUtc: at('2000-01-01T00:00:00Z') },
    vara: 'Sunday',
    nakshatra: { index: 1, endsUtc: at('2000-01-01T00:00:00Z') },
    yoga: { index: yoga, endsUtc: at('2000-01-01T00:00:00Z') },
    karana: { halfTithi: 57, name: 'Vishti', endsUtc: at('2000-01-01T00:00:00Z') },
    sunriseUtc: at('1999-12-31T01:00:00Z'),
    sunriseDefinition: 'upper-limb-refracted',
  });
  const seg = (value: Panchang, from: string, to: string) => ({
    fromUtc: at(from),
    toUtc: at(to),
    value,
  });

  it('reads the dark Chaturdashi as tithi 14 (tithiphala 14), with Vaidhriti and Vishti for an exact birth time', () => {
    const panchang: Segmented<Panchang> = [
      seg(chaturdashi(26), '1999-12-31T10:00:00Z', '1999-12-31T10:00:00Z'),
    ];
    expect(describePanchangBirth({ panchang }).map((e) => e.id)).toEqual([
      'panchang-birth.tithi.14',
      'panchang-birth.yoga.vaidhriti',
      'panchang-birth.karana.vishti',
    ]);
  });

  it('leaves out a limb that changes over the birth-time window', () => {
    const panchang: Segmented<Panchang> = [
      seg(chaturdashi(15), '1999-12-31T09:00:00Z', '1999-12-31T10:00:00Z'),
      seg(chaturdashi(16), '1999-12-31T10:00:00Z', '1999-12-31T11:00:00Z'),
    ];
    expect(describePanchangBirth({ panchang }).map((e) => e.id)).toEqual([
      'panchang-birth.tithi.14',
      'panchang-birth.karana.vishti',
    ]);
  });
});
