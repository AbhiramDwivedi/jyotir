/**
 * "This year and next" model: the merged timeline of dasha changes, transit ingresses and
 * stations, the Saturn (Sade Sati, kantaka, ashtama) status, and the slow-planet table. Pure
 * functions over the dasha list and the engine's TransitReport, unit-tested directly. Dates are
 * formatted by the components with dasha-view's fmtInstant, in the birth zone.
 */
import {
  SIGNS,
  type Graha,
  type HouseNumber,
  type SaturnMoonSegment,
  type SaturnMoonSpan,
  type SignIngress,
  type SignSegment,
  type Station,
  type TransitGraha,
  type TransitReport,
} from '@jyotir/predict/src/api';
import { t } from '../i18n';
import type { DashaChange } from './dasha-view';

/** The planets whose sign changes are always on the timeline; the fast ones sit behind a toggle. */
export const SLOW_INGRESS: readonly TransitGraha[] = ['Saturn', 'Jupiter', 'Rahu', 'Ketu', 'Mars'];
export const FAST_INGRESS: readonly TransitGraha[] = ['Sun', 'Mercury', 'Venus'];
/** Stations (retrograde/direct) are listed for these; the engine reports no others. */
export const STATION_GRAHAS: readonly TransitGraha[] = [
  'Saturn',
  'Jupiter',
  'Mars',
  'Mercury',
  'Venus',
];

export type TimelineItem =
  | { readonly kind: 'dasha'; readonly atMs: number; readonly change: DashaChange }
  | {
      readonly kind: 'ingress';
      readonly atMs: number;
      readonly ingress: SignIngress;
      readonly fast: boolean;
    }
  | { readonly kind: 'station'; readonly atMs: number; readonly station: Station };

const kindRank = { dasha: 0, ingress: 1, station: 2 } as const;

/**
 * Dasha changes (all levels), ingresses and stations in one list, oldest first. A dasha change
 * with an uncertain birth time is placed at its earliest bound. Ties keep dasha, ingress,
 * station order.
 */
export function buildTimeline(
  changes: readonly DashaChange[],
  report: TransitReport | undefined,
): TimelineItem[] {
  const out: TimelineItem[] = changes.map((change) => ({
    kind: 'dasha',
    atMs: Date.parse(change.at.earliest),
    change,
  }));
  if (report !== undefined) {
    for (const ingress of report.ingresses) {
      const fast = FAST_INGRESS.includes(ingress.graha);
      if (!fast && !SLOW_INGRESS.includes(ingress.graha)) continue;
      out.push({ kind: 'ingress', atMs: Date.parse(ingress.atUtc), ingress, fast });
    }
    for (const station of report.stations) {
      if (STATION_GRAHAS.includes(station.graha))
        out.push({ kind: 'station', atMs: Date.parse(station.atUtc), station });
    }
  }
  return out.sort((a, b) => a.atMs - b.atMs || kindRank[a.kind] - kindRank[b.kind]);
}

/** 1 -> "1st", 2 -> "2nd", 11 -> "11th", 22 -> "22nd". */
export function ordinal(n: number): string {
  const r100 = n % 100;
  if (r100 >= 11 && r100 <= 13) return `${String(n)}th`;
  const suffix = { 1: 'st', 2: 'nd', 3: 'rd' }[n % 10] ?? 'th';
  return `${String(n)}${suffix}`;
}

/** "4th from lagna, 10th from Moon" (the lagna part is left out when the lagna is unknown). */
export function housesPhrase(fromLagna: HouseNumber | undefined, fromMoon: HouseNumber): string {
  return fromLagna === undefined
    ? t('year.houses.moon', { moon: ordinal(fromMoon) })
    : t('year.houses.both', { lagna: ordinal(fromLagna), moon: ordinal(fromMoon) });
}

/** "Jupiter enters Cancer — 4th from lagna, 10th from Moon". */
export function ingressText(i: SignIngress): string {
  return t(i.retrograde ? 'year.ingressRetro' : 'year.ingress', {
    graha: i.graha,
    sign: SIGNS[i.to],
    houses: housesPhrase(i.houseFromLagna, i.houseFromMoon),
  });
}

/** "Saturn turns retrograde in Pisces". */
export function stationText(s: Station): string {
  return t(s.kind === 'retrograde' ? 'year.stationRetro' : 'year.stationDirect', {
    graha: s.graha,
    sign: SIGNS[s.sign],
  });
}

// ------------------------------------------------------------------ Saturn status

export interface SaturnStatus {
  /** The Sade Sati, kantaka or ashtama span running at the as-of instant, if any. */
  readonly current?: {
    readonly span: SaturnMoonSpan;
    /** The stay Saturn is in now (its phase, house from the Moon and sign). */
    readonly segment: SaturnMoonSegment | undefined;
  };
  /** When none runs, the next span of any kind that begins after the as-of instant. */
  readonly next?: SaturnMoonSpan;
}

/** Saturn's Moon-relative status at `asOfMs`, from the lifetime list (it covers the whole life). */
export function saturnStatus(report: TransitReport, asOfMs: number): SaturnStatus {
  const spans = [...report.saturn.lifetime].sort(
    (a, b) => Date.parse(a.fromUtc) - Date.parse(b.fromUtc),
  );
  const running = spans.find(
    (s) => Date.parse(s.fromUtc) <= asOfMs && asOfMs < Date.parse(s.toUtc),
  );
  if (running !== undefined) {
    const segment = running.segments.find(
      (g) => Date.parse(g.fromUtc) <= asOfMs && asOfMs < Date.parse(g.toUtc),
    );
    return { current: { span: running, segment } };
  }
  const next = spans.find((s) => Date.parse(s.fromUtc) > asOfMs);
  return next === undefined ? {} : { next };
}

/** Every Sade Sati of the life (the collapsible list), oldest first. */
export function sadeSatiSpans(report: TransitReport): SaturnMoonSpan[] {
  return report.saturn.lifetime
    .filter((s) => s.kind === 'sade-sati')
    .sort((a, b) => Date.parse(a.fromUtc) - Date.parse(b.fromUtc));
}

// ------------------------------------------------------------------ slow planets now

export interface SlowPlanetRow {
  readonly graha: Graha;
  readonly segment: SignSegment;
  readonly retro: boolean;
}

export const SLOW_TABLE: readonly TransitGraha[] = ['Saturn', 'Jupiter', 'Rahu', 'Ketu'];

/**
 * Where Saturn, Jupiter, Rahu and Ketu are at `asOfMs`: the sign stay, and whether the planet
 * is retrograde. A planet is retrograde when its latest station before the date turned it so,
 * or, with none before it in the window, when the next one turns it direct. The nodes are
 * retrograde always (the mean node, the default).
 */
export function slowPlanetRows(report: TransitReport, asOfMs: number): SlowPlanetRow[] {
  const rows: SlowPlanetRow[] = [];
  for (const graha of SLOW_TABLE) {
    const segment = report.planets[graha].find(
      (s) => Date.parse(s.fromUtc) <= asOfMs && asOfMs < Date.parse(s.toUtc),
    );
    if (segment === undefined) continue;
    const mine = report.stations.filter((s) => s.graha === graha);
    const before = mine.filter((s) => Date.parse(s.atUtc) <= asOfMs).at(-1);
    const after = mine.find((s) => Date.parse(s.atUtc) > asOfMs);
    const retro =
      graha === 'Rahu' || graha === 'Ketu'
        ? true
        : before !== undefined
          ? before.kind === 'retrograde'
          : after?.kind === 'direct';
    rows.push({ graha, segment, retro });
  }
  return rows;
}
