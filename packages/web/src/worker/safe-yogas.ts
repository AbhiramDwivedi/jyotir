import { yogaReport, type FullFacts, type Result, type YogaReport } from '@jyotir/predict/src/api';

/**
 * The yoga report, or undefined when computing it throws. The facts and the readings do not
 * depend on it, so a failure here must not reject the request; the yoga section treats an
 * absent report as "not available".
 */
export function yogasOrUndefined(facts: FullFacts): Result<YogaReport> | undefined {
  try {
    return yogaReport(facts);
  } catch {
    return undefined;
  }
}
