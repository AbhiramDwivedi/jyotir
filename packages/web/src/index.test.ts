import { describe, expect, it } from 'vitest';
import { PACKAGE } from './index.js';

describe('web', () => {
  it('exports its package name', () => {
    expect(PACKAGE).toBe('web');
  });
});
