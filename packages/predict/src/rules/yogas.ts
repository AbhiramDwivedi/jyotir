/**
 * Shared yoga access for the rules (docs/handoff/yogas-in-readings.md, unit U1). The rules read
 * the same yoga findings as the "Yogas in your chart" section (yogas/detect.ts), detected once
 * per FactsView. This module imports nothing from ./common.ts, so common.ts may import it.
 */
import type { Graha, HouseNumber } from '@jyotir/engine';
import type { FactsView, Insufficient } from '../types.js';
import { insufficient } from '../types.js';
import { detectYogas } from '../yogas/detect.js';
import type { YogaFinding } from '../yogas/types.js';

const FOUND = new WeakMap<FactsView, readonly YogaFinding[]>();

/** Every yoga of one time segment: `detectYogas`, memoised per view. */
export function yogasOf(view: FactsView): readonly YogaFinding[] {
  const hit = FOUND.get(view);
  if (hit !== undefined) return hit;
  const found = detectYogas(view);
  FOUND.set(view, found);
  return found;
}

/**
 * The classical neecha bhanga of `g` (catalog id `neecha-bhanga`, Phaladipika 7.26): `g` in its
 * debilitation sign, and the lord of that sign or of its exaltation sign in a kendra from the
 * lagna or the Moon. The popular variant (`neecha-bhanga-popular`) is never returned. Without
 * the birth time only the Moon's kendras are checked, as in the yogas section ('partial').
 */
export function classicalNeechaBhanga(view: FactsView, g: Graha): YogaFinding | undefined {
  return yogasOf(view).find((f) => f.id === 'neecha-bhanga' && f.key === `neecha-bhanga:${g}`);
}

const DUSTHANA: readonly HouseNumber[] = [6, 8, 12];
const NODES: readonly Graha[] = ['Rahu', 'Ketu'];

/**
 * The strength gate of a yoga-forming graha (docs/handoff/yogas-in-readings.md, decision 4):
 * not debilitated unless the debilitation is classically cancelled, not combust, not in the
 * 6th, 8th or 12th from the lagna, and at or above its Shadbala minimum (ADR 0013). A failed
 * condition that is known gives false even when another is unknown. Without the lagna, or
 * without Shadbala, the gate is insufficient (TIME_UNKNOWN, or FACT_NOT_COMPUTED when the time
 * is known but the facts carry no strength). Rahu and Ketu have no Shadbala, so that condition
 * does not apply to them.
 */
export function strongYogaGraha(view: FactsView, g: Graha): boolean | Insufficient {
  const p = view.planet(g);
  if (p.combust) return false;
  const node = NODES.includes(g);
  const sb = node ? undefined : view.shadbala(g);
  if (sb !== undefined && !sb.meetsMinimum) return false;
  const house = view.houseOf('lagna', g);
  if (house === undefined) return insufficient('TIME_UNKNOWN', ['lagnaFrame']);
  if (DUSTHANA.includes(house)) return false;
  // The lagna is known here, so the cancellation is checked from both the lagna and the Moon.
  if (p.dignity === 'debilitated' && classicalNeechaBhanga(view, g) === undefined) return false;
  if (!node && sb === undefined)
    return insufficient(view.timeKnown ? 'FACT_NOT_COMPUTED' : 'TIME_UNKNOWN', [
      'strength.shadbala',
    ]);
  return true;
}
