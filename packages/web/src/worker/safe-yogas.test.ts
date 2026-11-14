import type { FullFacts } from '@jyotir/predict/src/api';
import { describe, expect, it } from 'vitest';
import { yogasOrUndefined } from './safe-yogas';

describe('yogasOrUndefined', () => {
  it('returns undefined when the computation throws, instead of failing the request', () => {
    // Facts without planets make the detector throw.
    expect(yogasOrUndefined({} as unknown as FullFacts)).toBeUndefined();
  });
});
