/**
 * Decision tables are data (decision-tables.md section 5): ordered rows over
 * the family-verdict states of the table's input symbols; the first row whose
 * condition holds fires.
 */
import type { Domain, DomainState, FamilyId, FamilyState, NonEmpty } from '@jyotir/engine';

/** How an input symbol is computed from family verdicts. */
export type InputSpec =
  | { readonly kind: 'd1'; readonly family: FamilyId; readonly meaning: string }
  | {
      readonly kind: 'varga';
      readonly varga: 'D7' | 'D9' | 'D10';
      readonly families: NonEmpty<FamilyId>;
      readonly meaning: string;
    };

export type Condition<S extends string> =
  | { readonly op: 'lagnaUnavailable' }
  | { readonly op: 'in'; readonly input: S; readonly states: readonly FamilyState[] }
  /** The number of `inputs` whose state is in `states` lies in [min, max]. */
  | {
      readonly op: 'count';
      readonly inputs: readonly S[];
      readonly states: readonly FamilyState[];
      readonly min: number;
      readonly max: number;
    }
  | { readonly op: 'and'; readonly all: readonly Condition<S>[] }
  | { readonly op: 'otherwise' };

export interface DecisionRow<S extends string> {
  readonly id: string;
  readonly when: Condition<S>;
  readonly state: DomainState;
  /** The spec row's condition cell, verbatim (decision-tables.md), for audit. */
  readonly spec: string;
  /** Located verses the row encodes; empty for a purely editorial or structural row. */
  readonly principle: readonly string[];
  /** `classical`: the structure is verse-stated; `editorial`: ours, with reason; `structural`: section 1.1/5 fallbacks. */
  readonly basis: 'classical' | 'editorial' | 'structural';
  /** The spec row's "Principle encoded" cell, verbatim. */
  readonly principleText: string;
  /** Semantic fixtures named for this row in decision-tables.md section 8. */
  readonly fixtures: readonly string[];
}

export interface DecisionTable<S extends string> {
  readonly domain: Domain;
  readonly version: string; // e.g. "marriage@0.2.0-draft"
  readonly inputs: Readonly<Record<S, InputSpec>>;
  readonly rows: NonEmpty<DecisionRow<S>>;
}

export interface TableContext<S extends string> {
  readonly lagnaAvailable: boolean;
  readonly inputs: Readonly<Record<S, FamilyState>>;
}

// Condition builders, so tables read like the spec.
export const lagnaUnavailable = { op: 'lagnaUnavailable' } as const;
export const otherwise = { op: 'otherwise' } as const;
export const isIn = <S extends string>(input: S, ...states: FamilyState[]): Condition<S> => ({
  op: 'in',
  input,
  states,
});
export const count = <S extends string>(
  inputs: readonly S[],
  states: readonly FamilyState[],
  min: number,
  max: number = inputs.length,
): Condition<S> => ({ op: 'count', inputs, states, min, max });
export const anyIn = <S extends string>(inputs: readonly S[], ...states: FamilyState[]) =>
  count(inputs, states, 1);
export const allIn = <S extends string>(inputs: readonly S[], ...states: FamilyState[]) =>
  count(inputs, states, inputs.length);
export const noneIn = <S extends string>(inputs: readonly S[], ...states: FamilyState[]) =>
  count(inputs, states, 0, 0);
export const and = <S extends string>(...all: Condition<S>[]): Condition<S> => ({ op: 'and', all });
