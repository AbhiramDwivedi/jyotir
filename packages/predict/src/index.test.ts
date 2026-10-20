import { describe, expect, it } from 'vitest';
import { PACKAGE } from './index.js';

describe('predict', () => {
  it('exports its package name', () => {
    expect(PACKAGE).toBe('predict');
  });
});
