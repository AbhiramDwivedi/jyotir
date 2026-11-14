/**
 * Bhavesha phala (ADR 0028): the result of each house lord placed in each
 * house, from BPHS 24.1-144 (Santhanam numbering). Verse (L - 1) * 12 + P
 * gives the lord of house L placed in house P, counted whole-sign from the
 * lagna. The text lives in content/en/descriptive/lord-in-house.json.
 *
 * One verse has no entry: 24.92 (the 8th lord in the 8th) speaks only of
 * lifespan and of stigmatising traits, so nothing of it is kept (STYLE.md
 * section 2). The verses' conditions (a benefic or malefic in company, the
 * lord's strength) are not evaluated; the text gives the unconditional core.
 */
import type { HouseNumber } from '@jyotir/engine';
import type { FactsView } from '../types.js';

export type LordInHouseId = `lord-in-house.${HouseNumber}.${HouseNumber}`;

export interface DescriptiveSource {
  readonly text: 'BPHS';
  /** Chapter.verse in the Santhanam numbering of the e-text. */
  readonly locator: string;
  /** True only when the locator was checked against the e-text. */
  readonly locatorChecked: boolean;
}

export interface DescriptiveEntry<Id extends string> {
  readonly id: Id;
  readonly source: DescriptiveSource;
  readonly tradition: 'classical' | 'popular';
  /** The clause of the verse left out of the text, and why. */
  readonly omitted?: string;
}

