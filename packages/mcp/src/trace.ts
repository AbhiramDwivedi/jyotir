/**
 * The reasoning trace on tool replies. Each engine tool adds the evidence behind its answer
 * (rules fired and overridden, the decision-table row, period reasons, chart sensitivity) as
 * JSON, in structuredContent and, for clients that pass only text to the model, at the end of
 * the text. The prose before it is unchanged. structuredContent also carries that prose as
 * `text`, because some clients (Claude among them) give the model only structuredContent when
 * a reply has it.
 */
import { TRACE_SCHEMA, type TraceDetail } from '@jyotir/predict/src/api';
import { ToolInputError } from './birth.js';

export type TraceMode = TraceDetail | 'none';

export const TRACE_PROPERTY = {
  trace: {
    type: 'string',
    enum: ['compact', 'full', 'none'],
    description:
      'Reasoning trace to return with the answer: the rules that fired and what overrode them, the decision-table row behind each verdict, the dasha periods with their reasons, and how close key points are to changing with the birth time. "compact" (default) gives what decided each verdict; "full" adds the findings that did not decide, every period and the yogas checked and absent; "none" returns the text only.',
  },
} as const;

export function traceMode(args: Readonly<Record<string, unknown>>): TraceMode {
  const t = args.trace;
  if (t === undefined) return 'compact';
  if (t === 'compact' || t === 'full' || t === 'none') return t;
  throw new ToolInputError('trace must be one of compact, full, none');
}

/** How a model should read the trace; said once, at the head of each trace block. */
export const TRACE_GUIDE =
  'Computed by the Jyotir engine; use these values as given and do not recompute them. ' +
  'A verdict comes from its decision-table row (decision.row, decision.when) over the inputs listed. ' +
  'Findings: "decided" set the family state; "lower-rung" fired but a higher rung (exception > dignity > placement > aspect) decided; ' +
  '"overridden" was set aside by the exception named; "counted-elsewhere" is counted once under another heading. ' +
  'Name the rule, planet, house and source behind each claim. Claim no yoga that is not in yogas.present. ' +
  'Where sensitivity says fragile, say the point depends on the exact birth time; ' +
  'a field whose ambiguous flag is true differs inside the given birth-time window, so give both values or ask for a closer time. ' +
  'Pass on each entry of warnings. ' +
  'These are tendencies from classical texts, not certainties.';

/**
 * The text with the trace appended, and the structured content carrying both: the prose as
 * `text` (first, so a model reading only structuredContent meets the reading before the data),
 * any tool data, then the trace.
 */
export function withTrace(
  text: string,
  trace: Record<string, unknown> | undefined,
  structured: Record<string, unknown> = {},
): { text: string; structured: Record<string, unknown> | undefined } {
  if (trace === undefined)
    return {
      text,
      structured: Object.keys(structured).length > 0 ? { text, ...structured } : undefined,
    };
  const body = { schema: TRACE_SCHEMA, guide: TRACE_GUIDE, ...trace };
  return {
    text: `${text}\n\n## Reasoning trace (${TRACE_SCHEMA})\n\`\`\`json\n${JSON.stringify(body)}\n\`\`\``,
    structured: { text, ...structured, trace: body },
  };
}
