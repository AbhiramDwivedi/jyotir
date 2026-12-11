/**
 * Review charts (M3c): the births whose full reports are rendered to text for
 * human reading under test/review/__out__/ (generate.review.ts). The
 * public-figure times are test charts, not claims about those people.
 */
import type { BirthInput, Degrees, IsoDate, LocalClock } from '@jyotir/engine';

export interface ReviewChart {
  readonly id: string;
  readonly label: string;
  readonly input: BirthInput;
}

const IST = 19_800; // +05:30, fixed
const DELHI = { lat: 28.61 as Degrees, lon: 77.21 as Degrees, offsetOverrideSec: IST };
const date = (s: string): IsoDate => s as IsoDate;
const clock = (s: string): LocalClock => s as LocalClock;

export const REVIEW_CHARTS: readonly ReviewChart[] = [
  {
    id: 'nehru',
    label: 'Nehru 1889-11-14 23:30 LMT, 25.45N 81.85E, asOf 1910-01-01',
    input: {
      localDate: date('1889-11-14'),
      timeAccuracy: 'exact',
      localTime: clock('23:30'),
      place: { lat: 25.45 as Degrees, lon: 81.85 as Degrees, lmt: true },
      asOf: date('1910-01-01'),
      gender: 'male',
    },
  },
  {
    id: 'indira-gandhi',
    label: 'Indira Gandhi 1917-11-19 23:11 IST, Allahabad 25.45N 81.85E, asOf 1940-01-01',
    input: {
      localDate: date('1917-11-19'),
      timeAccuracy: 'exact',
      localTime: clock('23:11'),
      place: { lat: 25.45 as Degrees, lon: 81.85 as Degrees, offsetOverrideSec: IST },
      asOf: date('1940-01-01'),
      gender: 'female',
    },
  },
  {
    id: 'm-gandhi',
    label: 'M. Gandhi 1869-10-02 07:12 LMT, 21.64N 69.60E, asOf 1890-01-01',
    input: {
      localDate: date('1869-10-02'),
      timeAccuracy: 'exact',
      localTime: clock('07:12'),
      place: { lat: 21.64 as Degrees, lon: 69.6 as Degrees, lmt: true },
      asOf: date('1890-01-01'),
      gender: 'male',
    },
  },
  {
    id: 'tagore',
    label: 'Tagore 1861-05-07 02:51 LMT, 22.57N 88.36E, asOf 1880-01-01',
    input: {
      localDate: date('1861-05-07'),
      timeAccuracy: 'exact',
      localTime: clock('02:51'),
      place: { lat: 22.57 as Degrees, lon: 88.36 as Degrees, lmt: true },
      asOf: date('1880-01-01'),
      gender: 'male',
    },
  },
  {
    id: 'tendulkar',
    label: 'Tendulkar 1973-04-24 16:20 IST, 18.98N 72.83E, asOf 2026-10-20',
    input: {
      localDate: date('1973-04-24'),
      timeAccuracy: 'exact',
      localTime: clock('16:20'),
      place: { lat: 18.98 as Degrees, lon: 72.83 as Degrees, offsetOverrideSec: IST },
      asOf: date('2026-10-20'),
      gender: 'male',
    },
  },
  {
    id: 'synthetic-a',
    label: 'Synthetic A, Delhi 1996-07-04 05:36 IST, female, asOf 2026-10-20',
    input: {
      localDate: date('1996-07-04'),
      timeAccuracy: 'exact',
      localTime: clock('05:36'),
      place: DELHI,
      asOf: date('2026-10-20'),
      gender: 'female',
    },
  },
  {
    id: 'synthetic-b',
    label: 'Synthetic B, Delhi 1974-12-03 09:18 IST, gender unspecified, asOf 2026-10-20',
    input: {
      localDate: date('1974-12-03'),
      timeAccuracy: 'exact',
      localTime: clock('09:18'),
      place: DELHI,
      asOf: date('2026-10-20'),
      gender: 'unspecified',
    },
  },
  {
    id: 'synthetic-c',
    label: 'Synthetic C, Delhi 1981-08-23, birth time unknown, male, asOf 2026-10-20',
    input: {
      localDate: date('1981-08-23'),
      timeAccuracy: 'unknown',
      place: DELHI,
      asOf: date('2026-10-20'),
      gender: 'male',
    },
  },
  {
    // A reader's chart (Dec 2026) whose report read as generic: kept as the
    // fixture for the specific-readings rewrite.
    id: 'gorakhpur-1982',
    label: 'Gorakhpur 1982-09-15 10:10 IST, 26.76N 83.37E, female, asOf 2026-12-11',
    input: {
      localDate: date('1982-09-15'),
      timeAccuracy: 'exact',
      localTime: clock('10:10'),
      place: { lat: 26.76 as Degrees, lon: 83.37 as Degrees, offsetOverrideSec: IST },
      asOf: date('2026-12-11'),
      gender: 'female',
    },
  },
  {
    // Not in the review brief: synthetic A with a +-2 h window, so the
    // uncertain-time wording (M6) has a real chart to be read on.
    id: 'synthetic-a-window',
    label: 'Synthetic A with a window, Delhi 1996-07-04 05:36 IST +-120 min, female',
    input: {
      localDate: date('1996-07-04'),
      timeAccuracy: 'window',
      localTime: clock('05:36'),
      plusMinusMin: 120,
      place: DELHI,
      asOf: date('2026-10-20'),
      gender: 'female',
    },
  },
];
