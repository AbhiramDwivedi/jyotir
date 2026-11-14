/**
 * Facts snapshots of the review charts (test/review/facts/<id>.json), written
 * by generate.review.ts. Tests read the snapshots, so the merge gate never
 * loads the ephemeris; only the generator does.
 */
import { readFileSync } from 'node:fs';
import type { ReportFacts } from '../../src/index.js';
import type { ReportOptions } from '../../src/index.js';
import { REVIEW_CHARTS } from './charts.js';

export const FACTS_DIR = new URL('./facts/', import.meta.url);

/** The FullFacts fields buildReport reads (ReportFacts), and nothing else. */
export const REPORT_FACT_KEYS = [
  'provenance',
  'resolved',
  'lagnaFrame',
  'planets',
  'vargas',
  'aspects',
  'conjunctions',
  'paksha',
  'dasha',
  'strength',
  'panchang',
] as const;

export function reviewFacts(id: string): ReportFacts {
  return JSON.parse(readFileSync(new URL(`${id}.json`, FACTS_DIR), 'utf8')) as ReportFacts;
}

export function reviewOptions(id: string): ReportOptions {
  const c = REVIEW_CHARTS.find((x) => x.id === id);
  if (!c) throw new Error(`no review chart ${id}`);
  return { asOf: c.input.asOf, gender: c.input.gender ?? 'unspecified' };
}
