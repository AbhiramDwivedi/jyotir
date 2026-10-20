import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/** WCAG 2.x relative luminance and contrast ratio (https://www.w3.org/TR/WCAG21/#dfn-contrast-ratio). */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
const contrast = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

const css = readFileSync(new URL('../app/globals.css', import.meta.url), 'utf8');
const root = /:root\s*\{([^}]*)\}/.exec(css)?.[1] ?? '';
const token = (name: string): string => {
  const v = new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`).exec(root)?.[1];
  if (!v) throw new Error(`token --${name} missing`);
  return v;
};

describe('design tokens', () => {
  it('match the v0 palette', () => {
    expect(token('background')).toBe('#f8f9f6');
    expect(token('foreground')).toBe('#29352f');
    expect(token('primary')).toBe('#34644e');
    expect(token('muted-foreground')).toBe('#6b716b');
    expect(token('chart-paper')).toBe('#fcfbf5');
  });

  it.each([
    ['foreground', 'background'],
    ['foreground', 'card'],
    ['foreground', 'secondary'],
    ['foreground', 'accent'],
    ['muted-foreground', 'background'],
    ['muted-foreground', 'card'],
    ['muted-foreground', 'chart-paper'],
    ['primary', 'background'],
    ['primary', 'chart-paper'],
    ['primary-foreground', 'primary'],
    ['destructive', 'card'],
    ['destructive-foreground', 'destructive'],
  ])('%s on %s meets WCAG AA for text (4.5:1)', (fg, bg) => {
    expect(contrast(token(fg), token(bg))).toBeGreaterThanOrEqual(4.5);
  });

  it('the formula reproduces the WCAG reference values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrast('#767676', '#ffffff')).toBeCloseTo(4.54, 2);
  });

  it('no text style below 13px: text-xs is raised to 0.8125rem', () => {
    expect(css).toMatch(/--text-xs:\s*0\.8125rem/);
    expect(css).not.toMatch(/font-size:\s*(0\.[0-7]\d*rem|1[0-2]px)/);
  });
});
