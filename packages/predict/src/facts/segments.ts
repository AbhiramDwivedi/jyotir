/**
 * Splits the birth-time window into elementary segments over which every fact
 * in FactsSource is constant: the union of all Segmented boundaries. Exact
 * time gives one segment.
 */
import { GRAHAS } from '@jyotir/engine';
import type { Graha, IsoUtc, PlanetFact, Segmented, TimeSegment, VargaChart } from '@jyotir/engine';
import type { FactsSnapshot, FactsSource } from './view.js';

const ms = (t: IsoUtc): number => Date.parse(t);

/** The value of a Segmented series at instant t (the last segment starting at or before t). */
export function valueAt<T>(series: Segmented<T>, t: number): T {
  let v = series[0].value;
  for (const seg of series) if (ms(seg.fromUtc) <= t) v = seg.value;
  return v;
}

function allSeries(f: FactsSource): readonly (readonly TimeSegment<unknown>[])[] {
  const out: (readonly TimeSegment<unknown>[])[] = [f.aspects, f.conjunctions, f.paksha];
  if (f.lagnaFrame) out.push(f.lagnaFrame);
  for (const g of GRAHAS) out.push(f.planets[g]);
  if (f.vargas.D7) out.push(f.vargas.D7);
  if (f.vargas.D9) out.push(f.vargas.D9);
  if (f.vargas.D10) out.push(f.vargas.D10);
  if (f.strength) out.push(f.strength.shadbala);
  return out;
}

export function snapshotAt(f: FactsSource, t: number): FactsSnapshot {
  const planets = Object.fromEntries(GRAHAS.map((g) => [g, valueAt(f.planets[g], t)])) as Record<
    Graha,
    PlanetFact
  >;
  const vargas: { D7?: VargaChart; D9?: VargaChart; D10?: VargaChart } = {};
  if (f.vargas.D7) vargas.D7 = valueAt(f.vargas.D7, t);
  if (f.vargas.D9) vargas.D9 = valueAt(f.vargas.D9, t);
  if (f.vargas.D10) vargas.D10 = valueAt(f.vargas.D10, t);
  return {
    lagnaFrame: f.lagnaFrame ? valueAt(f.lagnaFrame, t) : undefined,
    planets,
    vargas,
    aspects: valueAt(f.aspects, t),
    conjunctions: valueAt(f.conjunctions, t),
    paksha: valueAt(f.paksha, t),
    shadbala: f.strength ? valueAt(f.strength.shadbala, t) : undefined,
  };
}

/** Elementary segments of the window, each with its snapshot. */
export function segmentFacts(f: FactsSource): Segmented<FactsSnapshot> {
  const [start, end] = f.resolved.window;
  const startMs = ms(start);
  const endMs = ms(end);
  const cuts = new Map<number, IsoUtc>([[startMs, start]]);
  for (const series of allSeries(f))
    for (const seg of series) {
      const t = ms(seg.fromUtc);
      if (t > startMs && t < endMs && !cuts.has(t)) cuts.set(t, seg.fromUtc);
    }
  const times = [...cuts.keys()].sort((a, b) => a - b);
  const segs = times.map((t, i): TimeSegment<FactsSnapshot> => {
    const next = times[i + 1];
    return {
      fromUtc: cuts.get(t) ?? start,
      toUtc: next === undefined ? end : (cuts.get(next) ?? end),
      value: snapshotAt(f, t),
    };
  });
  const [first, ...rest] = segs;
  // times always holds the window start, so there is at least one segment.
  return first ? [first, ...rest] : [{ fromUtc: start, toUtc: end, value: snapshotAt(f, startMs) }];
}
