/**
 * Avakhada (Moon-based summary) and the Ashtakoota inputs of one person.
 *
 * Only facts with one settled definition are given. Items whose conventions vary between
 * traditions (paya, the naming syllable, tatva, varga) are omitted: see docs/handoff/M2b.md.
 */
import type { Avakhada, Graha, Placement, SignIndex } from '../contracts.js';
import { SIGN_LORDS } from '../chart/tables.js';
import { degInSign, nakshatra, nakshatraLord, signIndex } from '../chart/zodiac.js';
import type { BirthPanchang } from '../panchang/panchang.js';
import {
  GANA_NAMES,
  NADI_NAMES,
  NAK_GANA,
  NAK_YONI,
  VARNA_NAMES,
  VASHYA_GROUPS,
  YONI_ANIMALS,
  nadiIndex,
  varnaRank,
  vashyaIndex,
  type YoniAnimal,
} from './tables.js';

/** Avakhada plus the degree inside the Moon sign (Vashya depends on it in two signs). */
export interface AvakhadaFacts extends Avakhada {
  readonly yoni: YoniAnimal;
  readonly moonDegInSign: number;
}

/** The Avakhada of a sidereal Moon longitude. */
export function avakhada(moonLon: number): AvakhadaFacts {
  const rashi: SignIndex = signIndex(moonLon);
  const deg = degInSign(moonLon);
  const { index: nak, pada } = nakshatra(moonLon);
  const lord: Graha = SIGN_LORDS[rashi] ?? 'Sun';
  return {
    rashi,
    nakshatra: nak,
    pada,
    rashiLord: lord,
    nakshatraLord: nakshatraLord(nak),
    varna: VARNA_NAMES[varnaRank(rashi)] ?? 'Shudra',
    vashya: VASHYA_GROUPS[vashyaIndex(rashi, deg)] ?? 'Chatushpada',
    yoni: YONI_ANIMALS[NAK_YONI[nak] ?? 0] ?? 'Horse',
    gana: GANA_NAMES[NAK_GANA[nak] ?? 0] ?? 'Deva',
    nadi: NADI_NAMES[nadiIndex(nak)] ?? 'Adi',
    moonDegInSign: deg,
  };
}

/** Avakhada of a Moon placement from the chart facts. */
export const avakhadaOf = (moon: Placement): AvakhadaFacts => avakhada(moon.lon);

/** The Avakhada chakra as a Kundli shows it: the Moon summary plus the birth panchang. */
export interface AvakhadaChakra extends AvakhadaFacts {
  readonly tithi: { readonly index: number; readonly name: string; readonly paksha: string };
  readonly vara: BirthPanchang['vara'];
  readonly yoga: { readonly index: number; readonly name: string };
  readonly karana: BirthPanchang['karana']['name'];
  /** Ascendant sign when the birth time is known. */
  readonly lagnaSign?: SignIndex;
}

export function avakhadaChakra(
  moon: Placement,
  panchang: BirthPanchang,
  lagnaSign?: SignIndex,
): AvakhadaChakra {
  return {
    ...avakhadaOf(moon),
    tithi: {
      index: panchang.tithi.index,
      name: panchang.tithiName,
      paksha: panchang.tithi.paksha,
    },
    vara: panchang.vara,
    yoga: { index: panchang.yoga.index, name: panchang.yogaName },
    karana: panchang.karana.name,
    ...(lagnaSign === undefined ? {} : { lagnaSign }),
  };
}
