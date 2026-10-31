/**
 * V3/semantic/children/no-forbidden-text-1 (decision-tables.md 14.5 scope, 16.4; review D5, V8):
 * the children wording lint over every children content entry, in every select branch, and over
 * the reader's provenance text (the shown verse translations and the notes).
 */
import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TYPE, parse } from '@formatjs/icu-messageformat-parser';
import type { MessageFormatElement } from '@formatjs/icu-messageformat-parser';
import { describe, expect, it } from 'vitest';
import { catalog } from '../src/index.js';
import { childrenProblems } from './lint-children.js';

const entries = [...catalog('en').entries.values()];

function branches(els: readonly MessageFormatElement[]): string {
  return els
    .map((el) => {
      if (el.type === TYPE.literal) return el.value;
      if (el.type === TYPE.select || el.type === TYPE.plural)
        return Object.values(el.options)
          .map((o) => branches(o.value))
          .join(' ');
      return el.type === TYPE.argument ? 'Mars' : '';
    })
    .join('');
}

describe('V3/semantic/children/no-forbidden-text-1: content (review D5)', () => {
  const mine = entries.filter((e) => /(^|\.)children(\.|$)|^row\.CHI-/.test(e.id));
  it('finds the children entries', () => {
    expect(mine.length).toBeGreaterThan(30);
  });
  it.each(mine.map((e) => [e.id, e] as const))('%s', (id, e) => {
    const period = id.startsWith('timing.children.');
    for (const t of [e.text, e.impact ?? ''])
      expect(childrenProblems(branches(parse(t)), period), id).toEqual([]);
  });
});

describe('V3/semantic/children/no-forbidden-text-1: provenance reader text (review V8)', () => {
  const dir = fileURLToPath(new URL('../provenance-reader/', import.meta.url));
  const files = readdirSync(dir).filter((f) => f.startsWith('children.') && f.endsWith('.json'));
  const strings = (v: unknown, out: string[] = []): string[] => {
    if (Array.isArray(v)) for (const x of v) strings(x, out);
    else if (v && typeof v === 'object')
      for (const [k, x] of Object.entries(v)) {
        if ((k === 'noteEn' || k === 'translationShownEn') && typeof x === 'string') out.push(x);
        else strings(x, out);
      }
    return out;
  };

  it('has children files', () => {
    expect(files.length).toBeGreaterThan(0);
  });
  it.each(files)('%s', (f) => {
    for (const s of strings(JSON.parse(readFileSync(dir + f, 'utf8'))))
      expect(childrenProblems(s, false), `${f}: ${s}`).toEqual([]);
  });
});

describe('the children wording lint catches what it must', () => {
  it('bans event words everywhere, "birth" and "born" in period lines', () => {
    expect(childrenProblems('The arrival of a child.', false)).not.toEqual([]);
    expect(childrenProblems('Conception is favoured.', false)).not.toEqual([]);
    expect(childrenProblems('Pregnancy and pregnant.', false)).not.toEqual([]);
    expect(childrenProblems('The birth of a child.', false)).not.toEqual([]);
    expect(childrenProblems('A child may be born in this period.', true)).not.toEqual([]);
    expect(childrenProblems('A child may be born in this period.', false)).not.toEqual([]);
    expect(childrenProblems('The Moon, waning when you were born, counts here.', true)).not.toEqual(
      [],
    );
  });
  it('allows the birth time, the birth chart and "you were born" outside period lines', () => {
    expect(childrenProblems('Your birth time is needed.', false)).toEqual([]);
    expect(childrenProblems('Your birth-time range and your birth chart.', false)).toEqual([]);
    expect(childrenProblems('The Moon, waning when you were born, counts here.', false)).toEqual(
      [],
    );
    expect(childrenProblems('Your birth time is needed.', true)).not.toEqual([]);
  });
  it('bans child death, childlessness, sex, number, age and adoption', () => {
    for (const s of [
      'There may be loss of children.',
      'A child may die young.',
      'The chart shows childlessness.',
      'The native has no issue.',
      'The man has sons.',
      'Happiness from a daughter.',
      'Two children are shown.',
      'Many children are indicated.',
      'The number of children is fixed.',
      'Children may come at a later age.',
      'Adoption is indicated.',
    ])
      expect(childrenProblems(s, false), s).not.toEqual([]);
  });
  it('passes the wording the report uses', () => {
    for (const s of [
      "Children's matters may need patience.",
      "Children's matters come to the fore in this period.",
      'Mars, the son of the earth, counts as a malefic (BPHS 3.11).',
      'Parashara reads a fifth lord so placed as happiness from children (BPHS 16.1).',
    ])
      expect(childrenProblems(s, false), s).toEqual([]);
  });
});
