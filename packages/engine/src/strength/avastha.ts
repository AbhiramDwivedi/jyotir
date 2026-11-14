/**
 * Avasthas (planetary states) and ishta and kashta phala. The variant choices are recorded in
 * docs/adr/0016-avastha-and-ishta-kashta.md.
 *
 * Citations use the Santhanam chapter numbering. The verse numbers are those of the public
 * Sanskrit e-text at enjoylearningsanskrit.com/scriptures/parashara/chapter-N, which we read for
 * chapters 28 and 45 in November 2026 ("checked" below). Santhanam's English is not in the repo.
 *
 * - BPHS 45.3 (checked): baladi. Six-degree parts, bala to mrita in odd signs, reversed in even.
 * - BPHS 45.5 (checked): jagradadi. Own or exaltation sign = jagrat; friend's or neutral's sign
 *   = svapna; enemy's or debilitation sign = sushupti.
 * - BPHS 45.7-9 (checked): deeptadi. Exaltation = deepta, own sign = svastha, adhimitra's sign
 *   = pramudita, friend's = shanta, neutral's = dina, enemy's = duhkhita, with a malefic =
 *   vikala, in a khala's sign = khala, with the Sun = kopa.
 * - BPHS 45.30-36 (checked): shayanadi. The twelve names (30-31); nakshatra x planet x navamsa,
 *   plus the native's nakshatra, the elapsed ghatis and the lagna, divided by 12 (32-33); the
 *   sub-state rule (34-37) with the constants Sun 5, Moon 2, Mars 2, Mercury 3, Jupiter 5,
 *   Venus 3, Saturn 3, Rahu 4 (35-36). Ketu's constant (4) and the reading of verses 32 and 34
 *   (planet serial number, navamsa within the sign, squaring the avastha number) are from
 *   Santhanam's rendering as summarised secondhand, not checked against his book.
 * - BPHS 28.2-6 (checked): ishta and kashta. Verse 4 gives the chesta kendra of the Sun (sayana
 *   Sun plus three signs) and of the Moon (Moon minus Sun), each folded above six signs. The
 *   geometric-mean formula is B.V. Raman's, "Graha and Bhava Balas", arts. 136-139 (checked
 *   against the 1996 scan); BPHS 28.5-6 builds ishta from the rays (rashmis) instead.
 */
import type { Graha, SignIndex } from '../contracts.js';
import { EXALT, GRAHAS, SIGN_LORDS, type SevenGraha } from '../chart/tables.js';
import { degInSign, nakshatra, norm, signIndex } from '../chart/zodiac.js';
import { arc, compoundRelation, uchchaBala, type Compound } from './shadbala.js';

// ---- Baladi (BPHS 45.3-4)

export type BaladiState = 'bala' | 'kumara' | 'yuva' | 'vriddha' | 'mrita';
const BALADI: readonly BaladiState[] = ['bala', 'kumara', 'yuva', 'vriddha', 'mrita'];

/** Six-degree parts, in order in odd signs (Aries, Gemini ...) and reversed in even signs. */
export function baladi(lon: number): BaladiState {
  const part = Math.min(4, Math.floor(degInSign(lon) / 6));
  const odd = signIndex(lon) % 2 === 0; // index 0 is Aries, the first (odd) sign
  return BALADI[odd ? part : 4 - part] ?? 'bala';
}

// ---- Sign dignity shared by jagradadi and deeptadi (seven grahas only, ADR 0016 items 2-3)

type SignDignity = 'exalted' | 'own' | 'debilitated' | Compound;

function signDignity(
  g: SevenGraha,
  sign: SignIndex,
  signs: Readonly<Record<SevenGraha, SignIndex>>,
): SignDignity {
  if (sign === EXALT[g]) return 'exalted';
  const lord = SIGN_LORDS[sign] ?? g;
  if (lord === g) return 'own';
  if (sign === (EXALT[g] + 6) % 12) return 'debilitated';
  return compoundRelation(g, lord, sign, signs[lord]);
}

// ---- Jagradadi (BPHS 45.5-6)

export type JagradadiState = 'jagrat' | 'svapna' | 'sushupti';

export function jagradadi(
  g: SevenGraha,
  signs: Readonly<Record<SevenGraha, SignIndex>>,
): JagradadiState {
  const d = signDignity(g, signs[g], signs);
  if (d === 'exalted' || d === 'own') return 'jagrat';
  if (d === 'adhimitra' || d === 'mitra' || d === 'sama') return 'svapna';
  return 'sushupti';
}

// ---- Deeptadi (BPHS 45.7-9)

export type DeeptadiState =
  'deepta' | 'svastha' | 'pramudita' | 'shanta' | 'dina' | 'duhkhita' | 'vikala' | 'khala' | 'kopa';

