import { describe, expect, it } from 'vitest';
import { createZoneLoader, parseZoneFile, RANGE_UTC, zonePath } from './index.js';
import { nodeFsFetcher } from './node.js';

const loader = createZoneLoader(nodeFsFetcher());

describe('tzdata loader', () => {
  it('reads the pinned index', async () => {
    const idx = await loader.index();
    if (!idx.ok) throw new Error(idx.message);
    expect(idx.value.version).toBe('2026e');
    expect(idx.value.rangeUtc).toEqual(RANGE_UTC);
    expect(idx.value.links['Asia/Calcutta']).toBe('Asia/Kolkata');
    expect(idx.value.zones.length).toBeGreaterThan(300);
  });

  it('loads a zone and resolves an alias to the same cached table', async () => {
    const a = await loader.zone('Asia/Kolkata');
    const b = await loader.zone('Asia/Calcutta');
    if (!a.ok || !b.ok) throw new Error('load failed');
    expect(b.value).toBe(a.value);
    expect(a.value.name).toBe('Asia/Kolkata');
    expect(a.value.aliases).toContain('Asia/Calcutta');
    // tzdata asia: "Zone Asia/Kolkata 5:53:28 - LMT 1854 Jun 28"
    expect(a.value.types[a.value.initial]).toEqual({ offsetSec: 21208, isDst: false, abbr: 'LMT' });
  });

  it('reports unknown zones and fetch failures without throwing', async () => {
    const r = await loader.zone('Mars/Olympus_Mons');
    expect(r.ok ? 'ok' : r.error).toBe('unknown-zone');
    const broken = createZoneLoader(() => Promise.reject(new Error('offline')));
    const s = await broken.zone('Asia/Kolkata');
    expect(s.ok ? 'ok' : s.error).toBe('fetch-failed');
  });

  it('every zone file parses, carries the index version and is sorted', async () => {
    const idx = await loader.index();
    if (!idx.ok) throw new Error(idx.message);
    const fetchText = nodeFsFetcher();
    for (const name of idx.value.zones) {
      const t = parseZoneFile(JSON.parse(await fetchText(zonePath(name))));
      expect(t.version).toBe(idx.value.version);
      expect(t.name).toBe(name);
    }
  });

  it('rejects malformed data', () => {
    expect(() => parseZoneFile({ version: 'x', name: 'Y', types: [], t: [], i: [] })).toThrow();
    expect(() =>
      parseZoneFile({
        version: 'x',
        name: 'Y',
        types: [[0, 0, 'Z']],
        initial: 0,
        t: [2, 1],
        i: [0, 0],
      }),
    ).toThrow(/order/);
  });
});
