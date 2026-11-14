/**
 * The sixteen divisional charts (shodashavarga) of BPHS ch. 6, Santhanam's numbering. The list
 * and its order are BPHS 6.3-4; each sign rule is in varga.ts with its verse. Variant choices
 * (Sun/Moon hora, 1-5-9 drekkana, D60 counted from the sign itself) are in
 * docs/adr/0015-shodashavarga-vimshopaka.md. Verses checked against the Sanskrit e-text at
 * enjoylearningsanskrit.com (chapter 6) and Santhanam's BPHS vol. 1 (archive.org scan).
 */
import type { SignIndex } from '../contracts.js';
import { vargaSign } from './varga.js';

/** The sixteen vargas in the order of BPHS 6.3-4. */
export const SHODASHAVARGA = [
  'D1',
  'D2',
  'D3',
  'D4',
  'D7',
  'D9',
  'D10',
  'D12',
  'D16',
  'D20',
  'D24',
  'D27',
  'D30',
  'D40',
  'D45',
  'D60',
] as const;
export type ShodashaVargaId = (typeof SHODASHAVARGA)[number];

/** The sign that sidereal longitude `lon` occupies in varga `id`. */
export function vargaSignAny(id: ShodashaVargaId, lon: number): SignIndex {
  return vargaSign(id, lon);
}
