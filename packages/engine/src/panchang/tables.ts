/** Panchang names (tithi, yoga, karana, vara). Indices follow contracts.ts. */
import type { FixedKarana, Karana, MovableKarana, Vara } from '../contracts.js';

/** Tithi names by index 1..30 (index 0 unused). 15 = Purnima, 30 = Amavasya. */
export const TITHI_NAMES = [
  '',
  'Pratipada',
  'Dvitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dvadashi',
  'Trayodashi',
  'Chaturdashi',
  'Purnima',
  'Pratipada',
  'Dvitiya',
  'Tritiya',
  'Chaturthi',
  'Panchami',
  'Shashthi',
  'Saptami',
  'Ashtami',
  'Navami',
  'Dashami',
  'Ekadashi',
  'Dvadashi',
  'Trayodashi',
  'Chaturdashi',
  'Amavasya',
] as const;

/** The 27 yogas, index 0..26 (sum of sidereal Sun and Moon in units of 13 deg 20'). */
export const YOGA_NAMES = [
  'Vishkambha',
  'Priti',
  'Ayushman',
  'Saubhagya',
  'Shobhana',
  'Atiganda',
  'Sukarma',
  'Dhriti',
  'Shula',
  'Ganda',
  'Vriddhi',
  'Dhruva',
  'Vyaghata',
  'Harshana',
  'Vajra',
  'Siddhi',
  'Vyatipata',
  'Variyan',
  'Parigha',
  'Shiva',
  'Siddha',
  'Sadhya',
  'Shubha',
  'Shukla',
  'Brahma',
  'Indra',
  'Vaidhriti',
] as const;

/** The 7 movable karanas, cycling 8 times over half-tithis 2..57. */
export const MOVABLE_KARANAS = [
  'Bava',
  'Balava',
  'Kaulava',
  'Taitila',
  'Gara',
  'Vanija',
  'Vishti',
] as const satisfies readonly MovableKarana[];

/** The 4 fixed karanas and their half-tithis. */
export const FIXED_KARANAS: Readonly<Record<FixedKarana, number>> = {
  Kimstughna: 1,
  Shakuni: 58,
  Chatushpada: 59,
  Naga: 60,
};

/** Weekday names, 0 = Sunday. */
export const VARAS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const satisfies readonly Vara[];

/**
 * Karana of half-tithi 1..60 (plan R-8, V1-KAR): 1 Kimstughna; 2..57 the movable karanas
 * from Bava; 58 Shakuni, 59 Chatushpada, 60 Naga.
 */
export function karanaOf(halfTithi: number): Karana {
  if (!Number.isInteger(halfTithi) || halfTithi < 1 || halfTithi > 60)
    throw new RangeError(`half-tithi ${String(halfTithi)} outside 1..60`);
  if (halfTithi === 1) return { halfTithi: 1, name: 'Kimstughna' };
  if (halfTithi === 58) return { halfTithi: 58, name: 'Shakuni' };
  if (halfTithi === 59) return { halfTithi: 59, name: 'Chatushpada' };
  if (halfTithi === 60) return { halfTithi: 60, name: 'Naga' };
  // The Karana union ties each movable name to its eight half-tithis; this is that mapping.
  return { halfTithi, name: MOVABLE_KARANAS[(halfTithi - 2) % 7] } as Karana;
}
