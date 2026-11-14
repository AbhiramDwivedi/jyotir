/**
 * Shadbala, the six-fold strength of the seven grahas (BPHS ch. 27, "Shadbala", Santhanam's
 * numbering), in the variant B.V. Raman sets out in "Graha and Bhava Balas". The choices this
 * module makes where the texts or software differ are recorded in docs/adr/0013-shadbala-variant.md;
 * the short form is in each function's comment. All values are virupas (60 virupas = 1 rupa).
 *
 * Pure: every astronomical input (sidereal longitudes and speeds, ascendant, MC, ayanamsa,
 * sunrise and sunset) comes in through ShadbalaInput, so each component is testable on
 * constructed positions.
 */
import type { KalaBala, PlanetShadbala, Shadbala, SignIndex, SthanaBala } from '../contracts.js';
import { relationship } from '../chart/dignity.js';
import { MOOLATRIKONA, SIGN_LORDS, type SevenGraha } from '../chart/tables.js';
import { norm, signIndex } from '../chart/zodiac.js';
import {
  drekkanaSign,
  dvadasamsaSign,
  horaSign,
  navamsaSign,
  saptamsaSign,
  trimsamsaSign,
} from '../varga/varga.js';
import { SEVEN_GRAHAS } from './ashtakavarga.js';

export interface ShadbalaInput {
  /** Sidereal longitude (deg) and speed (deg/day) of the seven grahas. */
  readonly planets: Readonly<Record<SevenGraha, { readonly lon: number; readonly speed: number }>>;
  /** Sidereal ascendant and MC (deg). */
  readonly ascendant: number;
  readonly mc: number;
  /** Ayanamsa (deg) at the instant: tropical = sidereal + ayanamsa. */
  readonly ayanamsa: number;
  /** Birth instant, the sunrise starting its vara day, that day's sunset and the next sunrise (JD UT). */
  readonly jdUt: number;
  readonly sunrise: number;
  readonly sunset: number;
  readonly nextSunrise: number;
  /** Geographic longitude (deg east), for the local-mean-time day count of the abda and masa lords. */
  readonly geoLon: number;
}

/** Required Shadbala in rupas (Raman, "Graha and Bhava Balas"; BPHS 27). */
export const REQUIRED_RUPAS: Readonly<Record<SevenGraha, number>> = {
  Sun: 6.5,
  Moon: 6,
  Mars: 5,
  Mercury: 7,
  Jupiter: 6.5,
  Venus: 5.5,
  Saturn: 5,
};

/** Deep exaltation points (sidereal deg), BPHS 3.49-50. */
export const DEEP_EXALTATION: Readonly<Record<SevenGraha, number>> = {
  Sun: 10,
  Moon: 33,
  Mars: 298,
  Mercury: 165,
  Jupiter: 95,
  Venus: 357,
  Saturn: 200,
};

/** Naisargika bala, BPHS 27: 60/7 times the rank Saturn 1 ... Sun 7. */
export const NAISARGIKA: Readonly<Record<SevenGraha, number>> = {
  Sun: 60,
  Moon: (60 * 6) / 7,
  Venus: (60 * 5) / 7,
  Jupiter: (60 * 4) / 7,
  Mercury: (60 * 3) / 7,
  Mars: (60 * 2) / 7,
  Saturn: 60 / 7,
};

/** Shortest arc between two longitudes, [0, 180]. */
export const arc = (a: number, b: number): number => {
  const d = norm(a - b);
  return d > 180 ? 360 - d : d;
};

// ---- Sthana bala

/** Uchcha bala: the arc from the deep debilitation point / 3 (60 at deep exaltation). */
export function uchchaBala(g: SevenGraha, lon: number): number {
  return arc(lon, (DEEP_EXALTATION[g] + 180) % 360) / 3;
}

export type Compound = 'adhimitra' | 'mitra' | 'sama' | 'shatru' | 'adhishatru';

/**
 * Compound (panchadha) relationship of g towards `lord`, BPHS 3.55-57: natural relationship
 * plus temporal (lord in the 2nd, 3rd, 4th, 10th, 11th or 12th from g in D1 is a temporal
 * friend, otherwise a temporal enemy).
 */
