/** Wrapper behaviour: Moshier assertion, error results, plain-value API, properties. */
import fc from 'fast-check';
import { beforeAll, describe, expect, it } from 'vitest';
import createSweModule, { type SweModule } from '../artifact/swe.mjs';
import {
  Body,
  SE_GREG_CAL,
  SE_SIDM_RAMAN,
  SEFLG_MOSEPH,
  SEFLG_SPEED,
  SEFLG_SWIEPH,
  loadSwe,
  type BodyId,
  type Swe,
} from '../src/index.js';
import { wrapModule } from '../src/swe.js';
import { unwrap } from './helpers.js';

const JD_1800 = 2378496.5;
const JD_2100 = 2488069.5;
const BODIES: readonly BodyId[] = Object.values(Body);

let real: SweModule;
let swe: Swe;
beforeAll(async () => {
  real = await createSweModule();
  swe = await loadSwe();
});

describe('wrapper', () => {
  it('reports the pinned SE version and planet names', () => {
    expect(swe.version()).toBe('2.10.03');
    expect(swe.planetName(Body.SUN)).toBe('Sun');
    expect(swe.planetName(Body.MEAN_NODE)).toBe('mean Node');
  });

  it('returns MOSHIER_NOT_USED when SE reports another ephemeris, never a silent fallback', () => {
    const fake: SweModule = Object.create(real) as SweModule;
    fake._swe_calc_ut = () => SEFLG_SWIEPH | SEFLG_SPEED;
    const r = wrapModule(fake).calcUt(2451545, Body.SUN, { sidereal: true });
    expect(r.ok).toBe(false);
    expect(r.diagnostics[0]?.code).toBe('MOSHIER_NOT_USED');
  });

  it('returns SE_ERROR with the SE message when swe_calc_ut fails', () => {
    const fake: SweModule = Object.create(real) as SweModule;
    fake._swe_calc_ut = () => -1;
    const r = wrapModule(fake).calcUt(2451545, Body.SUN, { sidereal: false });
    expect(r.ok).toBe(false);
    expect(r.diagnostics[0]?.code).toBe('SE_ERROR');
  });

  it('rejects non-finite input as INVALID_INPUT', () => {
    const r = swe.calcUt(Number.NaN, Body.SUN, { sidereal: false });
    expect(r.ok).toBe(false);
    expect(r.diagnostics[0]?.code).toBe('INVALID_INPUT');
  });

  it('reports Moshier in the returned flags', () => {
    const p = unwrap(swe.calcUt(2451545, Body.MOON, { sidereal: true }));
    expect(p.iflag & SEFLG_MOSEPH).toBe(SEFLG_MOSEPH);
  });

  it('applies Lahiri inside each sidereal call (tropical - sidereal = ayanamsa)', () => {
    const jd = 2460310.5;
    const trop = unwrap(swe.calcUt(jd, Body.MARS, { sidereal: false }));
    const sid = unwrap(swe.calcUt(jd, Body.MARS, { sidereal: true }));
    const aya = unwrap(swe.ayanamsaExUt(jd)).ayanamsa;
    expect(Math.abs(((trop.lon - sid.lon + 360) % 360) - aya)).toBeLessThan(1e-6);
  });

  it('sidMode: Raman shifts sidereal positions by the ayanamsa difference; default stays Lahiri', () => {
    const jd = 2460310.5;
    const lahiri = unwrap(swe.calcUt(jd, Body.MARS, { sidereal: true }));
    const raman = unwrap(swe.calcUt(jd, Body.MARS, { sidereal: true, sidMode: SE_SIDM_RAMAN }));
    const ayaL = unwrap(swe.ayanamsaExUt(jd)).ayanamsa;
    const ayaR = unwrap(swe.ayanamsaExUt(jd, SE_SIDM_RAMAN)).ayanamsa;
    expect(Math.abs(ayaL - ayaR)).toBeGreaterThan(1); // Lahiri 24.2 vs Raman 22.7 deg in 2024
    expect(Math.abs(raman.lon - lahiri.lon - (ayaL - ayaR))).toBeLessThan(1e-9);
    // SE keeps the mode as global state: the next default call sets Lahiri again, bit-identical.
    const again = unwrap(swe.calcUt(jd, Body.MARS, { sidereal: true }));
    expect(again.lon).toBe(lahiri.lon);
    expect(unwrap(swe.ayanamsaExUt(jd)).ayanamsa).toBe(ayaL);
    // houses honour it too
    const geo = { lat: 28.6, lon: 77.2 };
    const hl = unwrap(swe.housesEx(jd, geo, 'W', { sidereal: true }));
    const hr = unwrap(swe.housesEx(jd, geo, 'W', { sidereal: true, sidMode: SE_SIDM_RAMAN }));
    expect(Math.abs(hr.ascendant - hl.ascendant - (ayaL - ayaR))).toBeLessThan(1e-6);
  });

  it('round-trips julday / revjul', () => {
    const jd = swe.julday(1990, 7, 15, 13.5);
    expect(swe.revjul(jd)).toEqual({ year: 1990, month: 7, day: 15, hour: 13.5 });
    expect(real._swe_julday(1990, 7, 15, 13.5, SE_GREG_CAL)).toBe(jd);
  });

  it('finds the next sidereal Sun ingress into Aries (Mesha sankranti) after 2024-01-01', () => {
    const jd = unwrap(swe.solcrossUt(0, 2460310.5, { sidereal: true }));
    const d = swe.revjul(jd);
    expect([d.year, d.month, d.day]).toEqual([2024, 4, 13]);
    const lon = unwrap(swe.calcUt(jd, Body.SUN, { sidereal: true })).lon;
    expect(Math.min(lon, 360 - lon)).toBeLessThan(1e-6);
    const m = unwrap(swe.mooncrossUt(0, 2460310.5, { sidereal: true }));
    expect(m).toBeGreaterThan(2460310.5);
    expect(m - 2460310.5).toBeLessThan(28);
  });
});

describe('properties', () => {
  const jd = fc.double({ min: JD_1800, max: JD_2100, noNaN: true });
  it('longitudes are in [0, 360) and finite for every body, tropical or sidereal', () => {
    fc.assert(
      fc.property(jd, fc.constantFrom(...BODIES), fc.boolean(), (t, body, sidereal) => {
        const p = unwrap(swe.calcUt(t, body, { sidereal }));
        return (
          p.lon >= 0 && p.lon < 360 && Number.isFinite(p.lonSpeed) && (p.iflag & SEFLG_MOSEPH) !== 0
        );
      }),
      { numRuns: 500 },
    );
  });

  it('whole-sign cusps are 30 deg apart and start at the ascendant sign', () => {
    fc.assert(
      fc.property(
        jd,
        fc.double({ min: -60, max: 60, noNaN: true }),
        fc.double({ min: -180, max: 180, noNaN: true }),
        (t, lat, lon) => {
          const h = unwrap(swe.housesEx(t, { lat, lon }, 'W', { sidereal: true }));
          const first = h.cusps[0] ?? Number.NaN;
          return (
            first === Math.floor(h.ascendant / 30) * 30 &&
            h.cusps.every((c, i) => c >= 0 && c < 360 && c === (first + 30 * i) % 360)
          );
        },
      ),
      { numRuns: 300 },
    );
  });
});
