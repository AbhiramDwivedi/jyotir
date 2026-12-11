/**
 * The reasoning trace on tool replies, checked on one real chart: 15 Sep 1982, 10:10, Gorakhpur.
 * Positions are checked against independent values (PyEphem with the Lahiri ayanamsa); the
 * trace's structure is checked for the invariants a model relies on when it reads it.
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
const NOW = new Date('2026-12-11T12:00:00Z');
const deps: ToolDeps = {
  api: () => api,
  places: createPlaceSearch(placesFetcher()),
  now: () => NOW,
};

const GORAKHPUR = { date: '1982-09-15', time: '10:10', place: 'Gorakhpur, India' };
const RUNG_ORDER = ['exception', 'dignity', 'placement', 'aspect'];

interface Finding {
  rule: string;
  role: string;
  rung: string;
  direction: string;
  overriddenBy?: string;
  source?: string;
}
interface Family {
  family: string;
  state: string;
  findings: Finding[];
}
interface Domain {
  domain: string;
  verdict: string;
  decision: {
    row: string;
    when: string;
    inputs: { input: string; state: string }[];
  };
  families: Family[];
  periods: { level: string; lord: string; end: string; reads: string }[];
  periodsOmitted?: number;
}
type Trace = Record<string, unknown> & { schema: string; guide: string };

async function run(
  name: string,
  args: Record<string, unknown>,
): Promise<{ text: string; trace?: Trace; isError?: boolean }> {
  const r = await callTool(name, args, deps);
  const text = r.content[0]?.text ?? '';
  const trace = (r.structuredContent as { trace?: Trace } | undefined)?.trace;
  return { text, ...(trace ? { trace } : {}), ...(r.isError ? { isError: true } : {}) };
}

interface Amb {
  lagna: { ambiguous: { sign: boolean; nakshatra: boolean; navamsa: boolean } };
  grahas: { graha: string; ambiguous: Record<string, boolean> }[];
}
const r = (t?: Trace): Amb => t as unknown as Amb;

/** The JSON block at the end of the text, for clients that pass only text to the model. */
function traceInText(text: string): Trace | undefined {
  const m = /## Reasoning trace \(jyotir-trace@1\)\n```json\n(.*)\n```$/s.exec(text);
  return m?.[1] ? (JSON.parse(m[1]) as Trace) : undefined;
}

