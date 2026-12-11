/**
 * The chart part of the reasoning trace: the placements a reading rests on, each graha's role
 * for this lagna (lordship, functional nature, strength, aspects), the running periods, and how
 * close the key points are to changing with the birth time.
 */
import { GRAHAS, NAKSHATRAS, SIGNS } from '@jyotir/engine';
import type { BoundaryKind, FullFacts, SignIndex } from '@jyotir/engine';
import { snapshotAt, valueAt } from '../facts/segments.js';
import { factsView } from '../facts/view.js';
import { functionalNature, yogakarakas } from '../functional-nature/index.js';
import {
  TRACE_SCHEMA,
  type BirthWarning,
  type ChartTrace,
  type DashaTrace,
  type GrahaTrace,
  type Sensitivity,
  type TraceConventions,
  type TraceDetail,
  type WindowChange,
} from './types.js';

const sign = (i: number): string => SIGNS[((i % 12) + 12) % 12] ?? `sign ${String(i)}`;
const nak = (i: number): string => NAKSHATRAS[((i % 27) + 27) % 27] ?? `nakshatra ${String(i)}`;
export const round = (x: number, places = 2): number => {
  const k = 10 ** places;
  return Math.round(x * k) / k;
};
const day = (iso: string): string => iso.slice(0, 10);

const NAK_SPAN = 360 / 27;
const NAV_SPAN = 360 / 108;
/** Below this many minutes of birth time a point counts as fragile. */
export const FRAGILE_MINUTES = 15;
/** Grahas other than the Lagna, Moon and Sun are listed only when a sign change is this close. */
const OTHER_GRAHA_MINUTES = 240;

export function conventions(facts: FullFacts): TraceConventions {
  const p = facts.provenance as FullFacts['provenance'] & { contentVersion?: string };
  return {
    zodiac: 'sidereal',
    ayanamsa: p.ayanamsa,
    ephemeris: p.ephemeris,
    houses: 'whole-sign',
    nodes: p.node,
    dasha: 'vimshottari',
    profile: p.profile,
    engineVersion: p.engineVersion,
    swissEphemeris: p.seVersion,
    ...(p.contentVersion !== undefined ? { contentVersion: p.contentVersion } : {}),
  };
}

/** How far the given birth-time window reaches before and after the stated instant, in minutes. */
export interface TimeWindow {
  readonly beforeMin: number;
  readonly afterMin: number;
}

export function timeWindow(facts: FullFacts, statedMs: number): TimeWindow {
  const [from, to] = facts.uncertainty.window;
  return {
    beforeMin: Math.max(0, (statedMs - Date.parse(from)) / 60_000),
    afterMin: Math.max(0, (Date.parse(to) - statedMs) / 60_000),
  };
}

/**
 * Distances from a longitude to the edges of one division, as the sensitivity of a point that
 * moves `rateDegPerMin` (signed: negative when retrograde). Reports the nearer edge; the window
 * is ambiguous when it reaches either edge.
 */
function edge(
  point: Sensitivity['point'],
  boundary: Sensitivity['boundary'],
  lon: number,
  rateDegPerMin: number,
  win: TimeWindow,
): Sensitivity | undefined {
  const span = boundary === 'sign' ? 30 : boundary === 'nakshatra' ? NAK_SPAN : NAV_SPAN;
  const norm = ((lon % 360) + 360) % 360;
  const idx = Math.floor(norm / span + 1e-12);
  const into = norm - idx * span;
  const toStart = into;
  const toEnd = span - into;
  const forward = toEnd <= toStart;
  const deg = forward ? toEnd : toStart;
  const speed = Math.abs(rateDegPerMin);
  if (speed === 0) return undefined;
  const count = boundary === 'nakshatra' ? 27 : 12;
  const name = (i: number): string => (boundary === 'nakshatra' ? nak(i) : sign(i));
  const value = name(idx % count);
  const becomes = name((idx + (forward ? 1 : -1) + count) % count);
  // A direct point reaches the edge ahead of it later; a retrograde one, earlier.
  const later = forward === rateDegPerMin > 0;
  const minutes = deg / speed;
  // Minutes to the edge reached by a later birth time, and to the one reached by an earlier.
  const aheadLater = rateDegPerMin > 0 ? toEnd / speed : toStart / speed;
  const behindEarlier = rateDegPerMin > 0 ? toStart / speed : toEnd / speed;
  return {
    point,
    boundary,
    value,
    degToEdge: round(deg),
    minutes: round(minutes, 1),
    becomes,
    ifBorn: later ? 'later' : 'earlier',
    fragile: minutes < FRAGILE_MINUTES,
    ambiguous: aheadLater <= win.afterMin || behindEarlier <= win.beforeMin,
  };
}

