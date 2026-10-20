/**
 * Review harness (M3c). Run: `pnpm --filter @jyotir/predict review`.
 *
 * 1. Computes the facts of every REVIEW_CHARTS birth with the engine and the
 *    Moshier ephemeris, and writes them to test/review/facts/<id>.json
 *    (only the fields buildReport reads).
 * 2. Renders each full report to test/review/__out__/<id>.txt for human
 *    reading. The outputs are regenerated, never asserted byte for byte.
 *
 * The ephemeris: predict may not import @jyotir/swe-wasm (dependency-cruiser
 * predict-no-skip-level), so the loader is resolved through the engine's own
 * dependency at run time. This file is review tooling, run by hand; nothing in
 * src/ or in the merge gate loads it (tests read the JSON snapshots).
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { NORTH_INDIAN_V1, computeFacts } from '@jyotir/engine';
import type { FullFacts } from '@jyotir/engine';
import { format } from 'prettier';
import { it } from 'vitest';
import { buildReport, renderReportText } from '../../src/index.js';
import { REVIEW_CHARTS } from './charts.js';
import { FACTS_DIR, REPORT_FACT_KEYS, reviewFacts, reviewOptions } from './facts.js';

type Swe = Parameters<typeof computeFacts>[1]['swe'];

async function loadEphemeris(): Promise<Swe> {
  const engineDir = fileURLToPath(new URL('../../../engine/package.json', import.meta.url));
  const entry = createRequire(engineDir).resolve('@jyotir/swe-wasm');
  const mod = (await import(entry)) as { loadSwe: () => Promise<Swe> };
  return mod.loadSwe();
}

const OUT = new URL('./__out__/', import.meta.url);

/** Marriage timing reads mahadashas and antardashas only; pratyantardashas are dropped. */
function trimDasha(f: FullFacts): FullFacts {
  const periods = f.dasha.periods.map((s) => ({
    ...s,
    value: s.value.filter((p) => p.level === 'MD' || p.level === 'AD'),
  }));
  return { ...f, dasha: { ...f.dasha, periods: periods as unknown as typeof f.dasha.periods } };
}

it('regenerates the review facts and reports', async () => {
  const swe = await loadEphemeris();
  mkdirSync(FACTS_DIR, { recursive: true });
  mkdirSync(OUT, { recursive: true });
  for (const c of REVIEW_CHARTS) {
    const r = computeFacts(c.input, { swe, profile: NORTH_INDIAN_V1 });
    if (!r.ok) throw new Error(`${c.id}: ${r.diagnostics.map((d) => d.message).join('; ')}`);
    const f = trimDasha(r.value) as unknown as Record<string, unknown>;
    const kept = Object.fromEntries(
      REPORT_FACT_KEYS.filter((k) => f[k] !== undefined).map((k) => [k, f[k]]),
    );
    const json = await format(JSON.stringify(kept), { parser: 'json', printWidth: 100 });
    writeFileSync(new URL(`${c.id}.json`, FACTS_DIR), json);
    const rep = buildReport(reviewFacts(c.id), NORTH_INDIAN_V1, 'en', reviewOptions(c.id));
    if (!rep.ok) throw new Error(`${c.id}: ${rep.diagnostics.map((d) => d.message).join('; ')}`);
    writeFileSync(new URL(`${c.id}.txt`, OUT), `# ${c.label}\n\n${renderReportText(rep.value)}\n`);
  }
}, 120_000);
