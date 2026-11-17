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
  readonly varga: 'D1' | 'D7' | 'D9' | 'D10';
}
export interface ExpectedWindow {
  readonly level: 'MD' | 'AD';
  readonly lord: Graha;
  readonly direction?: 'supports' | 'afflicts' | 'mixed';
  /** The activations, in the order owns, occupies, karaka (TimingReading.activates). */
  readonly reasons?: readonly string[];
  /** Section 10.3: every rule key of the lord's roles, in the order the line holds them. */
  readonly ruleIds?: readonly string[];
  /** Section 10.3: every role, e.g. [{activation:'owns',house:11},{activation:'occupies',house:2}]. */
  readonly roles?: readonly (
    | { readonly activation: 'owns' | 'occupies'; readonly house: number }
    | { readonly activation: 'karaka' }
  )[];
  /** The lord activates only as a karaka (the 'karaka period only' label). */
  readonly karakaOnly?: boolean;
  /** The lord owns a caution house of the domain. */
  readonly caution?: boolean;
}
export type Expectation =
  | 'insufficient'
  | { readonly matches: readonly ExpectedMatch[] }
  | { readonly match: boolean; readonly listed: boolean; readonly graha: Graha }
  | { readonly present: boolean; readonly frames: readonly string[]; readonly classical: string }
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
  /** A named base with overrides, or a full chart (independent fixtures). */
  readonly chart: {
    readonly base?: string;
    readonly lagna?: string | null;
    readonly set?: Partial<Record<Graha, string>>;
    readonly planets?: PositionSpec['planets'];
    /** Grahas stated below their Shadbala minimum (positions cannot give Shadbala; M5). */
    readonly lacksStrength?: readonly Graha[];
  };
  readonly expect: Expectation;
  /** A known disagreement between the verse reading and the rule (second independent set only). */
  readonly expectedFailure?: boolean;
  /** Finding id: an expected failure, or (without expectedFailure) a resolved finding (see _findings.json). */
  readonly finding?: string;
}

export interface FixtureFile {
  readonly file: string;
  readonly rule: string; // rule key
  readonly verse: string;
  readonly runner: 'rule' | 'vargottama' | 'timing' | 'popular';
  /** Set on files written by a separate agent that did not see the rule code (plan section 11). */
  readonly author?: string;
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

/** Written by a separate agent from the verse and the record only (plan section 11). */
export const INDEPENDENT_DIR = repoFile('fixtures/v3/rules-independent/');

const readDir = (dir: string): FixtureFile[] =>
  readdirSync(dir)
    .filter((f) => f.endsWith('.json') && !f.startsWith('_'))
    .sort()
    .map((f) => ({
      file: f,
      ...(JSON.parse(readFileSync(dir + f, 'utf8')) as Omit<FixtureFile, 'file'>),
    }));

export const FIXTURE_FILES: readonly FixtureFile[] = readDir(FIXTURE_DIR);
export const INDEPENDENT_FILES: readonly FixtureFile[] = readDir(INDEPENDENT_DIR);

/** A second independent set, written from the verse only; may mark known findings as expected failures. */
export const INDEPENDENT2_DIR = repoFile('fixtures/v3/rules-independent2/');
export const INDEPENDENT2_FILES: readonly FixtureFile[] = readDir(INDEPENDENT2_DIR);

/** A third independent set (neecha bhanga and yoga rules), written from verse and provenance prose only. */
export const INDEPENDENT3_DIR = repoFile('fixtures/v3/rules-independent3/');
export const INDEPENDENT3_FILES: readonly FixtureFile[] = readDir(INDEPENDENT3_DIR);

/** id -> (file, case) over every fixture file. */
export const FIXTURE_CASES: ReadonlyMap<string, { file: FixtureFile; case: FixtureCase }> = new Map(
  [...FIXTURE_FILES, ...INDEPENDENT_FILES].flatMap((file) =>
    file.cases.map((c) => [c.id, { file, case: c }]),
  ),
);

export function chartOf(c: FixtureCase): PositionSpec {
  if (c.chart.base === undefined) {
    if (!c.chart.planets) throw new Error(`${c.id}: chart has neither base nor planets`);
    return {
      ...(c.chart.lagna ? { lagna: c.chart.lagna } : {}),
      planets: c.chart.planets,
      ...(c.chart.lacksStrength ? { lacksStrength: c.chart.lacksStrength } : {}),
    };
  }
  const base = BASES[c.chart.base];
  if (!base) throw new Error(`unknown base ${c.chart.base}`);
  const lagna = c.chart.lagna === undefined ? base.lagna : c.chart.lagna;
  return {
    ...(lagna === null ? {} : { lagna }),
    planets: { ...base.planets, ...(c.chart.set ?? {}) },
    ...(c.chart.lacksStrength ? { lacksStrength: c.chart.lacksStrength } : {}),
  };
}
