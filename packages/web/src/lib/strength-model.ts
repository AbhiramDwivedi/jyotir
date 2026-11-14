/**
 * View model for the "Shadbala and Ashtakavarga" card: pure functions over FullFacts.strength.
 * No React here, so it is unit-tested through the component and directly.
 */
import {
  REQUIRED_RUPAS,
  SEVEN_GRAHAS,
  type FullFacts,
  type SignIndex,
  type StrengthGraha,
} from '@jyotir/predict/src/api';
import { SIGN_ABBR, segmentAt, signName } from './report-model';

export interface ShadbalaRow {
  readonly graha: StrengthGraha;
  /** The six balas in virupas, as the engine computed them at the shown instant. */
  readonly sthana: number;
  readonly dig: number;
  readonly kala: number;
  readonly chesta: number;
  readonly naisargika: number;
  readonly drik: number;
  /** Rupas rounded to 0.01 by the engine; the minimum check compares this value. */
  readonly rupas: number;
  readonly required: number;
  readonly ratio: number;
  readonly meetsMinimum: boolean;
  /** True when "meets minimum" differs between segments of the birth-time window. */
  readonly varies: boolean;
}

export interface SavRow {
  readonly sign: string;
  /** House from the lagna (1-12). */
  readonly house: number;
  readonly points: number;
}

export interface BavRow {
  readonly graha: StrengthGraha;
  readonly points: readonly number[];
  readonly total: number;
}

export interface StrengthModel {
  readonly shadbala: readonly ShadbalaRow[];
  /** Some graha's "meets minimum" differs across the birth-time window. */
  readonly shadbalaVaries: boolean;
  readonly sav: readonly SavRow[];
  readonly savTotal: number;
  readonly signAbbr: readonly string[];
  readonly bav: readonly BavRow[];
  /** The Ashtakavarga changes across the birth-time window (the lagna sign moves). */
  readonly ashtakavargaVaries: boolean;
}

const sum = (xs: readonly number[]): number => xs.reduce((a, b) => a + b, 0);

/** Shadbala and Ashtakavarga at the shown instant; undefined when the birth time is unknown. */
export function strengthModel(f: FullFacts, atUtc: string): StrengthModel | undefined {
  const st = f.strength;
  if (st === undefined || f.lagnaFrame === undefined) return undefined;
  const sb = segmentAt(st.shadbala, atUtc).value;
  const av = segmentAt(st.ashtakavarga, atUtc).value;
  const lagna = segmentAt(f.lagnaFrame, atUtc).value.lagna.sign;
  const shadbala = SEVEN_GRAHAS.map((g): ShadbalaRow => {
    const p = sb[g];
    return {
      graha: g,
      sthana: p.sthana.total,
      dig: p.dig,
      kala: p.kala.total,
      chesta: p.chesta,
      naisargika: p.naisargika,
      drik: p.drik,
      rupas: p.rupas,
      required: REQUIRED_RUPAS[g],
      ratio: p.ratio,
      meetsMinimum: p.meetsMinimum,
      varies: st.shadbala.some((s) => s.value[g].meetsMinimum !== p.meetsMinimum),
    };
  });
  return {
    shadbala,
    shadbalaVaries: shadbala.some((r) => r.varies),
    sav: av.sav.map((points, i) => ({
      sign: signName(i as SignIndex),
      house: ((i - lagna + 12) % 12) + 1,
      points,
    })),
    savTotal: sum(av.sav),
    signAbbr: av.sav.map((_, i) => SIGN_ABBR[i] ?? ''),
    bav: SEVEN_GRAHAS.map((g) => ({ graha: g, points: av.bav[g], total: sum(av.bav[g]) })),
    ashtakavargaVaries: st.ashtakavarga.length > 1,
  };
}
