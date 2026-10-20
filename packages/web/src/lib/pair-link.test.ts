import { describe, expect, it } from 'vitest';
import { decodePair, encodePair, PAIR_PREFIX } from './pair-link';
import { encodeShare, type ShareV1 } from './share-link';

const GROOM: ShareV1 = {
  name: 'Ram',
  gender: 'male',
  localDate: '1990-05-01',
  localTime: '06:15',
  timeAccuracy: { plusMinusMin: 20 },
  lat: 28.65195,
  lon: 77.23149,
  tz: 'Asia/Kolkata',
  asOf: '2026-10-20',
  place: 'Delhi, Delhi, India',
};
const BRIDE: ShareV1 = {
  name: 'सीता',
  gender: 'female',
  localDate: '1992-02-29',
  timeAccuracy: 'unknown',
  lat: 19.07283,
  lon: 72.88261,
  tz: 'LMT',
  offsetOverride: 19800,
  asOf: '2026-10-20',
};

describe('pair link v1', () => {
  it('round-trips both people exactly, groom first', async () => {
    const hash = await encodePair({ groom: GROOM, bride: BRIDE });
    expect(hash.startsWith(PAIR_PREFIX)).toBe(true);
    expect(hash).toMatch(/^#v1pair:[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
    const back = await decodePair(hash);
    expect(back).toEqual({ ok: true, value: { groom: GROOM, bride: BRIDE } });
    const swapped = await decodePair(await encodePair({ groom: BRIDE, bride: GROOM }));
    expect(swapped.ok && swapped.value.groom).toEqual(BRIDE);
  });

  it('each half is the single-person share body (same codec)', async () => {
    const hash = await encodePair({ groom: GROOM, bride: BRIDE });
    const [g] = hash.slice(PAIR_PREFIX.length).split('.');
    expect(`#v1:${g ?? ''}`).toBe(await encodeShare(GROOM));
  });

  it('rejects missing, foreign and damaged links without throwing', async () => {
    expect(await decodePair('')).toEqual({ ok: false, error: 'missing' });
    expect(await decodePair('#v1:abc')).toEqual({ ok: false, error: 'not-pair' });
    expect(await decodePair('#v1pair:abc')).toEqual({ ok: false, error: 'damaged' });
    expect(await decodePair('#v1pair:abc.def')).toEqual({ ok: false, error: 'damaged' });
    const good = await encodePair({ groom: GROOM, bride: BRIDE });
    expect((await decodePair(`${good}.x`)).ok).toBe(false);
    expect((await decodePair(good.slice(0, -6))).ok).toBe(false);
  });
});
