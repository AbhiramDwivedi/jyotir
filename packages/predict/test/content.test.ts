/**
 * Content lint (plan section 11, content/en/STYLE.md): ids, placeholders,
 * sources, and banned LLM-style and sensitive patterns. Every rule and every
 * decision-table row must have English text.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { TYPE, parse } from '@formatjs/icu-messageformat-parser';
import type { MessageFormatElement } from '@formatjs/icu-messageformat-parser';
import { describe, expect, it } from 'vitest';
import {
  MANGAL_POPULAR,
  MARRIAGE,
  MARRIAGE_TABLE,
  PERSONALITY,
  PERSONALITY_TABLE,
  RULES,
  TIMING_RULES,
  catalog,
  render,
} from '../src/index.js';
import type { ContentEntry } from '../src/index.js';
import { lintProblems, sentences } from './lint.js';

const cat = catalog('en');
const entries = [...cat.entries.values()];
const byKind = (prefix: string): ContentEntry[] => entries.filter((e) => e.id.startsWith(prefix));

const PROV = fileURLToPath(new URL('../provenance/', import.meta.url));
const RECORDS = new Set(
  readdirSync(PROV)
    .filter((f) => f.endsWith('.json'))
    .map((f) => f.replace(/\.json$/, '')),
);
const VERSE_KEYS = new Set(
  [
    ...readFileSync(
      fileURLToPath(new URL('../scripts/provenance/verses.mjs', import.meta.url)),
      'utf8',
    ).matchAll(/^ {2}'((?:BPHS|BJ) [0-9.-]+)': \{/gm),
  ].map((m) => m[1] ?? ''),
);
const ROWS = new Set([...MARRIAGE_TABLE.rows, ...PERSONALITY_TABLE.rows].map((r) => r.id));

/** Arguments buildReport passes, per entry id prefix. */
const RULE_ARGS = [
  'graha',
  'Graha',
  'grahaKey',
  'lord',
  'Lord',
  'lordKey',
  'dignity',
  'house',
  'houseKind',
  'frame',
  'gender',
  'how',
  'nature',
  'associate',
  'bj',
  'hasBridge',
  'bridge',
];
const ALLOWED: readonly (readonly [RegExp, readonly string[]])[] = [
  [/^row\./, ['gender', 'clauses']],
  [/^rule\./, RULE_ARGS],
  [/^collapse\./, [...RULE_ARGS, 'grahas', 'Grahas', 'plural']],
  [/^cause\./, RULE_ARGS],
  [/^timing\.marriage\.(intro|empty)$/, ['from']],
  [
    /^timing\.marriage\.window$/,
    ['level', 'lord', 'parent', 'parentName', 'single', 'start', 'end', 'direction', 'approx'],
  ],
  [
    /^timing\.marriage\.why$/,
    [
      'Lord',
      'why',
      'fn',
      'house',
      'inSeventh',
      'hasRule',
      'ruleText',
      'again',
      'reasons',
      'caution',
    ],
  ],
  [/^timing\.marriage\.rule$/, ['rule', 'houses', 'others', 'hasOthers', 'plural']],
  [/^timing\.marriage\.reasons$/, ['direction', 'side', 'pos', 'neg']],
  [
    /^timing\.marriage\.reason$/,
    ['kind', 'fn', 'house', 'good', 'houseKind', 'api', 'benefic', 'joined', 'weak', 'cite'],
  ],
  [/^timing\.marriage\.joined$/, ['Graha', 'houses']],
  [/^label\.houses$/, ['plural', 'list']],
  [
    /^popular\.mangal\.present$/,
    ['houses', 'frames', 'classical', 'reason', 'both', 'hasWeak', 'weak'],
  ],
  [/^popular\.mangal\.weak$/, ['Graha', 'why']],
  [/^bridge\.role$/, ['rule', 'domain', 'frame', 'dignity', 'grahaKey']],
  [/^popular\.mangal\.absent$/, ['classical']],
  [/^popular\.mangal\.from$/, ['first', 'house', 'frame']],
  [/^popular\.mangal\.reason$/, ['conj', 'hasConj', 'asp', 'hasAsp', 'both']],
  [/^summary\.part$/, ['domain', 'part']],
  [/^summary\.clause$/, ['side', 'parts', 'plural', 'domain']],
  [/^label\.family$/, ['domain', 'family', 'frame']],
  [/^label\.frame$/, ['frame', 'family', 'domain']],
  [/^label\.state$/, ['state']],
  [/^label\.stateAlts$/, ['state', 'alts']],
  [/^label\.outweighed$/, ['by']],
  [/^label\.sameGraha$/, [...RULE_ARGS, 'domain']],
  [/^label\.timeSensitive$/, ['alts']],
  [/^label\.timeNeeded$/, ['domain']],
  [/^label\.(dependsOnTime|alternative)$/, ['text']],
  [/^label\.unevaluated$/, ['count', 'code']],
  [/^(timing\.marriage\.none|popular\.label|label\.)/, []],
];

