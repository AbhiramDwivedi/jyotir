/**
 * The BPHS coverage modules of group A (ADRs 0015-0020) wired into computeFacts as extensions
 * (uncertainty/extension.ts), so each is segmented over the birth-time window like panchang and
 * strength. Segment edges come from these field crossings:
 *
 * | Fact          | Fields                                                                     |
 * | ------------- | -------------------------------------------------------------------------- |
 * | shodashavarga | varga.<Dn>.<point> (the twelve vargas outside D1/D7/D9/D10), every D1, D7, |
 * |               | D9 and D10 sign                                                            |
 * | jaimini       | jaimini.karakas (the chara karaka order), every D1 and D9 sign             |
 * | aprakasha     | Sun.sign                                                                   |
 * | birth         | bphs.day (vara day, completed ghati, special lagna signs, day/night and    |
 * |               | twilight), bphs.baladi, every D1 sign, combustion and dignity              |
 *
 * Continuous values (Vimshopaka is not one: it is a function of the varga signs) are evaluated
 * at each segment's representative instant, as Shadbala is: bhava bala, ishta and kashta phala,
 * the special lagna and upagraha longitudes, the aprakasha longitudes and the karaka degrees.
 * The bhava occupancy inside bhava bala (bhava madhya cusps, not signs) and the degree test
 * that picks the stronger co-lord of Scorpio or Aquarius for the arudha padas are not scan
 * fields; they are taken at the representative instant too.
 *
 * Not wired: the shayanadi sub-state (it needs the syllable of the native's name, which the
 * engine has no input for) and kakshyaTransit (it needs transit longitudes).
 */
import { Body, type Swe } from '@jyotir/swe-wasm';
import type {
  Ashtakavarga,
  Diagnostic,
  Graha,
  NonEmpty,
  PlanetFact,
  Result,
  SignIndex,
  StrengthGraha,
  VargaChart,
  VargaId,
} from './contracts.js';
import type { ChartFacts } from './chart/facts.js';
import { boundaryDistance, SPANS } from './chart/margin.js';
import { toDiagnostics } from './chart/positions.js';
import { GRAHAS, SIGNS } from './chart/tables.js';
import { norm, signIndex } from './chart/zodiac.js';
import { shadbalaEvaluator, type PlaceWindow } from './facts-extensions.js';
import { arudhaPadas, type ArudhaPadas } from './jaimini/arudha.js';
import { argalas, type Argala } from './jaimini/argala.js';
import { charaKarakas, karakamsha, type CharaKarakas } from './jaimini/karakas.js';
import { lmtWeekday, nextSunEvent, varaSunrise } from './panchang/panchang.js';
import type { ConventionProfile } from './profile/north-indian.js';
import { aprakashaGrahas, type AprakashaGrahas } from './special/aprakasha.js';
import { gulikaMandi, type GulikaMandi } from './special/gulika.js';
import { specialLagnas, type SpecialLagnas } from './special/special-lagnas.js';
import {
  ashtakavargaApplications,
  shodhyaPindas,
  type AshtakavargaApplications,
  type ShodhyaPinda,
} from './strength/ashtakavarga-shodhana.js';
import { SEVEN_GRAHAS, ashtakavarga } from './strength/ashtakavarga.js';
import {
  avasthas,
  baladi,
  ishtaKashtaPhala,
  type GrahaAvastha,
  type IshtaKashta,
} from './strength/avastha.js';
import { bhavaBala, birthPeriod, type BhavaBala, type BirthPeriod } from './strength/bhava-bala.js';
import { vimshopaka, type Vimshopaka, type VimshopakaScheme } from './strength/vimshopaka.js';
import { julianDayUt } from './time/civil.js';
import type { FactsExtension } from './uncertainty/extension.js';
import { positional, type FactField, type FieldContext } from './uncertainty/fields.js';
import { SampleError } from './uncertainty/sampler.js';
import { SHODASHAVARGA } from './varga/shodasha.js';
import { shashtyamsaDeity, vargaChart, vargaMarginKind, vargaSign } from './varga/varga.js';

const failAll = <T>(ds: readonly Diagnostic[], what: string): Result<T> => ({
  ok: false,
  diagnostics: (ds.length > 0
    ? ds
    : [
        { code: 'SE_ERROR', severity: 'error', message: `${what}: ephemeris call failed` },
      ]) as NonEmpty<Diagnostic>,
});

