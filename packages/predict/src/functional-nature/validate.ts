/**
 * Runtime shape check of the functional-nature JSON (functional-nature.md
 * section 7) plus the generator's four invariants. Returns every problem found.
 */
import { GRAHAS, SIGN_LORDS } from '@jyotir/engine';
import type { FunctionalNatureTable } from './types.js';
import { LAGNA_NAMES } from './types.js';

const isObj = (x: unknown): x is Record<string, unknown> =>
  typeof x === 'object' && x !== null && !Array.isArray(x);
const isStrArr = (x: unknown): x is string[] =>
  Array.isArray(x) && x.every((s) => typeof s === 'string');
const GRAHA_SET = new Set<string>(GRAHAS);
const ENTRY_KEYS = new Set([
  'class',
  'houses',
  'reasons',
  'classSource',
  'maraka',
  'marakaSource',
  'doesNotKill',
  'qualifier',
  'conditional',
]);
const LAGNA_KEYS = new Set([
  'houseLords',
  'grahas',
  'yogakaraka',
  'yogakarakaCombinations',
  'notes',
  'disputed',
  'verses',
]);
const KENDRA = new Set([1, 4, 7, 10]);
const TRIKONA = new Set([1, 5, 9]);

export function functionalNatureProblems(json: unknown): string[] {
  const errs: string[] = [];
  if (!isObj(json)) return ['top level is not an object'];
  const names = Object.keys(json);
  if (JSON.stringify(names) !== JSON.stringify(LAGNA_NAMES))
    errs.push(`lagnas must be the 12 signs in order, got ${names.join(',')}`);
  LAGNA_NAMES.forEach((lagna, li) => {
    const L = json[lagna];
    const at = (s: string): string => `${lagna}: ${s}`;
    if (!isObj(L)) return errs.push(at('not an object'));
    for (const k of Object.keys(L)) if (!LAGNA_KEYS.has(k)) errs.push(at(`unknown key ${k}`));
    const lords = L.houseLords;
    const expected = Array.from({ length: 12 }, (_, h) => SIGN_LORDS[(li + h) % 12]);
    if (!isStrArr(lords) || JSON.stringify(lords) !== JSON.stringify(expected))
      errs.push(at('houseLords do not match whole-sign lordship from the lagna'));
    const grahas = L.grahas;
    if (!isObj(grahas)) return errs.push(at('grahas missing'));
    if (JSON.stringify(Object.keys(grahas).sort()) !== JSON.stringify([...GRAHAS].sort()))
      errs.push(at('grahas must list all nine'));
    for (const g of GRAHAS) {
      const e = grahas[g];
      const atg = (s: string): string => at(`${g}: ${s}`);
      if (!isObj(e)) {
        errs.push(atg('missing'));
        continue;
      }
      for (const k of Object.keys(e)) if (!ENTRY_KEYS.has(k)) errs.push(atg(`unknown key ${k}`));
      if (!['benefic', 'malefic', 'neutral', 'mixed'].includes(e.class as string))
        errs.push(atg('bad class'));
      if (!['verse', 'derived'].includes(e.classSource as string))
        errs.push(atg('bad classSource'));
      if (!['verse', 'adi-rule', 'none'].includes(e.marakaSource as string))
        errs.push(atg('bad marakaSource'));
      if (typeof e.maraka !== 'boolean') errs.push(atg('maraka not boolean'));
      if (typeof e.doesNotKill !== 'boolean') errs.push(atg('doesNotKill not boolean'));
      if (!isStrArr(e.reasons) || e.reasons.length === 0) errs.push(atg('reasons missing'));
      if ((e.marakaSource === 'none') !== (e.maraka === false))
        errs.push(atg('marakaSource is "none" iff maraka is false'));
      if (e.doesNotKill === true && e.maraka !== true) errs.push(atg('doesNotKill implies maraka'));
      if ('qualifier' in e && e.qualifier !== 'mild') errs.push(atg('qualifier must be "mild"'));
      if ('conditional' in e && (e.conditional !== true || (g !== 'Rahu' && g !== 'Ketu')))
        errs.push(atg('conditional: true is for Rahu/Ketu only'));
      const houses = e.houses;
      if (!Array.isArray(houses) || !houses.every((h) => Number.isInteger(h))) {
        errs.push(atg('houses not integers'));
        continue;
      }
      const owned = expected.flatMap((lord, h) => (lord === g ? [h + 1] : []));
      if (JSON.stringify([...(houses as number[])].sort((a, b) => a - b)) !== JSON.stringify(owned))
        errs.push(
          atg(`houses ${JSON.stringify(houses)} disagree with houseLords ${JSON.stringify(owned)}`),
        );
    }
    const yk = L.yogakaraka;
    if (!isStrArr(yk) || !yk.every((g) => GRAHA_SET.has(g))) errs.push(at('bad yogakaraka'));
    else
      for (const g of yk) {
        const owned = expected.flatMap((lord, h) => (lord === g ? [h + 1] : []));
        if (!owned.some((h) => KENDRA.has(h)) || !owned.some((h) => TRIKONA.has(h)))
          errs.push(at(`yogakaraka ${g} must own a kendra and a trikona`));
      }
    const combos = L.yogakarakaCombinations;
    if (
      !Array.isArray(combos) ||
      !combos.every((c) => isStrArr(c) && c.length === 2 && c.every((g) => GRAHA_SET.has(g)))
    )
      errs.push(at('bad yogakarakaCombinations'));
    if (!isStrArr(L.notes)) errs.push(at('bad notes'));
    if (typeof L.verses !== 'string' || L.verses === '') errs.push(at('bad verses'));
    const disputed = L.disputed;
    if (!Array.isArray(disputed)) errs.push(at('disputed missing'));
    else
      for (const d of disputed) {
        if (
          !isObj(d) ||
          !['id', 'graha', 'issue', 'choice', 'why'].every((k) => typeof d[k] === 'string') ||
          !/^D-[A-Za-z]+-\d+$/.test(d.id as string)
        )
          errs.push(at(`bad disputed entry ${JSON.stringify(d)}`));
      }
    return undefined;
  });
  return errs;
}

export function isFunctionalNatureTable(json: unknown): json is FunctionalNatureTable {
  return functionalNatureProblems(json).length === 0;
}
