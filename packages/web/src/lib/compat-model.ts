/**
 * The compatibility page's view model (pure): Ashtakoota for every pair of the partners'
 * Moon segments (matchFromFacts), and mangal dosha evaluated wherever the inputs can change
 * inside an uncertain birth-time window (lagna, any graha's sign, aspects), merged where the
 * verdict is the same. Nothing is decided here; the page shows every alternative.
 */
import {
  GRAHAS,
  mangalDosha,
  mangalMatch,
  matchFromFacts,
  NORTH_INDIAN_V1,
  type AshtakootaResult,
  type FullFacts,
  type Graha,
  type MangalDosha,
  type MangalMatch,
  type SignIndex,
} from '@jyotir/predict/src/api';
import { fmtClock, segmentAt, utcToLocalIso } from './report-model';

export interface LocalSpan {
  readonly fromLocal: string;
  readonly toLocal: string;
}

export interface PairView {
  readonly groom: LocalSpan;
  readonly bride: LocalSpan;
  readonly result: AshtakootaResult;
}

export interface MangalSpan extends LocalSpan {
  readonly dosha: MangalDosha;
}

export interface CompatModel {
  readonly pairs: readonly PairView[];
  /** Distinct totals, ascending (one value unless a birth time is uncertain). */
  readonly totals: readonly number[];
  readonly mangal: {
    readonly groom: readonly MangalSpan[];
    readonly bride: readonly MangalSpan[];
    /** Distinct pair verdicts (classical state + popular state). */
    readonly matches: readonly MangalMatch[];
  };
}

const span = (f: FullFacts, fromUtc: string, toUtc: string): LocalSpan => ({
  fromLocal: utcToLocalIso(fromUtc, f.resolved.offsetSec),
  toLocal: utcToLocalIso(toUtc, f.resolved.offsetSec),
});

/** "06:00–06:40" (the clock part); an exact time is one instant: "23:30". */
export const fmtSpan = (s: LocalSpan): string =>
  s.fromLocal === s.toLocal
    ? fmtClock(s.fromLocal)
    : `${fmtClock(s.fromLocal)}–${fmtClock(s.toLocal)}`;

/** Mangal dosha at one instant of the window. */
function mangalAt(f: FullFacts, at: string): MangalDosha {
  const signs = {} as Record<Graha, SignIndex>;
  for (const g of GRAHAS) signs[g] = segmentAt(f.planets[g], at).value.sign;
  const lagnaSign =
    f.lagnaFrame === undefined ? undefined : segmentAt(f.lagnaFrame, at).value.lagna.sign;
  return mangalDosha(
    {
      signs,
      ...(lagnaSign === undefined ? {} : { lagnaSign }),
      aspects: segmentAt(f.aspects, at).value,
      sunLon: segmentAt(f.planets.Sun, at).value.lon,
      moonLon: segmentAt(f.planets.Moon, at).value.lon,
    },
    NORTH_INDIAN_V1,
  );
}

const mangalKey = (d: MangalDosha): string =>
  JSON.stringify([d.classical.state, d.classical.marsHouse, d.popular.present, d.popular.frames]);

/** Mangal dosha over the whole window: one span per distinct verdict, in time order. */
export function mangalSpans(f: FullFacts): MangalSpan[] {
  const [start, end] = f.uncertainty.window;
  const cuts = new Set<string>([start]);
  const add = (segs: readonly { fromUtc: string }[]): void => {
    for (const s of segs) cuts.add(s.fromUtc);
  };
  if (f.lagnaFrame) add(f.lagnaFrame);
  for (const g of GRAHAS) add(f.planets[g]);
  add(f.aspects);
  const times = [...cuts].filter((x) => x >= start && x <= end).sort();
  const out: { fromUtc: string; toUtc: string; dosha: MangalDosha }[] = [];
  times.forEach((at, i) => {
    const dosha = mangalAt(f, at);
    const toUtc = times[i + 1] ?? end;
    const prev = out[out.length - 1];
    if (prev && mangalKey(prev.dosha) === mangalKey(dosha)) prev.toUtc = toUtc;
    else out.push({ fromUtc: at, toUtc, dosha });
  });
  return out.map((s) => ({ ...span(f, s.fromUtc, s.toUtc), dosha: s.dosha }));
}

export function compatModel(groom: FullFacts, bride: FullFacts): CompatModel {
  const pairs = matchFromFacts(groom, bride, NORTH_INDIAN_V1).map((p): PairView => ({
    groom: span(groom, p.groom.fromUtc, p.groom.toUtc),
    bride: span(bride, p.bride.fromUtc, p.bride.toUtc),
    result: p.result,
  }));
  const totals = [...new Set(pairs.map((p) => p.result.total))].sort((a, b) => a - b);
  const gm = mangalSpans(groom);
  const bm = mangalSpans(bride);
  const seen = new Map<string, MangalMatch>();
  for (const g of gm)
    for (const b of bm) {
      const m = mangalMatch(g.dosha, b.dosha);
      seen.set(`${m.classical.state}/${m.popular.state}`, m);
    }
  return { pairs, totals, mangal: { groom: gm, bride: bm, matches: [...seen.values()] } };
}

/** 24.5 -> "24.5", 26 -> "26". */
export const fmtScore = (n: number): string => (Number.isInteger(n) ? String(n) : n.toFixed(1));