type Lons = Record<Graha, number>;
const lonsOf = (chart: ChartFacts): Lons =>
  Object.fromEntries(
    GRAHAS.map((g): [Graha, number] => [g, chart.planets[g][0].value.lon]),
  ) as Lons;

/** Half-step (days) for the lagna's rate by central difference, as chart/positions.ts: 1 min. */
const ASC_RATE_STEP = 1 / 1440;

/** The sidereal ascendant at an instant for the birth place (the chart's housesEx call). */
function ascendantAt(
  swe: Swe,
  geo: { readonly lat: number; readonly lon: number },
  profile: ConventionProfile,
): (jd: number) => { ok: true; value: number } | { ok: false; diagnostics: Diagnostic[] } {
  return (jd) => {
    const h = swe.housesEx(jd, geo, 'W', { sidereal: true, sidMode: profile.ayanamsa.seSidMode });
    return h.ok
      ? { ok: true, value: norm(h.value.ascendant) }
      : { ok: false, diagnostics: toDiagnostics(h.diagnostics) };
  };
}

// ---------------------------------------------------------------- shodashavarga

/** The twelve vargas that Facts.vargas does not carry (D1, D7, D9 and D10 are there). */
export const EXTRA_VARGAS = SHODASHAVARGA.filter(
  (v) => v !== 'D1' && v !== 'D7' && v !== 'D9' && v !== 'D10',
);
export type ExtraVargaId = Exclude<VargaId, 'D1' | 'D7' | 'D9' | 'D10'>;

export const VIMSHOPAKA_SCHEMES: readonly VimshopakaScheme[] = [
  'shadvarga',
  'saptavarga',
  'dashavarga',
  'shodashavarga',
];

export interface ShodashavargaValue {
  /** Varga charts of the twelve vargas outside Facts.vargas (ADR 0015). */
  readonly charts: Readonly<Record<ExtraVargaId, VargaChart>>;
  /** Vimshopaka bala of the seven grahas in each scheme (BPHS 7). */
  readonly vimshopaka: Readonly<
    Record<VimshopakaScheme, Readonly<Record<StrengthGraha, Vimshopaka>>>
  >;
  /** The shashtyamsha deity of each graha and (time known) the lagna, BPHS 6.34-40. */
  readonly shashtyamsaDeity: Readonly<Partial<Record<Graha | 'Lagna', string>>>;
}

/** Smallest boundary spacing (deg) of a varga, for its scan step. */
const vargaSpacing = (v: VargaId): number => {
  const kind = vargaMarginKind(v);
  return kind === 'trimsamsa' ? 5 : SPANS[kind];
};

export const vargaFieldId = (v: VargaId, p: Graha | 'Lagna'): string => `varga.${v}.${p}`;

function vargaFields(ctx: FieldContext): FactField[] {
  const points: readonly (Graha | 'Lagna')[] = ctx.timeKnown ? ['Lagna', ...GRAHAS] : GRAHAS;
  return EXTRA_VARGAS.flatMap((v) => {
    const kind = vargaMarginKind(v);
    return points.map((p): FactField => ({
      ...positional(
        ctx,
        p,
        vargaFieldId(v, p),
        'varga-sign',
        vargaSpacing(v),
        (lon) => vargaSign(v, lon),
        (lon) => boundaryDistance(lon, kind),
        (k) => `${v} ${SIGNS[Number(k)] ?? String(k)}`,
      ),
      ownSegmentsOnly: true,
    }));
  });
}

