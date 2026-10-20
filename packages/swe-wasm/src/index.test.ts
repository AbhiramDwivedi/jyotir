import { describe, expect, it } from 'vitest';
import { PACKAGE } from './index.js';

describe('swe-wasm', () => {
  it('exports its package name', () => {
    expect(PACKAGE).toBe('swe-wasm');
  });
});
