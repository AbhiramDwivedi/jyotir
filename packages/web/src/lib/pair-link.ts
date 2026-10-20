/**
 * Pair link for the compatibility page: `#v1pair:` + the two share-link v1 bodies joined by
 * '.', groom first (the Ashtakoota tables are directional). Each body is exactly what
 * encodeShare puts after `#v1:`, so the codec, validation and privacy notes are the same.
 */
import { decodeShare, encodeShare, SHARE_PREFIX, type Checked, type ShareV1 } from './share-link';

export const PAIR_PREFIX = '#v1pair:';

export interface PairV1 {
  readonly groom: ShareV1;
  readonly bride: ShareV1;
}

export async function encodePair(p: PairV1): Promise<string> {
  const [g, b] = await Promise.all([encodeShare(p.groom), encodeShare(p.bride)]);
  return `${PAIR_PREFIX}${g.slice(SHARE_PREFIX.length)}.${b.slice(SHARE_PREFIX.length)}`;
}

/** Decodes a location hash ('#v1pair:...'). Never throws; 'missing' when there is no pair. */
export async function decodePair(hash: string): Promise<Checked<PairV1>> {
  if (!hash.startsWith(PAIR_PREFIX))
    return { ok: false, error: hash.length <= 1 ? 'missing' : 'not-pair' };
  const parts = hash.slice(PAIR_PREFIX.length).split('.');
  if (parts.length !== 2 || parts.some((x) => x.length === 0))
    return { ok: false, error: 'damaged' };
  const [g, b] = await Promise.all(parts.map((x) => decodeShare(SHARE_PREFIX + x)));
  if (!g?.ok || !b?.ok) return { ok: false, error: 'damaged' };
  return { ok: true, value: { groom: g.value, bride: b.value } };
}
