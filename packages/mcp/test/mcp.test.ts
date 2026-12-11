import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { createPlaceSearch } from '@jyotir/places';
import { nodeFsFetcher as placesFetcher } from '@jyotir/places/node';
import { createJyotishWorkerApi } from '@jyotir/predict/src/api';
import { loadSwe } from '@jyotir/swe-wasm';
import { createZoneLoader } from '@jyotir/tzdata';
import { nodeFsFetcher as tzFetcher } from '@jyotir/tzdata/node';
import { handleMcp, MAX_ARG_STRING, type McpOptions, type Quota } from '../src/mcp.js';

const wasm = new Uint8Array(
  readFileSync(new URL('../../swe-wasm/artifact/swe.wasm', import.meta.url)),
);
const api = loadSwe({ wasmBinary: wasm }).then((swe) =>
  createJyotishWorkerApi({ swe, loader: createZoneLoader(tzFetcher()) }),
);
const NOW = new Date('2026-12-04T12:00:00Z');
const opts = (quota?: Quota): McpOptions => ({
  deps: { api: () => api, places: createPlaceSearch(placesFetcher()), now: () => NOW },
  ...(quota ? { quota } : {}),
  onError: (tool, err) => {
    throw new Error(`${tool}: ${err instanceof Error ? (err.stack ?? err.message) : String(err)}`);
  },
});

let nextId = 1;
async function rpc(method: string, params?: unknown, o: McpOptions = opts()): Promise<unknown> {
  const res = await handleMcp(
    new Request('https://x.invalid/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: nextId++, method, params }),
    }),
    o,
  );
  expect(res.status).toBe(200);
  const body: { result?: unknown; error?: unknown } = await res.json();
  if (body.error) throw new Error(JSON.stringify(body.error));
  return body.result;
}

interface CallResult {
  content: { text: string }[];
  isError?: boolean;
  structuredContent?: Record<string, unknown>;
}

/** The trace JSON at the end of a reply's text. */
const traceOf = (t: string): Record<string, unknown> =>
  JSON.parse(/```json\n(.*)\n```$/s.exec(t)?.[1] ?? '{}') as Record<string, unknown>;
const call = async (name: string, args: unknown, o?: McpOptions): Promise<CallResult> =>
  (await rpc('tools/call', { name, arguments: args }, o)) as CallResult;

const MUMBAI = { date: '1990-05-15', time: '10:30', place: 'Mumbai, India' };

describe('MCP protocol', () => {
  it('initializes with the asked protocol version and lists read-only tools', async () => {
    const init = (await rpc('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'test', version: '0' },
    })) as { protocolVersion: string; serverInfo: { name: string } };
    expect(init.protocolVersion).toBe('2025-06-18');
    expect(init.serverInfo.name).toBe('jyotir');
    const { tools } = (await rpc('tools/list')) as {
      tools: {
        name: string;
        title: string;
        annotations: { readOnlyHint: boolean; destructiveHint: boolean };
      }[];
    };
    expect(tools.map((t) => t.name)).toEqual([
      'find_place',
      'birth_chart',
      'chart_reading',
      'yogas',
      'transits',
      'match_charts',
    ]);
    for (const t of tools) {
      expect(t.title.length).toBeGreaterThan(0);
      expect(t.annotations.readOnlyHint).toBe(true);
      expect(t.annotations.destructiveHint).toBe(false);
    }
  });

  it('accepts notifications with 202 and refuses GET', async () => {
    const n = await handleMcp(
      new Request('https://x.invalid/mcp', {
        method: 'POST',
        body: JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }),
      }),
      opts(),
    );
    expect(n.status).toBe(202);
    const g = await handleMcp(new Request('https://x.invalid/mcp'), opts());
    expect(g.status).toBe(405);
  });
});

