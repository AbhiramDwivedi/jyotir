/**
 * Input handling and option checks on the tools, and a regression on a public figure's chart:
 * Sachin Tendulkar, 24 Apr 1973, 16:20 IST, Mumbai (a review chart in packages/predict),
 * checked against an independent PyEphem run with the Lahiri ayanamsa (Lagna Virgo 4°20.1'
 * Uttara Phalguni 3, Moon Sagittarius 26°14.5' Purva Ashadha 4), with the Jupiter mahadasha
 * 2014-12-08 to 2030-12-08. Matches use Indira Gandhi's chart as the bride.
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

const TENDULKAR = { date: '1973-04-24', time: '16:20', place: 'Mumbai, India' };
const INDIRA = { date: '1917-11-19', time: '23:11', place: 'Allahabad, India' };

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

describe('regression: Tendulkar 24 Apr 1973 16:20 IST Mumbai', () => {
  it('gives the reviewed Lagna, Moon and running mahadasha', async () => {
    const { text, trace } = await run('birth_chart', { ...TENDULKAR, as_of: '2026-12-11' });
    // Lagna Virgo 4°20.1' (Uttara Phalguni 3)
    expect(trace?.lagna).toMatchObject({ sign: 'Virgo', nakshatra: 'Uttara Phalguni', pada: 3 });
    expect(Math.abs((trace?.lagna.deg ?? 0) - (4 + 20.1 / 60)) * 60).toBeLessThan(1);
    // Moon Sagittarius 26°14.5' (Purva Ashadha 4)
    const moon = trace?.grahas.find((g) => g.graha === 'Moon');
    expect(moon).toMatchObject({ sign: 'Sagittarius', nakshatra: 'Purva Ashadha', pada: 4 });
    expect(Math.abs((moon?.deg ?? 0) - (26 + 14.5 / 60)) * 60).toBeLessThan(1);
    // The text rounds to the minute; the engine's value is within 1' of the reference.
    expect(text).toContain("Lagna (ascendant): Virgo 4°20', Uttara Phalguni pada 3");
    expect(text).toContain('Birth nakshatra: Purva Ashadha pada 4');
    // Jupiter mahadasha 2014-12-08 to 2030-12-08, Moon antardasha, Saturn pratyantardasha
    expect(text).toContain('- Mahadasha Jupiter (2014-12-08 to 2030-12-08)');
    expect(text).toContain('- Antardasha Moon (2026-04-09 to 2027-08-09)');
    expect(text).toContain('Jupiter mahadasha / Moon antardasha / Saturn pratyantardasha');
    // Boundary warnings: the Lagna changing about 18 minutes earlier, the Moon near its nakshatra edge
    expect(text).toMatch(/Lagna sign: Virgo, becomes Leo if born 18\.\d minutes earlier/);
    expect(text).toMatch(/Moon is 0\.4\d degrees from leaving Purva Ashadha/);
    expect(text).not.toMatch(/gandanta/);
  });

  it('keeps the Health reading, with its grounds and no review banner', async () => {
    const { text, isError } = await run('chart_reading', {
      ...TENDULKAR,
      topic: 'health',
      trace: 'none',
    });
    expect(isError).toBe(false);
    expect(text).toMatch(/^## Health/m);
    expect(text).toMatch(/^In your chart: Mercury rules your 1st house/m);
    expect(text).toMatch(/^Period now: Jupiter mahadasha until 8 Dec 2030/m);
    expect(text).not.toContain('Draft: not yet reviewed');
  });

  it('reads the same chart from day-first, month-first, written-month and AM/PM input', async () => {
    const base = prose((await run('birth_chart', { ...TENDULKAR, trace: 'none' })).text);
    for (const [date, time] of [
      ['24/04/1973', '4:20 PM'],
      ['04/24/1973', '4:20pm'],
      ['24 Apr 1973', '4:20 p.m.'],
      ['April 24, 1973', '16:20'],
    ] as const) {
      const { text, isError } = await run('birth_chart', {
        ...TENDULKAR,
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
    const am = await run('birth_chart', { ...TENDULKAR, time: '4:20 AM' });
    const pm = await run('birth_chart', { ...TENDULKAR, time: '4:20 PM' });
    const at16 = await run('birth_chart', { ...TENDULKAR, time: '16:20' });
    expect(pm.trace?.lagna.sign).toBe('Virgo');
    expect(pm.trace?.lagna).toEqual(at16.trace?.lagna);
    expect(am.trace?.lagna.sign).not.toBe('Virgo');
  });
});

describe('input checks', () => {
  it('asks which order an ambiguous numeric date is in, and accepts date_order', async () => {
    const amb = await run('birth_chart', { ...TENDULKAR, date: '05/06/1990' });
    expect(amb.isError).toBe(true);
    expect(amb.text).toContain('ambiguous');
    expect(amb.text).toContain('date_order');
    const dmy = await run('birth_chart', { ...TENDULKAR, date: '05/06/1990', date_order: 'DMY' });
    const iso = await run('birth_chart', { ...TENDULKAR, date: '1990-06-05' });
    expect(dmy.isError).toBe(false);
    expect(dmy.trace?.lagna).toEqual(iso.trace?.lagna);
  });

  it('refuses an as_of before the birth date with a plain message', async () => {
    const r = await run('birth_chart', { ...TENDULKAR, as_of: '1973-04-23' });
    expect(r.isError).toBe(true);
    expect(r.text).toContain('as_of 1973-04-23 is before the birth date 1973-04-24');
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
    expect(chart.text).toMatch(
      new RegExp(`running on ${b.date} \\([A-Za-z_/]+, at the birth moment\\)`),
    );
  });

  it('reads a birth earlier on the as_of date at the birth moment too', async () => {
    const r = await run('birth_chart', { ...TENDULKAR, as_of: '1973-04-24', trace: 'none' });
    expect(r.isError).toBe(false);
    expect(r.text).toContain('running on 1973-04-24 (Asia/Kolkata, at the birth moment)');
  });

  it("defaults as_of to today in the birth place's zone", async () => {
    // At 22:00 UTC on 11 Dec it is already 12 Dec in India.
    const r = await run('birth_chart', { ...TENDULKAR, trace: 'none' });
    expect(r.text).toContain('running on 2026-12-12 (Asia/Kolkata):');
    const t = await run('transits', TENDULKAR);
    expect(t.text).toContain('Where each graha is on 2026-12-12 (Asia/Kolkata):');
  });
});

describe('transits window', () => {
  it('starts at as_of, not at the start of its year, and runs two years', async () => {
    const { text } = await run('transits', { ...TENDULKAR, as_of: '2026-12-11' });
    expect(text).toContain('# Transits (gochar) from 2026-12-11 to 2028-12-11');
    expect(text).toContain('Where each graha is on 2026-12-11 (Asia/Kolkata):');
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
    const { text } = await run('transits', { ...TENDULKAR, as_of: '2026-12-11' });
    expect(text).toMatch(/- Mars in Leo .* until 2027-03-10/);
  });
});

describe('node and ayanamsa options', () => {
  it('keeps Lahiri and the mean node by default', async () => {
    const { text, trace } = await run('birth_chart', TENDULKAR);
    expect(trace?.conventions).toMatchObject({ ayanamsa: 'lahiri', nodes: 'mean' });
    expect(text).toContain('Lahiri ayanamsa, whole-sign houses, mean nodes');
    expect(text).not.toContain('these are not the defaults');
  });

  it('moves Rahu for the true node and leaves the rest of the chart', async () => {
    const mean = await run('birth_chart', TENDULKAR);
    const tru = await run('birth_chart', { ...TENDULKAR, node: 'true' });
    expect(tru.trace?.conventions.nodes).toBe('true');
    expect(tru.text).toContain('true nodes');
    expect(tru.text).toContain('not the defaults (Lahiri ayanamsa, mean node)');
    const rahu = (t?: Trace): number => t?.grahas.find((g) => g.graha === 'Rahu')?.deg ?? 0;
    expect(Math.abs(rahu(tru.trace) - rahu(mean.trace))).toBeGreaterThan(0.1);
    expect(tru.trace?.lagna).toEqual(mean.trace?.lagna);
  });

  it('shifts every sidereal longitude by the ayanamsa difference', async () => {
    const lahiri = await run('birth_chart', TENDULKAR);
    const raman = await run('birth_chart', { ...TENDULKAR, ayanamsa: 'raman' });
    const kp = await run('birth_chart', { ...TENDULKAR, ayanamsa: 'krishnamurti' });
    expect(raman.trace?.conventions.ayanamsa).toBe('raman');
    expect(raman.text).toContain('Raman ayanamsa');
    const moon = (t?: Trace): number => t?.grahas.find((g) => g.graha === 'Moon')?.deg ?? 0;
    // Raman is about 1°27' behind Lahiri in 1973, KP about 6'.
    const dRaman = moon(raman.trace) - moon(lahiri.trace);
    const dKp = moon(kp.trace) - moon(lahiri.trace);
    expect(dRaman).toBeGreaterThan(1.3);
    expect(dRaman).toBeLessThan(1.6);
    expect(dKp).toBeGreaterThan(0.05);
    expect(dKp).toBeLessThan(0.15);
    expect((raman.trace?.lagna.deg ?? 0) - (lahiri.trace?.lagna.deg ?? 0)).toBeCloseTo(dRaman, 2);
  });

  it('uses the chosen ayanamsa for transits and readings too', async () => {
    const t = await run('transits', { ...TENDULKAR, as_of: '2026-12-11', ayanamsa: 'raman' });
    const l = await run('transits', { ...TENDULKAR, as_of: '2026-12-11' });
    expect(t.isError).toBe(false);
    expect(t.text).not.toBe(l.text);
    const r = await run('chart_reading', { ...TENDULKAR, topic: 'career', ayanamsa: 'raman' });
    expect(r.isError).toBe(false);
  });

  it('refuses an unknown node or ayanamsa', async () => {
    expect((await run('birth_chart', { ...TENDULKAR, node: 'osculating' })).isError).toBe(true);
    expect((await run('birth_chart', { ...TENDULKAR, ayanamsa: 'fagan' })).isError).toBe(true);
  });
});

describe('review on PR #5: conventions note in every tool', () => {
  const NOTE = "Jyotir's readings are verified on Lahiri, mean-node charts.";
  const KP = { ...TENDULKAR, ayanamsa: 'krishnamurti' };

  it.each([
    ['birth_chart', {}],
    ['chart_reading', { topic: 'overview' }],
    ['chart_reading', { topic: 'health' }],
    ['yogas', {}],
    ['transits', {}],
  ])('%s names a non-default ayanamsa and carries the note', async (tool, extra) => {
    const r = await run(tool, { ...KP, ...extra });
    expect(r.isError).toBe(false);
    expect(prose(r.text)).toContain('computed with the Krishnamurti ayanamsa and the mean node');
    expect(prose(r.text)).toContain(NOTE);
  });

  it('puts the transits note under the heading, as the other tools do', async () => {
    const r = await run('transits', KP);
    const lines = prose(r.text).split('\n');
    expect(lines[0]).toMatch(/^# Transits/);
    expect(lines[1]).toContain(NOTE);
  });

  it('match_charts carries the note for a non-default choice', async () => {
    const r = await run('match_charts', { groom: KP, bride: TENDULKAR, ayanamsa: 'krishnamurti' });
    expect(r.isError).toBe(false);
    expect(prose(r.text)).toContain(NOTE);
  });

  it('never claims the classical readings are written for the defaults', async () => {
    for (const [tool, extra] of [
      ['birth_chart', {}],
      ['chart_reading', { topic: 'career' }],
      ['yogas', {}],
      ['transits', {}],
    ] as const) {
      const r = await run(tool, { ...TENDULKAR, node: 'true', ...extra });
      expect(r.text).not.toContain('written for the defaults');
      expect(r.text).toContain('the true node');
    }
  });

  it('says nothing extra on the defaults', async () => {
    for (const [tool, extra] of [
      ['birth_chart', {}],
      ['chart_reading', { topic: 'overview' }],
      ['yogas', {}],
      ['transits', {}],
    ] as const) {
      const r = await run(tool, { ...TENDULKAR, ...extra });
      expect(r.text).not.toContain(NOTE);
    }
  });

  it('puts the conventions used in every reasoning trace, from provenance', async () => {
    const kp = { ayanamsa: 'krishnamurti', node: 'mean', defaults: false, note: NOTE };
    const lahiri = { ayanamsa: 'lahiri', node: 'mean', defaults: true };
    const bc = await run('birth_chart', KP);
    // birth_chart's trace keeps its own conventions block (nodes, not node), plus the flags.
    expect(bc.trace?.conventions).toMatchObject({
      ayanamsa: 'krishnamurti',
      nodes: 'mean',
      defaults: false,
      note: NOTE,
    });
    expect(bc.trace?.conventions).not.toHaveProperty('node');
    const cr = await run('chart_reading', { ...KP, topic: 'career' });
    expect((cr.trace as unknown as { conventionsUsed: unknown }).conventionsUsed).toEqual(kp);
    const yg = await run('yogas', KP);
    expect((yg.trace as unknown as { conventions: unknown }).conventions).toEqual(kp);
    const tr = await run('transits', KP);
    expect((tr.trace as unknown as { conventions: unknown }).conventions).toEqual(kp);
    const mt = await run('match_charts', { groom: KP, bride: KP });
    expect((mt.trace as unknown as { conventions: unknown }).conventions).toEqual(kp);
    const def = await run('yogas', TENDULKAR);
    expect((def.trace as unknown as { conventions: unknown }).conventions).toEqual(lahiri);
  });
});

describe('review on PR #5: one ayanamsa and node per match', () => {
  const BRIDE = INDIRA;

  it('refuses a different ayanamsa for each partner, naming both', async () => {
    const r = await run('match_charts', {
      groom: { ...TENDULKAR, ayanamsa: 'lahiri' },
      bride: { ...BRIDE, ayanamsa: 'krishnamurti' },
    });
    expect(r.isError).toBe(true);
    expect(r.text).toContain('one ayanamsa for both partners');
    expect(r.text).toContain('ayanamsa krishnamurti for the bride');
  });

  it('refuses a different node for each partner', async () => {
    const r = await run('match_charts', {
      groom: { ...TENDULKAR, node: 'true' },
      bride: { ...BRIDE, node: 'mean' },
    });
    expect(r.isError).toBe(true);
    expect(r.text).toContain('one node for both partners');
  });

  it('refuses a top-level choice that differs from a partner', async () => {
    const r = await run('match_charts', {
      groom: { ...TENDULKAR, ayanamsa: 'raman' },
      bride: BRIDE,
      ayanamsa: 'krishnamurti',
    });
    expect(r.isError).toBe(true);
  });

  it('applies one choice given for a partner, or at the top level, to both', async () => {
    const both = await run('match_charts', {
      groom: { ...TENDULKAR, ayanamsa: 'raman' },
      bride: { ...BRIDE, ayanamsa: 'raman' },
    });
    const one = await run('match_charts', {
      groom: { ...TENDULKAR, ayanamsa: 'raman' },
      bride: BRIDE,
    });
    const top = await run('match_charts', { groom: TENDULKAR, bride: BRIDE, ayanamsa: 'raman' });
    const lahiri = await run('match_charts', { groom: TENDULKAR, bride: BRIDE });
    expect(one.isError).toBe(false);
    expect(prose(one.text)).toBe(prose(both.text));
    expect(prose(top.text)).toBe(prose(both.text));
    expect(prose(both.text)).not.toBe(prose(lahiri.text));
  });
});

describe('review on PR #5: as_of printed with its zone', () => {
  it('prints the zone with the as_of date in birth_chart, chart_reading and transits', async () => {
    const bc = await run('birth_chart', { ...TENDULKAR, as_of: '2026-12-11', trace: 'none' });
    expect(bc.text).toContain('Vimshottari dasha running on 2026-12-11 (Asia/Kolkata):');
    const cr = await run('chart_reading', { ...TENDULKAR, as_of: '2026-12-11', topic: 'career' });
    expect(cr.text).toContain('read on 2026-12-11 (Asia/Kolkata).');
    const tr = await run('transits', { ...TENDULKAR, as_of: '2026-12-11' });
    expect(tr.text).toContain('Where each graha is on 2026-12-11 (Asia/Kolkata):');
  });

  it('keeps the birth-moment marker in front of the zone', async () => {
    const r = await run('birth_chart', { ...TENDULKAR, as_of: '1973-04-24', trace: 'none' });
    expect(r.text).toContain('running on 1973-04-24 (Asia/Kolkata, at the birth moment):');
  });

  it("tells callers to pass the person's own date when they say today", async () => {
    const { TOOLS } = await import('../src/tools.js');
    const t = TOOLS.find((x) => x.name === 'birth_chart');
    const props = (t?.inputSchema as { properties: { as_of: { description: string } } }).properties;
    expect(props.as_of.description).toContain('When the person says today, pass their own date');
    expect(props.as_of.description).toContain("Defaults to today in the birth place's time zone");
  });
});
