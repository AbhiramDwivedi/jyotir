import { readFileSync } from 'node:fs';
import { loadSwe, type Swe } from '@jyotir/swe-wasm';
import type { Result } from '../src/index.js';

/** Reads a JSON file from the repo-root fixtures/ directory. The caller states the shape. */
export function readFixture(relPath: string): unknown {
  const url = new URL(`../../../fixtures/${relPath}`, import.meta.url);
  return JSON.parse(readFileSync(url, 'utf8'));
}

/** Smallest absolute difference between two angles, degrees. */
export function angleDiff(a: number, b: number): number {
  return Math.abs(((((a - b) % 360) + 540) % 360) - 180);
}

export function unwrap<T>(r: Result<T>): T {
  if (!r.ok) throw new Error(r.diagnostics.map((d) => `${d.code}: ${d.message}`).join('; '));
  return r.value;
}

/** The single segment of an exact-time fact. */
export function only<T>(seg: readonly { readonly value: T }[]): T {
  const [first, ...rest] = seg;
  if (first === undefined || rest.length > 0) throw new Error('expected exactly one segment');
  return first.value;
}

let shared: Promise<Swe> | undefined;
export const swe = (): Promise<Swe> => (shared ??= loadSwe());

/**
 * Yields to the event loop at the start of each fast-check run. The vitest worker answers its RPC
 * to the main process only between event-loop tasks, and birpc gives up after 60 s: a property
 * test run as one synchronous block under whole-suite load is an unhandled
 * `Timeout calling "onTaskUpdate"`.
 */
export const yieldToWorker = (): Promise<void> => new Promise((r) => setImmediate(r));
