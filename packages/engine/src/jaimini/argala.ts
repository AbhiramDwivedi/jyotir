/**
 * Argala (intervention) and virodhargala (its obstruction), per BPHS ch. 31 (Santhanam
 * numbering), checked against the Sanskrit e-text at enjoylearningsanskrit.com
 * (parashara/chapter-31) in November 2026. ADR 0017 records the choices.
 * - BPHS 31.3: grahas in the 4th, 2nd and 11th cause argala; grahas in the 10th, 12th and 3rd
 *   obstruct them, in that order.
 * - BPHS 31.4: obstructors that are weaker or fewer in number do not obstruct.
 * - BPHS 31.4-5: malefics in the 3rd, when more than two, cause argala too (vipareeta argala).
 * - BPHS 31.6: the 5th is also an argala place and the 9th obstructs it. Argala of the nodes
 *   is reckoned in reverse. We read that as: a node is placed by counting backwards, so a node
 *   in the 10th (12th, 3rd, 9th) causes argala and a node in the 4th (2nd, 11th, 5th)
 *   obstructs.
 * - BPHS 31.7: argala from one graha is minor, from two middling, from more than two the best.
 * - BPHS 31.8: argala is reckoned from a sign or from a graha (use the graha's sign).
 */
import type { Graha, SignIndex } from '../contracts.js';
import { isNode } from '../chart/tables.js';
import { houseFrom, signIndex } from '../chart/zodiac.js';

export type ArgalaPlace = 2 | 4 | 11 | 5 | 3;
export type ArgalaGrade = 'minor' | 'middling' | 'best';

/**
 * `unobstructed`: fewer obstructors (BPHS 31.4). `obstructed`: more obstructors. `equal`: the
 * same number, so strength decides; this module does not judge strength.
 */
export type ArgalaOutcome = 'unobstructed' | 'obstructed' | 'equal';

export interface Argala {
  readonly place: ArgalaPlace;
  /** The obstructing place, or null for vipareeta argala from the 3rd. */
  readonly obstructedFrom: 10 | 12 | 3 | 9 | null;
  readonly causers: readonly Graha[];
  readonly obstructors: readonly Graha[];
  readonly grade: ArgalaGrade;
  readonly outcome: ArgalaOutcome;
}

const PAIRS = [
  [4, 10],
  [2, 12],
  [11, 3],
  [5, 9],
] as const;

/** Natural malefics used for vipareeta argala (the waning Moon is not counted). */
export const ARGALA_MALEFICS: readonly Graha[] = ['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu'];

const gradeOf = (n: number): ArgalaGrade => (n === 1 ? 'minor' : n === 2 ? 'middling' : 'best');

/**
 * Argalas on `ref` (a sign, or a graha's sign). Only places with at least one causer are
 * returned.
 */
export function argalas(
  lons: Readonly<Partial<Record<Graha, number>>>,
  ref: SignIndex,
  malefics: readonly Graha[] = ARGALA_MALEFICS,
): readonly Argala[] {
  const placed = (Object.entries(lons) as [Graha, number | undefined][]).flatMap(([g, lon]) =>
    lon === undefined ? [] : [{ g, s: signIndex(lon) }],
  );
  // A node is placed by counting backwards from the reference (BPHS 31.6, ADR 0017 item 8).
  const at = (p: number): Graha[] =>
    placed
      .filter(({ g, s }) => (isNode(g) ? houseFrom(ref, s) : houseFrom(s, ref)) === p)
      .map(({ g }) => g);

  const out: Argala[] = [];
  for (const [place, against] of PAIRS) {
    const causers = at(place);
    if (causers.length === 0) continue;
    const obstructors = at(against);
    const outcome: ArgalaOutcome =
      obstructors.length < causers.length
        ? 'unobstructed'
        : obstructors.length > causers.length
          ? 'obstructed'
          : 'equal';
    out.push({
      place,
      obstructedFrom: against,
      causers,
      obstructors,
      grade: gradeOf(causers.length),
      outcome,
    });
  }
  const third = placed
    .filter(({ g, s }) => houseFrom(s, ref) === 3 && malefics.includes(g))
    .map(({ g }) => g);
  if (third.length > 2) {
    out.push({
      place: 3,
      obstructedFrom: null,
      causers: third,
      obstructors: [],
      grade: gradeOf(third.length),
      outcome: 'unobstructed',
    });
  }
  return out;
}
