import { readFileSync } from 'node:fs';

/** Reads a JSON file from the repo-root fixtures/ directory. The caller states the shape. */
export function readFixture<T>(relPath: string): T {
  const url = new URL(`../../../fixtures/${relPath}`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8')) as unknown as T;
}

/** Smallest absolute difference between two angles, degrees. */
export function angleDiff(a: number, b: number): number {
  const d = ((((a - b) % 360) + 540) % 360) - 180;
  return Math.abs(d);
}

/** Unwraps a successful result or fails the test with the diagnostics. */
export function unwrap<T>(
  r:
    | { ok: true; value: T }
    | { ok: false; diagnostics: readonly { code: string; message: string }[] },
): T {
  if (!r.ok) throw new Error(r.diagnostics.map((d) => `${d.code}: ${d.message}`).join('; '));
  return r.value;
}