const BY_RELATION: Readonly<Record<Compound, DeeptadiState>> = {
  adhimitra: 'pramudita',
  mitra: 'shanta',
  sama: 'dina',
  shatru: 'duhkhita',
  adhishatru: 'khala',
};

/** Natural malefics for vikala (ADR 0016 item 3). */
const MALEFICS: readonly Graha[] = ['Sun', 'Mars', 'Saturn', 'Rahu', 'Ketu'];

/**
 * All deeptadi states that apply, the sign state first. The sign state comes from exaltation,
 * own sign, or the compound relation to the sign lord (a debilitated graha takes its relation
 * like any other, since 45.8-9 name no state for debilitation). Then 'vikala' if a natural
 * malefic is in the same sign, and 'kopa' if the graha is combust.
 */
export function deeptadi(
  g: SevenGraha,
  signs: Readonly<Record<Graha, SignIndex>>,
  combust: boolean,
): readonly DeeptadiState[] {
  const sign = signs[g];
  const d = signDignity(g, sign, signs);
  const out: DeeptadiState[] = [
    d === 'exalted' ? 'deepta' : d === 'own' ? 'svastha' : BY_RELATION[relationOf(g, sign, signs)],
  ];
  if (MALEFICS.some((m) => m !== g && signs[m] === sign)) out.push('vikala');
  if (combust) out.push('kopa');
  return out;
}

const relationOf = (
  g: SevenGraha,
  sign: SignIndex,
  signs: Readonly<Record<SevenGraha, SignIndex>>,
): Compound => {
  const lord = SIGN_LORDS[sign] ?? g;
  return compoundRelation(g, lord, sign, signs[lord]);
};

// ---- Shayanadi (BPHS 45.30-38)

export type ShayanadiState =
  | 'shayana'
  | 'upaveshana'
  | 'netrapani'
  | 'prakashana'
  | 'gamana'
  | 'agamana'
  | 'sabha'
  | 'agama'
  | 'bhojana'
  | 'nrityalipsa'
  | 'kautuka'
  | 'nidra';

export const SHAYANADI: readonly ShayanadiState[] = [
  'shayana',
  'upaveshana',
  'netrapani',
  'prakashana',
  'gamana',
  'agamana',
  'sabha',
  'agama',
  'bhojana',
  'nrityalipsa',
  'kautuka',
  'nidra',
];

/** Serial number of the graha in the formula: Sun 1 ... Saturn 7, Rahu 8, Ketu 9. */
const SERIAL: Readonly<Record<Graha, number>> = Object.fromEntries(
  GRAHAS.map((g, i) => [g, i + 1]),
) as Record<Graha, number>;

export interface ShayanadiInput {
  /** Sidereal longitude of the graha (deg). */
  readonly lon: number;
  /** Sidereal longitude of the Moon (deg); its nakshatra is the native's birth star. */
  readonly moonLon: number;
  /** Ghatis elapsed from sunrise to birth (1 ghati = 24 minutes). Completed ghatis are used. */
  readonly ghatis: number;
  readonly lagnaSign: SignIndex;
}

/**
 * The shayanadi number 1..12 (remainder 0 counts as 12, nidra): nakshatra (1..27) x serial x
 * navamsa within the sign (1..9), plus the birth nakshatra (1..27), the completed ghatis and
 * the lagna (Aries 1 ... Pisces 12), modulo 12.
 */
export function shayanadiNumber(g: Graha, t: ShayanadiInput): number {
  const nak = nakshatra(t.lon).index + 1;
  const amsa = Math.min(8, Math.floor((degInSign(t.lon) * 3) / 10)) + 1;
  const janma = nakshatra(t.moonLon).index + 1;
  const total = nak * SERIAL[g] * amsa + janma + Math.floor(t.ghatis) + t.lagnaSign + 1;
  return total % 12 || 12;
}

export function shayanadi(g: Graha, t: ShayanadiInput): ShayanadiState {
  return SHAYANADI[shayanadiNumber(g, t) - 1] ?? 'nidra';
}

export type ShayanadiSubState = 'drishti' | 'cheshta' | 'vicheshta';

/** Constants of BPHS 45.35-36; Ketu's from Santhanam's rendering (ADR 0016 item 4). */
const SUB_CONSTANT: Readonly<Record<Graha, number>> = {
  Sun: 5,
  Moon: 2,
  Mars: 2,
  Mercury: 3,
  Jupiter: 5,
  Venus: 3,
  Saturn: 3,
  Rahu: 4,
  Ketu: 4,
};

