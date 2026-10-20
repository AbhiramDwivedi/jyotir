/**
 * Finds every change of a discrete key inside [t0, t1] (UTC seconds).
 *
 * The window is first cut into steps (the scan step, chosen per field so that
 * a step normally spans less than one boundary spacing). Each bracket [a, b]
 * is then either
 *   - proved change-free: equal keys at both ends AND the field's `excludes`
 *     test holds (for positional keys: the arc from the position at a to the
 *     nearest boundary, plus the arc from that boundary to the position at b,
 *     exceeds the most the body can travel in b - a, so no crossing - not even
 *     a crossing and re-crossing at a station - fits in the bracket); or
 *   - bisected, recursively, until brackets are proved change-free or are no
 *     wider than `tolSec`. A bracket at tolerance with different keys is one
 *     BoundaryEvent: the old value holds at `before`, the new one at `after`.
 * So the result does not depend on the step being small enough: the step only
 * sets how much work is done. Brackets that cannot be proved change-free
 * within the evaluation budget are reported (`exhausted`) rather than
 * silently dropped.
 */

export type Key = string | number;

export interface ScanField<S> {
  readonly id: string;
  /** Initial bracket width, seconds. */
  readonly stepSec: number;
  sample(t: number): S;
  key(s: S): Key;
  /** True when no change can occur between the two samples (keys are already equal). */
  excludes(a: S, b: S, dtDays: number): boolean;
}

export interface Crossing {
  readonly field: string;
  /** Last instant verified to carry `from` (UTC seconds). */
  readonly before: number;
  /** First instant verified to carry `to`. */
  readonly after: number;
  readonly from: Key;
  readonly to: Key;
}

export interface ScanResult {
  readonly crossings: Crossing[];
  /** Brackets abandoned because the budget ran out (should be empty). */
  readonly exhausted: number;
}

/** Default bisection tolerance: 1 ms, far inside the 1 s the brief asks for. */
export const DEFAULT_TOL_SEC = 0.001;
/** Bracket tests per field before giving up; a normal day needs a few hundred. */
export const DEFAULT_BUDGET = 200_000;

export function scanField<S>(
  f: ScanField<S>,
  t0: number,
  t1: number,
  tolSec = DEFAULT_TOL_SEC,
  budget = DEFAULT_BUDGET,
): ScanResult {
  const crossings: Crossing[] = [];
  if (!(t1 > t0)) return { crossings, exhausted: 0 };
  let left = budget;
  let exhausted = 0;
  const n = Math.max(1, Math.ceil((t1 - t0) / f.stepSec));
  // Explicit stack (depth-first, left to right) keeps crossings in time order.
  const stack: [number, S, Key, number, S, Key][] = [];
  let prevT = t0;
  let prevS = f.sample(t0);
  let prevK = f.key(prevS);
  const brackets: [number, S, Key, number, S, Key][] = [];
  for (let i = 1; i <= n; i++) {
    const t = i === n ? t1 : t0 + ((t1 - t0) * i) / n;
    const s = f.sample(t);
    const k = f.key(s);
    brackets.push([prevT, prevS, prevK, t, s, k]);
    prevT = t;
    prevS = s;
    prevK = k;
  }
  for (const br of brackets) {
    stack.push(br);
    while (stack.length > 0) {
      const top = stack.pop();
      if (top === undefined) break;
      const [a, sa, ka, b, sb, kb] = top;
      if (ka === kb && f.excludes(sa, sb, (b - a) / 86400)) continue;
      if (b - a <= tolSec) {
        if (ka !== kb) crossings.push({ field: f.id, before: a, after: b, from: ka, to: kb });
        continue;
      }
      if (--left < 0) {
        exhausted++;
        continue;
      }
      const m = (a + b) / 2;
      const sm = f.sample(m);
      const km = f.key(sm);
      stack.push([m, sm, km, b, sb, kb]);
      stack.push([a, sa, ka, m, sm, km]);
    }
  }
  return { crossings, exhausted };
}

/**
 * Same-field crossings closer than this are one numerical event: near a
 * station the Moshier speed (numerically differentiated) is ~1e-9 deg/day of
 * noise, so the retrograde flag can flicker several times within a second.
 * Genuine changes of one field are much further apart (the closest are
 * dasha-current PD changes, >= ~54 s).
 *
 * Caveat: beyond +-66 deg latitude the ascendant can cross a boundary and come
 * back within 5 s (no ascendant-rate bound there); such a sub-5 s
 * cross-and-return of a lagna field is dropped as flicker. Those windows are
 * already flagged HIGH_LATITUDE (segment.ts).
 */
export const DEBOUNCE_SEC = 5;

/**
 * Merges runs of crossings (of one field, in time order) separated by less
 * than `gapSec` into one crossing from the first `from` to the last `to`; a
 * run that ends where it started is dropped. Returns the crossings and how
 * many raw crossings were merged away.
 */
export function debounce(
  crossings: readonly Crossing[],
  gapSec = DEBOUNCE_SEC,
): { crossings: Crossing[]; merged: number } {
  const out: Crossing[] = [];
  let merged = 0;
  let run: Crossing[] = [];
  const flush = (): void => {
    const first = run[0];
    const last = run[run.length - 1];
    if (first === undefined || last === undefined) return;
    if (run.length === 1) out.push(first);
    else {
      merged += run.length;
      if (first.from !== last.to) {
        out.push({ ...first, after: last.after, to: last.to });
        merged--;
      }
    }
    run = [];
  };
  for (const c of crossings) {
    const prev = run[run.length - 1];
    if (prev !== undefined && c.before - prev.after >= gapSec) flush();
    run.push(c);
  }
  flush();
  return { crossings: out, merged };
}
