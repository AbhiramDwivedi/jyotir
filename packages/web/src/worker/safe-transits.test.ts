import type { JyotishWorkerApi } from '@jyotir/predict/src/api';
import { describe, expect, it } from 'vitest';
import { transitsOrUndefined } from './safe-transits';

type Args = Parameters<JyotishWorkerApi['transits']>;
const args = [{}, {}] as unknown as Args;

describe('transitsOrUndefined', () => {
  it('returns the report when the computation succeeds', async () => {
    const report = { ok: true, value: {} };
    const api = { transits: () => Promise.resolve(report) } as unknown as JyotishWorkerApi;
    expect(await transitsOrUndefined(api, ...args)).toBe(report);
  });

  it('returns undefined when the computation rejects, instead of failing the request', async () => {
    const api = {
      transits: () => Promise.reject(new Error('ephemeris failed')),
    } as unknown as JyotishWorkerApi;
    expect(await transitsOrUndefined(api, ...args)).toBeUndefined();
  });

  it('returns undefined when the computation throws synchronously', async () => {
    const api = {
      transits: () => {
        throw new Error('boom');
      },
    } as unknown as JyotishWorkerApi;
    expect(await transitsOrUndefined(api, ...args)).toBeUndefined();
  });
});
