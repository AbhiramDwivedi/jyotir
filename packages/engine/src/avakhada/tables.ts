/**
 * Moon-based attribute tables of the Avakhada (and the Ashtakoota inputs), ported exactly from
 * reference/python/horoscope/match.py. V3 tests check them against Muhurta Chintamani 6.22-34
 * (docs/handoff/M2b.md section 3). Sign lords and nakshatra names live in chart/tables.ts.
 */
import type { Avakhada, SignIndex } from '../contracts.js';

export type Varna = Avakhada['varna'];
export type VashyaGroup = Avakhada['vashya'];
export type Gana = Avakhada['gana'];
export type Nadi = Avakhada['nadi'];

/** Varna rank 0..3 (match.py VARNA_NAMES): a higher rank is a higher varna. */
export const VARNA_NAMES = [
  'Shudra',
  'Vaishya',
  'Kshatriya',
  'Brahmin',
] as const satisfies readonly Varna[];

/** match.py varna(): fire Kshatriya, earth Vaishya, air Shudra, water Brahmin, by sign % 4. */
export function varnaRank(sign: SignIndex): number {
  return [2, 1, 0, 3][sign % 4] ?? 0;
}

/** match.py VASHYA_GROUPS, the row/column order of the Vashya table. */
export const VASHYA_GROUPS = [
  'Chatushpada',
  'Manava',
  'Jalachara',
  'Vanachara',
  'Keeta',
] as const satisfies readonly VashyaGroup[];

const VASHYA_BY_SIGN: Readonly<Record<number, number>> = {
  0: 0,
  1: 0,
  2: 1,
  3: 2,
  4: 3,
  5: 1,
  6: 1,
  7: 4,
  10: 1,
  11: 2,
};

/**
 * match.py vashya(): Sagittarius is Manava before 15 deg and Chatushpada after; Capricorn is
 * Chatushpada before 15 deg and Jalachara after. Index into VASHYA_GROUPS.
 */
export function vashyaIndex(sign: SignIndex, degInSign: number): number {
  if (sign === 8) return degInSign < 15 ? 1 : 0;
  if (sign === 9) return degInSign < 15 ? 0 : 2;
  return VASHYA_BY_SIGN[sign] ?? 0;
}

/** match.py YONI_ANIMALS (the Yoni table order). */
export const YONI_ANIMALS = [
  'Horse',
  'Elephant',
  'Sheep',
  'Serpent',
  'Dog',
  'Cat',
  'Rat',
  'Cow',
  'Buffalo',
  'Tiger',
  'Deer',
  'Monkey',
  'Mongoose',
  'Lion',
] as const;

export type YoniAnimal = (typeof YONI_ANIMALS)[number];

/** match.py NAK_YONI: yoni animal (index into YONI_ANIMALS) per nakshatra 0..26. */
export const NAK_YONI: readonly number[] = (
  [
    'Horse',
    'Elephant',
    'Sheep',
    'Serpent',
    'Serpent',
    'Dog',
    'Cat',
    'Sheep',
    'Cat',
    'Rat',
    'Rat',
    'Cow',
    'Buffalo',
    'Tiger',
    'Buffalo',
    'Tiger',
    'Deer',
    'Deer',
    'Dog',
    'Monkey',
    'Mongoose',
    'Monkey',
    'Lion',
    'Horse',
    'Lion',
    'Cow',
    'Elephant',
  ] as const satisfies readonly YoniAnimal[]
).map((a) => YONI_ANIMALS.indexOf(a));

/** match.py GANA_NAMES and NAK_GANA (0 Deva, 1 Manushya, 2 Rakshasa) per nakshatra. */
export const GANA_NAMES = ['Deva', 'Manushya', 'Rakshasa'] as const satisfies readonly Gana[];
export const NAK_GANA: readonly number[] = [
  0, 1, 2, 1, 0, 1, 0, 0, 2, 2, 1, 1, 0, 2, 0, 2, 0, 2, 2, 1, 1, 0, 2, 2, 1, 1, 0,
];

/** match.py NADI_NAMES and nadi(): the zig-zag Adi, Madhya, Antya, Antya, Madhya, Adi, ... */
export const NADI_NAMES = ['Adi', 'Madhya', 'Antya'] as const satisfies readonly Nadi[];
export function nadiIndex(nakshatra: number): number {
  return [0, 1, 2, 2, 1, 0][nakshatra % 6] ?? 0;
}