export function shodashavargaExtension(w: PlaceWindow): FactsExtension<ShodashavargaValue> {
  const geo = { lat: w.lat, lon: w.lon };
  return {
    id: 'shodashavarga',
    fields: vargaFields,
    dependsOn: (id) =>
      id.startsWith('varga.') ||
      id.endsWith('.sign') ||
      id.endsWith('.D7') ||
      id.endsWith('.D9') ||
      id.endsWith('.D10'),
    evaluate: (at) => {
      const points = Object.fromEntries(
        GRAHAS.map((g): [Graha, { lon: number; rate: number }] => {
          const p = at.chart.planets[g][0].value;
          return [g, { lon: p.lon, rate: p.speed }];
        }),
      ) as Record<Graha, { lon: number; rate: number }>;
      const lf = at.chart.lagnaFrame?.[0].value;
      let lagna: { lon: number; rate: number } | undefined;
      if (lf !== undefined) {
        const asc = ascendantAt(w.swe, geo, at.profile);
        const minus = asc(at.jdUt - ASC_RATE_STEP);
        const plus = asc(at.jdUt + ASC_RATE_STEP);
        if (!minus.ok) return failAll(minus.diagnostics, 'shodashavarga');
        if (!plus.ok) return failAll(plus.diagnostics, 'shodashavarga');
        const delta = norm(plus.value - minus.value + 180) - 180;
        lagna = { lon: lf.lagna.lon, rate: delta / (2 * ASC_RATE_STEP) };
      }
      const charts = Object.fromEntries(
        EXTRA_VARGAS.map((v) => [v, vargaChart(v, points, lagna)]),
      ) as Record<ExtraVargaId, VargaChart>;
      const lons = Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, points[g].lon])) as Record<
        StrengthGraha,
        number
      >;
      const vim = Object.fromEntries(
        VIMSHOPAKA_SCHEMES.map((s) => [s, vimshopaka(s, lons)]),
      ) as ShodashavargaValue['vimshopaka'];
      const deity: Partial<Record<Graha | 'Lagna', string>> = Object.fromEntries(
        GRAHAS.map((g) => [g, shashtyamsaDeity(points[g].lon)]),
      );
      if (lagna !== undefined) deity.Lagna = shashtyamsaDeity(lagna.lon);
      return {
        ok: true,
        value: { charts, vimshopaka: vim, shashtyamsaDeity: deity },
        diagnostics: [],
      };
    },
    // the vimshopaka points and the deities are functions of the signs below
    discrete: (v) =>
      JSON.stringify(
        EXTRA_VARGAS.map((id) => [v.charts[id].lagnaSign ?? -1, Object.values(v.charts[id].signs)]),
      ),
  };
}

// ---------------------------------------------------------------- jaimini

export interface JaiminiValue {
  /** Seven-karaka scheme, BPHS 32 (ADR 0017). */
  readonly charaKarakas: CharaKarakas;
  /** The navamsa sign of the atmakaraka, BPHS 33.1-2. */
  readonly karakamsha: SignIndex;
  /** Arudha padas from the lagna, with AL and UL (BPHS 29); absent when the time is unknown. */
  readonly arudha?: ArudhaPadas;
  /** Argalas on the lagna sign (BPHS 31); absent when the time is unknown. */
  readonly argalaOnLagna?: readonly Argala[];
}

/**
 * The order of the seven grahas by degrees within their signs, highest first (the chara karaka
 * order of the seven-karaka scheme, BPHS 32.1-2, without its arc-second tie rule).
 */
export const karakaOrder = (lons: Readonly<Record<Graha, number>>): string =>
  SEVEN_GRAHAS.map((g) => ({ g, d: norm(lons[g]) % 30 }))
    .sort((a, b) => b.d - a.d)
    .map((x) => x.g)
    .join(' > ');

/**
 * The chara karaka order (karakaOrder). It changes when two grahas' degrees within their signs
 * cross. A tie in whole arc-seconds (charaKarakas gives both grahas one role) lasts under 2 s for
 * the Moon and is not a key of its own: the value is evaluated at the segment instant. In ten
 * minutes the Moon, the fastest, moves about 0.1 deg, so with a 600 s step a bracket whose ends
 * agree holds no swap and swap back; brackets with different ends are bisected.
 */
function karakaField(ctx: FieldContext): FactField {
  return {
    id: 'jaimini.karakas',
    kind: 'chara-karaka',
    stepSec: 600,
    sample: (t) => t,
    key: (t) =>
      karakaOrder(
        Object.fromEntries(
          GRAHAS.map((g): [Graha, number] => [g, ctx.sampler.at(g, t).lon]),
        ) as Lons,
      ),
    excludes: () => true,
    ownSegmentsOnly: true,
    label: String,
  };
}