export function compoundRelation(
  g: SevenGraha,
  lord: SevenGraha,
  gSign: number,
  lordSign: number,
): Compound {
  const h = ((((lordSign - gSign) % 12) + 12) % 12) + 1;
  const temporalFriend = [2, 3, 4, 10, 11, 12].includes(h);
  const n = relationship(g, lord);
  if (n === 'friend') return temporalFriend ? 'adhimitra' : 'sama';
  if (n === 'neutral') return temporalFriend ? 'mitra' : 'shatru';
  return temporalFriend ? 'sama' : 'adhishatru';
}

const COMPOUND_VIRUPAS: Readonly<Record<Compound, number>> = {
  adhimitra: 22.5,
  mitra: 15,
  sama: 7.5,
  shatru: 3.75,
  adhishatru: 1.875,
};

export const SAPTAVARGA = ['D1', 'D2', 'D3', 'D7', 'D9', 'D12', 'D30'] as const;
export type Saptavarga = (typeof SAPTAVARGA)[number];

const VARGA_FN: Readonly<Record<Saptavarga, (lon: number) => SignIndex>> = {
  D1: signIndex,
  D2: horaSign,
  D3: drekkanaSign,
  D7: saptamsaSign,
  D9: navamsaSign,
  D12: dvadasamsaSign,
  D30: trimsamsaSign,
};

/** Virupas g earns in one varga: moolatrikona 45 (D1 only), own 30, else by compound relation. */
export function vargaVirupas(
  g: SevenGraha,
  varga: Saptavarga,
  lon: number,
  d1Signs: Readonly<Record<SevenGraha, number>>,
): number {
  const s = VARGA_FN[varga](lon);
  if (varga === 'D1') {
    const mt = MOOLATRIKONA[g];
    const deg = norm(lon) - s * 30;
    if (s === mt.sign && mt.from <= deg && deg < mt.to) return 45;
  }
  const lord = SIGN_LORDS[s] ?? g;
  if (lord === g) return 30;
  return COMPOUND_VIRUPAS[compoundRelation(g, lord, d1Signs[g], d1Signs[lord])];
}

const FEMALE = (g: SevenGraha): boolean => g === 'Moon' || g === 'Venus';

/** Ojayugma: 15 each in D1 and D9 for the Moon and Venus in even signs, the others in odd signs. */
export function ojayugmaBala(g: SevenGraha, lon: number): number {
  const ok = (s: number): boolean => (s % 2 === 1) === FEMALE(g);
  return (ok(signIndex(lon)) ? 15 : 0) + (ok(navamsaSign(lon)) ? 15 : 0);
}

/** Kendradi: whole-sign house from the lagna, kendra 60, panaphara 30, apoklima 15. */
export function kendradiBala(lon: number, ascendant: number): number {
  const h = (((signIndex(lon) - signIndex(ascendant)) % 12) + 12) % 12;
  return h % 3 === 0 ? 60 : h % 3 === 1 ? 30 : 15;
}

/** Drekkana: 15 for males (Sun, Mars, Jupiter) in the 1st decanate, neuters (Mercury, Saturn) in the 2nd, females in the 3rd. */
export function drekkanaBala(g: SevenGraha, lon: number): number {
  const part = Math.min(Math.floor((norm(lon) % 30) / 10), 2);
  const want = FEMALE(g) ? 2 : g === 'Mercury' || g === 'Saturn' ? 1 : 0;
  return part === want ? 15 : 0;
}

// ---- Dig bala

/** Dig bala: arc from the powerless point / 3. Strongest: Jupiter, Mercury at the ascendant; Sun, Mars at the MC; Saturn at the descendant; Moon, Venus at the IC. */
export function digBala(g: SevenGraha, lon: number, ascendant: number, mc: number): number {
  const powerless: Record<SevenGraha, number> = {
    Jupiter: ascendant + 180,
    Mercury: ascendant + 180,
    Sun: mc + 180,
    Mars: mc + 180,
    Saturn: ascendant,
    Moon: mc,
    Venus: mc,
  };
  return arc(lon, powerless[g]) / 3;
}

// ---- Kala bala

const DIURNAL: readonly SevenGraha[] = ['Sun', 'Jupiter', 'Venus'];
const NOCTURNAL: readonly SevenGraha[] = ['Moon', 'Mars', 'Saturn'];