function placeholders(els: readonly MessageFormatElement[], out = new Set<string>()): Set<string> {
  for (const el of els) {
    if (el.type === TYPE.argument || el.type === TYPE.number || el.type === TYPE.date)
      out.add(el.value);
    if (el.type === TYPE.select || el.type === TYPE.plural) {
      out.add(el.value);
      for (const o of Object.values(el.options)) placeholders(o.value, out);
    }
  }
  return out;
}

/** Plain text of an entry with every select branch, for the pattern checks. */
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

const SAMPLE_RULE_ARGS = {
  graha: 'Mars',
  Graha: 'Mars',
  grahaKey: 'Mars',
  lord: 'the Sun',
  Lord: 'The Sun',
  lordKey: 'Sun',
  dignity: 'own',
  house: 'sixth',
  houseKind: 'none',
  frame: 'lagna',
  gender: 'other',
  how: 'joins',
  nature: 'mercury',
  associate: 'the Sun and Mars',
  bj: 'first',
  hasBridge: 'yes',
  bridge: 'lord of your lagna in its own sign',
};
/** The longest clause list a summary can carry (every input on some side). */
const SAMPLE_CLAUSES =
  'Your seventh house and Venus speak well for marriage; the lord of your seventh house is under strain; your navamsa pulls both ways';
/** Rows whose first sentences are templated from the family verdicts (M10). */
const TEMPLATED = /^row\.(MAR|PER)-(98c?|99)$/;

const words = (s: string): number => s.split(/\s+/).filter(Boolean).length;

describe('content lint: the patterns themselves', () => {
  it.each([
    ['Let us delve into your chart.', 'banned word'],
    ['A rich tapestry of influences.', 'banned word'],
    ['It is important to note that Mars rules.', 'banned phrase'],
    ['This is not just a placement but a promise.', 'banned phrase'],
    ['You are warm, loving and generous.', 'adjective triad'],
    ['Venus — the significator — sits here — firmly.', 'em-dash'],
    ['A favorable period.', 'American spelling'],
    ['The texts speak of longevity here.', 'banned word'],
    ['The universe has a plan.', 'banned phrase'],
    ["A tendency to concern over the wife's health.", 'spouse health'],
    ['Strain on the health or well-being of your husband.', 'spouse health'],
    ['The engine computed this from your chart.', 'software talk'],
    ['Enter it with its margin of error.', 'software talk'],
    ['Antardasha of Mars within the the Sun mahadasha.', 'doubled word'],
  ])('rejects %s', (text, kind) => {
    expect(lintProblems(text).join('; ')).toContain(kind);
  });
  it('allows health far from any spouse word', () => {
    expect(
      lintProblems(
        'Parashara links a strong lagna lord with bodily comfort and health. Marriage, he says, is read from the seventh house, which shows the spouse.',
      ),
    ).toEqual([]);
  });
  it('accepts a measured sentence and a noun list', () => {
    expect(
      lintProblems(
        'Saturn sits in your seventh house; the texts read this as delay, care and patience.',
      ),
    ).toEqual([]);
  });
});

