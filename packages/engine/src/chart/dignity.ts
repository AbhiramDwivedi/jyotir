/**
 * Raw sign dignity, exactly as reference/python/horoscope/chart.py `dignity()`:
 * exaltation (with the Moon/Mercury degree ranges), debilitation,
 * moolatrikona degree ranges, own sign, then the natural relationship to the
 * sign lord. Nodes have only exaltation/debilitation (profile convention) or
 * 'none'. Combustion is a separate fact (contracts.ts Dignity).
 */
import type { DignityState, Graha, SignIndex } from '../contracts.js';
import type { ConventionProfile } from '../profile/north-indian.js';
import {
  ENEMIES,
  EXALT,
  EXALT_RANGE,
  FRIENDS,
  MOOLATRIKONA,
  SIGN_LORDS,
  isNode,
  type SevenGraha,
} from './tables.js';
import { norm, signIndex } from './zodiac.js';

/** Natural relationship of `planet` towards `other`. */
export function relationship(
  planet: SevenGraha,
  other: SevenGraha,
): 'friend' | 'neutral' | 'enemy' {
  if (FRIENDS[planet].includes(other)) return 'friend';
  if (ENEMIES[planet].includes(other)) return 'enemy';
  return 'neutral';
}

export function exaltationSign(graha: Graha, profile: ConventionProfile): SignIndex {
  return (isNode(graha) ? profile.nodeExaltation[graha] : EXALT[graha]) as SignIndex;
}

export function dignityState(graha: Graha, lon: number, profile: ConventionProfile): DignityState {
  const l = norm(lon);
  const s = signIndex(l);
  const deg = l - s * 30;
  const ex = exaltationSign(graha, profile);
  const deb = (ex + 6) % 12;
  if (isNode(graha)) {
    if (s === ex) return 'exalted';
    if (s === deb) return 'debilitated';
    return 'none';
  }
  if (s === ex) {
    const [lo, hi] = EXALT_RANGE[graha] ?? [0, 30];
    if (lo <= deg && deg < hi) return 'exalted';
  }
  if (s === deb) return 'debilitated';
  const mt = MOOLATRIKONA[graha];
  if (s === mt.sign && mt.from <= deg && deg < mt.to) return 'moolatrikona';
  const lord = SIGN_LORDS[s] ?? graha;
  if (lord === graha) return 'own';
  return relationship(graha, lord);
}
