import { describe, expect, it } from 'vitest';
import { PACKAGE } from './index.js';

describe('engine', () => {
  it('exports its package name', () => {
    expect(PACKAGE).toBe('engine');
  });
});
