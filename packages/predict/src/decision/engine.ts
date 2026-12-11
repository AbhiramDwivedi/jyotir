/** First-match evaluation of a decision table. Total and deterministic. */
import type { DomainState, Result } from '@jyotir/engine';
import type { Condition, DecisionRow, DecisionTable, TableContext } from './types.js';

export function holds<S extends string>(c: Condition<S>, ctx: TableContext<S>): boolean {
  switch (c.op) {
    case 'lagnaUnavailable':
      return !ctx.lagnaAvailable;
    case 'otherwise':
      return true;
    case 'in':
      return c.states.includes(ctx.inputs[c.input]);
    case 'count': {
      const n = c.inputs.filter((s) => c.states.includes(ctx.inputs[s])).length;
      return n >= c.min && n <= c.max;
    }
    case 'and':
      return c.all.every((x) => holds(x, ctx));
    case 'or':
      return c.any.some((x) => holds(x, ctx));
  }
}

export interface Decision<S extends string> {
  readonly row: DecisionRow<S>;
  readonly state: DomainState;
}

/** The first row whose condition holds. Fails (never guesses) if no row holds or an input is missing. */
export function decide<S extends string>(
  table: DecisionTable<S>,
  ctx: TableContext<S>,
): Result<Decision<S>> {
  const missing = (Object.keys(table.inputs) as S[]).filter((s) => !(s in ctx.inputs));
  if (missing.length > 0)
    return {
      ok: false,
      diagnostics: [
        {
          code: 'INVALID_INPUT',
          severity: 'error',
          message: `${table.version}: inputs missing: ${missing.join(', ')}`,
        },
      ],
    };
  const row = table.rows.find((r) => holds(r.when, ctx));
  if (!row)
    return {
      ok: false,
      diagnostics: [
        {
          code: 'INVALID_INPUT',
          severity: 'error',
          message: `${table.version}: no row matches ${JSON.stringify(ctx)}`,
        },
      ],
    };
  return { ok: true, value: { row, state: row.state }, diagnostics: [] };
}
