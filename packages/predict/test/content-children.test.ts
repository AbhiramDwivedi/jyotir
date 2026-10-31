/** Children wording lint (review D5, spec 14.5) over every children content entry, in every select branch. */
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

describe('children wording (review D5)', () => {
  const mine = entries.filter((e) => /(^|\.)children(\.|$)|^row\.CHI-/.test(e.id));
  it('finds the children entries', () => {
    expect(mine.length).toBeGreaterThan(30);
  });
  it.each(mine.map((e) => [e.id, e] as const))('%s', (id, e) => {
    const period = id.startsWith('timing.children.');
    for (const t of [e.text, e.impact ?? ''])
      expect(childrenProblems(branches(parse(t)), period), id).toEqual([]);
  });
  it('catches the banned words', () => {
    expect(childrenProblems('A child may be born in this period.', false)).toEqual([]);
    expect(childrenProblems('The birth of a child.', false)).not.toEqual([]);
    expect(childrenProblems('The arrival of a child.', false)).not.toEqual([]);
    expect(childrenProblems('Conception is favoured.', false)).not.toEqual([]);
    expect(childrenProblems('Pregnancy and pregnant.', false)).not.toEqual([]);
    expect(childrenProblems('Your birth time is needed.', false)).toEqual([]);
    expect(childrenProblems('Your birth time is needed.', true)).not.toEqual([]);
  });
});