/** Sensitivity of the lagna (sign, nakshatra, navamsa), the Moon, the Sun, and any graha near a sign edge. */
export function sensitivity(facts: FullFacts, statedMs: number): Sensitivity[] {
  const out: Sensitivity[] = [];
  const win = timeWindow(facts, statedMs);
  const lf = facts.lagnaFrame ? valueAt(facts.lagnaFrame, statedMs) : undefined;
  if (lf && facts.ascendantRate !== undefined) {
    const rate = facts.ascendantRate / 1440;
    for (const b of ['sign', 'nakshatra', 'navamsa'] as const) {
      const s = edge('Lagna', b, lf.lagna.lon, rate, win);
      if (s) out.push(s);
    }
  }
  for (const g of GRAHAS) {
    const p = valueAt(facts.planets[g], statedMs);
    const rate = p.speed / 1440;
    const kinds: readonly Sensitivity['boundary'][] =
      g === 'Moon' ? ['sign', 'nakshatra', 'navamsa'] : ['sign'];
    for (const b of kinds) {
      const s = edge(g, b, p.lon, rate, win);
      if (!s) continue;
      if (g === 'Moon' || g === 'Sun' || s.minutes < OTHER_GRAHA_MINUTES) out.push(s);
    }
  }
  return out;
}

/** The engine's boundary events inside the window, looked up by kind and point. */
export interface WindowEvents {
  has(kind: BoundaryKind, point?: string): boolean;
}

export function windowEvents(facts: FullFacts): WindowEvents {
  const seen = new Set<string>();
  for (const c of facts.changes) {
    seen.add(c.kind);
    if (c.graha !== undefined) seen.add(`${c.kind}|${c.graha}`);
  }
  return {
    has: (kind, point) => seen.has(point === undefined ? kind : `${kind}|${point}`),
  };
}

/** Boundary kinds a reader of the chart needs; the full trace lists every change. */
const KEY_CHANGES: ReadonlySet<string> = new Set<BoundaryKind>([
  'lagna-sign',
  'moon-sign',
  'moon-nakshatra',
  'moon-pada',
  'navamsa-sign',
  'saptamsa-sign',
  'dasamsa-sign',
  'planet-sign',
  'planet-nakshatra',
  'retrograde',
  'combustion',
  'dignity',
  'dasha-lord',
  'dasha-current',
]);

export function windowChanges(facts: FullFacts, detail: TraceDetail): WindowChange[] {
  return facts.changes
    .filter((c) => detail === 'full' || KEY_CHANGES.has(c.kind))
    .map((c) => ({
      kind: c.kind,
      ...(c.graha !== undefined ? { point: c.graha } : {}),
      at: c.atLocal.slice(11, 16),
      from: c.from,
      to: c.to,
    }));
}

const houseFrom = (lagna: SignIndex, s: number): number => ((((s - lagna) % 12) + 12) % 12) + 1;

export function grahaTraces(facts: FullFacts, statedMs: number): GrahaTrace[] {
  const ev = windowEvents(facts);
  const lagnaMoves = ev.has('lagna-sign');
  const snap = snapshotAt(facts, statedMs);
  const view = factsView(snap);
  const lf = snap.lagnaFrame;
  const d9 = snap.vargas.D9;
  const lagnaSign = lf?.lagna.sign;
  return GRAHAS.map((g): GrahaTrace => {
    const p = snap.planets[g];
    const fn = lagnaSign === undefined ? undefined : functionalNature(lagnaSign, g);
    const sb = view.shadbala(g);
    const conj = view.conjunctWith(g);
    const by = view.aspectorsOfGraha(g);
    const rules = lf?.lordship[g] ?? [];
    const aspHouses =
      lagnaSign === undefined
        ? []
        : [
            ...new Set(
              snap.aspects
                .filter((a) => a.from === g && a.target.kind === 'sign')
                .map((a) => (a.target.kind === 'sign' ? houseFrom(lagnaSign, a.target.sign) : 0)),
            ),
          ].sort((a, b) => a - b);
    const yk = lagnaSign !== undefined && yogakarakas(lagnaSign).includes(g);
    return {
      graha: g,
      sign: sign(p.sign),
      deg: round(p.degInSign),
      ...(lf ? { house: lf.planetHouses[g] } : {}),
      nakshatra: nak(p.nakshatra),
      pada: p.pada,
      ...(d9 ? { navamsa: sign(d9.signs[g]) } : {}),
      dignity: p.dignity.state,
      ...(p.retro ? { retro: true as const } : {}),
      ...(p.combust ? { combust: true as const } : {}),
      ...(d9?.vargottama.includes(g) ? { vargottama: true as const } : {}),
      ...(rules.length > 0 ? { rules: [...rules] } : {}),
      ...(fn
        ? {
            functional: {
              class: fn.class,
              ...(yk ? { yogakaraka: true as const } : {}),
              ...(fn.maraka ? { maraka: true as const } : {}),
              why: [...fn.reasons],
            },
          }
        : {}),
      ...(sb
        ? { strength: { rupas: sb.rupas, required: sb.requiredRupas, strong: sb.meetsMinimum } }
        : {}),
      ...(conj.length > 0 ? { conjunct: [...conj] } : {}),
      ...(by.length > 0 ? { aspectedBy: [...by] } : {}),
      ...(aspHouses.length > 0 ? { aspectsHouses: aspHouses } : {}),
      ambiguous: grahaAmbiguity(ev, g, lagnaMoves),
    };
  });
}