const HOUSES: readonly HouseNumber[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

const idOf = (lordOf: HouseNumber, placedIn: HouseNumber): LordInHouseId =>
  `lord-in-house.${String(lordOf)}.${String(placedIn)}` as LordInHouseId;

const SPOUSES = 'clause on several spouses omitted (STYLE.md section 2)';
const ADULTERY = 'clause on adultery omitted (stigmatising)';
const SPOUSE_CHARACTER =
  "clause on the spouse's character omitted; rendered as patience in married life (STYLE.md section 2)";
const AILMENT = 'named ailment or body part omitted (STYLE.md section 2)';
const EIGHTH_HEALTH =
  'health clause omitted (health is never read from the 8th house, STYLE.md section 2)';
const LONGEVITY = 'longevity clause omitted (STYLE.md section 2)';
const CHILD_LOSS =
  "clause on the loss of children omitted (a relative's death, STYLE.md section 2)";

/** Clauses cut from each verse, keyed `lordOf.placedIn`. */
const OMITTED: Readonly<Record<string, string>> = {
  '1.1': `${SPOUSES}; ${ADULTERY}`,
  '1.2': SPOUSES,
  '1.3': SPOUSES,
  '1.5': "clause on the loss of the first child omitted (a relative's death, STYLE.md section 2)",
  '1.7':
    "clause on the spouse's death omitted (STYLE.md section 2); the benefic condition of the rest is not evaluated",
  '1.8': `${EIGHTH_HEALTH}; clauses on theft and adultery omitted (stigmatising)`,
  '1.11': SPOUSES,
  '2.1': 'clause on lust omitted (stigmatising)',
  '2.2': SPOUSES,
  '2.3': 'malefic clause on reviling the gods omitted (stigmatising)',
  '2.6': AILMENT,
  '2.7': `${ADULTERY}; clause on the spouse's conduct omitted (stigmatising)`,
  '2.10': SPOUSES,
  '3.2': `clause on build omitted (body description, STYLE.md section 2); ${ADULTERY}`,
  '3.4': SPOUSE_CHARACTER,
  '3.5': SPOUSE_CHARACTER,
  '3.8':
    'clause on theft omitted (stigmatising); clause on death at the king’s gate omitted (STYLE.md section 2)',
  '3.10': 'clause on keeping disreputable company omitted (stigmatising)',
  '4.6': 'clauses on theft and malice omitted (stigmatising)',
  '4.8': 'clause on virility omitted (stigmatising, STYLE.md section 2)',
  '4.11': 'clause on hidden illness kept only as a health tendency (STYLE.md section 2)',
  '4.12': 'clause calling the person foolish omitted (stigmatising)',
  '5.1': 'clauses on deceit and theft omitted (stigmatising)',
  '5.6': CHILD_LOSS,
  '5.8': `${AILMENT}; ${EIGHTH_HEALTH}`,
  '6.8': `${EIGHTH_HEALTH}; clauses on adultery and impurity omitted (stigmatising)`,
  '6.12': 'clause on harming living beings omitted (stigmatising)',
  '7.1': `${ADULTERY}; clause on wickedness omitted (stigmatising); ${AILMENT}`,
  '7.2': SPOUSES,
  '7.3': CHILD_LOSS,
  '7.4': `${AILMENT}; ${SPOUSE_CHARACTER}`,
  '7.6':
    "clause on the spouse's health omitted; rendered as strain in married life (STYLE.md section 2)",
  '7.7': AILMENT,
  '7.8': "clauses on the spouse's health and character omitted (STYLE.md section 2)",
  '7.9': SPOUSES,
  '7.10': SPOUSE_CHARACTER,
  '8.1': EIGHTH_HEALTH,
  '8.2': `clause on bodily strength omitted; ${EIGHTH_HEALTH}`,
  '8.3': `clause on bodily strength omitted; ${EIGHTH_HEALTH}`,
  '8.4': "clause on the loss of the mother omitted (a relative's death, STYLE.md section 2)",
  '8.5': LONGEVITY,
  '8.6': `${EIGHTH_HEALTH}; clause on fears in early years omitted`,
  '8.7': SPOUSES,
  '8.9': `clause on theft omitted (stigmatising); ${SPOUSE_CHARACTER}`,
  '8.11': LONGEVITY,
  '8.12': 'clause on a short life omitted (STYLE.md section 2)',
  '10.8': LONGEVITY,
  '11.3': AILMENT,
  '11.8': `${LONGEVITY}; clause on the spouse's death omitted (STYLE.md section 2)`,
  '11.12': `clause on lust omitted (stigmatising); ${SPOUSES}`,
  '12.1': AILMENT,
  '12.6': `${ADULTERY}; clause on sin omitted (stigmatising)`,
  '12.7': 'clause on bodily strength omitted (STYLE.md section 2)',
  '12.8': LONGEVITY,
};

/** 24.92 (8th lord in the 8th): lifespan and stigmatising traits only, so no entry (ADR 0028). */
const NO_ENTRY: ReadonlySet<string> = new Set(['8.8']);

export const LORD_IN_HOUSE_ENTRIES: readonly DescriptiveEntry<LordInHouseId>[] = HOUSES.flatMap(
  (lordOf) =>
    HOUSES.filter((placedIn) => !NO_ENTRY.has(`${String(lordOf)}.${String(placedIn)}`)).map(
      (placedIn): DescriptiveEntry<LordInHouseId> => {
        const key = `${String(lordOf)}.${String(placedIn)}`;
        const omitted = OMITTED[key];
        return {
          id: idOf(lordOf, placedIn),
          source: {
            text: 'BPHS',
            locator: `24.${String((lordOf - 1) * 12 + placedIn)}`,
            locatorChecked: true,
          },
          tradition: 'classical',
          ...(omitted === undefined ? {} : { omitted }),
        };
      },
    ),
);

const BY_ID: ReadonlyMap<LordInHouseId, DescriptiveEntry<LordInHouseId>> = new Map(
  LORD_IN_HOUSE_ENTRIES.map((e) => [e.id, e]),
);

/**
 * The entries for this chart's twelve house lords, counted from the lagna, in
 * the order of the house each lord rules. A placement with no entry (24.92) is
 * skipped. Without a lagna there is nothing to count from, so the result is [].
 */
export function describeLordInHouse(view: FactsView): readonly DescriptiveEntry<LordInHouseId>[] {
  if (view.lagnaSign() === undefined) return [];
  return HOUSES.flatMap((lordOf) => {
    const lord = view.houseLord('lagna', lordOf);
    const placedIn = lord === undefined ? undefined : view.houseOf('lagna', lord);
    const entry = placedIn === undefined ? undefined : BY_ID.get(idOf(lordOf, placedIn));
    return entry === undefined ? [] : [entry];
  });
}
