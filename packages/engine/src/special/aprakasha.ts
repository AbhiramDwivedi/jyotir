/**
 * The five aprakasha ("non-luminous") grahas, BPHS 3.61-65 (Santhanam numbering).
 *
 * The verses, checked against the Sanskrit e-text at enjoylearningsanskrit.com
 * (parashara/chapter-3, verses 61-64) in November 2026:
 * - 3.61: the Sun plus 4 signs and 13 1/3 degrees ("tryamsadhya-visva-bhagais caturbhaih") is Dhuma.
 * - 3.62: Dhuma taken from the full circle ("mandalatah suddhah") is Vyatipata. Vyatipata plus
 *   6 signs ("sa-sadbhah") is Parivesha.
 * - 3.63: Parivesha taken from the circle ("cyutas cakrat") is Indrachapa. The bow plus
 *   17 - 1/3 = 16 2/3 degrees ("vi-tryamsa-asti-bhaga") is Ketu, called Upaketu here.
 * - 3.64: Ketu plus one sign equals the Sun. That holds for the chain above: Upaketu = Sun - 30.
 */
import { norm } from '../chart/zodiac.js';

/** Sidereal longitudes in degrees, 0 <= lon < 360. */
export interface AprakashaGrahas {
  readonly dhuma: number;
  readonly vyatipata: number;
  readonly parivesha: number;
  readonly indrachapa: number;
  readonly upaketu: number;
}

/** BPHS 3.61-64 from the Sun's sidereal longitude at birth. */
export function aprakashaGrahas(sunLon: number): AprakashaGrahas {
  const dhuma = norm(sunLon + 133 + 1 / 3);
  const vyatipata = norm(360 - dhuma);
  const parivesha = norm(vyatipata + 180);
  const indrachapa = norm(360 - parivesha);
  const upaketu = norm(indrachapa + 16 + 2 / 3);
  return { dhuma, vyatipata, parivesha, indrachapa, upaketu };
}