export function jaiminiExtension(): FactsExtension<JaiminiValue> {
  return {
    id: 'jaimini',
    fields: (ctx) => [karakaField(ctx)],
    dependsOn: (id) => id === 'jaimini.karakas' || id.endsWith('.sign') || id.endsWith('.D9'),
    evaluate: (at) => {
      const lons = lonsOf(at.chart);
      const ck = charaKarakas(lons, 7);
      const lf = at.chart.lagnaFrame?.[0].value;
      const lagnaPart =
        lf === undefined
          ? {}
          : {
              arudha: arudhaPadas(lons, lf.lagna.sign),
              argalaOnLagna: argalas(lons, lf.lagna.sign),
            };
      return {
        ok: true,
        value: { charaKarakas: ck, karakamsha: karakamsha(lons, ck.atmakaraka), ...lagnaPart },
        diagnostics: [],
      };
    },
    discrete: (v) =>
      JSON.stringify([
        v.charaKarakas.karakas.map((k) => [k.graha, k.role]),
        v.karakamsha,
        v.arudha?.padas.map((p) => p.pada) ?? null,
        v.argalaOnLagna ?? null,
      ]),
  };
}

// ---------------------------------------------------------------- aprakasha

/** The five aprakasha grahas (BPHS 3.61-65, ADR 0018) from the Sun's longitude. */
export function aprakashaExtension(): FactsExtension<AprakashaGrahas> {
  return {
    id: 'aprakasha',
    dependsOn: (id) => id === 'Sun.sign',
    evaluate: (at) => ({
      ok: true,
      value: aprakashaGrahas(at.chart.planets.Sun[0].value.lon),
      diagnostics: [],
    }),
    discrete: (v) => Object.values(v).map(signIndex).join(','),
  };
}

// ---------------------------------------------------------------- birth (lagna and time)

export interface AshtakavargaShodhanaValue {
  /** Trikona and ekadhipatya shodhana and the shodhya pinda of each graha (BPHS 67-69). */
  readonly shodhyaPindas: Readonly<Record<StrengthGraha, ShodhyaPinda>>;
  /** The BPHS 70 and 72 readings of the bindus (ADR 0020). */
  readonly applications: AshtakavargaApplications;
  /**
   * Contributors dropped from Jupiter's fifth (BPHS 70.31): those in an enemy's sign or
   * debilitated, by PlanetFact.dignity (naisargika relations).
   */
  readonly jupiterFifthDrop: readonly StrengthGraha[];
}

export interface BirthBphsValue {
  /** Bhava bala of the twelve bhavas (BPHS 27, ADR 0019). */
  readonly bhavaBala: BhavaBala;
  /** Baladi, jagradadi, deeptadi and shayanadi avasthas (BPHS 45, ADR 0016). */
  readonly avasthas: Readonly<Record<Graha, GrahaAvastha>>;
  /** Ishta and kashta phala of the seven grahas (ADR 0016). */
  readonly ishtaKashta: Readonly<Record<StrengthGraha, IshtaKashta>>;
  /** Bhava, hora and ghati lagna (BPHS 5, ADR 0018). */
  readonly specialLagnas: SpecialLagnas;
  /** Gulika (BPHS 3.66-70) and Mandi (Kerala rule, unchecked; ADR 0018). */
  readonly gulikaMandi: GulikaMandi;
  readonly ashtakavargaShodhana: AshtakavargaShodhanaValue;
  /** Ghatis from the vara sunrise to the birth (the ishta kala). */
  readonly ghatis: number;
  readonly period: BirthPeriod;
}

interface VaraDay {
  readonly rise: number;
  readonly set: number;
  readonly nextRise: number;
  /** The Sun's sidereal longitude at `rise` (BPHS 5.3: the sunrise Sun). */
  readonly sunAtRise: number;
}

/** The vara day (JD UT) holding jdUt, cached; a window rarely spans more than two. */
function varaDays(w: PlaceWindow, profile: ConventionProfile): (jdUt: number) => Result<VaraDay> {
  const geo = { lat: w.lat, lon: w.lon };
  const days: VaraDay[] = [];
  return (jdUt) => {
    const hit = days.find((d) => jdUt >= d.rise && jdUt < d.nextRise);
    if (hit !== undefined) return { ok: true, value: hit, diagnostics: [] };
    const warnings: Diagnostic[] = [];
    const d = varaSunrise(w.swe, jdUt, geo, profile, warnings);
    if (!d.ok) return failAll(d.diagnostics, 'vara day');
    const set = nextSunEvent(w.swe, d.value.rise, geo, 'set', profile, warnings);
    if (!set.ok) return failAll(set.diagnostics, 'vara day');
    const sun = w.swe.calcUt(d.value.rise, Body.SUN, {
      sidereal: true,
      sidMode: profile.ayanamsa.seSidMode,
    });
    if (!sun.ok) return failAll(toDiagnostics(sun.diagnostics), 'vara day');
    const day = {
      rise: d.value.rise,
      set: set.value,
      nextRise: d.value.nextRise,
      sunAtRise: norm(sun.value.lon),
    };
    days.push(day);
    return { ok: true, value: day, diagnostics: warnings };
  };
}

