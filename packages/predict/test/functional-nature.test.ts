/**
 * functional-nature.json: shape validation, generated-module sync, and spot
 * checks against the spec's own prose (functional-nature.md sections 4-6),
 * which are independent of the generator.
 */
import { describe, expect, it } from 'vitest';
import { FUNCTIONAL_NATURE } from '../src/data/functional-nature.js';
import {
  disputedEntries,
  functionalNature,
  functionalNatureProblems,
  isFunctionalNatureTable,
  yogakarakas,
} from '../src/index.js';
import { SIGN } from './helpers.js';
import { readRepo } from './spec-text.js';

const json = JSON.parse(
  readRepo('docs/spec/functional-nature.json'),
) as unknown;
const md = readRepo('docs/spec/functional-nature.md');

describe('functional-nature.json shape', () => {
  it('validates (fields, enums, and the generator invariants)', () => {
    expect(functionalNatureProblems(json)).toEqual([]);
    expect(isFunctionalNatureTable(json)).toBe(true);
  });

  it('the generated module is in sync with the JSON (regenerate: node packages/predict/scripts/gen-functional-nature.mjs)', () => {
    expect(FUNCTIONAL_NATURE).toEqual(json);
  });

  const mutate = (
    f: (j: Record<string, Record<string, Record<string, Record<string, unknown>>>>) => void,
  ) => {
    const copy = structuredClone(json) as Record<
      string,
      Record<string, Record<string, Record<string, unknown>>>
    >;
    f(copy);
    return functionalNatureProblems(copy);
  };
  const venus = (j: Record<string, Record<string, Record<string, Record<string, unknown>>>>) => {
    const v = j.Aries?.grahas?.Venus;
    if (!v) throw new Error('fixture');
    return v;
  };
  it.each([
    ['bad class', (j) => (venus(j).class = 'good')],
    [
      'doesNotKill without maraka',
      (j) => Object.assign(venus(j), { doesNotKill: true, maraka: false, marakaSource: 'none' }),
    ],
    ['marakaSource none with maraka', (j) => (venus(j).marakaSource = 'none')],
    ['houses disagree', (j) => (venus(j).houses = [2])],
    ['unknown key', (j) => (venus(j).weight = 3)],
    ['conditional on a non-node', (j) => (venus(j).conditional = true)],
    ['bad qualifier', (j) => (venus(j).qualifier = 'strong')],
    ['wrong house lords', (j) => ((j.Aries as unknown as Record<string, unknown>).houseLords = [])],
    [
      'yogakaraka not owning kendra+trikona',
      (j) => ((j.Aries as unknown as Record<string, unknown>).yogakaraka = ['Venus']),
    ],
  ] as [
    string,
    (j: Record<string, Record<string, Record<string, Record<string, unknown>>>>) => void,
  ][])('rejects: %s', (_name, f) => {
    expect(mutate(f).length).toBeGreaterThan(0);
  });
  it('rejects a non-object and a missing lagna', () => {
    expect(functionalNatureProblems(null)).not.toEqual([]);
    expect(functionalNatureProblems({ Aries: {} })).not.toEqual([]);
  });
});

describe('functionalNature(lagnaSign, graha) against functional-nature.md', () => {
  it('Aries: Venus malefic and maraka by verse (34.20-21); Mars benefic despite 8th lordship (34.19)', () => {
    expect(functionalNature(SIGN.Aries, 'Venus')).toMatchObject({
      class: 'malefic',
      maraka: true,
      marakaSource: 'verse',
    });
    expect(functionalNature(SIGN.Aries, 'Mars')).toMatchObject({
      class: 'benefic',
      houses: [1, 8],
    });
  });
  it('Taurus Mercury: benefic with qualifier mild (D-Ta-3, 34.23)', () => {
    expect(functionalNature(SIGN.Taurus, 'Mercury')).toMatchObject({
      class: 'benefic',
      qualifier: 'mild',
    });
  });
  it('Pisces Mars: maraka that does not kill (D-Pi-2, 34.44)', () => {
    expect(functionalNature(SIGN.Pisces, 'Mars')).toMatchObject({
      maraka: true,
      doesNotKill: true,
    });
  });
  it('Cancer Saturn: class derived, maraka from the verse (D-Cn-1)', () => {
    expect(functionalNature(SIGN.Cancer, 'Saturn')).toMatchObject({
      class: 'malefic',
      classSource: 'derived',
      maraka: true,
      marakaSource: 'verse',
    });
  });
  it('Capricorn Saturn: not maraka, doesNotKill false (D-Cp-2)', () => {
    expect(functionalNature(SIGN.Capricorn, 'Saturn')).toMatchObject({
      maraka: false,
      doesNotKill: false,
    });
  });
  it('Rahu/Ketu are conditional for every lagna (BPHS 34.16-17)', () => {
    for (let s = 0; s < 12; s++)
      for (const g of ['Rahu', 'Ketu'] as const)
        expect(functionalNature(s as 0, g).conditional).toBe(true);
  });
  it('single yogakarakas own a kendra and a trikona: Taurus/Libra Saturn, Cancer/Leo Mars, Capricorn/Aquarius Venus', () => {
    expect(yogakarakas(SIGN.Taurus)).toEqual(['Saturn']);
    expect(yogakarakas(SIGN.Libra)).toEqual(['Saturn']);
    expect(yogakarakas(SIGN.Cancer)).toEqual(['Mars']);
    expect(yogakarakas(SIGN.Leo)).toEqual(['Mars']);
    expect(yogakarakas(SIGN.Capricorn)).toEqual(['Venus']);
    expect(yogakarakas(SIGN.Aquarius)).toEqual(['Venus']);
  });
});

describe('disputed entries', () => {
  const all = disputedEntries();
  it('ids are unique and each appears in functional-nature.md section 6', () => {
    const ids = all.map((d) => d.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(md, id).toContain(`| ${id} |`);
  });
  it('every D-<lagna>-n row of section 6 is in the JSON', () => {
    const section6 = md.slice(md.indexOf('## 6. Disputed'), md.indexOf('## 7.'));
    const mdIds = [...section6.matchAll(/^\| (D-[A-Za-z]+-\d+) \|/gm)].map((x) => x[1]);
    const lagnaIds = mdIds.filter((id) => !id?.startsWith('D-ALL-'));
    expect(lagnaIds.length).toBeGreaterThan(0);
    for (const id of lagnaIds) expect(all.map((d) => d.id)).toContain(id);
  });
  it('can be filtered by lagna', () => {
    const pisces = disputedEntries(SIGN.Pisces);
    expect(pisces.every((d) => d.lagna === 'Pisces')).toBe(true);
    expect(pisces.map((d) => d.id)).toContain('D-Pi-2');
  });
});
