import { describe, expect, it } from 'vitest';
import { siteBase } from './site-base';

describe('worker site base', () => {
  it('is the path before /_next/, so tzdata and WASM URLs respect basePath', () => {
    expect(siteBase('/horoscope/_next/static/chunks/jyotish-engine.abc.js')).toBe('/horoscope');
    expect(siteBase('/_next/static/chunks/x.js')).toBe('');
    expect(siteBase('/a/b/_next/x.js')).toBe('/a/b');
  });
});
