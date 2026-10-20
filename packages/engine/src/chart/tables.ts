/**
 * Parashari tables shared by every convention profile, ported verbatim from
 * reference/python/horoscope/chart.py (dignity tables, BPHS natural
 * relationships, nakshatra names). Profile-dependent values (node exaltation,
 * combustion orbs, aspects) live in profile/north-indian.ts.
 */
import type { Graha, SignIndex } from '../contracts.js';

export const GRAHAS = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
  'Rahu',
  'Ketu',
] as const satisfies readonly Graha[];

export type SevenGraha = Exclude<Graha, 'Rahu' | 'Ketu'>;

export const isNode = (g: Graha): g is 'Rahu' | 'Ketu' => g === 'Rahu' || g === 'Ketu';

export const SIGNS = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const;

export const SIGN_LORDS: readonly SevenGraha[] = [
  'Mars',
  'Venus',
  'Mercury',
  'Moon',
  'Sun',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Saturn',
  'Jupiter',
];

export const NAKSHATRAS = [
  'Ashwini',
  'Bharani',
  'Krittika',
  'Rohini',
  'Mrigashira',
  'Ardra',
  'Punarvasu',
  'Pushya',
  'Ashlesha',
  'Magha',
  'Purva Phalguni',
  'Uttara Phalguni',
  'Hasta',
  'Chitra',
  'Swati',
  'Vishakha',
  'Anuradha',
  'Jyeshtha',
  'Mula',
  'Purva Ashadha',
  'Uttara Ashadha',
  'Shravana',
  'Dhanishta',
  'Shatabhisha',
  'Purva Bhadrapada',
  'Uttara Bhadrapada',
  'Revati',
] as const;

/** Exaltation sign of the seven grahas; debilitation is the 7th from it. */
export const EXALT: Readonly<Record<SevenGraha, SignIndex>> = {
  Sun: 0,
  Moon: 1,
  Mars: 9,
  Mercury: 5,
  Jupiter: 3,
  Venus: 11,
  Saturn: 6,
};

/** Moolatrikona sign and degree range [from, to). */
export const MOOLATRIKONA: Readonly<
  Record<SevenGraha, { readonly sign: SignIndex; readonly from: number; readonly to: number }>
> = {
  Sun: { sign: 4, from: 0, to: 20 },
  Moon: { sign: 1, from: 3, to: 30 },
  Mars: { sign: 0, from: 0, to: 12 },
  Mercury: { sign: 5, from: 15, to: 20 },
  Jupiter: { sign: 8, from: 0, to: 10 },
  Venus: { sign: 6, from: 0, to: 15 },
  Saturn: { sign: 10, from: 0, to: 20 },
};

/**
 * Degree ranges [from, to) inside the exaltation sign that count as exalted
 * when that sign is shared with moolatrikona or own sign (Moon in Taurus,
 * Mercury in Virgo). Others are exalted over the whole sign.
 */
export const EXALT_RANGE: Readonly<Partial<Record<SevenGraha, readonly [number, number]>>> = {
  Moon: [0, 3],
  Mercury: [0, 15],
};

/** Natural (naisargika) relationships, BPHS. Anything not listed is neutral. */
export const FRIENDS: Readonly<Record<SevenGraha, readonly SevenGraha[]>> = {
  Sun: ['Moon', 'Mars', 'Jupiter'],
  Moon: ['Sun', 'Mercury'],
  Mars: ['Sun', 'Moon', 'Jupiter'],
  Mercury: ['Sun', 'Venus'],
  Jupiter: ['Sun', 'Moon', 'Mars'],
  Venus: ['Mercury', 'Saturn'],
  Saturn: ['Mercury', 'Venus'],
};

export const ENEMIES: Readonly<Record<SevenGraha, readonly SevenGraha[]>> = {
  Sun: ['Venus', 'Saturn'],
  Moon: [],
  Mars: ['Mercury'],
  Mercury: ['Moon'],
  Jupiter: ['Mercury', 'Venus'],
  Venus: ['Sun', 'Moon'],
  Saturn: ['Sun', 'Moon', 'Mars'],
};

/** Vimshottari lords in order (Ashwini's lord first) and their years. */
export const DASHA_ORDER = [
  'Ketu',
  'Venus',
  'Sun',
  'Moon',
  'Mars',
  'Rahu',
  'Jupiter',
  'Saturn',
  'Mercury',
] as const satisfies readonly Graha[];

export const DASHA_YEARS: Readonly<Record<Graha, number>> = {
  Ketu: 7,
  Venus: 20,
  Sun: 6,
  Moon: 10,
  Mars: 7,
  Rahu: 18,
  Jupiter: 16,
  Saturn: 19,
  Mercury: 17,
};
