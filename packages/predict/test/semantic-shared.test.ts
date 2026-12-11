/**
 * Shared semantic fixtures of decision-tables.md section 16.6 that belong to no single domain.
 *
 * V3/semantic/counting/marriage-personality-pin-1 (section 2.2; OQ-DT-20, closed in spec
 * v0.4.0-draft): on the nine M3 review charts, the marriage and personality rows, states, family
 * counts and fired rule ids per family and frame under the section 2.2 subject-kind rule
 * (`marriage@0.3.0-draft`, `personality@0.3.0-draft`). Renamed from marriage-unchanged-1, which
 * pinned the v0.2.0 rows under the old base-fact rule. This is a deliberate regression pin, not
 * correctness evidence: BASELINE and RULE_IDS were read once from the evaluator when OQ-DT-20
 * closed and are written here literally; nothing in them is computed at test time. A change
 * that moves a marriage or personality row on purpose must say so and update the pin by hand.
 * Moved on purpose since: M6a.1 G1 (BPHS 3.11: a Mercury cruel only through the 7th lord's own
 * company is no malefic beside that lord) takes 7th-lord-with-malefic out of m-gandhi
 * bhavesh/lagna (Mars with Mercury) and synthetic-a-window bhavesh/moon (the Sun with Mercury,
 * two segments), both c to n; no row or row state moves.
 * Moved on purpose since, re-read from the evaluator: yogas as findings (personality@0.4.0-draft
 * gains the Y input and the yoga family now holds the great-person, durudhara, kemadruma and
 * pravrajya findings), so personality inputs carry Y and some charts change row (PER-03 to PER-99
 * where a supporting yoga stands against two challenging inputs); and neecha bhanga (U1), which
 * replaces the debilitation matches it cancels.
 * Moved on purpose since: the 'strong' gate on the Mahapurusha and Durudhara rules (the forming
 * graha not combust, not in the 6th, 8th or 12th, at or above its Shadbala minimum). In
 * synthetic-a Mercury (Sagittarius 25) stands 10 degrees from the Sun, inside Mercury's combustion
 * orb, so Bhadra is no longer found; in some synthetic-a-window segments the Shadbala of the
 * forming grahas of Hamsa falls below its minimum, so 15 of the 26 segments that read PER-99 read
 * PER-03 (the yoga that made the row mixed is gone), and Bhadra leaves the window's fired ids.
 * Moved on purpose since: the -96 lean rows (marriage@0.4.0-draft, personality@0.5.0-draft, spec
 * v0.5.0-draft). Where the house and its lord are one-sided and only K, N or Y dissents, MAR-99 and
 * PER-99 become MAR-96, MAR-96c or PER-96c (14 runs on nehru, tagore, synthetic-a and
 * synthetic-a-window); inputs and family verdicts are unchanged.
 *
 * V3/semantic/counting/no-role-to-bhava-1 (section 2.2 item 2): a graha with no lord or karaka
 * role in the domain is stated by the bhava input, and the karaka input's reading of the same
 * placement (the 7th from Venus in the lagna is the 7th) is counted under it.
 *
 * One entry per run of consecutive birth-time segments with the same reading:
 * `<segments>x <row> <state> | <inputs> | <family>/<frame>=<state>:<counted>/<countedUnder>`,
 * states abbreviated f(avourable), c(hallenging), m(ixed), n(/a), i(nsufficient).
 */
import { describe, expect, it } from 'vitest';
import { MARRIAGE, PERSONALITY, RULES, countedUnderKey, evaluateDomain } from '../src/index.js';
import type { DomainEvaluation } from '../src/index.js';
import { positionsChart } from './positions.js';
import type { PositionSpec } from './positions.js';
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

