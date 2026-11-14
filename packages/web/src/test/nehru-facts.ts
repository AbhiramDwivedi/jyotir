/**
 * Test fixture: Jawaharlal Nehru, 1889-11-14 23:30 local mean time, Allahabad (25.45 N,
 * 81.85 E), computed by the real engine through the @jyotir/predict facade. The independent
 * facts the tests check are the published ones: Cancer lagna, Moon in Cancer.
 */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import {
  createJyotishWorkerApi,
  type FullFacts,
  type Result,
  type TransitReport,
} from '@jyotir/predict/src/api';
import { createZoneLoader } from '@jyotir/tzdata';
import { nodeFsFetcher } from '@jyotir/tzdata/node';
import { loadSweFrom } from '../worker/load-swe';
import { toBirthInput, type ShareV1 } from '../lib/share-link';

export const NEHRU_SHARE: ShareV1 = {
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

/** The committed swe-wasm artifact, found from the working directory (repo root or a package). */
function wasmPath(): string {
  const rel = join('packages', 'swe-wasm', 'artifact', 'swe.wasm');
  for (let d = process.cwd(); ; d = dirname(d)) {
    if (existsSync(join(d, rel))) return join(d, rel);
    if (dirname(d) === d) throw new Error(`${rel} not found above ${process.cwd()}`);
  }
}

let shared: ReturnType<typeof loadSweFrom> | undefined;
/** The swe-wasm module from the committed artifact (also for independent ephemeris checks). */
export const testSwe = (): ReturnType<typeof loadSweFrom> =>
  (shared ??= loadSweFrom({ wasmBinary: new Uint8Array(readFileSync(wasmPath())) }));

/** The engine's full Result for a share (failures included). */
export async function computeResult(share: ShareV1): Promise<Result<FullFacts>> {
  const api = createJyotishWorkerApi({
    swe: await testSwe(),
    loader: createZoneLoader(nodeFsFetcher()),
  });
  return api.facts(toBirthInput(share));
}

export async function computeFixture(share: ShareV1 = NEHRU_SHARE): Promise<FullFacts> {
  const r = await computeResult(share);
  if (!r.ok) throw new Error(JSON.stringify(r.diagnostics));
  return r.value;
}

/** Facts and the engine's transits for a share (window: 1 Jan of its as-of year, two years). */
export async function computeWithTransits(
  share: ShareV1 = NEHRU_SHARE,
): Promise<{ facts: FullFacts; transits: TransitReport }> {
  const api = createJyotishWorkerApi({
    swe: await testSwe(),
    loader: createZoneLoader(nodeFsFetcher()),
  });
  const input = toBirthInput(share);
  const f = await api.facts(input);
  if (!f.ok) throw new Error(JSON.stringify(f.diagnostics));
  const t = await api.transits(input, f.value);
  if (!t.ok) throw new Error(JSON.stringify(t.diagnostics));
  return { facts: f.value, transits: t.value };
}
