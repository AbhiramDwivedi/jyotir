/**
 * Ashtakoota point tables, ported exactly from reference/python/horoscope/match.py
 * (standard North Indian tables). Rows are the groom, columns the bride.
 */

/** match.py VASHYA_TABLE, order as avakhada/tables.ts VASHYA_GROUPS. */
export const VASHYA_TABLE: readonly (readonly number[])[] = [
  [2, 1, 1, 0.5, 1],
  [1, 2, 0.5, 0, 1],
  [1, 0.5, 2, 1, 1],
  [0.5, 0, 1, 2, 0],
  [1, 1, 1, 0, 2],
];

/** match.py YONI_TABLE, order as avakhada/tables.ts YONI_ANIMALS. */
export const YONI_TABLE: readonly (readonly number[])[] = [
  // Hor Ele She Ser Dog Cat Rat Cow Buf Tig Dee Mon Mgo Lio
  [4, 2, 2, 3, 2, 2, 2, 1, 0, 1, 3, 3, 2, 1], // Horse
  [2, 4, 3, 3, 2, 2, 2, 2, 3, 1, 2, 3, 2, 0], // Elephant
  [2, 3, 4, 2, 1, 2, 1, 3, 3, 1, 2, 0, 3, 1], // Sheep
  [3, 3, 2, 4, 2, 1, 1, 1, 1, 2, 2, 2, 0, 2], // Serpent
  [2, 2, 1, 2, 4, 2, 1, 2, 2, 1, 0, 2, 1, 1], // Dog
  [2, 2, 2, 1, 2, 4, 0, 2, 2, 1, 3, 3, 2, 1], // Cat
  [2, 2, 1, 1, 1, 0, 4, 2, 2, 2, 2, 2, 1, 2], // Rat
  [1, 2, 3, 1, 2, 2, 2, 4, 3, 0, 3, 2, 2, 1], // Cow
  [0, 3, 3, 1, 2, 2, 2, 3, 4, 1, 2, 2, 2, 1], // Buffalo
  [1, 1, 1, 2, 1, 1, 2, 0, 1, 4, 1, 1, 2, 1], // Tiger
  [3, 2, 2, 2, 0, 3, 2, 3, 2, 1, 4, 2, 2, 1], // Deer
  [3, 3, 0, 2, 2, 3, 2, 2, 2, 1, 2, 4, 3, 2], // Monkey
  [2, 2, 3, 0, 1, 2, 1, 2, 2, 2, 2, 3, 4, 2], // Mongoose
  [1, 0, 1, 2, 1, 1, 2, 1, 1, 1, 1, 2, 2, 4], // Lion
];

/** match.py GANA_TABLE, order Deva, Manushya, Rakshasa. */
export const GANA_TABLE: readonly (readonly number[])[] = [
  [6, 6, 1],
  [5, 6, 0],
  [1, 0, 6],
];

/** match.py TARA_NAMES, tara 1..9. */
export const TARA_NAMES = [
  'Janma',
  'Sampat',
  'Vipat',
  'Kshema',
  'Pratyari',
  'Sadhaka',
  'Vadha',
  'Mitra',
  'Ati-Mitra',
] as const;

/** Inauspicious taras (match.py; Muhurta Chintamani 6.24: remainders 3, 5, 7). */
export const BAD_TARAS: readonly number[] = [3, 5, 7];

/** Bhakoot dosha distances (match.py): 2/12, 5/9 and 6/8 (Muhurta Chintamani 6.31). */
export const BAD_BHAKOOT: readonly number[] = [2, 12, 5, 9, 6, 8];

/** Koota names in order, with their maximum points (Muhurta Chintamani 6.21: 1..8). */
export const KOOTAS = [
  ['Varna', 1],
  ['Vashya', 2],
  ['Tara', 3],
  ['Yoni', 4],
  ['Graha Maitri', 5],
  ['Gana', 6],
  ['Bhakoot', 7],
  ['Nadi', 8],
] as const;

export type KootaName = (typeof KOOTAS)[number][0];