function grahaAmbiguity(ev: WindowEvents, g: string, lagnaMoves: boolean): GrahaTrace['ambiguous'] {
  const moon = g === 'Moon';
  const signMoves = moon ? ev.has('moon-sign') : ev.has('planet-sign', g);
  const nakMoves = moon ? ev.has('moon-nakshatra') : ev.has('planet-nakshatra', g);
  return {
    sign: signMoves,
    nakshatra: nakMoves,
    pada: moon ? nakMoves || ev.has('moon-pada') : nakMoves,
    navamsa: ev.has('navamsa-sign', g),
    house: lagnaMoves || signMoves,
    dignity: ev.has('dignity', g),
    retro: ev.has('retrograde', g),
  };
}

export function dashaNow(facts: FullFacts, statedMs: number): DashaTrace[] {
  const cur = valueAt(facts.dasha.currentAsOf, statedMs);
  const moves = facts.dasha.currentAsOf.length > 1;
  return cur.map((p) => ({
    level: p.level,
    lord: p.lord,
    start: day(p.start.earliest),
    end: day(p.end.latest),
    ambiguous:
      moves &&
      facts.dasha.currentAsOf.some((seg) =>
        seg.value.some((q) => q.level === p.level && q.lord !== p.lord),
      ),
  }));
}

/** Lagna or Moon this close to a sign edge, in minutes of birth time, earns a warning. */
const LAGNA_WARN_MINUTES = 30;
/** The Moon this close to a sign or nakshatra edge, in degrees (about two hours), earns one. */
const MOON_WARN_DEG = 1;
/** Water signs (Cancer, Scorpio, Pisces) end at a gandanta junction; fire signs begin at one. */
const WATER = new Set([3, 7, 11]);
const FIRE = new Set([0, 4, 8]);
const PADA = 360 / 108;

const fmtMin = (m: number): string =>
  m < 1
    ? 'under a minute'
    : m < 120
      ? `${String(Math.round(m))} minutes`
      : `${String(round(m / 60, 1))} hours`;

