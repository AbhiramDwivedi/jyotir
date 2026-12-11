/**
 * Input handling and option checks on the tools, and a regression on one reviewed chart:
 * 15 Sep 1982, 10:10 IST, Gorakhpur, checked against an independent Swiss Ephemeris run
 * (Lagna Libra 26°41'38" Vishakha 3, Moon Cancer 27°52' Ashlesha 4 in gandanta,
 * Moon mahadasha 2018-06-04 to 2028-06-04).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createPlaceSearch } from '@jyotir/places';
import { nodeFsFetcher as placesFetcher } from '@jyotir/places/node';
import { createJyotishWorkerApi } from '@jyotir/predict/src/api';
import { loadSwe } from '@jyotir/swe-wasm';
import { createZoneLoader } from '@jyotir/tzdata';
import { nodeFsFetcher as tzFetcher } from '@jyotir/tzdata/node';
import { callTool, type ToolDeps } from '../src/tools.js';

const wasm = new Uint8Array(
  readFileSync(new URL('../../swe-wasm/artifact/swe.wasm', import.meta.url)),
);
const api = loadSwe({ wasmBinary: wasm }).then((swe) =>
  createJyotishWorkerApi({ swe, loader: createZoneLoader(tzFetcher()) }),
);
/** 11 Dec 2026, 22:00 UTC: still the 11th in Virginia, already the 12th in India. */
const NOW = new Date('2026-12-11T22:00:00Z');
const deps: ToolDeps = {
  api: () => api,
  places: createPlaceSearch(placesFetcher()),
  now: () => NOW,
};

const GORAKHPUR = { date: '1982-09-15', time: '10:10', place: 'Gorakhpur, India' };

interface Trace {
  lagna: { sign: string; deg: number; nakshatra: string; pada: number };
  grahas: { graha: string; sign: string; deg: number; nakshatra: string; pada: number }[];
  conventions: { ayanamsa: string; nodes: string };
}

async function run(
  name: string,
  args: Record<string, unknown>,
): Promise<{ text: string; trace?: Trace; isError: boolean }> {
  const r = await callTool(name, args, deps);
  const text = r.content[0]?.text ?? '';
  const m = /## Reasoning trace \(jyotir-trace@1\)\n```json\n(.*)\n```$/s.exec(text);
  return {
    text,
    ...(m?.[1] ? { trace: JSON.parse(m[1]) as Trace } : {}),
    isError: r.isError === true,
  };
}

const prose = (t: string): string => t.split('## Reasoning trace')[0] ?? t;

