/**
 * Engine worker: BirthInput in, Result<FullFacts> and the assembled reading out. Loads the
 * swe-wasm artifact and fetches tzdata per-zone JSON from the site's own static files; no
 * other network access. The only place that runs the engine and the report rules.
 */
import { createJyotishWorkerApi, type JyotishWorkerApi } from '@jyotir/predict/src/api';
import { createZoneLoader } from '@jyotir/tzdata';
import type { WorkerRequest, WorkerResponse } from '../lib/engine-client';
import { loadSweFrom } from './load-swe';
import { readingFor } from './reading';
import { transitsOrUndefined } from './safe-transits';
import { yogasOrUndefined } from './safe-yogas';
import { siteBase } from './site-base';

interface WorkerScope {
  readonly location: { readonly pathname: string };
  postMessage(msg: WorkerResponse): void;
  addEventListener(type: 'message', fn: (e: MessageEvent<WorkerRequest>) => void): void;
}

const scope = self as unknown as WorkerScope;
const base = siteBase(scope.location.pathname);

const fetchText = async (rel: string): Promise<string> => {
  const res = await fetch(`${base}/tzdata/${rel}`);
  if (!res.ok) throw new Error(`HTTP ${String(res.status)} for tzdata/${rel}`);
  return res.text();
};

let api: Promise<JyotishWorkerApi> | undefined;
const getApi = (): Promise<JyotishWorkerApi> =>
  (api ??= loadSweFrom({ wasmUrl: `${base}/swe/swe.wasm` }).then((swe) =>
    createJyotishWorkerApi({ swe, loader: createZoneLoader(fetchText) }),
  ));

scope.addEventListener('message', (e: MessageEvent<WorkerRequest>) => {
  const { id, input } = e.data;
  getApi()
    .then(async (a) => {
      const result = await a.facts(input);
      // Transits for the as-of window: the same request, so an as-of change recomputes both.
      const transits = result.ok ? await transitsOrUndefined(a, input, result.value) : undefined;
      return { result, transits };
    })
    .then(
      ({ result, transits }) => {
        const reading = result.ok ? readingFor(result.value, input) : undefined;
        const yogas = result.ok ? yogasOrUndefined(result.value) : undefined;
        scope.postMessage({
          id,
          ok: true,
          result,
          ...(reading ? { reading } : {}),
          ...(transits ? { transits } : {}),
          ...(yogas ? { yogas } : {}),
        } satisfies WorkerResponse);
      },
      (err: unknown) => {
        api = undefined; // allow a retry after a failed load
        const error = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
        scope.postMessage({ id, ok: false, error } satisfies WorkerResponse);
      },
    );
});
