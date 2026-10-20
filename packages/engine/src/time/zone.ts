/**
 * Offset resolution on a bundled tzdata ZoneTable (ADR 0006): UTC -> local
 * type, and local wall time -> every UTC instant that shows it (0 = gap,
 * 1 = normal, 2 = fold).
 */
import type { ZoneTable, ZoneType } from '@jyotir/tzdata';

/** Local-time type in force at a UTC instant (seconds since 1970). */
export function typeAtUtc(table: ZoneTable, utcSec: number): ZoneType {
  const tr = table.transitions;
  let lo = 0;
  let hi = tr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((tr[mid] ?? Infinity) <= utcSec) lo = mid + 1;
    else hi = mid;
  }
  const ti = lo === 0 ? table.initial : (table.typeIndex[lo - 1] ?? table.initial);
  const ty = table.types[ti];
  if (!ty) throw new Error(`zone ${table.name}: bad type index ${String(ti)}`);
  return ty;
}

export interface Candidate {
  readonly utcSec: number;
  readonly type: ZoneType;
}

export type LocalResolution =
  | { readonly kind: 'unique'; readonly at: Candidate }
  /** Wall time shown twice (clocks set back): earlier and later instants. */
  | { readonly kind: 'fold'; readonly earlier: Candidate; readonly later: Candidate }
  /**
   * Wall time never shown (clocks set forward over it). `earlier` reads the
   * wall time with the offset in force after the transition, giving an
   * instant before it; `later` reads it with the offset before the
   * transition, giving an instant after it. Same as RFC 9557 / Temporal
   * disambiguation 'earlier' / 'later'.
   */
  | {
      readonly kind: 'gap';
      readonly transitionUtc: number;
      readonly before: ZoneType;
      readonly after: ZoneType;
      readonly earlier: Candidate;
      readonly later: Candidate;
    };

/** Widest offset span any table holds (LMT reaches about +-15:56). */
const SPAN = 16 * 3600;

/** All UTC instants whose local rendering is `localSec` (wall seconds since 1970). */
export function resolveLocal(table: ZoneTable, localSec: number): LocalResolution {
  const tr = table.transitions;
  // segments: [start, end) with a type; segment 0 starts at -Infinity
  const segStart = (k: number): number => (k === 0 ? -Infinity : (tr[k - 1] ?? Infinity));
  const segEnd = (k: number): number => tr[k] ?? Infinity;
  const segType = (k: number): ZoneType => {
    const ti = k === 0 ? table.initial : (table.typeIndex[k - 1] ?? table.initial);
    const ty = table.types[ti];
    if (!ty) throw new Error(`zone ${table.name}: bad type index ${String(ti)}`);
    return ty;
  };
  // first segment that can contain localSec - SPAN
  let lo = 0;
  let hi = tr.length;
  while (lo < hi) {
    const mid = (lo + hi) >>> 1;
    if ((tr[mid] ?? Infinity) <= localSec - SPAN) lo = mid + 1;
    else hi = mid;
  }
  const found: Candidate[] = [];
  let k = lo;
  for (; k <= tr.length && segStart(k) <= localSec + SPAN; k++) {
    const type = segType(k);
    const u = localSec - type.offsetSec;
    if (u >= segStart(k) && u < segEnd(k)) found.push({ utcSec: u, type });
  }
  const [first, ...rest] = found;
  const last = rest[rest.length - 1];
  if (first && !last) return { kind: 'unique', at: first };
  if (first && last) return { kind: 'fold', earlier: first, later: last };
  // gap: the transition T with T + before <= localSec < T + after
  for (let j = lo; j < tr.length; j++) {
    const t = tr[j] ?? Infinity;
    const before = segType(j);
    const after = segType(j + 1);
    if (t + before.offsetSec <= localSec && localSec < t + after.offsetSec) {
      return {
        kind: 'gap',
        transitionUtc: t,
        before,
        after,
        earlier: { utcSec: localSec - after.offsetSec, type: before },
        later: { utcSec: localSec - before.offsetSec, type: after },
      };
    }
  }
  throw new Error(`zone ${table.name}: no resolution for local ${String(localSec)}`);
}

/** First UTC instant whose local wall time is >= localSec (start of a local day, etc.). */
export function firstInstantAtOrAfter(table: ZoneTable, localSec: number): number {
  const r = resolveLocal(table, localSec);
  if (r.kind === 'unique') return r.at.utcSec;
  if (r.kind === 'fold') return r.earlier.utcSec;
  return r.transitionUtc;
}
