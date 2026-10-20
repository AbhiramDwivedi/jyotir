import { readFileSync, readdirSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { createPlaceSearch, normalizeQuery, type PlaceHit } from '../src/index.js';
import { nodeFsFetcher } from '../src/node.js';

const dataDir = new URL('../data/', import.meta.url);
const places = createPlaceSearch(nodeFsFetcher());

async function search(q: string, limit = 10): Promise<PlaceHit[]> {
  const r = await places.search(q, limit);
  if (!r.ok) throw new Error(r.message);
  return r.value;
}

describe('search', () => {
  it('finds Allahabad and Prayagraj as the same place', async () => {
    const a = await search('Allahabad');
    const p = await search('Prayagraj');
    expect(a[0]?.id).toBe(p[0]?.id);
    expect(a[0]?.countryCode).toBe('IN');
    expect(a[0]?.tz).toBe('Asia/Kolkata');
    expect(a[0]?.lat).toBeCloseTo(25.45, 0);
  });

  it('resolves historical names to the modern place', async () => {
    const bombay = (await search('Bombay'))[0];
    expect(bombay?.name).toBe('Mumbai');
    expect(bombay?.tz).toBe('Asia/Kolkata');
    expect(bombay?.population).toBeGreaterThan(5_000_000);
    const pairs: [string, string][] = [
      ['Calcutta', 'Kolkata'],
      ['Madras', 'Chennai'],
      ['Benares', 'Varanasi'],
      ['Banaras', 'Varanasi'],
      ['Poona', 'Pune'],
      ['Gurgaon', 'Gurugram'],
    ];
    for (const [old, now] of pairs) {
      const hit = (await search(old)).find((h) => h.countryCode === 'IN');
      expect(hit, old).toBeDefined();
      expect(
        (await search(now)).some((h) => h.id === hit?.id),
        now,
      ).toBe(true);
    }
    expect((await search('Madras'))[0]?.name).toBe('Chennai');
    expect((await search('Calcutta'))[0]?.name).toBe('Kolkata');
  });

  it('finds Shillong, Porbandar and small Indian places', async () => {
    const sh = (await search('Shillong'))[0];
    expect(sh?.admin1).toBe('Meghalaya');
    expect(sh?.tz).toBe('Asia/Kolkata');
    const pb = (await search('Porbandar'))[0];
    expect(pb?.admin1).toBe('Gujarat');
    expect(pb?.lat).toBeCloseTo(21.64, 1);
    const manali = await search('Manali');
    expect(manali.some((h) => h.countryCode === 'IN' && h.admin1 === 'Himachal Pradesh')).toBe(
      true,
    );
  });

  it('matches Devanagari alternate names', async () => {
    const hits = await search('दिल्ली');
    expect(hits.length).toBeGreaterThan(0);
    expect(hits[0]?.countryCode).toBe('IN');
    expect(hits[0]?.name).toBe('Delhi');
  });

  it('London resolves Europe/London; diacritics fold', async () => {
    const london = (await search('London'))[0];
    expect(london?.countryCode).toBe('GB');
    expect(london?.tz).toBe('Europe/London');
    const sp = (await search('sao paulo'))[0];
    expect(sp?.name).toBe('São Paulo');
    expect(sp?.tz).toBe('America/Sao_Paulo');
    expect((await search('SÃO  paulo'))[0]?.id).toBe(sp?.id);
  });

  it('ranks exact before prefix, then by population', async () => {
    const hits = await search('delhi', 20);
    expect(hits[0]?.matched).toBe('delhi');
    const exact = hits.filter((h) => h.matched === 'delhi').length;
    for (let i = exact + 1; i < hits.length; i++)
      expect(hits[i - 1]?.population ?? 0).toBeGreaterThanOrEqual(hits[i]?.population ?? 0);
    expect((await search('mum', 5)).some((h) => h.name === 'Mumbai')).toBe(true);
  });

  it('handles short, odd and invalid input without throwing', async () => {
    expect(await search('a')).toEqual([]);
    expect(await search('   ')).toEqual([]);
    expect(await search('zzzzqqqqxx')).toEqual([]);
    const bad = await places.search('abc', 0);
    expect(bad.ok ? 'ok' : bad.error).toBe('bad-input');
    const broken = createPlaceSearch(() => Promise.reject(new Error('offline')));
    const r = await broken.search('london');
    expect(r.ok ? 'ok' : r.error).toBe('fetch-failed');
  });

  it('loads only a few shards for a query and caches them', async () => {
    const seen: string[] = [];
    const f = nodeFsFetcher();
    const ps = createPlaceSearch((p) => (seen.push(p), f(p)));
    await ps.search('san jose');
    const n = seen.length;
    expect(n).toBeLessThanOrEqual(5);
    await ps.search('san jose');
    expect(seen.length).toBe(n);
  });
});

type GridRow = [number, string, string, string, number, number, number];

describe('nearest', () => {
  it('returns the Prayagraj/Allahabad area for 25.45, 81.85', async () => {
    const r = await places.nearest(25.45, 81.85);
    if (!r.ok || !r.value) throw new Error('no result');
    expect(['Prayagraj', 'Allahabad']).toContain(r.value.name);
    expect(r.value.tz).toBe('Asia/Kolkata');
    expect(r.value.distanceKm).toBeLessThan(10);
  });

  it('agrees with brute force over every grid file', async () => {
    const manifest = JSON.parse(readFileSync(new URL('manifest.json', dataDir), 'utf8')) as {
      grid: { files: [number, string][] };
    };
    const all: GridRow[] = [];
    for (const [, f] of manifest.grid.files)
      for (const rows of Object.values(
        JSON.parse(readFileSync(new URL(f, dataDir), 'utf8')) as Record<string, GridRow[]>,
      ))
        all.push(...rows);
    const hav = (a: number, b: number, c: number, d: number) => {
      const r = Math.PI / 180;
      const x =
        Math.sin(((c - a) * r) / 2) ** 2 +
        Math.cos(a * r) * Math.cos(c * r) * Math.sin(((d - b) * r) / 2) ** 2;
      return 2 * 6371.0088 * Math.asin(Math.sqrt(x));
    };
    const pts: [number, number][] = [
      [28.61, 77.21],
      [19.07, 72.87],
      [51.5, -0.12],
      [-33.87, 151.2],
      [64.1, -21.9],
      [0.5, 179.9],
      [-17.7, -179.9],
      [35.0, 139.0],
      [40.7, -74.0],
      [-1.3, 36.8],
      [-54.8, -68.3],
    ];
    for (const [la, lo] of pts) {
      const r = await places.nearest(la, lo);
      if (!r.ok || !r.value) throw new Error(`no result ${String(la)},${String(lo)}`);
      let best = Infinity;
      for (const p of all) best = Math.min(best, hav(la, lo, p[4], p[5]));
      expect(r.value.distanceKm).toBeCloseTo(best, 6);
    }
  });

  it('returns null in the open ocean and rejects bad coordinates', async () => {
    const r = await places.nearest(-45, -130);
    expect(r.ok && r.value === null).toBe(true);
    const bad = await places.nearest(91, 0);
    expect(bad.ok ? 'ok' : bad.error).toBe('bad-input');
  });
});

describe('data integrity', () => {
  type Row = [string, number, string, string, string, string, number, number, number, number];
  const manifest = JSON.parse(readFileSync(new URL('manifest.json', dataDir), 'utf8')) as {
    tz: string[];
    countries: Record<string, string>;
    search: [string, string][];
  };
  const tzIndex = JSON.parse(
    readFileSync(new URL('../../tzdata/data/index.json', import.meta.url), 'utf8'),
  ) as { zones: string[]; links: Record<string, string> };

  it('every tz in the manifest exists in packages/tzdata (zone or link)', () => {
    const known = new Set([...tzIndex.zones, ...Object.keys(tzIndex.links)]);
    expect(manifest.tz.filter((z) => !known.has(z))).toEqual([]);
  });

  it('shards are contiguous, sorted, normalised; every row tz is valid', () => {
    const firsts = manifest.search.map((s) => s[0]);
    expect(firsts[0]).toBe('');
    expect(firsts).toEqual([...firsts].sort());
    const known = new Set([...tzIndex.zones, ...Object.keys(tzIndex.links)]);
    let prevKey = '';
    let prevLast = '';
    const tzUsed = new Set<number>();
    manifest.search.forEach(([first, file], i) => {
      const rows = JSON.parse(readFileSync(new URL(file, dataDir), 'utf8')) as Row[];
      expect(rows.length).toBeGreaterThan(0);
      const next = manifest.search[i + 1]?.[0];
      // no equal key straddles two shards (the loader relies on it)
      expect(rows[0]?.[0]).not.toBe(prevLast);
      prevLast = rows[rows.length - 1]?.[0] ?? '';
      for (const r of rows) {
        const bad = (why: string) => new Error(`${file}: ${why} (${r[0]})`);
        if (r[0] < prevKey || r[0] < first) throw bad('not sorted / before shard start');
        prevKey = r[0];
        if (next !== undefined && r[0] >= next) throw bad(`>= next shard start ${next}`);
        if (normalizeQuery(r[0]) !== r[0]) throw bad('key not normalised');
        if (!manifest.countries[r[5]]) throw bad('unknown country');
        const tz = manifest.tz[r[8]];
        if (tz === undefined || !known.has(tz)) throw bad('tz missing from tzdata');
        if (Math.abs(r[6]) > 90 || Math.abs(r[7]) > 180) throw bad('bad coords');
        tzUsed.add(r[8]);
      }
    });
    expect(tzUsed.size).toBe(manifest.tz.length);
  });

  // Gzips all ~290 data files; under full-suite parallel load this exceeds vitest's 5 s default.
  it('budgets: manifest <= 20 KB gz, every file <= 40 KB gz', { timeout: 30_000 }, () => {
    const gz = (rel: string) => gzipSync(readFileSync(new URL(rel, dataDir))).length;
    expect(gz('manifest.json')).toBeLessThanOrEqual(20 * 1024);
    for (const sub of ['s', 'g'])
      for (const f of readdirSync(new URL(`${sub}/`, dataDir)))
        expect(gz(`${sub}/${f}`), `${sub}/${f}`).toBeLessThanOrEqual(40 * 1024);
  });
});
