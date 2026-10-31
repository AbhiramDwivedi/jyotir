/**
 * Shared semantic fixtures of decision-tables.md section 16.6 that belong to no single domain.
 *
 * V3/semantic/counting/marriage-unchanged-1 (section 2.2, OQ-DT-20): the nine M3 review charts
 * give the same marriage and personality rows as before the M6a domains. This is a deliberate
 * regression pin, not correctness evidence: BASELINE was read once from the evaluator at commit
 * 5c685e6 (the last commit before any M6a domain was merged, after owner decision O14 changed
 * personality on purpose) and is written here literally; nothing in it is computed at test
 * time. A change that moves a marriage or personality row on purpose must say so and update the
 * baseline by hand.
 *
 * One entry per run of consecutive birth-time segments with the same reading:
 * `<segments>x <row> <state> | <inputs> | <family>/<frame>=<state>:<counted>/<countedUnder>`,
 * states abbreviated f(avourable), c(hallenging), m(ixed), n(/a), i(nsufficient).
 */
import { describe, expect, it } from 'vitest';
import { MARRIAGE, PERSONALITY, RULES, evaluateDomain } from '../src/index.js';
import type { DomainEvaluation } from '../src/index.js';
import { REVIEW_CHARTS } from './review/charts.js';
import { reviewFacts } from './review/facts.js';

const ABBR: Readonly<Record<string, string>> = {
  favourable: 'f',
  challenging: 'c',
  mixed: 'm',
  'n/a': 'n',
  insufficient: 'i',
};
const ab = (s: string): string => ABBR[s] ?? s;

/** The runs of consecutive segments with the same row, inputs and family verdicts. */
function runs(e: DomainEvaluation): string[] {
  const enc = e.segments.map(({ value: v }) => {
    const inputs = Object.entries(v.inputs)
      .map(([k, x]) => `${k}=${ab(x)}`)
      .join(' ');
    const families = v.families
      .map((f) => {
        const h = (f as { house?: number }).house;
        const at = `${f.family}/${f.frame}${h === undefined ? '' : `/${String(h)}`}`;
        return `${at}=${ab(f.state)}:${String(f.because.length)}/${String(f.countedUnder?.length ?? 0)}`;
      })
      .join(' ');
    return `${v.decisionRow} ${v.state} | ${inputs} | ${families}`;
  });
  const out: [string, number][] = [];
  for (const x of enc) {
    const last = out[out.length - 1];
    if (last?.[0] === x) last[1]++;
    else out.push([x, 1]);
  }
  return out.map(([x, n]) => `${String(n)}x ${x}`);
}

