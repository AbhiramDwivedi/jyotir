/** Shape of docs/spec/functional-nature.json (spec v1.1.0-draft, functional-nature.md section 7). */
import type { Graha } from '@jyotir/engine';

export type FunctionalClass = 'benefic' | 'malefic' | 'neutral' | 'mixed';

export interface FunctionalNatureEntry {
  readonly class: FunctionalClass;
  readonly houses: readonly number[];
  readonly reasons: readonly string[];
  readonly classSource: 'verse' | 'derived';
  readonly maraka: boolean;
  readonly marakaSource: 'verse' | 'adi-rule' | 'none';
  readonly doesNotKill: boolean;
  readonly qualifier?: 'mild';
  readonly conditional?: true;
}

export interface DisputedEntry {
  readonly id: string;
  readonly graha: string; // a Graha name, or 'all' for cross-lagna entries
  readonly issue: string;
  readonly choice: string;
  readonly why: string;
}

export interface LagnaFunctionalNature {
  readonly houseLords: readonly Graha[];
  readonly grahas: Readonly<Record<Graha, FunctionalNatureEntry>>;
  readonly yogakaraka: readonly Graha[];
  readonly yogakarakaCombinations: readonly (readonly Graha[])[];
  readonly notes: readonly string[];
  readonly disputed: readonly DisputedEntry[];
  readonly verses: string;
}

export const LAGNA_NAMES = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

export type LagnaName = (typeof LAGNA_NAMES)[number];

export type FunctionalNatureTable = Readonly<Record<LagnaName, LagnaFunctionalNature>>;
