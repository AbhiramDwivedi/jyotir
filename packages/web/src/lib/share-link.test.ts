import { afterEach, describe, expect, it, vi } from 'vitest';
import { omit } from './utils';
import {
  canonicalJson,
  checkShare,
  decodeShare,
  deflateRaw,
  disclosedFields,
  encodeShare,
  inflateRaw,
  SHARE_PREFIX,
  toBirthInput,
  type ShareV1,
} from './share-link';

const NEHRU: ShareV1 = {
  name: 'Jawaharlal Nehru',
  gender: 'male',
  localDate: '1889-11-14',
  localTime: '23:30',
  timeAccuracy: 'exact',
  lat: 25.45,
  lon: 81.85,
  tz: 'LMT',
  asOf: '1989-11-14',
  place: 'Allahabad, Uttar Pradesh, IN',
};

const CASES: ShareV1[] = [
  NEHRU,
  {
    gender: 'unspecified',
    localDate: '2000-01-15',
    timeAccuracy: 'unknown',
    lat: 28.6139,
    lon: 77.209,
    tz: 'Asia/Kolkata',
    asOf: '2026-10-20',
  },
  {
    name: 'Ünïcode नाम',
    gender: 'female',
    localDate: '2021-11-07',
    localTime: '01:30:15',
    timeAccuracy: { plusMinusMin: 45 },
    lat: 40.7128,
    lon: -74.006,
    tz: 'America/New_York',
    offsetOverride: -18000,
    ambiguityChoice: 'later',
    asOf: '2026-10-20',
  },
];

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('share link v1', () => {
  it.each(CASES)('round-trips exactly (%#)', async (s) => {
    const hash = await encodeShare(s);
    expect(hash.startsWith(SHARE_PREFIX)).toBe(true);
    expect(hash.slice(SHARE_PREFIX.length)).toMatch(/^[A-Za-z0-9_-]+$/); // base64url, no padding
    const back = await decodeShare(hash);
    expect(back).toEqual({ ok: true, value: s });
    expect(canonicalJson(back.ok ? back.value : s)).toBe(canonicalJson(s));
  });

  it('is deterministic and order-independent (canonical JSON)', async () => {
    const reordered = Object.fromEntries(Object.entries(NEHRU).reverse()) as unknown as ShareV1;
    expect(await encodeShare(reordered)).toBe(await encodeShare(NEHRU));
  });

  it('is compressed raw DEFLATE: a link stays short', async () => {
    const json = new TextEncoder().encode(canonicalJson(NEHRU));
    expect((await deflateRaw(json)).length).toBeLessThan(json.length);
    expect((await encodeShare(NEHRU)).length).toBeLessThan(300);
  });

  it('interoperates with the fflate fallback in both directions', async () => {
    const bytes = new TextEncoder().encode(canonicalJson(NEHRU).repeat(3));
    const native = await deflateRaw(bytes);
    vi.stubGlobal('CompressionStream', undefined);
    vi.stubGlobal('DecompressionStream', undefined);
    expect(await inflateRaw(native)).toEqual(bytes);
    const viaFflate = await deflateRaw(bytes);
    vi.unstubAllGlobals();
    expect(await inflateRaw(viaFflate)).toEqual(bytes);
    vi.stubGlobal('CompressionStream', undefined);
    vi.stubGlobal('DecompressionStream', undefined);
    const hash = await encodeShare(NEHRU);
    expect(await decodeShare(hash)).toEqual({ ok: true, value: NEHRU });
  });

  it('rejects damaged or foreign links with friendly messages, never throwing', async () => {
    expect(await decodeShare('')).toEqual({ ok: false, error: 'missing' });
    expect(await decodeShare('#')).toEqual({ ok: false, error: 'missing' });
    const v2 = await decodeShare('#v2:abc');
    expect(v2.ok).toBe(false);
    for (const h of ['#v1:', '#v1:!!!', '#v1:AAAA', '#v1:' + 'x'.repeat(40)]) {
      const r = await decodeShare(h);
      expect(r.ok).toBe(false);
      if (!r.ok) expect(r.error).toMatch(/damaged/);
    }
    const good = await encodeShare(NEHRU);
    expect((await decodeShare(good.slice(0, -6))).ok).toBe(false);
  });

  it('validates every field', () => {
    const bad = (patch: Record<string, unknown>): boolean => !checkShare({ ...NEHRU, ...patch }).ok;
    expect(bad({ gender: 'x' })).toBe(true);
    expect(bad({ localDate: '1889-02-30' })).toBe(true);
    expect(bad({ localTime: '24:00' })).toBe(true);
    expect(bad({ timeAccuracy: 'unknown' })).toBe(true); // a time with 'unknown'
    expect(bad({ timeAccuracy: { plusMinusMin: 0 } })).toBe(true);
    expect(bad({ lat: 91 })).toBe(true);
    expect(bad({ lon: -181 })).toBe(true);
    expect(bad({ tz: '' })).toBe(true);
    expect(bad({ offsetOverride: 1.5 })).toBe(true);
    expect(bad({ ambiguityChoice: 'first' })).toBe(true);
    expect(bad({ extra: 1 })).toBe(true);
    expect(bad({})).toBe(false);
  });

  it('maps to the engine input: LMT, offset override, window', () => {
    expect(toBirthInput(NEHRU)).toEqual({
      timeAccuracy: 'exact',
      localTime: '23:30',
      localDate: '1889-11-14',
      place: { lat: 25.45, lon: 81.85, lmt: true, label: 'Allahabad, Uttar Pradesh, IN' },
      asOf: '1989-11-14',
      gender: 'male',
    });
    const c = CASES[2];
    if (!c) throw new Error('fixture');
    expect(toBirthInput(c)).toMatchObject({
      timeAccuracy: 'window',
      plusMinusMin: 45,
      place: { offsetOverrideSec: -18000 },
      ambiguityChoice: 'later',
    });
    expect(toBirthInput(c).place).not.toHaveProperty('tz');
    expect(toBirthInput(CASES[1] as ShareV1)).toMatchObject({
      timeAccuracy: 'unknown',
      place: { tz: 'Asia/Kolkata' },
    });
  });

  it('discloses exactly the fields it carries', () => {
    expect(disclosedFields(NEHRU)).toContain('name');
    const anon = omit(NEHRU, 'name');
    expect(disclosedFields(anon)).not.toContain('name');
    expect(disclosedFields(CASES[1] as ShareV1)).not.toContain('birth time');
  });
});