/**
 * Sub-state (BPHS 45.34-38 as Santhanam reads it): the shayanadi number squared plus the number
 * of the first syllable of the native's name, modulo 12, plus the graha's constant, modulo 3:
 * 1 drishti, 2 cheshta, 0 vicheshta. The syllable table is not implemented: the caller passes
 * `nameNumber`.
 */
export function shayanadiSubState(
  g: Graha,
  shayanadiNo: number,
  nameNumber: number,
): ShayanadiSubState {
  const r = (((shayanadiNo * shayanadiNo + nameNumber) % 12) + SUB_CONSTANT[g]) % 3;
  return r === 1 ? 'drishti' : r === 2 ? 'cheshta' : 'vicheshta';
}

// ---- All grahas

export interface AvasthaInput {
  /** Sidereal longitude and combustion flag of the nine grahas. */
  readonly planets: Readonly<Record<Graha, { readonly lon: number; readonly combust: boolean }>>;
  readonly lagnaSign: SignIndex;
  /** Ghatis elapsed from sunrise to birth. */
  readonly ghatis: number;
}

export interface GrahaAvastha {
  readonly baladi: BaladiState;
  /** Absent for Rahu and Ketu (ADR 0016 item 5). */
  readonly jagradadi?: JagradadiState;
  readonly deeptadi?: readonly DeeptadiState[];
  readonly shayanadi: ShayanadiState;
}

export function avasthas(t: AvasthaInput): Readonly<Record<Graha, GrahaAvastha>> {
  const signs = Object.fromEntries(GRAHAS.map((g) => [g, signIndex(t.planets[g].lon)])) as Record<
    Graha,
    SignIndex
  >;
  const sh = { moonLon: t.planets.Moon.lon, ghatis: t.ghatis, lagnaSign: t.lagnaSign };
  return Object.fromEntries(
    GRAHAS.map((g) => {
      const p = t.planets[g];
      const common = { baladi: baladi(p.lon), shayanadi: shayanadi(g, { ...sh, lon: p.lon }) };
      if (g === 'Rahu' || g === 'Ketu') return [g, common];
      return [
        g,
        { ...common, jagradadi: jagradadi(g, signs), deeptadi: deeptadi(g, signs, p.combust) },
      ];
    }),
  ) as Record<Graha, GrahaAvastha>;
}

// ---- Ishta and kashta phala (Raman arts. 136-139; BPHS 28.4 for the luminaries' chesta)

export interface IshtaKashta {
  readonly ishta: number;
  readonly kashta: number;
}

/** Folded chesta kendra / 3, in virupas (0..60). */
const foldedThird = (kendra: number): number => arc(kendra, 0) / 3;

/** The Sun's chesta for ishta and kashta (BPHS 28.4; Raman art. 136): (sayana Sun + 90) folded / 3. */
export function sunPhalaChesta(siderealSun: number, ayanamsa: number): number {
  return foldedThird(norm(siderealSun + ayanamsa + 90));
}

/** The Moon's chesta for ishta and kashta (BPHS 28.4; Raman art. 137): (Moon - Sun) folded / 3. */
export function moonPhalaChesta(moon: number, sun: number): number {
  return foldedThird(norm(moon - sun));
}

/** Ishta = sqrt(uchcha x chesta); kashta = sqrt((60 - uchcha)(60 - chesta)). Raman arts. 138-139. */
export function ishtaKashta(uchcha: number, chesta: number): IshtaKashta {
  const u = Math.min(60, Math.max(0, uchcha));
  const c = Math.min(60, Math.max(0, chesta));
  return { ishta: Math.sqrt(u * c), kashta: Math.sqrt((60 - u) * (60 - c)) };
}

export interface IshtaKashtaInput {
  /** Sidereal longitudes of the seven grahas (deg). */
  readonly lons: Readonly<Record<SevenGraha, number>>;
  /** Ayanamsa (deg), for the Sun's sayana longitude. */
  readonly ayanamsa: number;
  /** Chesta bala (virupas) of Mars to Saturn, as Shadbala computes it. */
  readonly chesta: Readonly<Record<'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn', number>>;
}

export function ishtaKashtaPhala(t: IshtaKashtaInput): Readonly<Record<SevenGraha, IshtaKashta>> {
  const chesta = (g: SevenGraha): number =>
    g === 'Sun'
      ? sunPhalaChesta(t.lons.Sun, t.ayanamsa)
      : g === 'Moon'
        ? moonPhalaChesta(t.lons.Moon, t.lons.Sun)
        : t.chesta[g];
  const seven = GRAHAS.filter((g): g is SevenGraha => g !== 'Rahu' && g !== 'Ketu');
  return Object.fromEntries(
    seven.map((g) => [g, ishtaKashta(uchchaBala(g, t.lons[g]), chesta(g))]),
  ) as Record<SevenGraha, IshtaKashta>;
}
