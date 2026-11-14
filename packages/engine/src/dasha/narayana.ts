/**
 * Narayana dasha, as P.V.R. Narasimha Rao sets it out in "Vedic Astrology: An Integrated
 * Approach" (Sagar, 2000), Narayana dasa chapter, read through a reproduction of the chapter
 * (astrosagesancient.blogspot.com, October 2026). BPHS does not name this dasha; ch. 46 gives the
 * chara dasha years rule it uses (rashi-dasha.ts). Variant choices: docs/adr/0022.
 *
 * - Seed: the stronger of the lagna and the 7th (checked in the reproduction). Strength ladder
 *   in `strongerSign`, from Jaimini Upadesa Sutras 2.3 as Narasimha Rao reads it (memory for
 *   the sutra numbers and the order of rules 2 to 6; rules 1 and 3 checked in his "Parasara's
 *   Chara Dasa", vedicastrologer.org).
 * - Direction: forward when the 9th from the seed is odd-footed, otherwise backward. Saturn in
 *   the seed makes the sequence regular and forward; Ketu in the seed reverses the direction
 *   (checked in the reproduction). With both there, Saturn's rule wins (our choice).
 * - Progression: movable seed, consecutive signs; fixed seed, every 6th sign; dual seed, the
 *   trines (+4) in groups of three, each group starting one sign after the last one ended, so
 *   Pisces forward gives Pi Cn Sc Sg Ar Le Vi Cp Ta Ge Li Aq (checked against the book's
 *   examples 63 to 65). Backward mirrors this.
 * - Years: rashi-dasha.ts signYears, with the exaltation adjustment (checked in the
 *   reproduction). Second cycle: 12 minus the first-cycle years (checked in the reproduction).
 * - Antardashas: twelve equal parts. The AD seed is the stronger of the MD sign and its 7th; the
 *   ADs start from the sign holding that seed's lord (the deciding lord for Scorpio and
 *   Aquarius) and run through consecutive signs, forward if that sign is odd and backward if it
 *   is even (checked in the reproduction).
 */
import type { Graha, SignIndex } from '../contracts.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import { EXALT, MOOLATRIKONA, isNode } from '../chart/tables.js';
import { degInSign } from '../chart/zodiac.js';
import {
  type Direction,
  type RashiDashaInput,
  type RashiDashaSpan,
  type YearsOptions,
  decidingLord,
  grahasIn,
  isOddFooted,
  isOddSign,
  layOut,
  lordsOf,
  modality,
  signYears,
  signsOf,
  step,
} from './rashi-dasha.js';

type Signs = Readonly<Record<Graha, SignIndex>>;

/** Jaimini rashi drishti: movable aspects fixed signs but the next; fixed aspects movable signs but the previous; dual aspects the other duals. */
export function rashiAspects(from: SignIndex, to: SignIndex): boolean {
  if (from === to) return false;
  const m = modality(from);
  const d = (to - from + 12) % 12;
  if (m === 0) return modality(to) === 1 && d !== 1;
  if (m === 1) return modality(to) === 0 && d !== 11;
  return modality(to) === 2;
}

const strongLord = (s: SignIndex, signs: Signs, opts: YearsOptions): Graha =>
  decidingLord(s, signs, opts) ?? lordsOf(s)[0] ?? 'Sun';

function dignified(g: Graha, s: SignIndex, deg: number): boolean {
  if (lordsOf(s).includes(g)) return true; // own sign
  if (isNode(g)) return false;
  const mt = MOOLATRIKONA[g];
  return EXALT[g] === s || (mt.sign === s && deg >= mt.from && deg < mt.to);
}

export type StrengthRule =
  | 'more-grahas'
  | 'jupiter-mercury-lord'
  | 'lord-dignity'
  | 'modality'
  | 'lord-oddity'
  | 'lord-degrees'
  | 'tie';

/**
 * The stronger of two signs (Jaimini 2.3 as Narasimha Rao orders it). Rules, first difference wins:
 * 1. more grahas in the sign; 2. more of Jupiter, Mercury and the sign's lord(s) in or aspecting
 * it; 3. lord in exaltation, moolatrikona or own sign; 4. dual over fixed over movable; 5. lord in
 * a sign of the other oddity; 6. lord further advanced in its sign. A full tie keeps `a`.
 */
