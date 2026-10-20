import type { BirthInput } from '@jyotir/predict/src/api';
import { describe, expect, it } from 'vitest';
import {
  createEngineClient,
  EngineCrash,
  type WorkerRequest,
  type WorkerResponse,
} from './engine-client';

type Listener = (e: { data: WorkerResponse; message?: string }) => void;

function fakeWorker(reply: (req: WorkerRequest) => WorkerResponse | 'crash') {
  const listeners: Record<string, Listener[]> = {};
  let created = 0;
  const posted: WorkerRequest[] = [];
  const make = () => {
    created++;
    return {
      postMessage(msg: WorkerRequest) {
        posted.push(msg);
        queueMicrotask(() => {
          const r = reply(msg);
          if (r === 'crash') for (const l of listeners.error ?? []) l({ message: 'boom' } as never);
          else for (const l of listeners.message ?? []) l({ data: r });
        });
      },
      addEventListener(type: string, fn: Listener) {
        (listeners[type] ??= []).push(fn);
      },
    };
  };
  return { make: make as never, posted, created: () => created };
}

const input = {
  localDate: '2000-01-01',
  timeAccuracy: 'unknown',
  place: { lat: 0, lon: 0, tz: 'UTC' },
  asOf: '2026-01-01',
} as unknown as BirthInput;

describe('engine client', () => {
  it('creates the worker lazily, matches replies by id, memoises per input', async () => {
    const w = fakeWorker((req) => ({
      id: req.id,
      ok: true,
      result: {
        ok: false,
        diagnostics: [{ code: 'TZ_GAP', severity: 'error', message: String(req.id) }],
      },
    }));
    const c = createEngineClient(w.make);
    expect(w.created()).toBe(0);
    const [a, b] = await Promise.all([c.facts(input), c.facts(input)]);
    expect(a).toBe(b);
    expect(w.posted).toHaveLength(1);
    await c.facts({ ...input, asOf: '2026-01-02' } as BirthInput);
    expect(w.posted).toHaveLength(2);
    expect(w.created()).toBe(1);
  });

  it('turns worker crashes into EngineCrash and allows a retry', async () => {
    let crash = true;
    const w = fakeWorker((req) =>
      crash ? 'crash' : { id: req.id, ok: false, error: 'Error: wasm failed' },
    );
    const c = createEngineClient(w.make);
    await expect(c.facts(input)).rejects.toBeInstanceOf(EngineCrash);
    crash = false;
    await expect(c.facts(input)).rejects.toThrow('wasm failed');
    expect(w.created()).toBe(2);
  });
});