/** The parts of the time-of-day state that bphs.* day fields track, each as its label text. */
export const DAY_PARTS = ['ghati', 'bhava', 'hora', 'ghatiLagna', 'period', 'gulikaPart'] as const;
export type DayPart = (typeof DAY_PARTS)[number];

/** Label text of each day part at jdUt in the vara day `d` (also used by the tests' oracle). */
export function dayPartLabels(
  jdUt: number,
  d: { readonly rise: number; readonly set: number; readonly nextRise: number },
  sunAtRise: number,
): Record<DayPart, string> {
  const sl = specialLagnas({ jdUt, sunrise: d.rise }, sunAtRise);
  const sign = (lon: number): string => SIGNS[signIndex(lon)];
  return {
    ghati: `ghati ${String(Math.floor(sl.ishtaGhatis))}`,
    bhava: `bhava lagna ${sign(sl.bhava)}`,
    hora: `hora lagna ${sign(sl.hora)}`,
    ghatiLagna: `ghati lagna ${sign(sl.ghati)}`,
    period: birthPeriod(jdUt, d.rise, d.set, d.nextRise),
    gulikaPart: jdUt >= d.set ? 'night part' : 'day part',
  };
}

/**
 * The time-of-day state, one field per part: completed ghati (shayanadi), the signs of the
 * three special lagnas, the birth period of bhava bala (day, night, twilight) and Gulika's day
 * or night part. Each key also holds the vara sunrise, so a new vara day is a change. Within one
 * vara day every part only moves forward: the ghati lagna, the fastest, takes 24 min per sign and
 * twilight lasts 48 min, so with a 600 s step a bracket whose ends agree holds no change.
 */
function dayFields(w: PlaceWindow, ctx: FieldContext): FactField[] {
  const dayOf = varaDays(w, ctx.profile);
  const cache = new Map<number, { rise: number; parts: Record<DayPart, string> }>();
  const state = (t: number): { rise: number; parts: Record<DayPart, string> } => {
    const hit = cache.get(t);
    if (hit !== undefined) return hit;
    const jd = julianDayUt(t);
    const d = dayOf(jd);
    if (!d.ok) throw new SampleError(d.diagnostics);
    const s = { rise: d.value.rise, parts: dayPartLabels(jd, d.value, d.value.sunAtRise) };
    cache.set(t, s);
    return s;
  };
  return DAY_PARTS.map((part): FactField => ({
    id: `bphs.day.${part}`,
    kind: 'bphs-day',
    stepSec: 600,
    sample: (t) => t,
    key: (t) => {
      const s = state(t);
      return `${String(s.rise)}|${s.parts[part]}`;
    },
    excludes: () => true,
    ownSegmentsOnly: true,
    label: (k) => String(k).replace(/^[^|]*\|/, ''),
  }));
}

/** Baladi avasthas of the nine grahas (6 deg bands); 600 s steps as karakaField. */
function baladiField(ctx: FieldContext): FactField {
  return {
    id: 'bphs.baladi',
    kind: 'baladi',
    stepSec: 600,
    sample: (t) => t,
    key: (t) => GRAHAS.map((g) => `${g} ${baladi(ctx.sampler.at(g, t).lon)}`).join(', '),
    excludes: () => true,
    ownSegmentsOnly: true,
    label: String,
  };
}

const DROP_STATES = new Set(['enemy', 'debilitated']);

