/**
 * Main-thread client of the engine worker. One worker per page load, created lazily on the
 * first request (so the ephemeris WASM and tzdata are fetched only when a chart is computed).
 * Results are memoised per canonical input, so the form's ambiguity check and the report
 * page share one computation across a client-side navigation.
 */
import type {
  AssembledReport,
  BirthInput,
  FullFacts,
  GlossaryEntry,
  Result,
  TransitReport,
  YogaReport,
} from '@jyotir/predict/src/api';

/** The readings for a chart (built in the worker), or why they could not be built. */
export type ReadingResult =
  | {
      readonly ok: true;
      readonly report: AssembledReport;
      /** The glossary entries the report's text uses (AssembledReport.glossary), in glossary order. */
      readonly glossary: readonly GlossaryEntry[];
    }
  | { readonly ok: false; readonly error: string };

/** Facts for one birth and, when they computed, the readings built from them. */
export interface Computed {
  readonly result: Result<FullFacts>;
  readonly reading?: ReadingResult;
  /** Transits for the as-of window (1 Jan of the as-of year to the end of the next). */
  readonly transits?: Result<TransitReport>;
  /** The classical yogas found in the chart (absent when the detector failed). */
  readonly yogas?: Result<YogaReport>;
}

export type WorkerRequest = { readonly id: number; readonly input: BirthInput };
export type WorkerResponse =
  | {
      readonly id: number;
      readonly ok: true;
      readonly result: Result<FullFacts>;
      readonly reading?: ReadingResult;
      readonly transits?: Result<TransitReport>;
      readonly yogas?: Result<YogaReport>;
    }
  | { readonly id: number; readonly ok: false; readonly error: string };

/** A crash of the worker itself (WASM failed to load, a tzdata fetch threw...), not a diagnostic. */
export class EngineCrash extends Error {
  override readonly name = 'EngineCrash';
}

export interface EngineClient {
  facts(input: BirthInput): Promise<Result<FullFacts>>;
  /** The same computation (memoised together), with the readings. */
  compute(input: BirthInput): Promise<Computed>;
}

interface WorkerLike {
  postMessage(msg: WorkerRequest): void;
  addEventListener(type: 'message', fn: (e: MessageEvent<WorkerResponse>) => void): void;
  addEventListener(type: 'error', fn: (e: ErrorEvent) => void): void;
}

export function createEngineClient(makeWorker: () => WorkerLike): EngineClient {
  let worker: WorkerLike | undefined;
  let nextId = 1;
  const pending = new Map<number, { resolve: (r: Computed) => void; reject: (e: Error) => void }>();
  const memo = new Map<string, Promise<Computed>>();

  const get = (): WorkerLike => {
    if (worker) return worker;
    const w = makeWorker();
    w.addEventListener('message', (e) => {
      const msg = e.data;
      const p = pending.get(msg.id);
      if (!p) return;
      pending.delete(msg.id);
      if (msg.ok)
        p.resolve({
          result: msg.result,
          ...(msg.reading ? { reading: msg.reading } : {}),
          ...(msg.transits ? { transits: msg.transits } : {}),
          ...(msg.yogas ? { yogas: msg.yogas } : {}),
        });
      else p.reject(new EngineCrash(msg.error));
    });
    w.addEventListener('error', (e) => {
      const err = new EngineCrash(e.message || 'The calculation worker failed to start.');
      for (const p of pending.values()) p.reject(err);
      pending.clear();
      memo.clear();
      worker = undefined;
    });
    worker = w;
    return w;
  };

  const compute = (input: BirthInput): Promise<Computed> => {
    const key = JSON.stringify(input);
    const hit = memo.get(key);
    if (hit) return hit;
    const id = nextId++;
    const p = new Promise<Computed>((resolve, reject) => {
      pending.set(id, { resolve, reject });
      get().postMessage({ id, input });
    });
    p.catch(() => memo.delete(key));
    memo.set(key, p);
    return p;
  };

  return {
    facts: (input) => compute(input).then((c) => c.result),
    compute,
  };
}

let shared: EngineClient | undefined;

/** The page's engine client (browser only). */
export function engineClient(): EngineClient {
  shared ??= createEngineClient(
    () =>
      new Worker(new URL('../worker/engine.worker.ts', import.meta.url), {
        type: 'module',
        name: 'jyotish-engine',
      }),
  );
  return shared;
}
