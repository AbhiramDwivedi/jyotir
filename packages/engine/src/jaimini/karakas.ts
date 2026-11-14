/**
 * Chara (variable) karakas and the karakamsha, per BPHS ch. 32 and 33 (Santhanam numbering).
 * ADR 0017 records the choices.
 *
 * Citations, all checked against the Sanskrit e-text at enjoylearningsanskrit.com
 * (scriptures/parashara/chapter-32 and chapter-33) in November 2026:
 * - BPHS 32.1-2: the karakas are the seven grahas from the Sun to Saturn, or eight with Rahu.
 *   Verse 2 says that when two grahas have equal degrees Rahu is brought in, "thus seven
 *   karakas; some declare eight". We take seven as the default and keep eight as an option.
 * - BPHS 32.3-4: the karaka is the graha with the most degrees in its sign. Equal degrees are
 *   settled by the minutes, then by the seconds. The sign itself is not counted.
 * - BPHS 32.5: Rahu moves backwards, so his degrees are taken from 30 (eight-karaka scheme).
 * - BPHS 32.13-15: the order is atma, amatya, bhratri, matri, pitri, putra, gnati, dara.
 *   The seven-karaka scheme drops pitri, as B.V. Raman reads it ("Studies in Jaimini
 *   Astrology", art. 15-16).
 * - BPHS 32.16-17: when two grahas have exactly the same degrees, the karaka after them is
 *   lost, and its results come from the sthira (fixed) karaka instead.
 * - BPHS 33.1-2: the karakamsha is the navamsa sign the atmakaraka occupies.
 */
import type { Graha, SignIndex } from '../contracts.js';
import { GRAHAS } from '../chart/tables.js';
import { norm } from '../chart/zodiac.js';
import { navamsaSign } from '../varga/varga.js';

export type KarakaScheme = 7 | 8;

export type KarakaRole =
  'atma' | 'amatya' | 'bhratri' | 'matri' | 'pitri' | 'putra' | 'gnati' | 'dara';

const ROLES_8: readonly KarakaRole[] = [
  'atma',
  'amatya',
  'bhratri',
  'matri',
  'pitri',
  'putra',
  'gnati',
  'dara',
];
const ROLES_7: readonly KarakaRole[] = ROLES_8.filter((r) => r !== 'pitri');

export interface CharaKaraka {
  readonly graha: Graha;
  readonly role: KarakaRole;
  /** Degrees within the sign used for ranking (Rahu's are 30 minus his degrees in scheme 8). */
  readonly degrees: number;
}

export interface CharaKarakas {
  readonly scheme: KarakaScheme;
  /**
   * Ranked from the highest degrees down. Grahas that tie share one role. In scheme 7, Rahu
   * comes last when he fills a vacated role.
   */
  readonly karakas: readonly CharaKaraka[];
  /** The graha(s) holding each role. A lost role is absent. */
  readonly byRole: Readonly<Partial<Record<KarakaRole, readonly Graha[]>>>;
  /** Roles vacated by a tie and not filled (BPHS 32.16-17: read them from the sthira karaka). */
  readonly lost: readonly KarakaRole[];
  /** The first graha in `karakas`. With a tie for first place, the earlier in GRAHAS order. */
  readonly atmakaraka: Graha;
}

/** Whole arc-seconds within the sign: BPHS 32.3 compares degrees, then minutes, then seconds. */
const arcSeconds = (deg: number): number => Math.floor(deg * 3600 + 1e-6);

/**
 * Chara karakas from sidereal longitudes. In the seven-karaka scheme (the default) Rahu takes
 * part only to fill the first role a tie vacates (BPHS 32.2). In the eight-karaka scheme Rahu
 * always takes part, ranked by 30 minus his degrees (BPHS 32.5), and a tie loses the next role.
 */
export function charaKarakas(
  lons: Readonly<Record<Graha, number>>,
  scheme: KarakaScheme = 7,
): CharaKarakas {
  const roles = scheme === 8 ? ROLES_8 : ROLES_7;
  const players = GRAHAS.filter((g) => g !== 'Ketu' && (scheme === 8 || g !== 'Rahu'));
  const degreesOf = (g: Graha): number => {
    const d = norm(lons[g]) % 30;
    return g === 'Rahu' ? 30 - d : d;
  };
  // Array.prototype.sort is stable, so ties keep GRAHAS order.
  const ranked = players
    .map((graha) => ({ graha, degrees: degreesOf(graha) }))
    .sort((a, b) => arcSeconds(b.degrees) - arcSeconds(a.degrees));

  // A graha tied with the one before it shares that role, and its own role is vacated.
  const karakas: CharaKaraka[] = [];
  const vacant: KarakaRole[] = [];
  ranked.forEach((r, i) => {
    const prev = karakas[i - 1];
    const tied = prev !== undefined && arcSeconds(prev.degrees) === arcSeconds(r.degrees);
    const own = roles[i] ?? 'dara';
    if (tied) vacant.push(own);
    karakas.push({ ...r, role: tied ? prev.role : own });
  });

  const filled = scheme === 7 ? vacant.shift() : undefined;
  if (filled !== undefined) {
    karakas.push({ graha: 'Rahu', role: filled, degrees: norm(lons.Rahu) % 30 });
  }

  const byRole: Partial<Record<KarakaRole, Graha[]>> = {};
  for (const k of karakas) (byRole[k.role] ??= []).push(k.graha);
  return { scheme, karakas, byRole, lost: vacant, atmakaraka: karakas[0]?.graha ?? 'Sun' };
}

/** Karakamsha: the navamsa sign of the atmakaraka (BPHS 33.1-2). */
export function karakamsha(lons: Readonly<Record<Graha, number>>, atmakaraka: Graha): SignIndex {
  return navamsaSign(lons[atmakaraka]);
}