/**
 * Natonnata: u = time from local midnight (days, 0..0.5), with midday the midpoint of sunrise
 * and sunset and midnight the midpoint of sunset and the next sunrise. Sun, Jupiter, Venus get
 * 120u (60 at midday); Moon, Mars, Saturn 60 - 120u; Mercury always 60.
 */
export function natonnataBala(g: SevenGraha, t: ShadbalaInput): number {
  if (g === 'Mercury') return 60;
  const day = t.jdUt < t.sunset;
  const u = day
    ? 0.5 - Math.abs(t.jdUt - (t.sunrise + t.sunset) / 2)
    : Math.abs(t.jdUt - (t.sunset + t.nextSunrise) / 2);
  const diva = 120 * Math.max(0, Math.min(u, 0.5));
  return DIURNAL.includes(g) ? diva : NOCTURNAL.includes(g) ? 60 - diva : 60;
}

/** Moon-Sun elongation folded to [0, 180]. */
const foldedElongation = (moon: number, sun: number): number => arc(moon, sun);

const PAKSHA_BENEFICS: readonly SevenGraha[] = ['Moon', 'Mercury', 'Jupiter', 'Venus'];

/** Paksha: benefics (Moon, Mercury, Jupiter, Venus) get elongation/3, malefics 60 - that; the Moon's is doubled. */
export function pakshaBala(g: SevenGraha, moon: number, sun: number): number {
  const b = foldedElongation(moon, sun) / 3;
  const v = PAKSHA_BENEFICS.includes(g) ? b : 60 - b;
  return g === 'Moon' ? 2 * v : v;
}

/** Tribhaga: day thirds Mercury, Sun, Saturn; night thirds Moon, Venus, Mars; Jupiter always 60. */
export function tribhagaLord(t: ShadbalaInput): SevenGraha {
  const i = tribhagaIndex(t);
  const lords = ['Mercury', 'Sun', 'Saturn', 'Moon', 'Venus', 'Mars'] as const;
  return lords[i] ?? lords[0];
}

export type DayTimes = Pick<ShadbalaInput, 'jdUt' | 'sunrise' | 'sunset' | 'nextSunrise'>;

/** Which third of the day (0-2) or of the night (3-5) holds the instant. */
export function tribhagaIndex(t: DayTimes): number {
  const day = t.jdUt < t.sunset;
  const [a, b] = day ? [t.sunrise, t.sunset] : [t.sunset, t.nextSunrise];
  const i = Math.max(0, Math.min(Math.floor((3 * (t.jdUt - a)) / (b - a)), 2));
  return day ? i : 3 + i;
}

/** Which 60-minute hora from sunrise holds the instant (0 = the first). */
export const horaIndex = (t: DayTimes): number =>
  Math.max(0, Math.floor((t.jdUt - t.sunrise) * 24));

/** Weekday lords, 0 = Sunday. */
export const WEEKDAY_LORDS: readonly SevenGraha[] = [
  'Sun',
  'Moon',
  'Mars',
  'Mercury',
  'Jupiter',
  'Venus',
  'Saturn',
];

/** Hora order from the Sun (descending Chaldean speed order). */
const HORA_ORDER: readonly SevenGraha[] = [
  'Sun',
  'Venus',
  'Mercury',
  'Moon',
  'Saturn',
  'Jupiter',
  'Mars',
];

/** Local-mean-time civil day number of an instant (weekday = (n + 1) mod 7, 0 = Sunday). */
const lmtDay = (jdUt: number, geoLon: number): number => Math.floor(jdUt + 0.5 + geoLon / 360);

/** Day number of the Kali Yuga epoch, 18 Feb 3102 BCE (Julian), a Friday (JD 588465.5). */
export const KALI_EPOCH_DAY = 588466;

/**
 * Civil days from the Surya Siddhanta creation (a Sunday) to the Kali epoch day: 1,955,880,000
 * years at 1,577,917,828 days per 4,320,000-year mahayuga, that is 452.75 mahayugas. Raman counts
 * the abda and masa from creation ("Graha and Bhava Balas", arts. 58-61); his ahargana for
 * 16 October 1918, 714,404,130,045 days, is this count to that day (ADR 0013 item 6).
 */