export function strongerSign(
  a: SignIndex,
  b: SignIndex,
  input: RashiDashaInput,
  opts: YearsOptions = { exaltationAdjust: true },
): { readonly sign: SignIndex; readonly rule: StrengthRule } {
  const signs = signsOf(input);
  const pick = (va: number, vb: number, rule: StrengthRule) =>
    va === vb ? null : { sign: va > vb ? a : b, rule };
  const n = (s: SignIndex) => grahasIn(signs, s).length;
  const jml = (s: SignIndex) =>
    (['Jupiter', 'Mercury', ...lordsOf(s)] as Graha[]).filter(
      (g, i, arr) => arr.indexOf(g) === i && (signs[g] === s || rashiAspects(signs[g], s)),
    ).length;
  const lord = (s: SignIndex) => strongLord(s, signs, opts);
  const dig = (s: SignIndex) => {
    const g = lord(s);
    return dignified(g, signs[g], degInSign(input.longitudes[g])) ? 1 : 0;
  };
  const oddity = (s: SignIndex) => (isOddSign(signs[lord(s)]) !== isOddSign(s) ? 1 : 0);
  const deg = (s: SignIndex) => degInSign(input.longitudes[lord(s)]);
  return (
    pick(n(a), n(b), 'more-grahas') ??
    pick(jml(a), jml(b), 'jupiter-mercury-lord') ??
    pick(dig(a), dig(b), 'lord-dignity') ??
    pick(modality(a), modality(b), 'modality') ??
    pick(oddity(a), oddity(b), 'lord-oddity') ??
    pick(deg(a), deg(b), 'lord-degrees') ?? { sign: a, rule: 'tie' }
  );
}

/** The twelve signs from `seed` in Narayana order. */
export function narayanaOrder(
  seed: SignIndex,
  occupants: { readonly saturn: boolean; readonly ketu: boolean },
): { readonly direction: Direction; readonly order: readonly SignIndex[] } {
  if (occupants.saturn) {
    return {
      direction: 'forward',
      order: Array.from({ length: 12 }, (_, k) => step(seed, k, 'forward')),
    };
  }
  let direction: Direction = isOddFooted(step(seed, 8, 'forward')) ? 'forward' : 'backward';
  if (occupants.ketu) direction = direction === 'forward' ? 'backward' : 'forward';
  const m = modality(seed);
  const order: SignIndex[] = [seed];
  for (let k = 1; k < 12; k++) {
    const prev = order[k - 1] ?? seed;
    const n = m === 0 ? 1 : m === 1 ? 5 : k % 3 === 0 ? 1 : 4;
    order.push(step(prev, n, direction));
  }
  return { direction, order };
}

export interface NarayanaDasha {
  readonly seed: SignIndex;
  readonly seedRule: StrengthRule;
  readonly direction: Direction;
  /** First-cycle years per sign, in sequence order. */
  readonly sequence: readonly { readonly sign: SignIndex; readonly years: number }[];
  /** Depth-first: each MD followed by its 12 ADs; two cycles. */
  readonly spans: readonly RashiDashaSpan[];
}

export function narayanaDasha(input: RashiDashaInput, profile: ConventionProfile): NarayanaDasha {
  const opts: YearsOptions = { exaltationAdjust: true };
  const signs = signsOf(input);
  const { sign: seed, rule } = strongerSign(
    input.lagnaSign,
    step(input.lagnaSign, 6, 'forward'),
    input,
    opts,
  );
  const { direction, order } = narayanaOrder(seed, {
    saturn: signs.Saturn === seed,
    ketu: signs.Ketu === seed,
  });
  const sequence = order.map((s) => ({ sign: s, years: signYears(s, signs, opts) }));
  const mds = [
    ...sequence.map((d) => ({ ...d, cycle: 1 })),
    ...sequence.map((d) => ({ sign: d.sign, years: 12 - d.years, cycle: 2 })),
  ];
  const adOrder = (md: SignIndex) => {
    const adSeed = strongerSign(md, step(md, 6, 'forward'), input, opts).sign;
    const first = signs[strongLord(adSeed, signs, opts)];
    const dir: Direction = isOddSign(first) ? 'forward' : 'backward';
    return Array.from({ length: 12 }, (_, k) => step(first, k, dir));
  };
  return {
    seed,
    seedRule: rule,
    direction,
    sequence,
    spans: layOut(mds, input.birthJdUt, profile.dasha.yearDays, adOrder),
  };
}
