/**
 * Natural (naisargika) benefics and malefics, two located definitions:
 *
 * - BPHS 3.11 (e-text sanskrit/raw_etexts@1ee0342b L111-112): "tatrārka-śani-bhūputrāḥ
 *   kṣīṇendu-rāhu-ketavaḥ krūrāḥ, śeṣagrahāḥ saumyāḥ, krūraḥ krūrayuto budhaḥ" - the Sun,
 *   Saturn, Mars, the waning Moon, Rahu and Ketu are cruel; the remaining grahas gentle;
 *   Mercury joined with a cruel one is cruel.
 * - BJ 2.5b (GRETIL brhajj_u.htm L233): "kṣīṇa-indv-arka-mahī-suta-arka-tanayāḥ pāpā budhas
 *   tair yutaḥ" - the waning Moon, the Sun, Mars and Saturn are malefic, and Mercury joined
 *   with them. BJ is silent on the nodes, so they are `undefined` under this scheme.
 *
 * Waning (kṣīṇa) is read as the krishna paksha (profile north-indian@1 `waningMoon`).
 * Joined (yuta) means the same D1 sign. Mercury joined only with Mercury-excluded
 * malefics is decided against the base set, so the definition is not circular.
 */
import type { Graha, Paksha, SignIndex } from '@jyotir/engine';

export type NatureScheme = 'BPHS-3.11' | 'BJ-2.5';
export type Nature = 'benefic' | 'malefic';

const BASE_MALEFIC: Readonly<Record<NatureScheme, readonly Graha[]>> = {
  'BPHS-3.11': ['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu'],
  'BJ-2.5': ['Sun', 'Mars', 'Saturn'],
};

/** The natural nature of `g`; `undefined` when the scheme does not classify it (BJ and the nodes). */
export function naturalNature(
  g: Graha,
  signs: Readonly<Record<Graha, SignIndex>>,
  paksha: Paksha,
  scheme: NatureScheme = 'BPHS-3.11',
): Nature | undefined {
  if (scheme === 'BJ-2.5' && (g === 'Rahu' || g === 'Ketu')) return undefined;
  const malefic = new Set<Graha>(BASE_MALEFIC[scheme]);
  if (paksha === 'krishna') malefic.add('Moon');
  if (g === 'Mercury') {
    const joined = [...malefic].some((m) => signs[m] === signs.Mercury);
    return joined ? 'malefic' : 'benefic';
  }
  return malefic.has(g) ? 'malefic' : 'benefic';
}