describe('tools', () => {
  it('finds a place with its time zone', async () => {
    const r = await call('find_place', { query: 'Pune, Maharashtra' });
    expect(r.content[0]?.text).toMatch(/Pune, Maharashtra, IN .*Asia\/Kolkata/);
  });

  it('computes a birth chart from a place name', async () => {
    const r = await call('birth_chart', MUMBAI);
    expect(r.isError).toBeUndefined();
    const t = r.content[0]?.text ?? '';
    expect(t).toContain('Lagna (ascendant): Cancer');
    expect(t).toContain('Moon sign (rashi): Sagittarius');
    expect(t).toContain('Rahu mahadasha / Sun antardasha / Saturn pratyantardasha');
    expect(t).toContain('Mumbai, Maharashtra, IN');
    expect(r.structuredContent).toBeUndefined();
    expect(traceOf(t).lagna).toMatchObject({
      sign: 'Cancer',
      ambiguous: { sign: false, nakshatra: false, navamsa: false },
    });
  });

  it('says what is missing when the time is unknown', async () => {
    const r = await call('birth_chart', { date: '1990-05-15', place: 'Mumbai' });
    expect(r.content[0]?.text).toContain('No birth time was given');
  });

  it('returns input problems as tool errors the model can fix', async () => {
    const r = await call('birth_chart', { date: '1990-02-30', place: 'Mumbai' });
    expect(r.isError).toBe(true);
    expect(r.content[0]?.text).toContain('not a real calendar date');
    const p = await call('birth_chart', { date: '1990-05-15', place: 'Qqqqzzx' });
    expect(p.isError).toBe(true);
  });

  it('gives an overview and one topic at a time', async () => {
    const o = await call('chart_reading', { ...MUMBAI, topic: 'overview' });
    const ot = o.content[0]?.text ?? '';
    expect(ot).toContain('## Personality and temperament');
    expect(ot).toContain('## Marriage');
    // The "In your chart" and "Period now" lines add about 1.5k characters across seven topics.
    expect(ot.length).toBeLessThan(20_000);
    // Each topic keeps the placements and period behind it, and its plain summary.
    const career = ot.split('## ').find((x) => x.startsWith('Career')) ?? '';
    expect(career).toContain('In your chart:');
    expect(career).toContain('Period now:');
    expect(career).toContain('What this means for you');
    const m = await call('chart_reading', { ...MUMBAI, topic: 'marriage', gender: 'male' });
    const mt = m.content[0]?.text ?? '';
    expect(mt).toContain('## Marriage');
    expect(mt).not.toContain('## Career');
  });

  it('lists yogas and transits', async () => {
    const y = await call('yogas', MUMBAI);
    expect(y.content[0]?.text).toContain('Shasha yoga');
    const t = await call('transits', MUMBAI);
    expect(t.content[0]?.text).toMatch(/kantaka|sade-sati|ashtama/);
  });

  it('matches two charts out of 36', async () => {
    const r = await call('match_charts', {
      groom: MUMBAI,
      bride: { date: '1992-08-20', time: '06:15', place: 'Delhi' },
    });
    expect(r.content[0]?.text).toMatch(/Total: \d+(\.\d+)? of 36/);
  });
});

describe('quota', () => {
  it('stops engine calls when the quota refuses and leaves lookups free', async () => {
    const seen: [string, number, string | undefined][] = [];
    const quota: Quota = {
      charge(tool, cost, subject) {
        seen.push([tool, cost, subject]);
        return Promise.resolve(cost > 0 ? 'limit reached' : null);
      },
    };
    const r = (await rpc(
      'tools/call',
      { name: 'birth_chart', arguments: MUMBAI, _meta: { 'openai/subject': 'v1/abc' } },
      opts(quota),
    )) as CallResult;
    expect(r.isError).toBe(true);
    expect(r.content[0]?.text).toBe('limit reached');
    expect(seen[0]).toEqual(['birth_chart', 1, 'v1/abc']);
    const f = await call('find_place', { query: 'Delhi' }, opts(quota));
    expect(f.isError).toBeUndefined();
  });
});

describe('guardrails', () => {
  const post = (body: unknown, o: McpOptions = opts()): Promise<Response> =>
    handleMcp(
      new Request('https://x.invalid/mcp', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(body),
      }),
      o,
    );
  const callReq = (id: number, args: unknown = { query: 'Delhi' }): unknown => ({
    jsonrpc: '2.0',
    id,
    method: 'tools/call',
    params: { name: 'find_place', arguments: args },
  });

  it('refuses a caller the rate limit stops, with 429 and retry-after', async () => {
    const res = await post(callReq(1), { ...opts(), rateLimit: () => Promise.resolve(false) });
    expect(res.status).toBe(429);
    expect(res.headers.get('retry-after')).toBe('60');
  });

  it('caps tool calls per batch', async () => {
    const res = await post([1, 2, 3, 4, 5, 6].map((i) => callReq(i)));
    expect(res.status).toBe(400);
    const ok = await post([1, 2].map((i) => callReq(i)));
    expect(ok.status).toBe(200);
  });

  it('turns away overlong arguments as a tool error', async () => {
    const r = await call('find_place', { query: 'x'.repeat(MAX_ARG_STRING + 1) });
    expect(r.isError).toBe(true);
    expect(r.content[0]?.text).toMatch(/too long/);
  });
});
