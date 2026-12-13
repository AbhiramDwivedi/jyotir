/**
 * The reasoning trace on tool replies, checked on a public figure's chart: Sachin Tendulkar,
 * 24 Apr 1973, 16:20, Mumbai (a review chart in packages/predict). Positions are checked against
 * independent values (PyEphem with the Lahiri ayanamsa); the trace's structure is checked for the
 * invariants a model relies on when it reads it. Mangal dosha and the match use Indira Gandhi's
 * chart, and the gandanta warning a synthetic moment that is no one's birth.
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

const TENDULKAR = { date: '1973-04-24', time: '16:20', place: 'Mumbai, India' };
const INDIRA = { date: '1917-11-19', time: '23:11', place: 'Allahabad, India' };
/** Not a person's birth: a moment chosen because the Moon is in the last pada of Pisces. */
const GANDANTA_MOMENT = { date: '1973-05-01', time: '18:00', place: 'Mumbai, India' };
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
  const trace = traceInText(text);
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

describe('reasoning trace, Tendulkar 24 Apr 1973 16:20 Mumbai', () => {
  it('gives the chart positions that independent ephemerides give', async () => {
    const { trace } = await run('birth_chart', TENDULKAR);
    expect(trace?.schema).toBe('jyotir-trace@1');
    const lagna = trace?.lagna as { sign: string; deg: number; nakshatra: string; lord: string };
    expect(lagna.sign).toBe('Virgo');
    expect(lagna.deg).toBeCloseTo(4.3, 1);
    expect(lagna.nakshatra).toBe('Uttara Phalguni');
    expect(lagna.lord).toBe('Mercury');
    const g = Object.fromEntries(
      (trace?.grahas as { graha: string; sign: string; deg: number; nakshatra: string }[]).map(
        (x) => [x.graha, x],
      ),
    );
    expect(g.Moon).toMatchObject({ sign: 'Sagittarius', nakshatra: 'Purva Ashadha' });
    expect(g.Moon?.deg).toBeCloseTo(26.25, 1);
    expect(g.Sun).toMatchObject({ sign: 'Aries' });
    expect(g.Sun?.deg).toBeCloseTo(10.6, 1);
    expect(g.Rahu).toMatchObject({ sign: 'Sagittarius' });
    expect(g.Rahu?.deg).toBeCloseTo(17.8, 0);
    expect(trace?.conventions).toMatchObject({ ayanamsa: 'lahiri', houses: 'whole-sign' });
  });

  it('says how far the birth time can move before the Lagna changes, and is right', async () => {
    const { trace } = await run('chart_reading', { ...TENDULKAR, topic: 'career', trace: 'full' });
    const s = (
      trace?.sensitivity as {
        point: string;
        boundary: string;
        minutes: number;
        becomes: string;
        ifBorn: string;
      }[]
    ).find((x) => x.point === 'Lagna' && x.boundary === 'sign');
    expect(s).toMatchObject({ becomes: 'Leo', ifBorn: 'earlier' });
    expect(s?.minutes).toBeGreaterThan(17);
    expect(s?.minutes).toBeLessThan(20);
    // The chart itself agrees: still Virgo 18 minutes earlier, Leo a minute before that.
    const at = async (time: string): Promise<string> =>
      ((await run('birth_chart', { ...TENDULKAR, time })).trace?.lagna as { sign: string }).sign;
    expect(await at('16:02')).toBe('Virgo');
    expect(await at('16:01')).toBe('Leo');
  });

  it('sends each reply once, as one text block with no structuredContent', async () => {
    // Claude shows the model only structuredContent when it is present and ChatGPT shows both,
    // so a reply with both would reach one model without its prose and the other twice.
    for (const [name, args] of [
      ['birth_chart', TENDULKAR],
      ['birth_chart', { ...TENDULKAR, trace: 'none' }],
      ['chart_reading', { ...TENDULKAR, topic: 'overview' }],
      ['chart_reading', { ...TENDULKAR, topic: 'career', trace: 'none' }],
      ['yogas', TENDULKAR],
    ] as const) {
      const r = await callTool(name, args, deps);
      expect(r).not.toHaveProperty('structuredContent');
      expect(r.content).toHaveLength(1);
      const t = r.content[0]?.text ?? '';
      expect(t.split('## Reasoning trace').length).toBeLessThanOrEqual(2);
    }
    const { text, trace } = await run('chart_reading', { ...TENDULKAR, topic: 'overview' });
    expect(trace?.schema).toBe('jyotir-trace@1');
    expect(text).toContain('In your chart:');
    expect(text).toContain('Period now:');
    expect(text).toContain('What this means for you');
  });

  it('leaves the prose before the trace unchanged', async () => {
    const withIt = await run('chart_reading', { ...TENDULKAR, topic: 'career' });
    const without = await run('chart_reading', { ...TENDULKAR, topic: 'career', trace: 'none' });
    expect(without.trace).toBeUndefined();
    expect(without.text).not.toContain('Reasoning trace');
    expect(withIt.text.startsWith(without.text)).toBe(true);
  });

  it('warns about the points this birth time leaves close to an edge', async () => {
    const { text, trace } = await run('birth_chart', TENDULKAR);
    const codes = (trace?.warnings as { code: string; ambiguous: boolean }[]).map((w) => w.code);
    // Lagna 18 minutes from Leo, the navamsa lagna close to its edge, and the Moon 0.42 degrees
    // from leaving Purva Ashadha.
    expect(codes).toEqual([
      'lagna-near-sign-edge',
      'navamsa-lagna-near-edge',
      'moon-near-nakshatra-edge',
    ]);
    expect(text).toContain('Birth-time checks');
    expect(text).toMatch(/Lagna sign: Virgo, becomes Leo if born 18\.3 minutes earlier/);
    // An exact time leaves nothing ambiguous.
    const s = r(trace);
    expect(s.lagna.ambiguous).toEqual({ sign: false, nakshatra: false, navamsa: false });
    for (const g of s.grahas) expect(Object.values(g.ambiguous).some(Boolean)).toBe(false);
    for (const w of trace?.warnings as { ambiguous: boolean }[]) expect(w.ambiguous).toBe(false);
  });

  it('warns when the Moon is in gandanta', async () => {
    const { text, trace } = await run('birth_chart', GANDANTA_MOMENT);
    const codes = (trace?.warnings as { code: string }[]).map((w) => w.code);
    // Moon at 28.9 degrees Pisces, in the last pada before the Pisces-Aries junction.
    expect(codes).toEqual(['lagna-near-sign-edge', 'navamsa-lagna-near-edge', 'moon-gandanta']);
    expect(text).toMatch(/Moon is in gandanta/);
  });

  it('flags each field the given time window crosses, and only those', async () => {
    const approx = { ...TENDULKAR, time_accuracy: 'approximate', time_plus_minus_minutes: 30 };
    const res = await callTool('birth_chart', approx, deps);
    const trace = traceInText(res.content[0]?.text ?? '') as Trace;
    const s = r(trace);
    // 16:20 plus or minus 30 minutes reaches back past 16:01, where the Lagna is Leo.
    expect(s.lagna.ambiguous.sign).toBe(true);
    expect(s.lagna.ambiguous.navamsa).toBe(true);
    const moon = s.grahas.find((g) => g.graha === 'Moon');
    expect(moon?.ambiguous.sign).toBe(false);
    expect(moon?.ambiguous.house).toBe(true);
    const changes = (trace.birthTime as { changes: { kind: string; to: string }[] }).changes;
    expect(changes).toContainEqual(
      expect.objectContaining({ kind: 'lagna-sign', from: 'Leo', to: 'Virgo' }) as unknown,
    );
    const codes = (trace.warnings as { code: string }[]).map((w) => w.code);
    expect(codes).toContain('window-crosses-boundary');
  });

  it('drops the review banner from readings and says what a reading is as data', async () => {
    const { text, trace } = await run('chart_reading', { ...TENDULKAR, topic: 'overview' });
    expect(text).not.toContain('Draft: not yet reviewed');
    expect(trace?.reading).toEqual({
      basis: 'classical texts',
      kind: 'tendencies, not certainties',
      reviewed: false,
    });
    for (const o of trace?.overview as { ambiguous: boolean }[]) expect(o.ambiguous).toBe(false);
  });

  it('turns away a trace value it does not know', async () => {
    const r = await run('chart_reading', { ...TENDULKAR, topic: 'career', trace: 'verbose' });
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/trace must be one of/);
  });

  it('shows each verdict with the decision row and the findings behind it', async () => {
    const { trace } = await run('chart_reading', { ...TENDULKAR, topic: 'career', trace: 'full' });
    const d = trace?.domain as Domain;
    expect(d.domain).toBe('career');
    expect(d.verdict).toBe('mixed');
    expect(d.decision.row).toBe('CAR-99');
    expect(d.decision.inputs.find((i) => i.input === 'L')?.state).toBe('challenging');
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
      // An overridden finding names the exception that overrode it, and that exception is in the
      // same family, on the exception rung, cancelling that rule. A cancelling exception (here
      // neecha-bhanga on Jupiter) can stand as a modifier: it sets the finding aside without
      // deciding the family's state itself.
      for (const x of ranked.filter((y) => y.role === 'overridden')) {
        expect(x.overriddenBy).toBeDefined();
        const by = f.findings.find((y) => y.rule === x.overriddenBy);
        expect(by?.rung).toBe('exception');
        expect(['decided', 'modifier']).toContain(by?.role);
        expect((by as { cancels?: string } | undefined)?.cancels ?? x.rule).toBe(x.rule);
      }
    }
    // This chart has one: Jupiter's debilitation as karaka of work, cancelled by neecha-bhanga.
    const overridden = d.families.flatMap((f) => f.findings).filter((x) => x.role === 'overridden');
    expect(overridden.map((x) => x.overriddenBy)).toContain('career.karaka.neecha-bhanga@1');
    // The period the native is in now is marked.
    expect(d.periods.some((p) => (p as { now?: boolean }).now)).toBe(true);
  });

  it('agrees with the overview on every domain verdict', async () => {
    const { trace } = await run('chart_reading', { ...TENDULKAR, topic: 'overview' });
    const overview = trace?.overview as { domain: string; verdict: string; row: string }[];
    expect(overview.map((x) => x.domain)).toContain('marriage');
    for (const o of overview) {
      const topic = o.domain === 'personality' ? undefined : o.domain;
      if (topic === undefined) continue;
      const d = (await run('chart_reading', { ...TENDULKAR, topic })).trace?.domain as Domain;
      expect({ domain: o.domain, verdict: d.verdict, row: d.decision.row }).toEqual({
        domain: o.domain,
        verdict: o.verdict,
        row: o.row,
      });
    }
  });

  it('keeps the compact trace short and lists only periods ahead', async () => {
    const compact = await run('chart_reading', { ...TENDULKAR, topic: 'career' });
    const full = await run('chart_reading', { ...TENDULKAR, topic: 'career', trace: 'full' });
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
    const { trace } = await run('chart_reading', { ...INDIRA, topic: 'mangal_dosha' });
    const m = trace?.mangalDosha as {
      classical: string;
      marsHouse: number;
      popular: { present: boolean; frames: string[] };
      source: string;
    };
    // Mars in the 2nd from the Lagna: not a Mangal house by BPHS 80.47, but the popular
    // reckoning from the Moon finds it, and the trace keeps the two apart.
    expect(m.marsHouse).toBe(2);
    expect(m.classical).toBe('absent');
    expect(m.popular.present).toBe(true);
    expect(m.popular.frames).toEqual(['Moon']);
    expect(m.source).toBe('BPHS 80.47');
  });

  it('lists only yogas that formed, and says how many were checked', async () => {
    const { text, trace } = await run('yogas', TENDULKAR);
    const y = trace?.yogas as { present: { name: string }[]; checked: number; absent?: unknown };
    expect(y.checked).toBeGreaterThan(y.present.length);
    expect(y.absent).toBeUndefined();
    for (const p of y.present) expect(text).toContain(p.name);
  });

  it('adds the koota scores to a match', async () => {
    const r = await run('match_charts', {
      groom: TENDULKAR,
      bride: INDIRA,
    });
    const m = (r.trace?.matches as { total: number; kootas: { score: number }[] }[])[0];
    expect(m?.kootas).toHaveLength(8);
    const sum = m?.kootas.reduce((a, k) => a + k.score, 0) ?? 0;
    expect(sum).toBeCloseTo(m?.total ?? -1, 5);
    expect(r.text).toContain(`Total: ${String(m?.total)} of 36`);
  });

  it('gives transits a trace with only the conventions used, since it has no trace option', async () => {
    const r = await run('transits', TENDULKAR);
    expect(r.trace).toMatchObject({
      conventions: { ayanamsa: 'lahiri', node: 'mean', defaults: true },
    });
    expect(Object.keys(r.trace ?? {}).sort()).toEqual(['conventions', 'guide', 'schema']);
  });
});
