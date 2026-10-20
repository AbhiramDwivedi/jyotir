/**
 * Cached ephemeris samples on the UTC-seconds axis. Positions are obtained
 * with exactly the calls chart/positions.ts makes (calcUt sidereal, Moshier;
 * housesEx 'W' sidereal for the ascendant; Ketu = Rahu + 180), so a key
 * computed from a sample equals the fact computeChartFacts reports at that
 * instant.
 */
import { Body, type BodyId, type Swe } from '@jyotir/swe-wasm';
import type { Diagnostic, Graha } from '../contracts.js';
import { toDiagnostics } from '../chart/positions.js';
import { norm } from '../chart/zodiac.js';
import { julianDayUt } from '../time/civil.js';
import type { SampledBody } from './bounds.js';

export interface BodySample {
  /** Sidereal longitude [0, 360). */
  readonly lon: number;
  /** deg/day (NaN for the lagna: housesEx gives no rate). */
  readonly speed: number;
}

const SWE_IDS: Readonly<Record<Exclude<SampledBody, 'Rahu'>, BodyId>> = {
  Sun: Body.SUN,
  Moon: Body.MOON,
  Mars: Body.MARS,
  Mercury: Body.MERCURY,
  Jupiter: Body.JUPITER,
  Venus: Body.VENUS,
  Saturn: Body.SATURN,
};

/** Thrown out of a scan when Swiss Ephemeris fails; computeFacts turns it into a Result. */
export class SampleError extends Error {
  constructor(readonly diagnostics: readonly Diagnostic[]) {
    super(diagnostics.map((d) => d.message).join('; '));
  }
}

export class Sampler {
  private readonly cache = new Map<string, Map<number, BodySample>>();
  /** Ephemeris evaluations actually made (cache misses). */
  evaluations = 0;

  constructor(
    private readonly swe: Swe,
    private readonly node: 'mean' | 'true',
    private readonly geo?: { readonly lat: number; readonly lon: number },
    /** swe_set_sid_mode value, profile.ayanamsa.seSidMode. */
    private readonly sidMode: number = 1,
  ) {}

  /** Position of a graha (Ketu derived from Rahu) or the lagna at UTC seconds `t`. */
  at(point: Graha | 'Lagna', t: number): BodySample {
    if (point === 'Ketu') {
      const r = this.at('Rahu', t);
      return { lon: norm(r.lon + 180), speed: r.speed };
    }
    let m = this.cache.get(point);
    if (m === undefined) {
      m = new Map();
      this.cache.set(point, m);
    }
    const hit = m.get(t);
    if (hit !== undefined) return hit;
    const s = this.compute(point, t);
    m.set(t, s);
    return s;
  }

  private compute(point: SampledBody | 'Lagna', t: number): BodySample {
    this.evaluations++;
    const jd = julianDayUt(t);
    if (point === 'Lagna') {
      if (this.geo === undefined) throw new Error('lagna sampled without a place');
      const h = this.swe.housesEx(jd, this.geo, 'W', {
        sidereal: true,
        sidMode: this.sidMode,
      });
      if (!h.ok) throw new SampleError(toDiagnostics(h.diagnostics));
      return { lon: norm(h.value.ascendant), speed: Number.NaN };
    }
    const id =
      point === 'Rahu' ? (this.node === 'true' ? Body.TRUE_NODE : Body.MEAN_NODE) : SWE_IDS[point];
    const r = this.swe.calcUt(jd, id, { sidereal: true, sidMode: this.sidMode });
    if (!r.ok) throw new SampleError(toDiagnostics(r.diagnostics));
    return { lon: norm(r.value.lon), speed: r.value.lonSpeed };
  }
}