// Read from the evaluator once when OQ-DT-20 closed (the section 2.2 subject-kind rule); see the
// header. Not computed at test time.
const BASELINE: Readonly<Record<string, { marriage: string[]; personality: string[] }>> = {
  nehru: {
    marriage: [
      '1x MAR-96c leans-challenging | B=n L=c K=f N=c | bhava/lagna=n:0/0 bhavesh/lagna=c:1/0 karaka/lagna=f:1/0 bhava/D9=n:0/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
    ],
    personality: [
      '1x PER-02 favourable | B=n L=f K=n Y=f | bhava/lagna=n:0/1 bhavesh/lagna=f:2/0 karaka/lagna=n:0/1 yoga/lagna=f:1/0',
    ],
  },
  'indira-gandhi': {
    marriage: [
      '1x MAR-99 mixed | B=m L=c K=c N=f | bhava/lagna=f:3/0 bhavesh/lagna=c:1/0 karaka/lagna=c:1/0 bhava/moon=c:1/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=f:1/0',
    ],
    personality: [
      '1x PER-99 mixed | B=m L=m K=n Y=n | bhava/lagna=c:1/1 bhavesh/lagna=f:1/0 karaka/lagna=n:0/0 yoga/lagna=n:0/0 bhava/moon=f:1/0 bhavesh/moon=c:2/0 karaka/moon=n:0/0 yoga/moon=n:0/0',
    ],
  },
  'm-gandhi': {
    marriage: [
      '1x MAR-99 mixed | B=m L=c K=f N=m | bhava/lagna=f:3/0 bhavesh/lagna=n:0/0 karaka/lagna=f:1/1 bhava/moon=m:2/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 bhava/D9=m:3/0 bhavesh/D9=f:1/0 karaka/D9=n:0/1',
    ],
    personality: [
      '1x PER-99 mixed | B=c L=f K=f Y=f | bhava/lagna=c:3/1 bhavesh/lagna=f:4/0 karaka/lagna=f:1/0 yoga/lagna=f:1/1 bhava/moon=c:2/0 bhavesh/moon=f:3/0 karaka/moon=n:0/0 yoga/moon=n:1/0',
    ],
  },
  tagore: {
    marriage: [
      '1x MAR-96c leans-challenging | B=n L=c K=c N=m | bhava/lagna=n:0/0 bhavesh/lagna=c:1/0 karaka/lagna=c:1/0 bhava/D9=f:1/0 bhavesh/D9=c:1/0 karaka/D9=f:1/0',
    ],
    personality: [
      '1x PER-99 mixed | B=c L=f K=f Y=n | bhava/lagna=c:1/1 bhavesh/lagna=f:2/0 karaka/lagna=f:1/0 yoga/lagna=n:0/1',
    ],
  },
  tendulkar: {
    marriage: [
      '1x MAR-99 mixed | B=m L=c K=c N=m | bhava/lagna=f:1/0 bhavesh/lagna=c:2/0 karaka/lagna=c:1/0 bhava/moon=c:1/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 bhava/D9=m:2/0 bhavesh/D9=n:0/0 karaka/D9=c:1/0',
    ],
    personality: [
      '1x PER-99 mixed | B=m L=c K=f Y=n | bhava/lagna=f:1/1 bhavesh/lagna=c:2/0 karaka/lagna=f:1/0 yoga/lagna=n:0/1 bhava/moon=c:2/0 bhavesh/moon=c:2/0 karaka/moon=n:0/0 yoga/moon=n:1/0',
    ],
  },
  'synthetic-a': {
    marriage: [
      '1x MAR-02 favourable | B=f L=f K=f N=m | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=m:2/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
    ],
    personality: [
      '1x PER-96c leans-challenging | B=c L=c K=n Y=f | bhava/lagna=c:2/1 bhavesh/lagna=c:3/0 karaka/lagna=n:0/0 yoga/lagna=f:1/1 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 yoga/moon=n:0/0',
    ],
  },
  'synthetic-b': {
    marriage: [
      '1x MAR-04 challenging | B=c L=c K=c N=n | bhava/lagna=c:2/0 bhavesh/lagna=c:5/0 karaka/lagna=c:2/0 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
    ],
    personality: [
      '1x PER-99 mixed | B=c L=f K=f Y=n | bhava/lagna=c:1/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 yoga/lagna=n:1/0 bhava/moon=n:0/0 bhavesh/moon=f:2/0 karaka/moon=n:0/0 yoga/moon=n:0/0',
    ],
  },
  'synthetic-c': {
    marriage: [
      '7x MAR-00 insufficient | B=i L=i K=n N=i | bhava/lagna=i:0/0 bhavesh/lagna=i:0/0 karaka/lagna=n:1/0 yoga/lagna=i:0/0 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 yoga/moon=n:0/0 bhava/D9=i:0/0 bhavesh/D9=i:0/0 karaka/D9=n:0/0 yoga/D9=n:0/0',
      '12x MAR-00 insufficient | B=i L=i K=n N=i | bhava/lagna=i:0/0 bhavesh/lagna=i:0/0 karaka/lagna=n:1/0 yoga/lagna=i:0/0 bhava/moon=n:0/0 bhavesh/moon=c:2/0 karaka/moon=n:0/0 yoga/moon=n:0/0 bhava/D9=i:0/0 bhavesh/D9=i:0/0 karaka/D9=n:0/0 yoga/D9=n:0/0',
    ],
    personality: [
      '7x PER-00 insufficient | B=i L=i K=f Y=i | bhava/lagna=i:0/0 bhavesh/lagna=i:0/0 karaka/lagna=f:2/0 yoga/lagna=i:0/0 bhava/moon=f:1/0 bhavesh/moon=f:3/0 karaka/moon=n:0/0 yoga/moon=n:0/1',
      '2x PER-00 insufficient | B=i L=i K=f Y=i | bhava/lagna=i:0/0 bhavesh/lagna=i:0/0 karaka/lagna=f:2/0 yoga/lagna=i:0/0 bhava/moon=f:1/0 bhavesh/moon=f:3/0 karaka/moon=n:0/0 yoga/moon=n:1/1',
      '3x PER-00 insufficient | B=i L=i K=f Y=i | bhava/lagna=i:0/0 bhavesh/lagna=i:0/0 karaka/lagna=f:3/0 yoga/lagna=i:0/0 bhava/moon=f:1/0 bhavesh/moon=f:3/0 karaka/moon=n:0/0 yoga/moon=n:1/1',
      '7x PER-00 insufficient | B=i L=i K=f Y=i | bhava/lagna=i:0/0 bhavesh/lagna=i:0/0 karaka/lagna=f:2/0 yoga/lagna=i:0/0 bhava/moon=f:1/0 bhavesh/moon=f:3/0 karaka/moon=n:0/0 yoga/moon=n:1/1',
    ],
  },
  'synthetic-a-window': {
    marriage: [
      '4x MAR-96 leans-favourable | B=f L=n K=f N=c | bhava/lagna=f:2/0 bhavesh/lagna=n:0/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '2x MAR-96 leans-favourable | B=f L=n K=f N=c | bhava/lagna=f:2/0 bhavesh/lagna=n:0/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=c:1/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '2x MAR-96 leans-favourable | B=f L=f K=f N=c | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '3x MAR-02 favourable | B=f L=f K=f N=n | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '3x MAR-02 favourable | B=f L=f K=f N=m | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=m:2/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '3x MAR-96 leans-favourable | B=f L=f K=f N=c | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=c:1/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '2x MAR-02 favourable | B=f L=f K=f N=n | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '5x MAR-02 favourable | B=f L=f K=f N=m | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=m:2/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '3x MAR-02 favourable | B=f L=f K=f N=n | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '3x MAR-96 leans-favourable | B=f L=f K=f N=c | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=c:1/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '2x MAR-96 leans-favourable | B=f L=f K=f N=c | bhava/lagna=f:2/0 bhavesh/lagna=f:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=c:2/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '6x MAR-96c leans-challenging | B=c L=c K=f N=c | bhava/lagna=c:1/0 bhavesh/lagna=c:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '3x MAR-96c leans-challenging | B=c L=c K=f N=c | bhava/lagna=c:1/0 bhavesh/lagna=c:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=c:1/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '3x MAR-96c leans-challenging | B=c L=c K=f N=c | bhava/lagna=c:1/0 bhavesh/lagna=c:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=c:1/0 karaka/D9=n:0/0',
      '2x MAR-96c leans-challenging | B=c L=c K=f N=n | bhava/lagna=c:1/0 bhavesh/lagna=c:1/0 karaka/lagna=f:1/0 bhava/moon=n:0/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
      '2x MAR-99 mixed | B=f L=c K=f N=n | bhava/lagna=n:0/0 bhavesh/lagna=c:1/0 karaka/lagna=f:1/0 bhava/moon=f:1/0 bhavesh/moon=n:0/0 karaka/moon=n:0/0 bhava/D9=n:0/0 bhavesh/D9=n:0/0 karaka/D9=n:0/0',
    ],
    personality: [
      '6x PER-99 mixed | B=c L=m K=n Y=f | bhava/lagna=c:2/1 bhavesh/lagna=f:3/0 karaka/lagna=n:0/0 yoga/lagna=f:1/1 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 yoga/moon=n:0/0',
      '15x PER-03 challenging | B=c L=c K=n Y=n | bhava/lagna=c:2/1 bhavesh/lagna=c:3/0 karaka/lagna=n:0/0 yoga/lagna=n:0/1 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 yoga/moon=n:0/0',
      '11x PER-96c leans-challenging | B=c L=c K=n Y=f | bhava/lagna=c:2/1 bhavesh/lagna=c:3/0 karaka/lagna=n:0/0 yoga/lagna=f:1/1 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 yoga/moon=n:0/0',
      '14x PER-99 mixed | B=n L=m K=n Y=c | bhava/lagna=n:0/1 bhavesh/lagna=f:1/0 karaka/lagna=n:0/0 yoga/lagna=n:1/0 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 yoga/moon=c:1/0',
      '2x PER-03 challenging | B=n L=c K=n Y=n | bhava/lagna=n:0/0 bhavesh/lagna=c:1/0 karaka/lagna=n:0/0 yoga/lagna=n:1/0 bhava/moon=n:0/0 bhavesh/moon=c:1/0 karaka/moon=n:0/0 yoga/moon=n:1/0',
    ],
  },
};

