/**
 * View model for the group B dashas shown beside Vimshottari (docs/handoff/bphs-b.md): Ashtottari,
 * Yogini and the Jaimini rashi dashas Chara and Narayana, at the shown instant. No React here.
 */
import type {
  FullFacts,
  OtherDashaSystem,
  OtherDashaValue,
  OtherPeriod,
  Segmented,
} from '@jyotir/predict/src/api';
import { fmtBounds, segmentAt } from './report-model';

export interface OtherDashaPeriodView {
  /** "Mars", "Mangala (Moon)" or "Aries". */
  readonly name: string;
  readonly years: number;
  readonly start: string;
  readonly end: string;
}

export interface OtherDashaRow {
  readonly system: OtherDashaSystem;
  /** The MD and AD at the as-of date; absent past the 120-year horizon. */
  readonly md?: OtherDashaPeriodView;
  readonly ad?: OtherDashaPeriodView;
  /** The next mahadashas after the current one (or the first ones, without a current). */
  readonly next: readonly OtherDashaPeriodView[];
  /** Ashtottari only: false when BPHS 46.17 does not hold; absent without a lagna. */
  readonly applies?: boolean;
  /** The value changes inside the birth-time window; the row is for the shown instant. */
  readonly varies: boolean;
}

export interface OtherDashaModel {
  readonly rows: readonly OtherDashaRow[];
  /** Chara and Narayana are left out because the birth time is unknown. */
  readonly rashiAbsent: boolean;
}

const NEXT = 3;

function view(p: OtherPeriod): OtherDashaPeriodView {
  const name = p.lord !== undefined && p.lord !== p.name ? `${p.name} (${p.lord})` : p.name;
  return { name, years: p.years, start: fmtBounds(p.start), end: fmtBounds(p.end) };
}

function row(
  system: OtherDashaSystem,
  segs: Segmented<OtherDashaValue>,
  at: string,
): OtherDashaRow {
  const v = segmentAt(segs, at).value;
  const cur = v.currentAsOf;
  const mds = v.periods.filter((p) => p.level === 'MD');
  const i =
    cur === undefined ? -1 : mds.findIndex((p) => p.start.earliest === cur[0].start.earliest);
  return {
    system,
    ...(cur === undefined ? {} : { md: view(cur[0]), ad: view(cur[1]) }),
    next: mds.slice(i + 1, i + 1 + NEXT).map(view),
    ...('applies' in v && typeof v.applies === 'boolean' ? { applies: v.applies } : {}),
    varies: segs.length > 1,
  };
}

export function otherDashaModel(facts: FullFacts, at: string): OtherDashaModel {
  const b = facts.bphs;
  const rows: OtherDashaRow[] = [row('ashtottari', b.ashtottari, at), row('yogini', b.yogini, at)];
  if (b.chara !== undefined) rows.push(row('chara', b.chara, at));
  if (b.narayana !== undefined) rows.push(row('narayana', b.narayana, at));
  return { rows, rashiAbsent: b.chara === undefined };
}
