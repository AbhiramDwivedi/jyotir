/**
 * Health content is tendencies only (decision-tables.md D4): no death, longevity or 8th house in any
 * branch of any health entry, and none in the reader-facing provenance fields. Branches are scanned
 * (as content.test.ts does), not the raw JSON, so select keys such as `eighth` stay legal.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TYPE, parse } from '@formatjs/icu-messageformat-parser';
import type { MessageFormatElement } from '@formatjs/icu-messageformat-parser';
import { describe, expect, it } from 'vitest';
import { catalog } from '../src/index.js';

const FORBIDDEN =
  /\b(8th|eighth|death|die|dies|dying|dead|longevity|lifespan|life span|fatal|maraka)\b/i;

function branches(els: readonly MessageFormatElement[]): string {
  return els
    .map((el) => {
      if (el.type === TYPE.literal) return el.value;
      if (el.type === TYPE.select || el.type === TYPE.plural)
        return Object.values(el.options)
          .map((o) => branches(o.value))
          .join(' ');
      return '';
    })
    .join(' ');
}

const isHealth = (id: string): boolean =>
  /^(row\.HLT-|rule\.health\.|collapse\.health\.|cause\.health\.|timing\.health\.)/.test(id) ||
  /\.health(\.|$)/.test(id);

const health = [...catalog('en').entries.values()].filter((e) => isHealth(e.id));

describe('health content', () => {
  it('finds the health entries', () => {
    expect(health.length).toBeGreaterThan(30);
    expect(health.some((e) => e.id.startsWith('row.HLT-'))).toBe(true);
    expect(health.some((e) => e.id.startsWith('rule.health.'))).toBe(true);
    expect(health.some((e) => e.id.startsWith('timing.health.'))).toBe(true);
  });

  it.each(health.map((e) => [e.id, e] as const))('%s has no forbidden term', (id, e) => {
    expect(FORBIDDEN.exec(branches(parse(e.text))), `${id} text`).toBeNull();
    if (e.impact) expect(FORBIDDEN.exec(branches(parse(e.impact))), `${id} impact`).toBeNull();
  });
});

describe('health provenance reader text', () => {
  const dir = fileURLToPath(new URL('../provenance-reader/', import.meta.url));
  const files = readdirSync(dir).filter((f) => f.startsWith('health.') && f.endsWith('.json'));
  const strings = (v: unknown, out: string[] = []): string[] => {
    if (Array.isArray(v)) for (const x of v) strings(x, out);
    else if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v)) {
        if ((k === 'noteEn' || k === 'translationShownEn') && typeof x === 'string') out.push(x);
        else strings(x, out);
      }
    return out;
  };

  it('has health files', () => {
    expect(files.length).toBeGreaterThan(0);
  });
  it.each(files)('%s has no forbidden term', (f) => {
    for (const s of strings(JSON.parse(readFileSync(dir + f, 'utf8'))))
      expect(FORBIDDEN.exec(s), `${f}: ${s}`).toBeNull();
  });
});
