/**
 * The chart part of the reasoning trace: the placements a reading rests on, each graha's role
 * for this lagna (lordship, functional nature, strength, aspects), the running periods, and how
 * close the key points are to changing with the birth time.
 */
import { GRAHAS, NAKSHATRAS, SIGNS } from '@jyotir/engine';
import type { FullFacts, SignIndex } from '@jyotir/engine';
import { snapshotAt, valueAt } from '../facts/segments.js';
import { factsView } from '../facts/view.js';
import { functionalNature, yogakarakas } from '../functional-nature/index.js';
import {
  TRACE_SCHEMA,
  type ChartTrace,
  type DashaTrace,
  type GrahaTrace,
  type Sensitivity,
  type TraceConventions,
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

/**
 * Distances from a longitude to the edges of one division, as the sensitivity of a point that
 * moves `rateDegPerMin` (signed: negative when retrograde).
 */
function edge(
  point: Sensitivity['point'],
  boundary: Sensitivity['boundary'],
  lon: number,
  rateDegPerMin: number,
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
  const becomes = name((idx + (forward ? 1 : -1)) % count);
  // A direct point reaches the edge ahead of it later; a retrograde one, earlier.
  const later = forward === rateDegPerMin > 0;
  const minutes = deg / speed;
  return {
    point,
    boundary,
    value,
    degToEdge: round(deg),
    minutes: round(minutes, 1),
    becomes,
    ifBorn: later ? 'later' : 'earlier',
    fragile: minutes < FRAGILE_MINUTES,
  };
}

/** Sensitivity of the lagna (sign, nakshatra, navamsa), the Moon, the Sun, and any graha near a sign edge. */
export function sensitivity(facts: FullFacts, statedMs: number): Sensitivity[] {
  const out: Sensitivity[] = [];
  const lf = facts.lagnaFrame ? valueAt(facts.lagnaFrame, statedMs) : undefined;
  if (lf && facts.ascendantRate !== undefined) {
    const rate = facts.ascendantRate / 1440;
    for (const b of ['sign', 'nakshatra', 'navamsa'] as const) {
      const s = edge('Lagna', b, lf.lagna.lon, rate);
      if (s) out.push(s);
    }
  }
  for (const g of GRAHAS) {
    const p = valueAt(facts.planets[g], statedMs);
    const rate = p.speed / 1440;
    const kinds: readonly Sensitivity['boundary'][] =
      g === 'Moon' ? ['sign', 'nakshatra', 'navamsa'] : ['sign'];
    for (const b of kinds) {
      const s = edge(g, b, p.lon, rate);
      if (!s) continue;
      if (g === 'Moon' || g === 'Sun' || s.minutes < OTHER_GRAHA_MINUTES) out.push(s);
    }
  }
  return out;
}

const houseFrom = (lagna: SignIndex, s: number): number => ((((s - lagna) % 12) + 12) % 12) + 1;

export function grahaTraces(facts: FullFacts, statedMs: number): GrahaTrace[] {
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
    };
  });
}

export function dashaNow(facts: FullFacts, statedMs: number): DashaTrace[] {
  const cur = valueAt(facts.dasha.currentAsOf, statedMs);
  return cur.map((p) => ({
    level: p.level,
    lord: p.lord,
    start: day(p.start.earliest),
    end: day(p.end.latest),
  }));
}

/** The chart trace at the stated birth instant. */
export function chartTrace(facts: FullFacts): ChartTrace {
  const statedMs = Date.parse(facts.resolved.utc);
  const lf = facts.lagnaFrame ? valueAt(facts.lagnaFrame, statedMs) : undefined;
  const d9 = snapshotAt(facts, statedMs).vargas.D9;
  const windowMinutes = round(facts.uncertainty.durationSec / 60, 1);
  const yks = lf ? yogakarakas(lf.lagna.sign) : [];
  return {
    schema: TRACE_SCHEMA,
    conventions: conventions(facts),
    birthTime: {
      accuracy: lf === undefined ? 'unknown' : windowMinutes > 0 ? 'window' : 'exact',
      windowMinutes,
    },
    ...(lf
      ? {
          lagna: {
            sign: sign(lf.lagna.sign),
            deg: round(lf.lagna.degInSign),
            nakshatra: nak(lf.lagna.nakshatra),
            pada: lf.lagna.pada,
            lord: lf.houses[0].lord,
            ...(d9?.lagnaSign !== undefined ? { navamsa: sign(d9.lagnaSign) } : {}),
          },
        }
      : {}),
    sensitivity: sensitivity(facts, statedMs),
    grahas: grahaTraces(facts, statedMs),
    ...(yks.length > 0 ? { yogakarakas: [...yks] } : {}),
    dashaNow: dashaNow(facts, statedMs),
  };
}
