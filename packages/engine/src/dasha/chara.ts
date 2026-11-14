/**
 * Chara dasha (Jaimini), K.N. Rao's school with the years rule of BPHS 46.155-165.
 * Variant choices: docs/adr/0022-chara-narayana-dasha.md. Shared rules and their citations are
 * in rashi-dasha.ts.
 *
 * - Start: the lagna sign (BPHS 46.167, checked). `startSign` overrides it, for schools that
 *   start from the stronger of lagna, Moon and Sun (P.V.R. Narasimha Rao).
 * - Direction of the sequence: forward when the 9th sign from the start is odd-footed, backward
 *   when it is even-footed. BPHS 46.167 gives forward or backward "dharmabhavapadakramat", by
 *   the pada of the 9th house (checked). K.N. Rao ("Predicting Through Jaimini's Chara Dasha",
 *   memory) and Narasimha Rao ("Parasara's Chara Dasa", step 2, checked) read it the same way.
 * - Years: rashi-dasha.ts signYears.
 * - Cycles: the sequence repeats with the same years until 120 years from birth are covered.
 *   This follows K.N. Rao's worked chart of Chandra Shekhar (saptarishisastrology.com, "Jaimini
 *   Chara Dasha - My Approach", where Aries and Taurus repeat with 2 and 12 years; read through a
 *   summary). Other schools give 12 minus the first-cycle years.
 * - Antardashas: twelve equal parts of the MD (MD years in months each), starting from the sign
 *   after the MD sign in the direction of the MD sequence and ending with the MD sign itself.
 *   This is K.N. Rao's rule as we remember it (memory; not checked). BPHS 46.210 defers the
 *   sub-periods to a later chapter (checked through a summary).
 */
import type { SignIndex } from '../contracts.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import {
  type Direction,
  type RashiDashaInput,
  type RashiDashaSpan,
  isOddFooted,
  layOut,
  signYears,
  signsOf,
  step,
} from './rashi-dasha.js';

export interface CharaOptions {
  /** Start sign; defaults to the lagna. */
  readonly startSign?: SignIndex;
  /** BPHS 46.165 exaltation +1 / debilitation -1. Default true (the text). */
  readonly exaltationAdjust?: boolean;
  /** Years to cover from birth. Default 120. */
  readonly spanYears?: number;
}

export interface CharaDasha {
  readonly start: SignIndex;
  readonly direction: Direction;
  /** First-cycle years per sign, in sequence order. */
  readonly sequence: readonly { readonly sign: SignIndex; readonly years: number }[];
  /** Depth-first: each MD followed by its 12 ADs. */
  readonly spans: readonly RashiDashaSpan[];
}

export function charaDasha(
  input: RashiDashaInput,
  profile: ConventionProfile,
  opts: CharaOptions = {},
): CharaDasha {
  const start = opts.startSign ?? input.lagnaSign;
  const direction: Direction = isOddFooted(step(start, 8, 'forward')) ? 'forward' : 'backward';
  const signs = signsOf(input);
  const yearsOpts = { exaltationAdjust: opts.exaltationAdjust ?? true };
  const sequence = Array.from({ length: 12 }, (_, k) => {
    const s = step(start, k, direction);
    return { sign: s, years: signYears(s, signs, yearsOpts) };
  });
  const span = opts.spanYears ?? 120;
  const total = sequence.reduce((a, d) => a + d.years, 0);
  const mds: { sign: SignIndex; years: number; cycle: number }[] = [];
  let covered = 0;
  for (let cycle = 1; covered < span && total > 0; cycle++) {
    for (const d of sequence) {
      if (covered >= span) break;
      mds.push({ ...d, cycle });
      covered += d.years;
    }
  }
  const adOrder = (md: SignIndex) =>
    Array.from({ length: 12 }, (_, k) => step(md, k + 1, direction));
  return {
    start,
    direction,
    sequence,
    spans: layOut(mds, input.birthJdUt, profile.dasha.yearDays, adOrder),
  };
}