describe('content coverage (en)', () => {
  it('every production rule and vargottama ref has a why line', () => {
    const keys = [
      ...RULES.map((r) => `${r.id}@${String(r.version)}`),
      ...[MARRIAGE, PERSONALITY].flatMap((s) =>
        Object.values(s.vargottama).map((v) => `${v.ruleId}@${String(v.ruleVersion)}`),
      ),
    ];
    for (const k of keys) expect(cat.entries.has(`rule.${k}`), k).toBe(true);
  });
  it('every decision-table row of MARRIAGE and PERSONALITY has a summary', () => {
    for (const id of ROWS) expect(cat.entries.has(`row.${id}`), id).toBe(true);
  });
  it('timing and the popular block have their lines', () => {
    for (const id of [
      'timing.marriage.intro',
      'timing.marriage.window',
      'timing.marriage.why',
      'timing.marriage.none',
      'popular.label',
      'popular.mangal.present',
      'popular.mangal.absent',
    ])
      expect(cat.entries.has(id), id).toBe(true);
  });
  it('no entry names a rule or row that does not exist', () => {
    for (const e of byKind('rule.')) expect(RECORDS, e.id).toContain(e.id.slice('rule.'.length));
    for (const e of byKind('row.')) expect(ROWS, e.id).toContain(e.id.slice('row.'.length));
  });
});

describe.each(entries.map((e) => [e.id, e] as const))('entry %s', (id, e) => {
  const ast = parse(e.text);

  it('has id, text, status and sourceRefs; status is draft until reviewed', () => {
    expect(e.text.length).toBeGreaterThan(0);
    expect(['draft', 'verse-checked', 'reviewed']).toContain(e.status);
    expect(Array.isArray(e.sourceRefs)).toBe(true);
    if (/^(row|rule|timing|popular)\./.test(id)) expect(e.sourceRefs.length).toBeGreaterThan(0);
  });

  it('uses only the placeholders the report supplies', () => {
    const allowed = ALLOWED.find(([re]) => re.test(id))?.[1];
    expect(allowed, `no placeholder policy for ${id}`).toBeDefined();
    expect([...placeholders(ast)].filter((p) => !(allowed ?? []).includes(p))).toEqual([]);
  });

  it('every sourceRef resolves', () => {
    for (const ref of e.sourceRefs) {
      const [kind, value = ''] = ref.split(/:(.*)/s);
      if (kind === 'rule') expect(RECORDS, ref).toContain(value);
      else if (kind === 'row') expect(ROWS, ref).toContain(value);
      else if (kind === 'verse') expect(VERSE_KEYS, ref).toContain(value);
      else throw new Error(`unknown sourceRef kind ${ref}`);
    }
  });

  it('every verse cited in the text is among its sourceRefs', () => {
    const cited = [...e.text.matchAll(/\b(BPHS|Brihat Jataka) (\d+\.\d+)/g)].map(
      (m) => `verse:${m[1] === 'BPHS' ? 'BPHS' : 'BJ'} ${m[2] ?? ''}`,
    );
    for (const c of cited) expect(e.sourceRefs, `${id} cites ${c}`).toContain(c);
  });

  it('passes the banned-pattern lint in every select branch', () => {
    // Branches are joined side by side here, so doubled words are checked on rendered text only.
    expect(lintProblems(branches(ast)).filter((p) => !p.startsWith('doubled word'))).toEqual([]);
  });

  it('has the shape STYLE.md asks for', () => {
    if (id.startsWith('row.')) {
      const n = words(render(cat, id, { gender: 'other', clauses: SAMPLE_CLAUSES }).text);
      // M10: the mixed summaries stay near 70 words even with the longest clause list.
      // R1a S11: the mixed summaries lost their stock BPHS 11.14 / 12.1 sentence.
      const [min, max] = /-99$/.test(id) ? [25, 75] : TEMPLATED.test(id) ? [50, 100] : [60, 120];
      expect(n, `${id}: ${String(n)} words`).toBeGreaterThanOrEqual(min);
      expect(n, `${id}: ${String(n)} words`).toBeLessThanOrEqual(max);
    }
    if (id.startsWith('rule.')) {
      const text = render(cat, id, SAMPLE_RULE_ARGS).text;
      expect(sentences(text).length, text).toBeGreaterThanOrEqual(1);
      expect(sentences(text).length, text).toBeLessThanOrEqual(2);
    }
  });
});

describe('the record of the popular block', () => {
  it('exists and is labelled', () => {
    expect(RECORDS).toContain(`${MANGAL_POPULAR}@1`);
    expect(render(cat, 'popular.label').text).toBe('Popular tradition, not in classical texts');
  });
  it('timing rules have records', () => {
    for (const t of TIMING_RULES) expect(RECORDS).toContain(t.key);
  });
});
