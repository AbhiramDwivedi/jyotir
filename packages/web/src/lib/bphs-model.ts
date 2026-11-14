/**
 * View model for the "Divisional charts and Jaimini" card: pure functions over FullFacts.vargas
 * and FullFacts.bphs at the shown instant. No React here, so it is unit-tested directly.
 */
import {
  GRAHAS,
  SEVEN_GRAHAS,
  SHODASHAVARGA,
  VIMSHOPAKA_SCHEMES,
  type FullFacts,
  type Graha,
  type KarakaRole,
  type ShodashaVargaId,
  type SignIndex,
  type StrengthGraha,
  type VargaChart,
  type VimshopakaGrade,
  type VimshopakaScheme,
} from '@jyotir/predict/src/api';
import { SIGN_ABBR, fmtDeg, segmentAt, signName } from './report-model';

export type VargaPoint = Graha | 'Lagna';

export interface VargaRow {
  readonly point: VargaPoint;
  /** Sign abbreviation in each of the sixteen vargas, in SHODASHAVARGA order. */
  readonly signs: readonly string[];
}

export interface VimshopakaRow {
  readonly graha: StrengthGraha;
  readonly totals: readonly {
    readonly scheme: VimshopakaScheme;
    readonly total: number;
    readonly grade: VimshopakaGrade;
  }[];
}

export interface KarakaRow {
  readonly role: KarakaRole;
  readonly grahas: readonly Graha[];
}

export interface BhavaRow {
  readonly bhava: number;
  readonly sign: string;
  readonly rupas: number;
}

export interface PointRow {
  readonly key: 'bhava' | 'hora' | 'ghati' | 'gulika' | 'mandi';
  /** "Leo 12°30′". */
  readonly position: string;
}

export interface BphsModel {
  readonly vargas: readonly ShodashaVargaId[];
  readonly vargaRows: readonly VargaRow[];
  readonly vimshopaka: readonly VimshopakaRow[];
  readonly karakas: readonly KarakaRow[];
  readonly karakamsha: string;
  /** Arudha lagna and upapada; absent without a birth time. */
  readonly al?: string;
  readonly ul?: string;
  /** Bhava bala and the special points; absent without a birth time. */
  readonly bhavas?: readonly BhavaRow[];
  readonly points?: readonly PointRow[];
  /** Some value shown here differs elsewhere in the birth-time window. */
  readonly varies: boolean;
}

const position = (lon: number): string =>
  `${signName(Math.floor(lon / 30) as SignIndex)} ${fmtDeg(lon % 30)}`;

/** The divisional signs, Vimshopaka, chara karakas and (time known) bhava bala at `atUtc`. */
export function bphsModel(f: FullFacts, atUtc: string): BphsModel {
  const b = f.bphs;
  const sv = segmentAt(b.shodashavarga, atUtc).value;
  const jm = segmentAt(b.jaimini, atUtc).value;
  const lagna =
    f.lagnaFrame === undefined ? undefined : segmentAt(f.lagnaFrame, atUtc).value.lagna.sign;
  const signOf = (v: ShodashaVargaId, p: VargaPoint): SignIndex | undefined => {
    if (v === 'D1') return p === 'Lagna' ? lagna : segmentAt(f.planets[p], atUtc).value.sign;
    let chart: VargaChart | undefined = undefined;
    if (v === 'D7' || v === 'D9' || v === 'D10') {
      const seg = f.vargas[v];
      if (seg !== undefined) chart = segmentAt(seg, atUtc).value;
    } else chart = sv.charts[v];
    if (chart === undefined) return undefined;
    return p === 'Lagna' ? chart.lagnaSign : chart.signs[p];
  };
  const points: readonly VargaPoint[] = lagna === undefined ? GRAHAS : ['Lagna', ...GRAHAS];
  const vargaRows = points.map((p): VargaRow => ({
    point: p,
    signs: SHODASHAVARGA.map((v) => {
      const s = signOf(v, p);
      return s === undefined ? '—' : SIGN_ABBR[s];
    }),
  }));
  const vimshopaka = SEVEN_GRAHAS.map((g): VimshopakaRow => ({
    graha: g,
    totals: VIMSHOPAKA_SCHEMES.map((scheme) => {
      const x = sv.vimshopaka[scheme][g];
      return { scheme, total: x.total, grade: x.grade };
    }),
  }));
  const ck = jm.charaKarakas;
  const karakas = ck.karakas.map((k): KarakaRow => ({
    role: k.role,
    grahas: ck.byRole[k.role] ?? [k.graha],
  }));
  const birth = b.birth === undefined ? undefined : segmentAt(b.birth, atUtc).value;
  const varies =
    b.shodashavarga.length > 1 ||
    b.jaimini.length > 1 ||
    (b.birth !== undefined && b.birth.length > 1);
  return {
    vargas: SHODASHAVARGA,
    vargaRows,
    vimshopaka,
    karakas: karakas.filter((k, i) => karakas.findIndex((x) => x.role === k.role) === i),
    karakamsha: signName(jm.karakamsha),
    ...(jm.arudha === undefined ? {} : { al: signName(jm.arudha.al), ul: signName(jm.arudha.ul) }),
    ...(birth === undefined
      ? {}
      : {
          bhavas: birth.bhavaBala.bhavas.map((h): BhavaRow => ({
            bhava: h.bhava,
            sign: signName(h.sign),
            rupas: h.rupas,
          })),
          points: [
            { key: 'bhava', position: position(birth.specialLagnas.bhava) },
            { key: 'hora', position: position(birth.specialLagnas.hora) },
            { key: 'ghati', position: position(birth.specialLagnas.ghati) },
            { key: 'gulika', position: position(birth.gulikaMandi.gulika.lon) },
            { key: 'mandi', position: position(birth.gulikaMandi.mandi.lon) },
          ],
        }),
    varies,
  };
}
