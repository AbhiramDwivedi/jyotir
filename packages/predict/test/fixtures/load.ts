/**
 * Rule fixtures as files: fixtures/v3/rules/<ruleId>.json (plan section 9). A case's
 * chart is a named base from _bases.json with a lagna override and planet overrides.
 * Provenance `tests` ids resolve here (provenance.test.ts).
 */
import { readFileSync, readdirSync } from 'node:fs';
import type { Frame, Graha } from '@jyotir/engine';
import { repoFile } from '../spec-text.js';
import type { PositionSpec } from '../positions.js';

export interface ExpectedMatch {
  readonly direction: 'supports' | 'afflicts' | 'modifies';
  readonly grahas: readonly Graha[];
  readonly varga: 'D1' | 'D9' | 'D10';
}
export interface ExpectedWindow {
  readonly level: 'MD' | 'AD';
  readonly lord: Graha;
  readonly direction?: 'supports' | 'afflicts' | 'mixed';
  readonly reasons?: readonly string[];
}
export type Expectation =
  | 'insufficient'
  | { readonly matches: readonly ExpectedMatch[] }
  | { readonly match: boolean; readonly listed: boolean; readonly graha: Graha }
  | {
      readonly windows?: readonly ExpectedWindow[];
      readonly absent?: readonly ExpectedWindow[];
      readonly none?: boolean;
    };

export interface FixtureCase {
  readonly id: string;
  readonly kind: 'positive' | 'negative' | 'boundary';
  readonly frame: Frame;
  /** The verse clause the case is written from. */
  readonly derivedFrom: string;
  readonly chart: {
    readonly base: string;
    readonly lagna?: string | null;
    readonly set?: Partial<Record<Graha, string>>;
  };
  readonly expect: Expectation;
}

export interface FixtureFile {
  readonly file: string;
  readonly rule: string; // rule key
  readonly verse: string;
  readonly runner: 'rule' | 'vargottama' | 'timing';
  readonly cases: readonly FixtureCase[];
}

export const FIXTURE_DIR = repoFile('fixtures/v3/rules/');

interface Base {
  readonly lagna: string;
  readonly planets: PositionSpec['planets'];
}
const BASES = (
  JSON.parse(readFileSync(`${FIXTURE_DIR}_bases.json`, 'utf8')) as {
    bases: Record<string, Base>;
  }
).bases;

export const FIXTURE_FILES: readonly FixtureFile[] = readdirSync(FIXTURE_DIR)
  .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
  .sort()
  .map((f) => ({
    file: f,
    ...(JSON.parse(readFileSync(FIXTURE_DIR + f, 'utf8')) as Omit<FixtureFile, 'file'>),
  }));

/** id -> (file, case) over every fixture file. */
export const FIXTURE_CASES: ReadonlyMap<string, { file: FixtureFile; case: FixtureCase }> = new Map(
  FIXTURE_FILES.flatMap((file) => file.cases.map((c) => [c.id, { file, case: c }])),
);

export function chartOf(c: FixtureCase): PositionSpec {
  const base = BASES[c.chart.base];
  if (!base) throw new Error(`unknown base ${c.chart.base}`);
  const lagna = c.chart.lagna === undefined ? base.lagna : c.chart.lagna;
  return {
    ...(lagna === null ? {} : { lagna }),
    planets: { ...base.planets, ...(c.chart.set ?? {}) },
  };
}
