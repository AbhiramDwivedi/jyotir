/** FNV-1a 64-bit over a string's UTF-16 code units, as 16 hex digits. Deterministic, not cryptographic. */
export function fnv1a64(s: string): string {
  const prime = 0x100000001b3n;
  const mask = 0xffffffffffffffffn;
  let h = 0xcbf29ce484222325n;
  for (let i = 0; i < s.length; i++) {
    h ^= BigInt(s.charCodeAt(i));
    h = (h * prime) & mask;
  }
  return h.toString(16).padStart(16, '0');
}
