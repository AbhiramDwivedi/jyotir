/** Artifact integrity: the committed WASM and glue are the ones BUILD_INFO.json describes. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { SE_VERSION } from '../src/index.js';

const dir = new URL('../artifact/', import.meta.url);
const sha256 = (name: string): string =>
  createHash('sha256')
    .update(readFileSync(new URL(name, dir)))
    .digest('hex');

interface BuildInfo {
  seVersion: string;
  seTag: string;
  sourceSha256: string;
  emsdkVersion: string;
  flags: string[];
  artifactSha256: Record<string, string>;
  gzipBytes: Record<string, number>;
}
const info = JSON.parse(readFileSync(new URL('BUILD_INFO.json', dir), 'utf8')) as BuildInfo;

describe('artifact integrity', () => {
  it('swe.wasm and swe.mjs hash to the values in BUILD_INFO.json', () => {
    expect(sha256('swe.wasm')).toBe(info.artifactSha256['swe.wasm']);
    expect(sha256('swe.mjs')).toBe(info.artifactSha256['swe.mjs']);
  });

  it('records the pinned versions and safe flags', () => {
    expect(info.seVersion).toBe(SE_VERSION);
    expect(info.seTag).toBe('v2.10.03');
    expect(info.emsdkVersion).toBe('3.1.74');
    expect(info.sourceSha256).toMatch(/^[0-9a-f]{64}$/);
    expect(info.flags).toContain('-O2');
    expect(info.flags.some((f) => /fast-math|-Ofast/.test(f))).toBe(false);
  });

  it('stays within the 300 KB gzip budget (plan section 12)', () => {
    expect(info.gzipBytes.total ?? Number.POSITIVE_INFINITY).toBeLessThanOrEqual(300 * 1024);
  });
});
