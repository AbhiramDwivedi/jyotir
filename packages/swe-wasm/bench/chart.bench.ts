/**
 * Baseline timings for one chart's worth of ephemeris calls (plan section 12). Not gated in CI.
 * Run: pnpm --filter @jyotir/swe-wasm bench
 */
import { bench, describe } from 'vitest';
import { Body, loadSwe, type BodyId } from '../src/index.js';

const swe = await loadSwe();
const CHART_BODIES: readonly BodyId[] = [
  Body.SUN,
  Body.MOON,
  Body.MARS,
  Body.MERCURY,
  Body.JUPITER,
  Body.VENUS,
  Body.SATURN,
  Body.MEAN_NODE,
  Body.TRUE_NODE,
];

function chart(jd: number, lat: number, lon: number): number {
  let acc = 0;
  for (const b of CHART_BODIES) {
    const r = swe.calcUt(jd, b, { sidereal: true });
    if (r.ok) acc += r.value.lon;
  }
  const h = swe.housesEx(jd, { lat, lon }, 'W', { sidereal: true });
  if (h.ok) acc += h.value.ascendant;
  return acc;
}

describe('swe-wasm chart', () => {
  bench('1 chart: 9 calcUt + housesEx', () => {
    chart(2460310.5 + Math.random(), 28.6, 77.2);
  });

  bench(
    '1,000 charts',
    () => {
      for (let i = 0; i < 1000; i++)
        chart(2378496.5 + i * 109.6, -60 + (i % 120), -180 + (i % 360));
    },
    { iterations: 10 },
  );
});