/** Warnings a reader should pass on: points near an edge, Moon in gandanta, a window that crosses an edge. */
export function birthWarnings(
  facts: FullFacts,
  statedMs: number,
  sens: readonly Sensitivity[],
): BirthWarning[] {
  const out: BirthWarning[] = [];
  const find = (point: string, b: Sensitivity['boundary']): Sensitivity | undefined =>
    sens.find((x) => x.point === point && x.boundary === b);
  const lagnaSign = find('Lagna', 'sign');
  if (lagnaSign && (lagnaSign.minutes < LAGNA_WARN_MINUTES || lagnaSign.ambiguous))
    out.push({
      code: 'lagna-near-sign-edge',
      point: 'Lagna',
      text: `The Lagna is ${lagnaSign.value} ${String(lagnaSign.degToEdge)} degrees from its edge; a birth ${fmtMin(lagnaSign.minutes)} ${lagnaSign.ifBorn} gives ${lagnaSign.becomes} Lagna.`,
      minutes: lagnaSign.minutes,
      degToEdge: lagnaSign.degToEdge,
      ambiguous: lagnaSign.ambiguous,
    });
  const lagnaNav = find('Lagna', 'navamsa');
  if (lagnaNav && (lagnaNav.fragile || lagnaNav.ambiguous))
    out.push({
      code: 'navamsa-lagna-near-edge',
      point: 'Lagna',
      text: `The navamsa lagna is ${lagnaNav.value}; a birth ${fmtMin(lagnaNav.minutes)} ${lagnaNav.ifBorn} gives ${lagnaNav.becomes}, so findings from the navamsa (D9) depend on the exact minute of birth.`,
      minutes: lagnaNav.minutes,
      degToEdge: lagnaNav.degToEdge,
      ambiguous: lagnaNav.ambiguous,
    });
  for (const b of ['sign', 'nakshatra'] as const) {
    const m = find('Moon', b);
    if (m && (m.degToEdge < MOON_WARN_DEG || m.ambiguous))
      out.push({
        code: b === 'sign' ? 'moon-near-sign-edge' : 'moon-near-nakshatra-edge',
        point: 'Moon',
        text: `The Moon is ${String(m.degToEdge)} degrees from leaving ${m.value}; a birth ${fmtMin(m.minutes)} ${m.ifBorn} gives ${m.becomes}${b === 'nakshatra' ? ', which changes the dasha balance at birth' : ''}.`,
        minutes: m.minutes,
        degToEdge: m.degToEdge,
        ambiguous: m.ambiguous,
      });
  }
  const moon = valueAt(facts.planets.Moon, statedMs);
  const lon = ((moon.lon % 360) + 360) % 360;
  const signIdx = Math.floor(lon / 30);
  const into = lon - signIdx * 30;
  const toJunction = WATER.has(signIdx) ? 30 - into : FIRE.has(signIdx) ? into : Infinity;
  if (toJunction <= PADA) {
    const water = WATER.has(signIdx);
    const pair = water ? [sign(signIdx), sign(signIdx + 1)] : [sign(signIdx - 1), sign(signIdx)];
    out.push({
      code: 'moon-gandanta',
      point: 'Moon',
      text: `The Moon is in gandanta: the ${water ? 'last' : 'first'} pada of ${sign(signIdx)}, ${String(round(toJunction))} degrees from the ${pair.join('-')} junction, which tradition treats as a sensitive birth.`,
      degToEdge: round(toJunction),
      ambiguous: find('Moon', 'sign')?.ambiguous ?? false,
    });
  }
  const crossing = windowChanges(facts, 'compact').filter(
    (c) =>
      ['lagna-sign', 'moon-sign', 'moon-nakshatra', 'navamsa-sign'].includes(c.kind) &&
      (c.kind !== 'navamsa-sign' || c.point === 'Lagna'),
  );
  for (const c of crossing)
    out.push({
      code: 'window-crosses-boundary',
      point: c.kind === 'lagna-sign' || c.point === 'Lagna' ? 'Lagna' : 'Moon',
      text: `Inside the given birth-time window, ${c.kind === 'navamsa-sign' ? 'the navamsa lagna' : c.kind === 'lagna-sign' ? 'the Lagna' : c.kind === 'moon-sign' ? 'the Moon sign' : 'the Moon nakshatra'} changes from ${c.from} to ${c.to} at ${c.at}.`,
      ambiguous: true,
    });
  return out;
}

/** The chart trace at the stated birth instant. */
export function chartTrace(facts: FullFacts): ChartTrace {
  const statedMs = Date.parse(facts.resolved.utc);
  const lf = facts.lagnaFrame ? valueAt(facts.lagnaFrame, statedMs) : undefined;
  const d9 = snapshotAt(facts, statedMs).vargas.D9;
  const windowMinutes = round(facts.uncertainty.durationSec / 60, 1);
  const yks = lf ? yogakarakas(lf.lagna.sign) : [];
  const sens = sensitivity(facts, statedMs);
  const ev = windowEvents(facts);
  const changes = windowChanges(facts, 'compact');
  return {
    schema: TRACE_SCHEMA,
    conventions: conventions(facts),
    birthTime: {
      accuracy: lf === undefined ? 'unknown' : windowMinutes > 0 ? 'window' : 'exact',
      windowMinutes,
      ...(changes.length > 0 ? { changes } : {}),
    },
    warnings: birthWarnings(facts, statedMs, sens),
    ...(lf
      ? {
          lagna: {
            sign: sign(lf.lagna.sign),
            deg: round(lf.lagna.degInSign),
            nakshatra: nak(lf.lagna.nakshatra),
            pada: lf.lagna.pada,
            lord: lf.houses[0].lord,
            ...(d9?.lagnaSign !== undefined ? { navamsa: sign(d9.lagnaSign) } : {}),
            ambiguous: {
              sign: ev.has('lagna-sign'),
              nakshatra:
                sens.find((x) => x.point === 'Lagna' && x.boundary === 'nakshatra')?.ambiguous ??
                false,
              navamsa: ev.has('navamsa-sign', 'Lagna'),
            },
          },
        }
      : {}),
    sensitivity: sens,
    grahas: grahaTraces(facts, statedMs),
    ...(yks.length > 0 ? { yogakarakas: [...yks] } : {}),
    dashaNow: dashaNow(facts, statedMs),
  };
}