describe('reasoning trace, 15 Sep 1982 10:10 Gorakhpur', () => {
  it('gives the chart positions that independent ephemerides give', async () => {
    const { trace } = await run('birth_chart', GORAKHPUR);
    expect(trace?.schema).toBe('jyotir-trace@1');
    const lagna = trace?.lagna as { sign: string; deg: number; nakshatra: string; lord: string };
    expect(lagna.sign).toBe('Libra');
    expect(lagna.deg).toBeCloseTo(26.7, 1);
    expect(lagna.nakshatra).toBe('Vishakha');
    expect(lagna.lord).toBe('Venus');
    const g = Object.fromEntries(
      (trace?.grahas as { graha: string; sign: string; deg: number; nakshatra: string }[]).map(
        (x) => [x.graha, x],
      ),
    );
    expect(g.Moon).toMatchObject({ sign: 'Cancer', nakshatra: 'Ashlesha' });
    expect(g.Moon?.deg).toBeCloseTo(27.9, 1);
    expect(g.Sun).toMatchObject({ sign: 'Leo' });
    expect(g.Sun?.deg).toBeCloseTo(28.4, 1);
    expect(g.Rahu).toMatchObject({ sign: 'Gemini' });
    expect(g.Rahu?.deg).toBeCloseTo(16.0, 0);
    expect(trace?.conventions).toMatchObject({ ayanamsa: 'lahiri', houses: 'whole-sign' });
  });

  it('says how far the birth time can move before the Lagna changes, and is right', async () => {
    const { trace } = await run('chart_reading', { ...GORAKHPUR, topic: 'career', trace: 'full' });
    const s = (
      trace?.sensitivity as {
        point: string;
        boundary: string;
        minutes: number;
        becomes: string;
        ifBorn: string;
      }[]
    ).find((x) => x.point === 'Lagna' && x.boundary === 'sign');
    expect(s).toMatchObject({ becomes: 'Scorpio', ifBorn: 'later' });
    expect(s?.minutes).toBeGreaterThan(14);
    expect(s?.minutes).toBeLessThan(17);
    // The chart itself agrees: still Libra 15 minutes later, Scorpio a minute after.
    const at = async (time: string): Promise<string> =>
      ((await run('birth_chart', { ...GORAKHPUR, time })).trace?.lagna as { sign: string }).sign;
    expect(await at('10:25')).toBe('Libra');
    expect(await at('10:26')).toBe('Scorpio');
  });

  it('puts the same trace in the text and in structuredContent', async () => {
    for (const [name, args] of [
      ['birth_chart', GORAKHPUR],
      ['chart_reading', { ...GORAKHPUR, topic: 'overview' }],
      ['yogas', GORAKHPUR],
    ] as const) {
      const { text, trace } = await run(name, args);
      expect(trace).toBeDefined();
      expect(traceInText(text)).toEqual(trace);
    }
  });

  it('carries the prose in structuredContent for clients that show the model only that', async () => {
    for (const [name, args] of [
      ['birth_chart', GORAKHPUR],
      ['chart_reading', { ...GORAKHPUR, topic: 'overview' }],
      ['chart_reading', { ...GORAKHPUR, topic: 'career', trace: 'none' }],
      ['birth_chart', { ...GORAKHPUR, trace: 'none' }],
    ] as const) {
      const r = await callTool(name, args, deps);
      const full = r.content[0]?.text ?? '';
      const s = r.structuredContent as { text?: string } | undefined;
      if (s === undefined) continue; // text only: nothing to show instead of it
      expect(Object.keys(s)[0]).toBe('text');
      expect(full.startsWith(s.text ?? '\u0000')).toBe(true);
      expect(s.text).not.toContain('## Reasoning trace');
    }
    const o = await callTool('chart_reading', { ...GORAKHPUR, topic: 'overview' }, deps);
    const ot = (o.structuredContent as { text: string }).text;
    expect(ot).toContain('In your chart:');
    expect(ot).toContain('Period now:');
    expect(ot).toContain('What this means for you');
  });

  it('leaves the prose before the trace unchanged', async () => {
    const withIt = await run('chart_reading', { ...GORAKHPUR, topic: 'career' });
    const without = await run('chart_reading', { ...GORAKHPUR, topic: 'career', trace: 'none' });
    expect(without.trace).toBeUndefined();
    expect(without.text).not.toContain('Reasoning trace');
    expect(withIt.text.startsWith(without.text)).toBe(true);
  });

  it('warns about the points this birth time leaves close to an edge', async () => {
    const { text, trace } = await run('birth_chart', GORAKHPUR);
    const codes = (trace?.warnings as { code: string; ambiguous: boolean }[]).map((w) => w.code);
    // Lagna 15 minutes from Scorpio, navamsa lagna a tenth of a minute from Taurus, and the Moon
    // at 27.9 degrees Cancer, in the last pada before the Cancer-Leo junction.
    expect(codes).toEqual(['lagna-near-sign-edge', 'navamsa-lagna-near-edge', 'moon-gandanta']);
    expect(text).toContain('Birth-time checks');
    expect(text).toMatch(/Lagna sign: Libra, becomes Scorpio if born 15\.4 minutes later/);
    expect(text).toMatch(/Moon is in gandanta/);
    // An exact time leaves nothing ambiguous.
    const s = r(trace);
    expect(s.lagna.ambiguous).toEqual({ sign: false, nakshatra: false, navamsa: false });
    for (const g of s.grahas) expect(Object.values(g.ambiguous).some(Boolean)).toBe(false);
    for (const w of trace?.warnings as { ambiguous: boolean }[]) expect(w.ambiguous).toBe(false);
  });

  it('flags each field the given time window crosses, and only those', async () => {
    const approx = { ...GORAKHPUR, time_accuracy: 'approximate', time_plus_minus_minutes: 30 };
    const res = await callTool('birth_chart', approx, deps);
    const trace = (res.structuredContent as { trace: Trace }).trace;
    const s = r(trace);
    // 10:10 plus or minus 30 minutes reaches 10:26, where the Lagna turns Scorpio.
    expect(s.lagna.ambiguous.sign).toBe(true);
    expect(s.lagna.ambiguous.navamsa).toBe(true);
    const moon = s.grahas.find((g) => g.graha === 'Moon');
    expect(moon?.ambiguous.sign).toBe(false);
    expect(moon?.ambiguous.house).toBe(true);
    const changes = (trace.birthTime as { changes: { kind: string; to: string }[] }).changes;
    expect(changes).toContainEqual(
      expect.objectContaining({ kind: 'lagna-sign', to: 'Scorpio' }) as unknown,
    );
    const codes = (trace.warnings as { code: string }[]).map((w) => w.code);
    expect(codes).toContain('window-crosses-boundary');
    // The same flags reach structuredContent outside the trace, for clients that read only that.
    const lagna = (res.structuredContent as { lagna: { ambiguous: { sign: boolean } } }).lagna;
    expect(lagna.ambiguous.sign).toBe(true);
  });

  it('drops the review banner from readings and says what a reading is as data', async () => {
    const { text, trace } = await run('chart_reading', { ...GORAKHPUR, topic: 'overview' });
    expect(text).not.toContain('Draft: not yet reviewed');
    expect(trace?.reading).toEqual({
      basis: 'classical texts',
      kind: 'tendencies, not certainties',
      reviewed: false,
    });
    for (const o of trace?.overview as { ambiguous: boolean }[]) expect(o.ambiguous).toBe(false);
  });

  it('turns away a trace value it does not know', async () => {
    const r = await run('chart_reading', { ...GORAKHPUR, topic: 'career', trace: 'verbose' });
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/trace must be one of/);
  });

  it('shows each verdict with the decision row and the findings behind it', async () => {
    const { trace } = await run('chart_reading', { ...GORAKHPUR, topic: 'career', trace: 'full' });
    const d = trace?.domain as Domain;
    expect(d.domain).toBe('career');
    expect(d.verdict).toBe('favourable');
    expect(d.decision.row).toBe('CAR-02');
    expect(d.decision.inputs.find((i) => i.input === 'L')?.state).toBe('favourable');
    for (const f of d.families) {
      const ranked = f.findings.filter(
        (x) => x.role !== 'modifier' && x.role !== 'counted-elsewhere',
      );
      const decided = ranked.filter((x) => x.role === 'decided');
      if (decided.length === 0) continue;
      // What decided sits on the highest rung that fired; what it outranked sits lower.
      const top = Math.min(...decided.map((x) => RUNG_ORDER.indexOf(x.rung)));
      for (const x of decided) expect(RUNG_ORDER.indexOf(x.rung)).toBe(top);
      for (const x of ranked.filter((y) => y.role === 'lower-rung'))
        expect(RUNG_ORDER.indexOf(x.rung)).toBeGreaterThan(top);
      // An overridden finding names the exception that overrode it, and that exception decided.
      for (const x of ranked.filter((y) => y.role === 'overridden')) {
        expect(x.overriddenBy).toBeDefined();
        expect(decided.map((y) => y.rule)).toContain(x.overriddenBy);
      }
    }
    // The period the native is in now is marked.
    expect(d.periods.some((p) => (p as { now?: boolean }).now)).toBe(true);
  });

  it('agrees with the overview on every domain verdict', async () => {
    const { trace } = await run('chart_reading', { ...GORAKHPUR, topic: 'overview' });
    const overview = trace?.overview as { domain: string; verdict: string; row: string }[];
    expect(overview.map((x) => x.domain)).toContain('marriage');
    for (const o of overview) {
      const topic = o.domain === 'personality' ? undefined : o.domain;
      if (topic === undefined) continue;
      const d = (await run('chart_reading', { ...GORAKHPUR, topic })).trace?.domain as Domain;
      expect({ domain: o.domain, verdict: d.verdict, row: d.decision.row }).toEqual({
        domain: o.domain,
        verdict: o.verdict,
        row: o.row,
      });
    }
  });

  it('keeps the compact trace short and lists only periods ahead', async () => {
    const compact = await run('chart_reading', { ...GORAKHPUR, topic: 'career' });
    const full = await run('chart_reading', { ...GORAKHPUR, topic: 'career', trace: 'full' });
    const size = (t?: Trace): number => JSON.stringify(t).length;
    expect(size(compact.trace)).toBeLessThan(12_000);
    expect(size(full.trace)).toBeGreaterThan(size(compact.trace));
    const d = compact.trace?.domain as Domain;
    expect(d.periods.length).toBeLessThanOrEqual(12);
    expect(d.periodsOmitted).toBeGreaterThan(0);
    for (const p of d.periods) expect(p.level).not.toBe('PD');
    for (const p of d.periods) expect(p.end > NOW.toISOString().slice(0, 10)).toBe(true);
  });

  it('reports Mangal dosha by the classical rule and the popular one apart', async () => {
    const { trace } = await run('chart_reading', { ...GORAKHPUR, topic: 'mangal_dosha' });
    const m = trace?.mangalDosha as {
      classical: string;
      marsHouse: number;
      popular: { present: boolean; frames: string[] };
      source: string;
    };
    // Mars in the 2nd from Libra Lagna: not a Mangal house by BPHS 80.47, but the popular
    // reckoning from Venus finds it, and the trace keeps the two apart.
    expect(m.marsHouse).toBe(2);
    expect(m.classical).toBe('absent');
    expect(m.popular.present).toBe(true);
    expect(m.source).toBe('BPHS 80.47');
  });

  it('lists only yogas that formed, and says how many were checked', async () => {
    const { text, trace } = await run('yogas', GORAKHPUR);
    const y = trace?.yogas as { present: { name: string }[]; checked: number; absent?: unknown };
    expect(y.checked).toBeGreaterThan(y.present.length);
    expect(y.absent).toBeUndefined();
    for (const p of y.present) expect(text).toContain(p.name);
  });

  it('adds the koota scores to a match', async () => {
    const r = await run('match_charts', {
      groom: GORAKHPUR,
      bride: { date: '1984-03-02', time: '07:45', place: 'Lucknow, India' },
    });
    const m = (r.trace?.matches as { total: number; kootas: { score: number }[] }[])[0];
    expect(m?.kootas).toHaveLength(8);
    const sum = m?.kootas.reduce((a, k) => a + k.score, 0) ?? 0;
    expect(sum).toBeCloseTo(m?.total ?? -1, 5);
    expect(r.text).toContain(`Total: ${String(m?.total)} of 36`);
  });

  it('gives no trace on transits, which has no trace option', async () => {
    const r = await run('transits', GORAKHPUR);
    expect(r.trace).toBeUndefined();
    expect(r.text).not.toContain('Reasoning trace');
  });
});
