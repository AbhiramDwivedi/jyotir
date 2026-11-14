/**
 * Aprakasha grahas, special lagnas, Gulika and Mandi against R. Santhanam's worked examples in
 * his translation of BPHS, vol. 1 (Ranjan Publications, New Delhi; archive.org item BPHSEnglish,
 * "BPHS - 1 RSanthanam.pdf"), read in November 2026.
 *
 * - Aprakasha grahas: notes to 3.61-64, p. 44. The Sun at Taurus 10 deg gives Dhuma 173 deg 20',
 *   Chapa 353 deg 20' and Upaketu 10 deg. The same notes print Vyatipata as 226 deg 40' and
 *   Parivesha as 46 deg 40', from a step "Dhuma + 53 deg 20'" that is not in the verse. His own
 *   Chapa follows only from the verse's rule (360 - Parivesha with Parivesha = 6 deg 40'), so we
 *   test the verse's Vyatipata 186 deg 40' and Parivesha 6 deg 40' and treat his two figures as
 *   slips.
 * - Special lagnas: notes to 5.1-8, pp. 63-65. Birth 12 ghatis 30 vighatis after sunrise, the
 *   Sun at sunrise 4s 12 deg (132 deg): Bhava lagna Libra 27 deg, Hora lagna Capricorn 12 deg,
 *   Ghati lagna Leo 27 deg.
 * - Gulika: notes to 4.25-30, pp. 53-56. A male born on Friday 17 February 1984 at 22h 35m IST,
 *   New Delhi. Sunrise 6h 59m 58s, sunset 18h 9m 10s. The OCR prints the night as "12h 30m 48s",
 *   which does not fit those times; 24h minus the 11h 9m 12s day is 12h 50m 48s, and we use
 *   that. Gulika is 208 deg 32' 06", "cast for the beginning of Saturn's" part. Santhanam prints
 *   no time, so the test gives the integrator's callback the real ascendant (Lahiri, swe, New
 *   Delhi 28 deg 39' N 77 deg 13' E) at the instant our rule picks. It lands within 0.12 deg of
 *   his value. The middle of the part would be about 10 deg away. The tolerance of 0.2 deg covers
 *   his unknown coordinates and ayanamsa; his birth ascendant differs from ours by 0.57 deg.
 * - Mandi: no published worked example was found. The assertion checks the ghati rule (ADR 0018)
 *   on the same inputs: Friday night, 18 of 30 ghatis after sunset.
 */
import { describe, expect, it } from 'vitest';
import { isoToJd } from '../src/index.js';
import { aprakashaGrahas } from '../src/special/aprakasha.js';
import { specialLagnas } from '../src/special/special-lagnas.js';
import { gulikaMandi } from '../src/special/gulika.js';
import { swe as loadSwe } from './helpers.js';

const dms = (d: number, m: number, s = 0): number => d + m / 60 + s / 3600;
const SECOND = 1 / 86400;

describe('Santhanam, BPHS vol. 1', () => {
  it('aprakasha grahas for the Sun at Taurus 10 (notes to 3.61-64)', () => {
    const a = aprakashaGrahas(40);
    expect(a.dhuma).toBeCloseTo(dms(173, 20), 9);
    expect(a.vyatipata).toBeCloseTo(dms(186, 40), 9);
    expect(a.parivesha).toBeCloseTo(dms(6, 40), 9);
    expect(a.indrachapa).toBeCloseTo(dms(353, 20), 9);
    expect(a.upaketu).toBeCloseTo(10, 9);
  });

  it('special lagnas, Gulika and Mandi (notes to 5.1-8 and 4.25-30)', async () => {
    const sunrise = 2451545;
    const l = specialLagnas({ sunrise, jdUt: sunrise + 12.5 / 60 }, 132);
    expect(l.bhava).toBeCloseTo(207, 6);
    expect(l.hora).toBeCloseTo(282, 6);
    expect(l.ghati).toBeCloseTo(147, 6);

    const day = isoToJd('1984-02-17');
    const ist = (h: number, m: number, s = 0): number => day + (dms(h, m, s) - 5.5) / 24;
    const sunset = ist(18, 9, 10);
    const t = {
      jdUt: ist(22, 35),
      sunrise: ist(6, 59, 58),
      sunset,
      nextSunrise: sunset + dms(12, 50, 48) / 24,
    };
    const swe = await loadSwe();
    const geo = { lat: dms(28, 39), lon: dms(77, 13) };
    const asc = (jd: number) => {
      const h = swe.housesEx(jd, geo, 'W', { sidereal: true, sidMode: 1 });
      return h.ok ? { ok: true as const, value: h.value.ascendant } : h;
    };
    const r = gulikaMandi(t, 5, asc);
    if (!r.ok) throw new Error('gulikaMandi failed');
    // Friday night starts with Mars, the fifth from Venus, so Saturn has the fifth part.
    expect(Math.abs(r.value.gulika.jdUt - ist(24, 34, 34))).toBeLessThan(SECOND);
    expect(Math.abs(r.value.gulika.lon - dms(208, 32, 6))).toBeLessThan(0.2);
    expect(r.value.night).toBe(true);
    const night = t.nextSunrise - sunset;
    expect(Math.abs(r.value.mandi.jdUt - (sunset + (18 / 30) * night))).toBeLessThan(SECOND);
  });
});