export const CREATION_TO_KALI_DAYS = 714_402_296_627;

const weekdayOf = (day: number): number => (((day + 1) % 7) + 7) % 7;

export interface KalaLords {
  readonly abda: SevenGraha;
  readonly masa: SevenGraha;
  readonly vara: SevenGraha;
  readonly hora: SevenGraha;
}

/**
 * Abda, masa, vara and hora lords. Raman: count the days (ahargana) from creation to the vara
 * day of birth; the year (360 days) and month (30 days) lords are the weekday lords of
 * the day each such period began. The vara is the weekday of the birth's sunrise. Horas are 60
 * minutes from sunrise, the first ruled by the vara lord.
 */
export function kalaLords(t: ShadbalaInput): KalaLords {
  const day = lmtDay(t.sunrise, t.geoLon);
  const a = day - KALI_EPOCH_DAY + CREATION_TO_KALI_DAYS; // days elapsed since creation
  const lord = (d: number): SevenGraha => WEEKDAY_LORDS[weekdayOf(d)] ?? 'Sun';
  const vara = lord(day);
  const horaIdx = horaIndex(t);
  const start = HORA_ORDER.indexOf(vara);
  return {
    abda: lord(day - (((a % 360) + 360) % 360)),
    masa: lord(day - (((a % 30) + 30) % 30)),
    vara,
    hora: HORA_ORDER[(start + horaIdx) % 7] ?? 'Sun',
  };
}

/** Mean obliquity of the ecliptic (deg), IAU 1980 to first order. */
const obliquity = (jdUt: number): number => 23.439291 - (0.0130042 * (jdUt - 2451545)) / 36525;

/** Declination (deg) from the tropical longitude, latitude ignored (Raman's kranti). */
export function kranti(siderealLon: number, ayanamsa: number, jdUt: number): number {
  const rad = Math.PI / 180;
  const l = norm(siderealLon + ayanamsa) * rad;
  return Math.asin(Math.sin(obliquity(jdUt) * rad) * Math.sin(l)) / rad;
}

/**
 * Ayana: (24 + d) / 48 * 60 with d = the declination for the Sun, Mars, Jupiter and Venus
 * (north strong), minus it for the Moon and Saturn (south strong), its absolute value for
 * Mercury. The Sun's is doubled.
 */
export function ayanaBala(g: SevenGraha, decl: number): number {
  const d = g === 'Mercury' ? Math.abs(decl) : g === 'Moon' || g === 'Saturn' ? -decl : decl;
  const v = ((24 + d) / 48) * 60;
  return g === 'Sun' ? 2 * v : v;
}

// ---- Chesta bala

const J2000 = 2451545;

/** Mean tropical longitudes of date (deg): the mean Sun, and heliocentric mean planets (Meeus, Astronomical Algorithms, table 31.A). */
function meanLongitudes(
  jdUt: number,
): Readonly<Record<'Sun' | 'Mercury' | 'Venus' | 'Mars' | 'Jupiter' | 'Saturn', number>> {
  const T = (jdUt - J2000) / 36525;
  return {
    Sun: norm(280.46646 + 36000.76983 * T),
    Mercury: norm(252.250906 + 149474.0722491 * T),
    Venus: norm(181.979801 + 58519.2130302 * T),
    Mars: norm(355.433275 + 19141.6964746 * T),
    Jupiter: norm(34.351484 + 3036.3027889 * T),
    Saturn: norm(50.077471 + 1223.5110141 * T),
  };
}

/**
 * Chesta kendra (deg, 0..180) of Mars to Saturn, Raman: seeghrochcha - (mean + true) / 2. For
 * Mars, Jupiter and Saturn the mean planet is the heliocentric mean longitude and the
 * seeghrochcha the mean Sun; for Mercury and Venus the mean planet is the mean Sun and the
 * seeghrochcha the heliocentric mean longitude. Retrograde (near opposition or inferior
 * conjunction) gives about 180, so chesta bala = kendra / 3 is near 60.
 */
