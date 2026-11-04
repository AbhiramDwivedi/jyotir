import { isDeepStrictEqual } from 'node:util';

/**
 * Merges per-domain keyed objects into one. The same key in two modules is allowed only when
 * both values are deep-equal (a verse several domains cite); otherwise it throws.
 */
export function mergeKeyed(label, parts) {
  const out = {};
  for (const part of parts)
    for (const [k, v] of Object.entries(part)) {
      if (k in out && !isDeepStrictEqual(out[k], v))
        throw new Error(`${label}: key ${k} is defined twice with different content`);
      out[k] = v;
    }
  return out;
}
