/**
 * Health content is tendencies only (decision-tables.md section 13 scope, D4): none of the terms of
 * ./health-forbidden.ts in any branch of any health entry, and none in the reader-facing
 * provenance fields. Branches are scanned (as content.test.ts does), not the raw JSON, so select
 * keys such as `eighth` stay legal. No health entry or record cites a verse that
 * research-M6a-verses.md section 8 forbids.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TYPE, parse } from '@formatjs/icu-messageformat-parser';
import type { MessageFormatElement } from '@formatjs/icu-messageformat-parser';
import { describe, expect, it } from 'vitest';
import { catalog } from '../src/index.js';
import { bannedVerse, forbiddenIn } from './health-forbidden.js';

/** "verse:BPHS 17.13-14" -> chapter and verse; null for other sources. */
const bphs = (ref: string): { chapter: number; verse: string } | null => {
  const m = /^verse:BPHS (\d+)\.(\S+)$/.exec(ref);
  return m?.[1] && m[2] ? { chapter: Number(m[1]), verse: m[2] } : null;
};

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
    expect(forbiddenIn(branches(parse(e.text))), `${id} text`).toBeNull();
    if (e.impact) expect(forbiddenIn(branches(parse(e.impact))), `${id} impact`).toBeNull();
  });

  it('cites no verse that section 8 forbids', () => {
    for (const e of health)
      for (const ref of e.sourceRefs) {
        const v = bphs(ref);
        if (v) expect(bannedVerse(v.chapter, v.verse), `${e.id}: ${ref}`).toBe(false);
      }
  });

  it('the lint catches what it is meant to catch', () => {
    for (const s of [
      'the eighth house',
      'a fever',
      'the eyes',
      'trouble with the heart',
      'at the age of 31',
      'a short-lived native',
    ])
      expect(forbiddenIn(s), s).not.toBeNull();
    for (const s of [
      'Cancer',
      'under that heading',
      'bodily ease',
      'needs care',
      'secure',
      'health issues may affect you in this period',
    ])
      expect(forbiddenIn(s), s).toBeNull();
    expect(bannedVerse(19, '3')).toBe(true);
    expect(bannedVerse(12, '12')).toBe(true);
    expect(bannedVerse(17, '13b-14a')).toBe(false);
    expect(bannedVerse(17, '14b-15')).toBe(true);
    expect(bannedVerse(12, '11a')).toBe(false);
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
      expect(forbiddenIn(s), `${f}: ${s}`).toBeNull();
  });
  it.each(files)('%s cites no verse that section 8 forbids', (f) => {
    const rec = JSON.parse(readFileSync(dir + f, 'utf8')) as {
      sources: { text: string; locator: { chapter: number; verse: string } }[];
    };
    for (const s of rec.sources)
      if (s.text === 'Brihat Parashara Hora Shastra')
        expect(
          bannedVerse(s.locator.chapter, s.locator.verse),
          `${f}: ${String(s.locator.chapter)}.${s.locator.verse}`,
        ).toBe(false);
  });
});