// Fired rule ids, read from the evaluator once when OQ-DT-20 closed (not computed at test
// time): per chart and domain, per family/frame[/house], the sorted ruleId@version of the
// matches judged there (because) and of those counted under another input (countedUnder),
// unioned over the birth-time segments. Regression pin, not correctness evidence.
const RULE_IDS: Readonly<Record<string, Record<string, string[]>>> = {
  nehru: {
    marriage: [
      'bhava/lagna | judged:  | under: ',
      'bhavesh/lagna | judged: marriage.bhavesh.7th-lord-debilitated-or-enemy@1 | under: ',
      'karaka/lagna | judged: marriage.karaka.venus-dignified@1 | under: ',
      'bhava/D9 | judged:  | under: ',
      'bhavesh/D9 | judged: marriage.bhavesh.7th-lord-debilitated-or-enemy@1 | under: ',
      'karaka/D9 | judged:  | under: ',
    ],
    personality: [
      'bhava/lagna | judged:  | under: personality.bhava.malefic-in-1st@1',
      'bhavesh/lagna | judged: personality.bhavesh.lord-in-kendra-or-trikona@1 personality.bhavesh.lord-own-or-exalted@1 | under: ',
      'karaka/lagna | judged:  | under: personality.karaka.sun-or-moon-dignified@1',
      'yoga/lagna | judged: personality.yoga.malavya@1 | under: ',
    ],
  },
  'indira-gandhi': {
    marriage: [
      'bhava/lagna | judged: marriage.bhava.benefic-aspects-7th@1 marriage.bhava.benefic-in-7th@1 marriage.bhava.lord-in-or-aspecting-7th@1 | under: ',
      'bhavesh/lagna | judged: marriage.bhavesh.7th-lord-debilitated-or-enemy@1 | under: ',
      'karaka/lagna | judged: marriage.karaka.malefic-in-7th-from-venus@1 | under: ',
      'bhava/moon | judged: marriage.bhava.malefic-in-7th@1 | under: ',
      'bhavesh/moon | judged:  | under: ',
      'karaka/moon | judged:  | under: ',
      'bhava/D9 | judged:  | under: ',
      'bhavesh/D9 | judged:  | under: ',
      'karaka/D9 | judged: marriage.karaka.venus-dignified@1 | under: ',
    ],
    personality: [
      'bhava/lagna | judged: personality.bhava.malefic-in-1st@1 | under: personality.bhava.benefic-aspects-1st@1',
      'bhavesh/lagna | judged: personality.bhavesh.lord-in-kendra-or-trikona@1 | under: ',
      'karaka/lagna | judged:  | under: ',
      'yoga/lagna | judged:  | under: ',
      'bhava/moon | judged: personality.bhava.benefic-aspects-1st@1 | under: ',
      'bhavesh/moon | judged: personality.bhavesh.lord-debilitated-or-enemy@1 personality.bhavesh.lord-in-kendra-or-trikona@1 | under: ',
      'karaka/moon | judged:  | under: ',
      'yoga/moon | judged:  | under: ',
    ],
  },
  'm-gandhi': {
    marriage: [
      'bhava/lagna | judged: marriage.bhava.benefic-aspects-7th@1 marriage.bhava.benefic-in-7th@1 marriage.bhava.lord-in-or-aspecting-7th@1 | under: ',
      'bhavesh/lagna | judged:  | under: ',
      'karaka/lagna | judged: marriage.karaka.venus-dignified@1 | under: marriage.karaka.benefic-in-7th-from-venus@1',
      'bhava/moon | judged: marriage.bhava.lord-in-or-aspecting-7th@1 marriage.bhava.malefic-in-7th@1 | under: ',
      'bhavesh/moon | judged: marriage.bhavesh.7th-lord-debilitated-or-enemy@1 | under: ',
      'karaka/moon | judged:  | under: ',
      'bhava/D9 | judged: marriage.bhava.benefic-in-7th@1 marriage.bhava.lord-in-or-aspecting-7th@1 marriage.bhava.malefic-in-7th@1 | under: ',
      'bhavesh/D9 | judged: marriage.bhavesh.d9-7th-lord-own-or-exalted@1 | under: ',
      'karaka/D9 | judged:  | under: marriage.karaka.venus-dignified@1',
    ],
    personality: [
      'bhava/lagna | judged: personality.bhava.benefic-aspects-1st@1 personality.bhava.malefic-in-1st@1 | under: personality.bhava.benefic-in-1st@1',
      'bhavesh/lagna | judged: personality.bhavesh.lord-in-kendra-or-trikona@1 personality.bhavesh.lord-own-or-exalted@1 personality.bhavesh.lord-with-malefic@2 | under: ',
      'karaka/lagna | judged: personality.karaka.sun-or-moon-dignified@1 | under: ',
      'yoga/lagna | judged: personality.yoga.malavya@1 | under: personality.yoga.benefic-lagna-lord-in-kendra-or-trikona@1',
      'bhava/moon | judged: personality.bhava.malefic-aspects-1st-without-benefic@1 personality.bhava.malefic-in-1st@1 | under: ',
      'bhavesh/moon | judged: personality.bhavesh.lord-in-kendra-or-trikona@1 personality.bhavesh.lord-own-or-exalted@1 personality.bhavesh.lord-with-malefic@2 | under: ',
      'karaka/moon | judged:  | under: ',
      'yoga/moon | judged: personality.yoga.kemadruma-cancelled@1 | under: ',
    ],
  },
  tagore: {
    marriage: [
      'bhava/lagna | judged:  | under: ',
      'bhavesh/lagna | judged: marriage.bhavesh.7th-lord-with-malefic@2 | under: ',
      'karaka/lagna | judged: marriage.karaka.venus-combust@1 | under: ',
      'bhava/D9 | judged: marriage.bhava.benefic-in-7th@1 | under: ',
      'bhavesh/D9 | judged: marriage.bhavesh.7th-lord-debilitated-or-enemy@1 | under: ',
      'karaka/D9 | judged: marriage.karaka.venus-dignified@1 | under: ',
    ],
    personality: [
      'bhava/lagna | judged: personality.bhava.malefic-in-1st@1 | under: personality.bhava.benefic-aspects-1st@1',
      'bhavesh/lagna | judged: personality.bhavesh.lord-in-kendra-or-trikona@1 personality.bhavesh.lord-own-or-exalted@1 | under: ',
      'karaka/lagna | judged: personality.karaka.sun-or-moon-dignified@1 | under: ',
      'yoga/lagna | judged:  | under: personality.yoga.benefic-lagna-lord-in-kendra-or-trikona@1',
    ],
  },
  tendulkar: {
    marriage: [
      'bhava/lagna | judged: marriage.bhava.benefic-in-7th@1 | under: ',
      'bhavesh/lagna | judged: marriage.bhavesh.7th-lord-neecha-bhanga@1 marriage.bhavesh.7th-lord-with-malefic@2 | under: ',
      'karaka/lagna | judged: marriage.karaka.venus-combust@1 | under: ',
      'bhava/moon | judged: marriage.bhava.malefic-in-7th@1 | under: ',
      'bhavesh/moon | judged: marriage.bhavesh.7th-lord-debilitated-or-enemy@1 | under: ',
      'karaka/moon | judged:  | under: ',
      'bhava/D9 | judged: marriage.bhava.benefic-in-7th@1 marriage.bhava.malefic-in-7th@1 | under: ',
      'bhavesh/D9 | judged:  | under: ',
      'karaka/D9 | judged: marriage.karaka.venus-debilitated-or-enemy@1 | under: ',
    ],
    personality: [
      'bhava/lagna | judged: personality.bhava.benefic-aspects-1st@1 | under: personality.bhava.benefic-aspects-1st@1',
      'bhavesh/lagna | judged: personality.bhavesh.lord-debilitated-or-enemy@1 personality.bhavesh.lord-in-kendra-or-trikona@1 | under: ',
      'karaka/lagna | judged: personality.karaka.sun-or-moon-dignified@1 | under: ',
      'yoga/lagna | judged:  | under: personality.yoga.benefic-lagna-lord-in-kendra-or-trikona@1',
      'bhava/moon | judged: personality.bhava.malefic-aspects-1st-without-benefic@1 personality.bhava.malefic-in-1st@1 | under: ',
      'bhavesh/moon | judged: personality.bhavesh.lord-neecha-bhanga@1 personality.bhavesh.lord-with-malefic@2 | under: ',
      'karaka/moon | judged:  | under: ',
      'yoga/moon | judged: personality.yoga.pravrajya-janma-lord@1 | under: ',
    ],
  },
  'synthetic-a': {
    marriage: [
      'bhava/lagna | judged: marriage.bhava.benefic-in-7th@1 marriage.bhava.lord-in-or-aspecting-7th@1 | under: ',
      'bhavesh/lagna | judged: marriage.bhavesh.7th-lord-own-or-exalted@1 | under: ',
      'karaka/lagna | judged: marriage.karaka.venus-dignified@1 | under: ',
      'bhava/moon | judged:  | under: ',
      'bhavesh/moon | judged:  | under: ',
      'karaka/moon | judged:  | under: ',
      'bhava/D9 | judged: marriage.bhava.benefic-in-7th@1 marriage.bhava.malefic-in-7th@1 | under: ',
      'bhavesh/D9 | judged:  | under: ',
      'karaka/D9 | judged:  | under: ',
    ],
    personality: [
      'bhava/lagna | judged: personality.bhava.benefic-aspects-1st@1 personality.bhava.malefic-in-1st@1 | under: personality.bhava.malefic-in-1st@1',
      'bhavesh/lagna | judged: personality.bhavesh.lord-combust@1 personality.bhavesh.lord-in-kendra-or-trikona@1 personality.bhavesh.lord-with-malefic@2 | under: ',
      'karaka/lagna | judged:  | under: ',
      'yoga/lagna | judged: personality.yoga.hamsa@1 | under: personality.yoga.benefic-lagna-lord-in-kendra-or-trikona@1',
      'bhava/moon | judged:  | under: ',
      'bhavesh/moon | judged: personality.bhavesh.lord-with-malefic@2 | under: ',
      'karaka/moon | judged:  | under: ',
      'yoga/moon | judged:  | under: ',
    ],
  },
  'synthetic-b': {
    marriage: [
      'bhava/lagna | judged: marriage.bhava.benefic-aspects-7th@1 marriage.bhava.malefic-in-7th@1 | under: ',
      'bhavesh/lagna | judged: marriage.bhavesh.7th-lord-combust@1 marriage.bhavesh.7th-lord-in-dusthana@1 marriage.bhavesh.7th-lord-with-malefic@2 | under: ',
      'karaka/lagna | judged: marriage.karaka.malefic-in-7th-from-venus@1 marriage.karaka.venus-combust@1 | under: ',
      'bhava/moon | judged:  | under: ',
      'bhavesh/moon | judged: marriage.bhavesh.7th-lord-in-dusthana@1 | under: ',
      'karaka/moon | judged:  | under: ',
      'bhava/D9 | judged:  | under: ',
      'bhavesh/D9 | judged:  | under: ',
      'karaka/D9 | judged:  | under: ',
    ],
    personality: [
      'bhava/lagna | judged: personality.bhava.malefic-aspects-1st-without-benefic@1 | under: ',
      'bhavesh/lagna | judged: personality.bhavesh.vargottama@1 | under: ',
      'karaka/lagna | judged: personality.karaka.sun-or-moon-dignified@1 | under: ',
      'yoga/lagna | judged: personality.yoga.pravrajya@1 | under: ',
      'bhava/moon | judged:  | under: ',
      'bhavesh/moon | judged: personality.bhavesh.lord-in-kendra-or-trikona@1 personality.bhavesh.lord-own-or-exalted@1 | under: ',
      'karaka/moon | judged:  | under: ',
      'yoga/moon | judged:  | under: ',
    ],
  },
  'synthetic-c': {
    marriage: [
      'bhava/lagna | judged:  | under: ',
      'bhavesh/lagna | judged:  | under: ',
      'karaka/lagna | judged: marriage.karaka.venus-neecha-bhanga@1 | under: ',
      'yoga/lagna | judged:  | under: ',
      'bhava/moon | judged:  | under: ',
      'bhavesh/moon | judged: marriage.bhavesh.7th-lord-debilitated-or-enemy@1 marriage.bhavesh.7th-lord-with-malefic@2 | under: ',
      'karaka/moon | judged:  | under: ',
      'yoga/moon | judged:  | under: ',
      'bhava/D9 | judged:  | under: ',
      'bhavesh/D9 | judged:  | under: ',
      'karaka/D9 | judged:  | under: ',
      'yoga/D9 | judged:  | under: ',
    ],
    personality: [
      'bhava/lagna | judged:  | under: ',
      'bhavesh/lagna | judged:  | under: ',
      'karaka/lagna | judged: personality.karaka.sun-or-moon-dignified@1 personality.karaka.vargottama@1 | under: ',
      'yoga/lagna | judged:  | under: ',
      'bhava/moon | judged: personality.bhava.benefic-aspects-1st@1 | under: ',
      'bhavesh/moon | judged: personality.bhavesh.lord-in-kendra-or-trikona@1 personality.bhavesh.lord-neecha-bhanga@1 personality.bhavesh.lord-with-malefic@2 | under: ',
      'karaka/moon | judged:  | under: ',
      'yoga/moon | judged: personality.yoga.kemadruma-cancelled@1 | under: personality.yoga.benefic-lagna-lord-in-kendra-or-trikona@1',
    ],
  },
  'synthetic-a-window': {
    marriage: [
      'bhava/lagna | judged: marriage.bhava.benefic-aspects-7th@1 marriage.bhava.benefic-in-7th@1 marriage.bhava.lord-in-or-aspecting-7th@1 marriage.bhava.malefic-in-7th@1 | under: ',
      'bhavesh/lagna | judged: marriage.bhavesh.7th-lord-own-or-exalted@1 marriage.bhavesh.7th-lord-with-malefic@2 | under: ',
      'karaka/lagna | judged: marriage.karaka.venus-dignified@1 | under: ',
      'bhava/moon | judged: marriage.bhava.benefic-aspects-7th@1 | under: ',
      'bhavesh/moon | judged:  | under: ',
      'karaka/moon | judged:  | under: ',
      'bhava/D9 | judged: marriage.bhava.benefic-in-7th@1 marriage.bhava.malefic-in-7th@1 | under: ',
      'bhavesh/D9 | judged: marriage.bhavesh.7th-lord-debilitated-or-enemy@1 | under: ',
      'karaka/D9 | judged:  | under: ',
    ],
    personality: [
      'bhava/lagna | judged: personality.bhava.benefic-aspects-1st@1 personality.bhava.malefic-aspects-1st-without-benefic@1 personality.bhava.malefic-in-1st@1 | under: personality.bhava.benefic-in-1st@1 personality.bhava.malefic-aspects-1st-without-benefic@1 personality.bhava.malefic-in-1st@1',
      'bhavesh/lagna | judged: personality.bhavesh.lord-combust@1 personality.bhavesh.lord-in-dusthana@1 personality.bhavesh.lord-in-kendra-or-trikona@1 personality.bhavesh.lord-own-or-exalted@1 personality.bhavesh.lord-with-malefic@2 | under: ',
      'karaka/lagna | judged:  | under: ',
      'yoga/lagna | judged: personality.yoga.hamsa@1 personality.yoga.malavya@1 personality.yoga.pravrajya-diksita-raja@1 | under: personality.yoga.benefic-lagna-lord-in-kendra-or-trikona@1',
      'bhava/moon | judged:  | under: ',
      'bhavesh/moon | judged: personality.bhavesh.lord-with-malefic@2 | under: ',
      'karaka/moon | judged:  | under: ',
      'yoga/moon | judged: personality.yoga.kemadruma-cancelled@1 personality.yoga.kemadruma@1 | under: ',
    ],
  },
};

