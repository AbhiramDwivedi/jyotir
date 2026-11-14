import type { JyotishWorkerApi } from '@jyotir/predict/src/api';

type Transits = ReturnType<JyotishWorkerApi['transits']>;

/**
 * The transit report, or undefined when computing it throws. The facts and the reading do not
 * depend on it, so a failure here must not reject the request; the year section already treats
 * absent transits as "not available".
 */
export async function transitsOrUndefined(
  api: Pick<JyotishWorkerApi, 'transits'>,
  ...args: Parameters<JyotishWorkerApi['transits']>
): Promise<Awaited<Transits> | undefined> {
  try {
    return await api.transits(...args);
  } catch {
    return undefined;
  }
}