export function chestaKendra(
  g: 'Mars' | 'Mercury' | 'Jupiter' | 'Venus' | 'Saturn',
  trueSidereal: number,
  ayanamsa: number,
  jdUt: number,
): number {
  const m = meanLongitudes(jdUt);
  const inner = g === 'Mercury' || g === 'Venus';
  const mean = norm((inner ? m.Sun : m[g]) - ayanamsa);
  const seeghra = norm((inner ? m[g] : m.Sun) - ayanamsa);
  // The mean of `mean` and `true` taken along the shorter arc between them.
  const half = norm(mean + (norm(trueSidereal - mean + 180) - 180) / 2);
  return arc(seeghra, half);
}

/**
 * Chesta of the Sun and the Moon (ADR 0013 item 9): the Sun's ayana bala and the Moon's paksha
 * bala before the doubling that kala bala applies to them, so at most 60 like every other
 * chesta. `k` carries the doubled kala values, hence the halving.
 */
export function luminaryChesta(
  g: 'Sun' | 'Moon',
  k: { readonly ayana: number; readonly paksha: number },
): number {
  return Math.min(60, (g === 'Sun' ? k.ayana : k.paksha) / 2);
}

// ---- Drik bala

/**
 * Drishti value (virupas) of a graha aspecting a point `theta` deg ahead of it (Sripati, as in
 * Raman): 0 below 30; (t-30)/2 to 60; t-45 to 90; (120-t)/2+30 to 120; 150-t to 150; 2(t-150)
 * to 180; (300-t)/2 to 300; 0 beyond. Special additions: Saturn +45 at 60-90 and 270-300, Mars
 * +15 at 90-120 and 210-240, Jupiter +30 at 120-150 and 240-270.
 */
export function drishti(from: SevenGraha, theta: number): number {
  const t = norm(theta);
  let v: number;
  if (t < 30) v = 0;
  else if (t < 60) v = (t - 30) / 2;
  else if (t < 90) v = t - 45;
  else if (t < 120) v = (120 - t) / 2 + 30;
  else if (t < 150) v = 150 - t;
  else if (t < 180) v = 2 * (t - 150);
  else if (t < 300) v = (300 - t) / 2;
  else v = 0;
  const within = (a: number, b: number): boolean => t >= a && t < b;
  if (from === 'Saturn' && (within(60, 90) || within(270, 300))) v += 45;
  if (from === 'Mars' && (within(90, 120) || within(210, 240))) v += 15;
  if (from === 'Jupiter' && (within(120, 150) || within(240, 270))) v += 30;
  return v;
}

/** Benefic for drik bala: Jupiter, Venus, Mercury, and the Moon when waxing. */
export function drikBenefic(g: SevenGraha, waxingMoon: boolean): boolean {
  return g === 'Jupiter' || g === 'Venus' || g === 'Mercury' || (g === 'Moon' && waxingMoon);
}

/** Drik bala of g: (benefic drishti - malefic drishti) / 4 over the other six grahas. */
export function drikBala(g: SevenGraha, lons: Readonly<Record<SevenGraha, number>>): number {
  const waxing = norm(lons.Moon - lons.Sun) < 180;
  let sum = 0;
  for (const o of SEVEN_GRAHAS) {
    if (o === g) continue;
    const v = drishti(o, lons[g] - lons[o]);
    sum += drikBenefic(o, waxing) ? v : -v;
  }
  return sum / 4;
}

// ---- Yuddha

const STAR_PLANETS: readonly SevenGraha[] = ['Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'];

/**
 * Planetary war: two of Mars..Saturn within 1 deg of longitude. Simplified Raman: the graha with
 * the larger sthana + dig + kala (before yuddha) wins, and the difference is added to the
 * winner and taken from the loser. Returns the adjustment per graha (0 when not at war).
 */
export function yuddhaBala(
  lons: Readonly<Record<SevenGraha, number>>,
  preWar: Readonly<Record<SevenGraha, number>>,
): Record<SevenGraha, number> {
  const out = Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, 0])) as Record<SevenGraha, number>;
  for (let i = 0; i < STAR_PLANETS.length; i++)
    for (let j = i + 1; j < STAR_PLANETS.length; j++) {
      const a = STAR_PLANETS[i] as SevenGraha;
      const b = STAR_PLANETS[j] as SevenGraha;
      if (arc(lons[a], lons[b]) >= 1) continue;
      const d = Math.abs(preWar[a] - preWar[b]);
      const [win, lose] = preWar[a] >= preWar[b] ? [a, b] : [b, a];
      out[win] += d;
      out[lose] -= d;
    }
  return out;
}

