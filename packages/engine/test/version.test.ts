/**
 * The engine version (ADR 0014). Its single source is "version" in packages/engine/package.json;
 * ENGINE_VERSION is imported from that file, so this test reads the file independently (from disk,
 * not through the bundler) to catch a mechanism that stops tracking it. It also checks the version
 * is plain semver and that both fact builders stamp it into provenance and the fingerprint.
 */
import { readFileSync } from 'node:fs';
import type { Swe } from '@jyotir/swe-wasm';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import {
  ENGINE_VERSION,
  NORTH_INDIAN_V1 as P,
  computeChartFacts,
  computeFacts,
  type BirthInput,
  type Degrees,
  type IsoDate,
  type LocalClock,
} from '../src/index.js';
import { swe as loadShared, unwrap } from './helpers.js';

let swe: Swe;
beforeAll(async () => {
  swe = await loadShared();
});

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8')) as {
  version: string;
};

// semver.org 2.0.0 core, with an optional pre-release; no build metadata
const SEMVER = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(-[0-9A-Za-z-]+(\.[0-9A-Za-z-]+)*)?$/;

const INPUT: BirthInput = {
  localDate: '1990-06-15' as IsoDate,
  localTime: '10:00' as LocalClock,
  timeAccuracy: 'exact',
  place: { lat: 28.6139 as Degrees, lon: 77.209 as Degrees, offsetOverrideSec: 19800 },
  asOf: '2024-01-01' as IsoDate,
};

describe('ENGINE_VERSION', () => {
  it('equals "version" in packages/engine/package.json', () => {
    expect(ENGINE_VERSION).toBe(pkg.version);
  });

  it('is semver, and pre-1.0 until public launch', () => {
    expect(ENGINE_VERSION).toMatch(SEMVER);
    expect(Number(ENGINE_VERSION.split('.')[0])).toBe(0);
  });

  it('is stamped into the provenance of chart facts and of full facts', () => {
    const chart = unwrap(
      computeChartFacts(
        { jdUt: 2451545.0, lat: 28.6139, lon: 77.209, asOf: '2000-01-01T12:00:00Z' },
        P,
        swe,
      ),
    );
    expect(chart.provenance.engineVersion).toBe(pkg.version);
    const full = unwrap(computeFacts(INPUT, { swe, profile: P }));
    expect(full.provenance.engineVersion).toBe(pkg.version);
  });

  it('feeds the fingerprint: another engine version gives another fingerprint', async () => {
    const before = unwrap(computeFacts(INPUT, { swe, profile: P })).provenance.fingerprint;
    vi.resetModules();
    vi.doMock('../src/version.js', () => ({ ENGINE_VERSION: '0.0.0-test' }));
    try {
      const other = await import('../src/index.js');
      const f = unwrap(other.computeFacts(INPUT, { swe, profile: P }));
      expect(f.provenance.engineVersion).toBe('0.0.0-test');
      expect(f.provenance.fingerprint).toMatch(/^[0-9a-f]{16}$/);
      expect(f.provenance.fingerprint).not.toBe(before);
    } finally {
      vi.doUnmock('../src/version.js');
      vi.resetModules();
    }
  });
});