// The pin covers the nine M3 review charts; later review charts (gorakhpur-1982) are not pinned.
const M3_CHARTS = REVIEW_CHARTS.filter((c) => c.id !== 'gorakhpur-1982');

describe('V3/semantic/counting/marriage-personality-pin-1 (section 2.2, OQ-DT-20 closed)', () => {
  it('pins all nine M3 review charts', () => {
    expect(M3_CHARTS).toHaveLength(9);
    expect(M3_CHARTS.map((c) => c.id).sort()).toEqual(Object.keys(BASELINE).sort());
  });
  it.each(M3_CHARTS.map((c) => c.id))(
    '%s: marriage and personality rows and family verdicts as pinned',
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
  it.each(M3_CHARTS.map((c) => c.id))('%s: fired rule ids per family and frame', (id) => {
    const got: Record<string, string[]> = {};
    for (const spec of [MARRIAGE, PERSONALITY]) {
      const r = evaluateDomain(spec, RULES, reviewFacts(id));
      if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
      const acc = new Map<string, [Set<string>, Set<string>]>();
      for (const { value: v } of r.value.segments) {
        for (const f of v.families) {
          const h = (f as { house?: number }).house;
          const at = `${f.family}/${f.frame}${h === undefined ? '' : `/${String(h)}`}`;
          const e = acc.get(at) ?? [new Set<string>(), new Set<string>()];
          acc.set(at, e);
          for (const m of f.because) e[0].add(`${m.ruleId}@${String(m.ruleVersion)}`);
          for (const m of f.countedUnder ?? []) e[1].add(`${m.ruleId}@${String(m.ruleVersion)}`);
        }
      }
      got[spec.domain] = [...acc].map(
        ([at, [b, u]]) =>
          `${at} | judged: ${[...b].sort().join(' ')} | under: ${[...u].sort().join(' ')}`,
      );
    }
    expect(got).toEqual(RULE_IDS[id]);
  });
});

function evaluateMarriage(p: PositionSpec): DomainEvaluation {
  const r = evaluateDomain(MARRIAGE, RULES, positionsChart(p));
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  return r.value;
}

const lagnaVerdict = (e: DomainEvaluation, family: string) => {
  const v = e.stated.families.find((x) => x.family === family && x.frame === 'lagna');
  if (!v) throw new Error(`no ${family} verdict`);
  return v;
};

describe('V3/semantic/counting/no-role-to-bhava-1 (section 2.2 item 2)', () => {
  // Libra lagna, Venus in Libra: the 7th from Venus is the 7th, Aries. Jupiter there is neither
  // the 7th lord (Mars) nor the karaka (Venus).
  const e = evaluateMarriage({
    lagna: 'Libra 10',
    planets: {
      Sun: 'Scorpio 5',
      Moon: 'Gemini 20',
      Mars: 'Capricorn 10',
      Mercury: 'Sagittarius 20',
      Jupiter: 'Aries 10',
      Venus: 'Libra 15',
      Saturn: 'Sagittarius 10',
      Rahu: 'Virgo 5',
    },
  });
  it('B states Jupiter in the 7th; nothing of B is counted elsewhere', () => {
    const b = lagnaVerdict(e, 'bhava');
    expect((b.countedUnder ?? []).map((m) => m.ruleId)).not.toContain(
      'marriage.bhava.benefic-in-7th',
    );
    expect(b.state).toBe('favourable');
  });
  it("K's 7th-from-Venus match on Jupiter is counted under B's occupant match", () => {
    const k = lagnaVerdict(e, 'karaka');
    const moved = (k.countedUnder ?? []).filter(
      (m) => m.ruleId === 'marriage.karaka.benefic-in-7th-from-venus',
    );
    expect(moved.map((m) => m.baseFacts[0].graha)).toEqual(['Jupiter']);
    const by = e.stated.countedUnderBy.get(countedUnderKey(moved[0] as (typeof moved)[number]));
    expect(by?.family).toBe('bhava');
    expect(by?.match.ruleId).toBe('marriage.bhava.benefic-in-7th');
  });
  it("K keeps Venus's own condition: the karaka's own dignity is not moved", () => {
    const k = lagnaVerdict(e, 'karaka');
    expect(k.because.map((m) => m.ruleId)).toContain('marriage.karaka.venus-dignified');
  });
});

describe('V3/semantic/counting/venus-companion-1 (section 2.2: identity is the subject)', () => {
  // Leo lagna: the 7th is Aquarius, ruled by Saturn. Saturn exalted in Libra with Venus in its
  // own sign: the 7th lord, strong, has a benefic beside it (BPHS 18.4), and that benefic is
  // Venus, the karaka. No other benefic joins or aspects Libra.
  const e = evaluateMarriage({
    lagna: 'Leo 10',
    planets: {
      Sun: 'Virgo 20',
      Moon: 'Taurus 10',
      Mars: 'Capricorn 10',
      Mercury: 'Virgo 5',
      Jupiter: 'Cancer 10',
      Venus: 'Libra 15',
      Saturn: 'Libra 25',
      Rahu: 'Gemini 10',
    },
  });
  it("L's with-benefic match has Saturn as subject and records Venus as its companion", () => {
    const l = lagnaVerdict(e, 'bhavesh');
    const m = l.because.filter((x) => x.ruleId === 'marriage.bhavesh.7th-lord-with-benefic');
    expect(m.map((x) => x.baseFacts.map((b) => b.graha))).toEqual([['Saturn', 'Venus']]);
    expect(
      m[0]?.facts.filter((f) => f.path.startsWith('association.')).map((f) => [f.path, f.value]),
    ).toEqual([['association.Saturn', 'Venus']]);
  });
  it("K keeps Venus's own dignity: a companion is not a subject, so nothing is counted under L", () => {
    const k = lagnaVerdict(e, 'karaka');
    expect(k.because.map((m) => m.ruleId)).toContain('marriage.karaka.venus-dignified');
    expect(k.countedUnder ?? []).toEqual([]);
  });
});