// ---- Total

const r2 = (x: number): number => Math.round(x * 100) / 100;

/**
 * The displayed rupas and the minimum check (ADR 0013 item 12). Rupas are rounded to 0.01 and
 * the comparison uses that rounded value, so a total shown as 6.50 meets a 6.5 minimum. The
 * ratio is the rounded rupas over the minimum, rounded down to 0.01 (with a 1e-9 guard against
 * float error), so a ratio shown as 1.00 or more always meets the minimum.
 */
export function minimumCheck(
  virupas: number,
  required: number,
): { readonly rupas: number; readonly ratio: number; readonly meetsMinimum: boolean } {
  const rupas = r2(virupas / 60);
  return {
    rupas,
    ratio: Math.floor((rupas / required) * 100 + 1e-9) / 100,
    meetsMinimum: rupas >= required,
  };
}

export function shadbala(t: ShadbalaInput): Shadbala {
  const lons = Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, norm(t.planets[g].lon)])) as Record<
    SevenGraha,
    number
  >;
  const d1 = Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, signIndex(lons[g])])) as Record<
    SevenGraha,
    number
  >;
  const lords = kalaLords(t);
  const tribhaga = tribhagaLord(t);
  const decl = (g: SevenGraha): number => kranti(lons[g], t.ayanamsa, t.jdUt);

  const sthana = {} as Record<SevenGraha, SthanaBala>;
  const kalaPre = {} as Record<SevenGraha, Omit<KalaBala, 'yuddha' | 'total'>>;
  const dig = {} as Record<SevenGraha, number>;
  const preWar = {} as Record<SevenGraha, number>;
  for (const g of SEVEN_GRAHAS) {
    const lon = lons[g];
    const s = {
      uchcha: uchchaBala(g, lon),
      saptavargaja: SAPTAVARGA.reduce((a, v) => a + vargaVirupas(g, v, lon, d1), 0),
      ojayugma: ojayugmaBala(g, lon),
      kendradi: kendradiBala(lon, t.ascendant),
      drekkana: drekkanaBala(g, lon),
    };
    sthana[g] = { ...s, total: s.uchcha + s.saptavargaja + s.ojayugma + s.kendradi + s.drekkana };
    dig[g] = digBala(g, lon, t.ascendant, t.mc);
    kalaPre[g] = {
      natonnata: natonnataBala(g, t),
      paksha: pakshaBala(g, lons.Moon, lons.Sun),
      tribhaga: g === 'Jupiter' || g === tribhaga ? 60 : 0,
      abda: g === lords.abda ? 15 : 0,
      masa: g === lords.masa ? 30 : 0,
      vara: g === lords.vara ? 45 : 0,
      hora: g === lords.hora ? 60 : 0,
      ayana: ayanaBala(g, decl(g)),
    };
    const k = kalaPre[g];
    preWar[g] =
      sthana[g].total +
      dig[g] +
      k.natonnata +
      k.paksha +
      k.tribhaga +
      k.abda +
      k.masa +
      k.vara +
      k.hora +
      k.ayana;
  }
  const war = yuddhaBala(lons, preWar);

  const out = {} as Record<SevenGraha, PlanetShadbala>;
  for (const g of SEVEN_GRAHAS) {
    const k = kalaPre[g];
    const kala: KalaBala = {
      ...k,
      yuddha: war[g],
      total:
        k.natonnata + k.paksha + k.tribhaga + k.abda + k.masa + k.vara + k.hora + k.ayana + war[g],
    };
    const chesta =
      g === 'Sun' || g === 'Moon'
        ? luminaryChesta(g, k)
        : chestaKendra(g, lons[g], t.ayanamsa, t.jdUt) / 3;
    const drik = drikBala(g, lons);
    const virupas = sthana[g].total + dig[g] + kala.total + chesta + NAISARGIKA[g] + drik;
    out[g] = {
      sthana: sthana[g],
      dig: dig[g],
      kala,
      chesta,
      naisargika: NAISARGIKA[g],
      drik,
      virupas,
      requiredRupas: REQUIRED_RUPAS[g],
      ...minimumCheck(virupas, REQUIRED_RUPAS[g]),
    };
  }
  return out;
}