/** Bhava bala, avasthas, ishta/kashta, special lagnas, Gulika and Ashtakavarga shodhana. */
export function birthBphsExtension(w: PlaceWindow): FactsExtension<BirthBphsValue> {
  const geo = { lat: w.lat, lon: w.lon };
  const shadbalaAt = shadbalaEvaluator(w);
  let dayOf: ((jd: number) => Result<VaraDay>) | undefined;
  return {
    id: 'bphs',
    fields: (ctx) => [...dayFields(w, ctx), baladiField(ctx)],
    dependsOn: (id) =>
      id.startsWith('bphs.') ||
      id.endsWith('.sign') ||
      id.endsWith('.combust') ||
      id.endsWith('.dignity'),
    evaluate: (at) => {
      const lf = at.chart.lagnaFrame?.[0].value;
      if (lf === undefined) {
        return failAll(
          [{ code: 'INVALID_INPUT', severity: 'error', message: 'bphs facts need the lagna' }],
          'bphs',
        );
      }
      const warnings: Diagnostic[] = [];
      const pf = (g: Graha): PlanetFact => at.chart.planets[g][0].value;
      const seven = Object.fromEntries(
        SEVEN_GRAHAS.map((g): [StrengthGraha, { lon: number; speed: number }] => [
          g,
          { lon: pf(g).lon, speed: pf(g).speed },
        ]),
      ) as Record<StrengthGraha, { lon: number; speed: number }>;
      const sb = shadbalaAt(at.jdUt, seven, lf.lagna.lon, at.profile, warnings);
      if (!sb.ok) return sb;
      dayOf ??= varaDays(w, at.profile);
      const day = dayOf(at.jdUt);
      if (!day.ok) return day;
      const { rise, set, nextRise, sunAtRise } = day.value;
      const shadbala = sb.value.shadbala;
      const lons7 = Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, seven[g].lon])) as Record<
        StrengthGraha,
        number
      >;
      const period = birthPeriod(at.jdUt, rise, set, nextRise);
      const bb = bhavaBala({
        shadbala: Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, shadbala[g].virupas])) as Record<
          StrengthGraha,
          number
        >,
        planets: lons7,
        ascendant: lf.lagna.lon,
        mc: sb.value.input.mc,
        period,
      });
      const ghatis = (at.jdUt - rise) * 60;
      const av = avasthas({
        planets: Object.fromEntries(
          GRAHAS.map((g): [Graha, { lon: number; combust: boolean }] => [
            g,
            { lon: pf(g).lon, combust: pf(g).combust },
          ]),
        ) as Record<Graha, { lon: number; combust: boolean }>,
        lagnaSign: lf.lagna.sign,
        ghatis,
      });
      const ik = ishtaKashtaPhala({
        lons: lons7,
        ayanamsa: sb.value.input.ayanamsa,
        chesta: {
          Mars: shadbala.Mars.chesta,
          Mercury: shadbala.Mercury.chesta,
          Jupiter: shadbala.Jupiter.chesta,
          Venus: shadbala.Venus.chesta,
          Saturn: shadbala.Saturn.chesta,
        },
      });
      const gm = gulikaMandi(
        { jdUt: at.jdUt, sunrise: rise, sunset: set, nextSunrise: nextRise },
        lmtWeekday(rise, w.lon),
        ascendantAt(w.swe, geo, at.profile),
      );
      if (!gm.ok) return failAll(gm.diagnostics, 'gulika');
      const signs = Object.fromEntries(SEVEN_GRAHAS.map((g) => [g, pf(g).sign])) as Record<
        StrengthGraha,
        SignIndex
      >;
      const avTable: Ashtakavarga = ashtakavarga({
        ...signs,
        Lagna: lf.lagna.sign,
      });
      const drop = SEVEN_GRAHAS.filter((g) => DROP_STATES.has(pf(g).dignity.state));
      return {
        ok: true,
        value: {
          bhavaBala: bb,
          avasthas: av,
          ishtaKashta: ik,
          specialLagnas: specialLagnas({ jdUt: at.jdUt, sunrise: rise }, sunAtRise),
          gulikaMandi: gm.value,
          ashtakavargaShodhana: {
            shodhyaPindas: shodhyaPindas(avTable, signs),
            applications: ashtakavargaApplications(avTable, signs, lf.lagna.sign, drop),
            jupiterFifthDrop: drop,
          },
          ghatis,
          period,
        },
        diagnostics: [...warnings, ...day.diagnostics],
      };
    },
    discrete: (v) =>
      JSON.stringify([
        v.avasthas,
        v.period,
        Math.floor(v.ghatis),
        signIndex(v.specialLagnas.bhava),
        signIndex(v.specialLagnas.hora),
        signIndex(v.specialLagnas.ghati),
        v.gulikaMandi.gulika.jdUt,
        v.ashtakavargaShodhana,
      ]),
  };
}