// Read from the evaluator at 5c685e6 (the v0.2.0 counting rule); see the header. Not regenerated.
const BASELINE: Readonly<Record<string, { marriage: string[]; personality: string[] }>> = {
  nehru: {
    marriage: [
      '1x MAR-99 mixed | B=n L=c K=f N=c | bhava/lagna=n:0/0 bhavesh/lagna=c:1/0 karaka/lagna=f:1/0 bhava/D9=n:0/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
    ],
    personality: [
      '1x PER-99 mixed | B=c L=f K=n | bhava/lagna=c:1/0 bhavesh/lagna=f:2/0 karaka/lagna=n:0/1',
    ],
  },
  'indira-gandhi': {
    marriage: [
      '1x MAR-99 mixed | B=m L=c K=c N=f | bhava/lagna=f:3/0 bhavesh/lagna=c:1/0 karaka/lagna=c:1/0 bhava/moon=c:1/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=f:1/0',
    ],
    personality: [
      '1x PER-99 mixed | B=m L=m K=n | bhava/lagna=c:2/0 bhavesh/lagna=f:1/0 karaka/lagna=n:0/0 bhava/moon=f:1/0 bhavesh/moon=c:2/0 karaka/moon=n:0/0',
    ],
  },
  'm-gandhi': {
    marriage: [
      '1x MAR-99 mixed | B=m L=c K=f N=m | bhava/lagna=f:3/0 bhavesh/lagna=c:1/0 karaka/lagna=f:2/0 bhava/moon=m:2/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 bhava/D9=m:3/0 bhavesh/D9=f:1/0 karaka/D9=n:0/1',
    ],
    personality: [
      '1x PER-99 mixed | B=m L=f K=f | bhava/lagna=m:4/0 bhavesh/lagna=f:4/0 karaka/lagna=f:1/0 yoga/lagna=f:1/0 bhava/moon=c:2/0 bhavesh/moon=f:3/0 karaka/moon=n:0/0 yoga/moon=n:0/0',
    ],
  },
  tagore: {
    marriage: [
      '1x MAR-99 mixed | B=n L=c K=c N=m | bhava/lagna=n:0/0 bhavesh/lagna=c:1/0 karaka/lagna=c:1/0 bhava/D9=f:1/0 bhavesh/D9=c:1/0 karaka/D9=f:1/0',
    ],
    personality: [
      '1x PER-99 mixed | B=c L=f K=f | bhava/lagna=c:2/0 bhavesh/lagna=f:2/0 karaka/lagna=f:1/0 yoga/lagna=f:1/0',
    ],
  },
  tendulkar: {
    marriage: [
      '1x MAR-99 mixed | B=m L=c K=c N=m | bhava/lagna=f:1/0 bhavesh/lagna=c:2/0 karaka/lagna=c:1/0 bhava/moon=c:1/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 bhava/D9=m:2/0 bhavesh/D9=n:0/0 karaka/D9=c:1/0',
    ],
    personality: [
      '1x PER-99 mixed | B=m L=c K=f | bhava/lagna=f:2/0 bhavesh/lagna=c:2/0 karaka/lagna=f:1/0 yoga/lagna=f:1/0 bhava/moon=c:2/0 bhavesh/moon=c:2/0 karaka/moon=n:0/0 yoga/moon=n:0/0',
    ],
  },
  'synthetic-a': {
    marriage: [
      '1x MAR-02 favourable | B=f L=f K=f N=m | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=m:2/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
    ],
    personality: [
      '1x PER-03 challenging | B=c L=c K=n | bhava/lagna=c:3/0 bhavesh/lagna=c:3/0 karaka/lagna=n:0/0 yoga/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 yoga/moon=n:0/0',
    ],
  },
  'synthetic-b': {
    marriage: [
      '1x MAR-04 challenging | B=c L=c K=c N=n | bhava/lagna=c:2/0 bhavesh/lagna=c:5/0 karaka/lagna=c:2/0 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
    ],
    personality: [
      '1x PER-99 mixed | B=c L=f K=f | bhava/lagna=c:1/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=f:2/0 karaka/moon=n:0/0',
    ],
  },
  'synthetic-c': {
    marriage: [
      '7x MAR-00 insufficient | B=i L=i K=c N=i | bhava/lagna=i:0/0 bhavesh/lagna=i:0/0 karaka/lagna=c:1/0 yoga/lagna=i:0/0 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 yoga/moon=n:0/0 bhava/D9=i:0/0 bhavesh/D9=i:0/0 karaka/D9=n:0/0 yoga/D9=n:0/0',
      '12x MAR-00 insufficient | B=i L=i K=c N=i | bhava/lagna=i:0/0 bhavesh/lagna=i:0/0 karaka/lagna=c:1/0 yoga/lagna=i:0/0 bhava/moon=n:0/0 bhavesh/moon=c:2/0 karaka/moon=n:0/0 yoga/moon=n:0/0 bhava/D9=i:0/0 bhavesh/D9=i:0/0 karaka/D9=n:0/0 yoga/D9=n:0/0',
    ],
    personality: [
      '9x PER-00 insufficient | B=i L=i K=f | bhava/lagna=i:0/0 bhavesh/lagna=i:0/0 karaka/lagna=f:2/0 yoga/lagna=i:0/0 bhava/moon=f:1/0 bhavesh/moon=c:3/0 karaka/moon=n:0/0 yoga/moon=f:1/0',
      '3x PER-00 insufficient | B=i L=i K=f | bhava/lagna=i:0/0 bhavesh/lagna=i:0/0 karaka/lagna=f:3/0 yoga/lagna=i:0/0 bhava/moon=f:1/0 bhavesh/moon=c:3/0 karaka/moon=n:0/0 yoga/moon=f:1/0',
      '7x PER-00 insufficient | B=i L=i K=f | bhava/lagna=i:0/0 bhavesh/lagna=i:0/0 karaka/lagna=f:2/0 yoga/lagna=i:0/0 bhava/moon=f:1/0 bhavesh/moon=c:3/0 karaka/moon=n:0/0 yoga/moon=f:1/0',
    ],
  },
  'synthetic-a-window': {
    marriage: [
      '4x MAR-99 mixed | B=f L=n K=f N=c | bhava/lagna=f:2/0 bhavesh/lagna=n:0/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '2x MAR-99 mixed | B=f L=n K=f N=c | bhava/lagna=f:2/0 bhavesh/lagna=n:0/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=c:1/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '2x MAR-99 mixed | B=f L=f K=f N=c | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '3x MAR-02 favourable | B=f L=f K=f N=n | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '3x MAR-02 favourable | B=f L=f K=f N=m | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=m:2/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '3x MAR-99 mixed | B=f L=f K=f N=c | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=c:1/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '2x MAR-02 favourable | B=f L=f K=f N=n | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '3x MAR-02 favourable | B=f L=f K=f N=m | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=m:2/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '3x MAR-02 favourable | B=f L=f K=f N=n | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '3x MAR-99 mixed | B=f L=f K=f N=c | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=c:1/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '2x MAR-99 mixed | B=f L=f K=f N=c | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=c:2/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '5x MAR-99 mixed | B=c L=c K=f N=c | bhava/lagna=c:1/0 bhavesh/lagna=c:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '3x MAR-99 mixed | B=c L=c K=f N=c | bhava/lagna=c:1/0 bhavesh/lagna=c:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=c:1/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '3x MAR-99 mixed | B=c L=c K=f N=c | bhava/lagna=c:1/0 bhavesh/lagna=c:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '1x MAR-99 mixed | B=c L=c K=f N=n | bhava/lagna=c:1/0 bhavesh/lagna=c:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '2x MAR-99 mixed | B=f L=c K=f N=n | bhava/lagna=n:0/0 bhavesh/lagna=c:1/0 karaka/lagna=f:1/0 bhava/moon=f:1/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
    ],
    personality: [
      '6x PER-99 mixed | B=m L=m K=n | bhava/lagna=m:3/0 bhavesh/lagna=f:3/0 karaka/lagna=n:0/0 yoga/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 yoga/moon=n:0/0',
      '24x PER-03 challenging | B=c L=c K=n | bhava/lagna=c:3/0 bhavesh/lagna=c:3/0 karaka/lagna=n:0/0 yoga/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 yoga/moon=n:0/0',
      '12x PER-99 mixed | B=c L=m K=n | bhava/lagna=c:1/0 bhavesh/lagna=f:1/0 karaka/lagna=n:0/0 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0',
      '2x PER-03 challenging | B=n L=c K=n | bhava/lagna=n:0/0 bhavesh/lagna=c:1/0 karaka/lagna=n:0/0 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0',
    ],
  },
};

describe('V3/semantic/counting/marriage-unchanged-1 (section 2.2, OQ-DT-20)', () => {
  it('pins all nine M3 review charts', () => {
    expect(REVIEW_CHARTS).toHaveLength(9);
    expect(REVIEW_CHARTS.map((c) => c.id).sort()).toEqual(Object.keys(BASELINE).sort());
  });
  it.each(REVIEW_CHARTS.map((c) => c.id))(
    '%s: marriage and personality rows and family verdicts as at 5c685e6',
    (id) => {
      const want = BASELINE[id];
      for (const spec of [MARRIAGE, PERSONALITY]) {
        const r = evaluateDomain(spec, RULES, reviewFacts(id));
        if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
        expect(runs(r.value), `${id} ${spec.domain}`).toEqual(
          spec.domain === 'marriage' ? want?.marriage : want?.personality,
        );
      }
    },
  );
});
