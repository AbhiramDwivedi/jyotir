/**
 * Table validator: enumerates every combination of input states (5^k) times
 * lagna availability and reports coverage, unreachable rows, overlaps
 * (combinations where a later row also holds), and the section 1.1/5
 * invariants. Findings are data; nothing is fixed silently.
 */
import type { DomainState, FamilyState } from '@jyotir/engine';
import { FAMILY_STATES } from '../frames/merge.js';
import { holds } from './engine.js';
import type { DecisionTable, TableContext } from './types.js';

export interface Overlap {
  readonly row: string;
  readonly shadowedBy: string;
  readonly combinations: number;
}

export interface TableReport {
  readonly table: string;
  readonly combinations: number;
  /** Combinations no row matches. */
  readonly uncovered: readonly TableContext<string>[];
  /** Rows that never fire first. */
  readonly unreachable: readonly string[];
  /** Per row, the combinations it also matches that an earlier row takes. */
  readonly overlaps: readonly Overlap[];
  readonly firesFor: Readonly<Record<string, number>>;
  /** Section 1.1: domain `mixed` only for a real contradiction (fav and chal inputs, or a mixed input). */
  readonly mixedWithoutContradiction: readonly TableContext<string>[];
  /** plan 6.4: any insufficient input, or no lagna, must give insufficient. */
  readonly insufficientLeaks: readonly TableContext<string>[];
  /** Section 5: favourable/challenging mirror. Combinations whose mirror does not get the mirrored state. */
  readonly asymmetric: readonly {
    readonly ctx: TableContext<string>;
    readonly state: DomainState;
    readonly mirrorState: DomainState;
  }[];
  /** Section 5: the last rows are no-indication, leans-favourable, leans-challenging, otherwise -> mixed. */
  readonly tailOrderOk: boolean;
  /** Section 5: rows with no semantic fixture named in the spec. */
  readonly rowsWithoutFixture: readonly string[];
  /** Section 5: rows citing no verse and not labelled editorial/structural. */
  readonly rowsWithoutBasis: readonly string[];
}

const MIRROR_STATE: Record<DomainState, DomainState> = {
  favourable: 'challenging',
  challenging: 'favourable',
  'leans-favourable': 'leans-challenging',
  'leans-challenging': 'leans-favourable',
  mixed: 'mixed',
  insufficient: 'insufficient',
  'no-indication': 'no-indication',
};
const MIRROR_FAMILY: Record<FamilyState, FamilyState> = {
  favourable: 'challenging',
  challenging: 'favourable',
  mixed: 'mixed',
  'n/a': 'n/a',
  insufficient: 'insufficient',
};

/** Every context: lagna available or not, times every assignment of the 5 states to the inputs. */
export function* allContexts<S extends string>(symbols: readonly S[]): Generator<TableContext<S>> {
  const n = symbols.length;
  const total = FAMILY_STATES.length ** n;
  for (const lagnaAvailable of [true, false])
    for (let code = 0; code < total; code++) {
      const inputs = {} as Record<S, FamilyState>;
      let c = code;
      for (const s of symbols) {
        inputs[s] = FAMILY_STATES[c % FAMILY_STATES.length] ?? 'n/a';
        c = Math.floor(c / FAMILY_STATES.length);
      }
      yield { lagnaAvailable, inputs };
    }
}

export function validateTable<S extends string>(table: DecisionTable<S>): TableReport {
  const symbols = Object.keys(table.inputs) as S[];
  const rows = table.rows;
  const firesFor: Record<string, number> = Object.fromEntries(rows.map((r) => [r.id, 0]));
  const overlapCounts = new Map<string, number>();
  const uncovered: TableContext<S>[] = [];
  const mixedWithoutContradiction: TableContext<S>[] = [];
  const insufficientLeaks: TableContext<S>[] = [];
  const asymmetric: { ctx: TableContext<S>; state: DomainState; mirrorState: DomainState }[] = [];
  let combinations = 0;
  const stateOf = (ctx: TableContext<S>): DomainState | undefined =>
    rows.find((r) => holds(r.when, ctx))?.state;

  for (const ctx of allContexts(symbols)) {
    combinations++;
    const matching = rows.filter((r) => holds(r.when, ctx));
    const first = matching[0];
    if (!first) {
      uncovered.push(ctx);
      continue;
    }
    firesFor[first.id] = (firesFor[first.id] ?? 0) + 1;
    for (const later of matching.slice(1)) {
      const k = `${later.id}\u0000${first.id}`;
      overlapCounts.set(k, (overlapCounts.get(k) ?? 0) + 1);
    }
    const vals = symbols.map((s) => ctx.inputs[s]);
    const contradiction =
      vals.includes('mixed') || (vals.includes('favourable') && vals.includes('challenging'));
    if (first.state === 'mixed' && !contradiction) mixedWithoutContradiction.push(ctx);
    if ((!ctx.lagnaAvailable || vals.includes('insufficient')) && first.state !== 'insufficient')
      insufficientLeaks.push(ctx);
    const mirror: TableContext<S> = {
      lagnaAvailable: ctx.lagnaAvailable,
      inputs: Object.fromEntries(symbols.map((s) => [s, MIRROR_FAMILY[ctx.inputs[s]]])) as Record<
        S,
        FamilyState
      >,
    };
    const mirrorState = stateOf(mirror);
    if (mirrorState !== undefined && mirrorState !== MIRROR_STATE[first.state])
      asymmetric.push({ ctx, state: first.state, mirrorState });
  }

  const tail = rows.slice(-4).map((r) => [r.state, r.when.op]);
  const tailOrderOk =
    JSON.stringify(tail.map((t) => t[0])) ===
      JSON.stringify(['no-indication', 'leans-favourable', 'leans-challenging', 'mixed']) &&
    rows[rows.length - 1]?.when.op === 'otherwise';

  return {
    table: table.version,
    combinations,
    uncovered,
    unreachable: rows.filter((r) => firesFor[r.id] === 0).map((r) => r.id),
    overlaps: [...overlapCounts.entries()]
      .map(([k, n]) => {
        const [row = '', shadowedBy = ''] = k.split('\u0000');
        return { row, shadowedBy, combinations: n };
      })
      .sort((a, b) => (a.row + a.shadowedBy < b.row + b.shadowedBy ? -1 : 1)),
    firesFor,
    mixedWithoutContradiction,
    insufficientLeaks,
    asymmetric,
    tailOrderOk,
    rowsWithoutFixture: rows.filter((r) => r.fixtures.length === 0).map((r) => r.id),
    rowsWithoutBasis: rows
      .filter((r) => r.principle.length === 0 && r.basis === 'classical')
      .map((r) => r.id),
  };
}