describe('regression: 15 Sep 1982 10:10 IST Gorakhpur', () => {
  it('gives the reviewed Lagna, Moon and running mahadasha', async () => {
    const { text, trace } = await run('birth_chart', { ...GORAKHPUR, as_of: '2026-12-11' });
    // Lagna Libra 26°41'38" (Vishakha 3)
    expect(trace?.lagna).toMatchObject({ sign: 'Libra', nakshatra: 'Vishakha', pada: 3 });
    expect(Math.abs((trace?.lagna.deg ?? 0) - (26 + 41 / 60 + 38 / 3600)) * 60).toBeLessThan(0.5);
    // Moon Cancer 27°52' (Ashlesha 4)
    const moon = trace?.grahas.find((g) => g.graha === 'Moon');
    expect(moon).toMatchObject({ sign: 'Cancer', nakshatra: 'Ashlesha', pada: 4 });
    expect(Math.abs((moon?.deg ?? 0) - (27 + 52 / 60)) * 60).toBeLessThan(0.5);
    // The text rounds to the minute; the engine's value is within 0.5' of the reference.
    expect(text).toContain("Lagna (ascendant): Libra 26°41', Vishakha pada 3");
    expect(text).toContain('Birth nakshatra: Ashlesha pada 4');
    // Moon mahadasha 2018-06-04 to 2028-06-04, Venus antardasha, Rahu pratyantardasha
    expect(text).toContain('- Mahadasha Moon (2018-06-04 to 2028-06-04)');
    expect(text).toContain('- Antardasha Venus (2026-04-04 to 2027-12-04)');
    expect(text).toContain('Moon mahadasha / Venus antardasha / Rahu pratyantardasha');
    // Boundary warnings: Moon gandanta and the Lagna changing about 15 minutes later
    expect(text).toMatch(/Moon is in gandanta/);
    expect(text).toMatch(/Lagna sign: Libra, becomes Scorpio if born 15\.\d minutes later/);
  });

  it('keeps the Health reading, with its grounds and no review banner', async () => {
    const { text, isError } = await run('chart_reading', {
      ...GORAKHPUR,
      topic: 'health',
      trace: 'none',
    });
    expect(isError).toBe(false);
    expect(text).toMatch(/^## Health/m);
    expect(text).toMatch(/^In your chart: Venus rules your 1st house/m);
    expect(text).toMatch(/^Period now: Moon mahadasha until 4 Jun 2028/m);
    expect(text).not.toContain('Draft: not yet reviewed');
  });

  it('reads the same chart from day-first, month-first, written-month and AM/PM input', async () => {
    const base = prose((await run('birth_chart', { ...GORAKHPUR, trace: 'none' })).text);
    for (const [date, time] of [
      ['15/09/1982', '10:10 AM'],
      ['09/15/1982', '10:10am'],
      ['15 Sep 1982', '10:10 a.m.'],
      ['September 15, 1982', '10:10'],
    ] as const) {
      const { text, isError } = await run('birth_chart', {
        ...GORAKHPUR,
        date,
        time,
        trace: 'none',
      });
      expect(isError).toBe(false);
      expect(text).toContain('Input read as: date');
      // Same chart once the "Input read as" line is set aside.
      expect(prose(text).replace(/^Input read as: .*\n/m, '')).toBe(base);
    }
  });

  it('reads a PM time as the afternoon', async () => {
    const am = await run('birth_chart', { ...GORAKHPUR, time: '10:10 AM' });
    const pm = await run('birth_chart', { ...GORAKHPUR, time: '10:10 PM' });
    const at22 = await run('birth_chart', { ...GORAKHPUR, time: '22:10' });
    expect(am.trace?.lagna.sign).toBe('Libra');
    expect(pm.trace?.lagna).toEqual(at22.trace?.lagna);
    expect(pm.trace?.lagna.sign).not.toBe('Libra');
  });
});

describe('input checks', () => {
  it('asks which order an ambiguous numeric date is in, and accepts date_order', async () => {
    const amb = await run('birth_chart', { ...GORAKHPUR, date: '05/06/1990' });
    expect(amb.isError).toBe(true);
    expect(amb.text).toContain('ambiguous');
    expect(amb.text).toContain('date_order');
    const dmy = await run('birth_chart', { ...GORAKHPUR, date: '05/06/1990', date_order: 'DMY' });
    const iso = await run('birth_chart', { ...GORAKHPUR, date: '1990-06-05' });
    expect(dmy.isError).toBe(false);
    expect(dmy.trace?.lagna).toEqual(iso.trace?.lagna);
  });

  it('refuses an as_of before the birth date with a plain message', async () => {
    const r = await run('birth_chart', { ...GORAKHPUR, as_of: '1982-09-14' });
    expect(r.isError).toBe(true);
    expect(r.text).toContain('as_of 1982-09-14 is before the birth date 1982-09-15');
  });
});

describe('births today and tomorrow', () => {
  it.each([
    ['today in Virginia', { date: '2026-12-11', time: '09:00', place: 'Herndon, Virginia' }],
    ['later today in Virginia', { date: '2026-12-11', time: '23:30', place: 'Herndon, Virginia' }],
    ['today in India', { date: '2026-12-12', time: '09:00', place: 'Pune, India' }],
    ['tomorrow in India', { date: '2026-12-13', time: '09:00', place: 'Pune, India' }],
  ])('computes a chart for a birth %s without as_of', async (_label, b) => {
    for (const tool of ['birth_chart', 'yogas', 'transits']) {
      const r = await run(tool, { ...b, trace: tool === 'transits' ? undefined : 'none' });
      expect(r.isError, `${tool}: ${r.text}`).toBe(false);
    }
    const reading = await run('chart_reading', { ...b, topic: 'career', trace: 'none' });
    expect(reading.isError, reading.text).toBe(false);
    const chart = await run('birth_chart', { ...b, trace: 'none' });
    expect(chart.text).toContain(`running on ${b.date} (at the birth moment)`);
  });

  it('reads a birth earlier on the as_of date at the birth moment too', async () => {
    const r = await run('birth_chart', { ...GORAKHPUR, as_of: '1982-09-15', trace: 'none' });
    expect(r.isError).toBe(false);
    expect(r.text).toContain('running on 1982-09-15 (at the birth moment)');
  });

  it("defaults as_of to today in the birth place's zone", async () => {
    // At 22:00 UTC on 11 Dec it is already 12 Dec in India.
    const r = await run('birth_chart', { ...GORAKHPUR, trace: 'none' });
    expect(r.text).toContain('running on 2026-12-12:');
    const t = await run('transits', GORAKHPUR);
    expect(t.text).toContain('Where each graha is on 2026-12-12:');
  });
});

describe('transits window', () => {
  it('starts at as_of, not at the start of its year, and runs two years', async () => {
    const { text } = await run('transits', { ...GORAKHPUR, as_of: '2026-12-11' });
    expect(text).toContain('# Transits (gochar) from 2026-12-11 to 2028-12-11');
    expect(text).toContain('Where each graha is on 2026-12-11:');
    const changes = [...text.matchAll(/^- (\d{4}-\d{2}-\d{2}): \w+ enters/gm)].flatMap((m) =>
      m[1] === undefined ? [] : [m[1]],
    );
    expect(changes.length).toBeGreaterThan(0);
    for (const d of changes) {
      expect(d >= '2026-12-11').toBe(true);
      expect(d < '2028-12-12').toBe(true);
    }
  });

  it('gives sign-change dates on the birth-place calendar', async () => {
    // Mars enters Virgo on 9 Mar 2027 in UTC but after midnight in India: 10 Mar there.
    const { text } = await run('transits', { ...GORAKHPUR, as_of: '2026-12-11' });
    expect(text).toMatch(/- Mars in Leo .* until 2027-03-10/);
  });
});

describe('node and ayanamsa options', () => {
  it('keeps Lahiri and the mean node by default', async () => {
    const { text, trace } = await run('birth_chart', GORAKHPUR);
    expect(trace?.conventions).toMatchObject({ ayanamsa: 'lahiri', nodes: 'mean' });
    expect(text).toContain('Lahiri ayanamsa, whole-sign houses, mean nodes');
    expect(text).not.toContain('these are not the defaults');
  });

  it('moves Rahu for the true node and leaves the rest of the chart', async () => {
    const mean = await run('birth_chart', GORAKHPUR);
    const tru = await run('birth_chart', { ...GORAKHPUR, node: 'true' });
    expect(tru.trace?.conventions.nodes).toBe('true');
    expect(tru.text).toContain('true nodes');
    expect(tru.text).toContain('these are not the defaults');
    const rahu = (t?: Trace): number => t?.grahas.find((g) => g.graha === 'Rahu')?.deg ?? 0;
    expect(Math.abs(rahu(tru.trace) - rahu(mean.trace))).toBeGreaterThan(0.1);
    expect(tru.trace?.lagna).toEqual(mean.trace?.lagna);
  });

  it('shifts every sidereal longitude by the ayanamsa difference', async () => {
    const lahiri = await run('birth_chart', GORAKHPUR);
    const raman = await run('birth_chart', { ...GORAKHPUR, ayanamsa: 'raman' });
    const kp = await run('birth_chart', { ...GORAKHPUR, ayanamsa: 'krishnamurti' });
    expect(raman.trace?.conventions.ayanamsa).toBe('raman');
    expect(raman.text).toContain('Raman ayanamsa');
    const moon = (t?: Trace): number => t?.grahas.find((g) => g.graha === 'Moon')?.deg ?? 0;
    // Raman is about 1°27' behind Lahiri in 1982, KP about 6'.
    const dRaman = moon(raman.trace) - moon(lahiri.trace);
    const dKp = moon(kp.trace) - moon(lahiri.trace);
    expect(dRaman).toBeGreaterThan(1.3);
    expect(dRaman).toBeLessThan(1.6);
    expect(dKp).toBeGreaterThan(0.05);
    expect(dKp).toBeLessThan(0.15);
    expect((raman.trace?.lagna.deg ?? 0) - (lahiri.trace?.lagna.deg ?? 0)).toBeCloseTo(dRaman, 2);
  });

  it('uses the chosen ayanamsa for transits and readings too', async () => {
    const t = await run('transits', { ...GORAKHPUR, as_of: '2026-12-11', ayanamsa: 'raman' });
    const l = await run('transits', { ...GORAKHPUR, as_of: '2026-12-11' });
    expect(t.isError).toBe(false);
    expect(t.text).not.toBe(l.text);
    const r = await run('chart_reading', { ...GORAKHPUR, topic: 'career', ayanamsa: 'raman' });
    expect(r.isError).toBe(false);
  });

  it('refuses an unknown node or ayanamsa', async () => {
    expect((await run('birth_chart', { ...GORAKHPUR, node: 'osculating' })).isError).toBe(true);
    expect((await run('birth_chart', { ...GORAKHPUR, ayanamsa: 'fagan' })).isError).toBe(true);
  });
});
