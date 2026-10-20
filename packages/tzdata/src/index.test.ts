import { describe, expect, it } from 'vitest';
import { PACKAGE } from './index.js';

describe('tzdata', () => {
  it('exports its package name', () => {
    expect(PACKAGE).toBe('tzdata');
  });
});
