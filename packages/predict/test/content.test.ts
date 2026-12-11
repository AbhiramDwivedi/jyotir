/**
 * Content lint (plan section 11, content/en/STYLE.md): ids, placeholders,
 * sources, and banned LLM-style and sensitive patterns. Every rule and every
 * decision-table row must have English text.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { versesSource } from './verses-source';
import { TYPE, parse } from '@formatjs/icu-messageformat-parser';
import type { MessageFormatElement } from '@formatjs/icu-messageformat-parser';
import { describe, expect, it } from 'vitest';
import {
  DOMAIN_SPECS,
  DOMAIN_TIMING_RULES,
  MANGAL_POPULAR,
  RULES,
  catalog,
  decide,
  glossary,
  render,
  renderImpact,
} from '../src/index.js';
import type { ContentEntry } from '../src/index.js';
import {
  IMPACT_MIN_WORDS,
  PLAIN_DOMAINS,
  SHORT_ROWS_TODO,
  impactProblems,
  lintProblems,
  nowProblems,
  planetNameProblems,
  plainDomainProblems,
  plainProblems,
  plainTimingProblems,
  pravasaProblems,
  sentences,
  tendCount,
  whenProblems,
  wordCount,
} from './lint.js';
import { eachYielding } from './yielding.js';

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
  [...versesSource().matchAll(/^ {2}'((?:BPHS|BJ|PD) [0-9.-]+)': (?:\{|ad\()/gm)].map(
    (m) => m[1] ?? '',
  ),
);
const ROWS = new Set(DOMAIN_SPECS.flatMap((s) => s.table.rows).map((r) => r.id));
/** The domain an entry belongs to: `rule.<domain>.*`, `timing.<domain>.*`, or a row of its table. */
const ROW_DOMAIN = new Map<string, string>(
  DOMAIN_SPECS.flatMap((s) => s.table.rows.map((r) => [`row.${r.id}`, s.domain] as const)),
);
const domainOf = (id: string): string | undefined =>
  ROW_DOMAIN.get(id) ?? /^(?:rule|timing)\.([a-z]+)\./.exec(id)?.[1];
/** The domains with period lines, whose `timing.<domain>.*` entries the report renders. */
const TIMED = DOMAIN_SPECS.filter((s) => s.timing).map((s) => s.domain);
const timingId = (rest: string): RegExp => new RegExp(`^timing\\.(${TIMED.join('|')})\\.${rest}$`);

/** Arguments buildReport passes, per entry id prefix. */
const RULE_ARGS = [
  'graha',
  'Graha',
  'grahaKey',
  'lord',
  'Lord',
  'lordKey',
  'companion',
  'Companion',
  'companionKey',
  'companionNature',
  'companionHow',
  'dignity',
  'house',
  'houseKind',
  'houseKey',
  'frame',
  'gender',
  'how',
  'nature',
  'associate',
  'bj',
  'hasBridge',
  'bridge',
  'route',
];
const PRAVASA_ARGS = [
  'Lord',
  'lord',
  'grahas',
  'state',
  'level',
  'years',
  'parentName',
  'house',
  'tone',
  'single',
  'start',
  'end',
  'current',
  'approx',
];
const ALLOWED: readonly (readonly [RegExp, readonly string[]])[] = [
  [/^row\./, ['gender', 'clauses']],
  [/^rule\./, RULE_ARGS],
  [/^collapse\./, [...RULE_ARGS, 'grahas', 'Grahas', 'plural']],
  [/^cause\./, RULE_ARGS],
  [timingId('(intro|empty)'), ['from']],
  // The short form of a later When line of a kind already said in full (user feedback, 2026-11).
  [/^timing\.again$/, ['start', 'end', 'single']],
  // Living away from home (section 11.7): the report passes these to its texts.
  [/^pravasa\./, PRAVASA_ARGS],
  [timingId('now'), ['md', 'ad', 'Ad', 'same', 'single', 'start', 'end', 'approx']],
  [timingId('quiet'), ['start', 'end']],
  [
    timingId('window'),
    ['level', 'lord', 'parent', 'parentName', 'single', 'start', 'end', 'direction', 'approx'],
  ],
  [
    timingId('why'),
    [
      'Lord',
      'why',
      'fn',
      'house',
      'inHouse',
      'hasRule',
      'ruleText',
      'again',
      'reasons',
      'caution',
      'owned',
      'hasOwned',
      'ownedPlural',
      'occupies',
      'isKaraka',
      'karakaOnly',
    ],
  ],
  [timingId('rule'), ['rule', 'houses', 'others', 'hasOthers', 'plural']],
  [timingId('reasons'), ['direction', 'side', 'pos', 'neg']],
  [
    timingId('reason'),
    ['kind', 'fn', 'house', 'good', 'houseKind', 'api', 'benefic', 'joined', 'weak', 'cite'],
  ],
  [timingId('joined'), ['Graha', 'houses']],
  [/^label\.houses$/, ['plural', 'list']],
  [
    /^popular\.mangal\.present$/,
    ['houses', 'frames', 'classical', 'reason', 'both', 'hasWeak', 'weak'],
  ],
  [/^popular\.mangal\.weak$/, ['Graha', 'why']],
  [/^bridge\.role\.[a-z]+$/, ['rule', 'frame', 'dignity', 'grahaKey']],
  [/^popular\.mangal\.absent$/, ['classical']],
  [/^popular\.mangal\.from$/, ['first', 'house', 'frame']],
  [/^popular\.mangal\.reason$/, ['conj', 'hasConj', 'asp', 'hasAsp', 'both']],
  [/^summary\.part\.[a-z]+$/, ['part']],
  [/^summary\.goodFor\.[a-z]+$/, []],
  [/^summary\.clause$/, ['side', 'parts', 'plural', 'goodFor']],
  [/^label\.family\.[a-z]+$/, ['family', 'frame']],
  [/^label\.frame\.[a-z]+$/, ['frame', 'family']],
  [/^label\.(state|headline)$/, ['state']],
  [/^label\.headline\.[a-z]+$/, ['state']],
  [/^label\.grounds$/, ['items']],
  [/^label\.grounds\.house$/, ['houseKey', 'domain']],
  [/^label\.grounds\.lord$/, ['Lord', 'house', 'count', 'topic', 'same', 'at', 'dignity']],
  [/^label\.grounds\.graha$/, ['graha', 'dignity']],
  [/^label\.grounds\.occupants$/, ['grahas', 'count', 'house']],
  [/^label\.grounds\.karaka$/, ['Karaka', 'karakaKey', 'domain', 'dignity', 'placed', 'house']],
  [/^label\.grounds\.karakaRole$/, ['karakaKey', 'domain']],
  [/^label\.grounds\.yoga$/, ['name', 'where', 'source', 'popular']],
  [/^label\.driver$/, ['md', 'ad', 'mdUntil', 'adUntil', 'ties', 'tied', 'domain', 'reading']],
  [/^label\.stateAlts$/, ['state', 'alts']],
  [/^label\.outweighed$/, ['by']],
  [/^label\.sameGraha\.[a-z]+$/, [...RULE_ARGS, 'by', 'byFamily', 'byHouse', 'heading', 'byHow']],
  [/^label\.timeSensitive$/, ['alts']],
  [/^label\.timeNeeded\.[a-z]+$/, []],
  [/^label\.timeSensitiveInput\.[a-z]+$/, ['input', 'varga']],
  [/^label\.(dependsOnTime|alternative)$/, ['text']],
  [/^label\.unevaluated$/, ['count', 'code']],
  [timingId('none'), []],
  [/^label\.placements\.group$/, ['module']],
  [/^label\.placements\.source$/, ['text', 'locator', 'checked']],
  [/^label\.placements\.precedence$/, ['domain']],
  [/^label\.placement\.(tithi|yoga|karana)$/, ['name']],
  [/^label\.placement\.grahaInSign$/, ['Graha', 'sign']],
  [/^label\.placement\.grahaInHouse$/, ['Graha', 'house']],
  [/^label\.placement\.lordInHouse$/, ['lordOf', 'placedIn']],
  [/^label\.placement\.striSpouse$/, ['Graha']],
  [/^(panchang-birth|graha-in-sign|graha-in-house|lord-in-house|stri-jataka)\./, []],
  [/^label\.since$/, ['unit', 'n', 'one', 'today', 'asOf']],
  [/^(popular\.label|label\.)/, []],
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
  companion: 'Mercury',
  Companion: 'Mercury',
  companionKey: 'Mercury',
  companionNature: 'mercury',
  companionHow: 'joins',
  dignity: 'own',
  house: 'sixth',
  houseKind: 'none',
  houseKey: '6',
  frame: 'lagna',
  gender: 'other',
  how: 'joins',
  nature: 'mercury',
  associate: 'the Sun and Mars',
  bj: 'first',
  hasBridge: 'yes',
  bridge: 'lord of your lagna in its own sign',
  route: 'moon',
};
/** The longest clause list a summary can carry (every input on some side). */
const SAMPLE_CLAUSES =
  'Your seventh house and Venus are good for marriage; the lord of your seventh house is weak; your navamsa pulls both ways';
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
      ...DOMAIN_SPECS.flatMap((s) =>
        Object.values(s.vargottama).map((v) => `${v.ruleId}@${String(v.ruleVersion)}`),
      ),
    ];
    for (const k of keys) expect(cat.entries.has(`rule.${k}`), k).toBe(true);
  });
  it('every decision-table row of every domain has a summary', () => {
    for (const id of ROWS) expect(cat.entries.has(`row.${id}`), id).toBe(true);
  });
  it('timing and the popular block have their lines', () => {
    for (const id of [
      ...TIMED.flatMap((d) => ['intro', 'window', 'why', 'none'].map((x) => `timing.${d}.${x}`)),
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

  if (id.startsWith('pravasa.'))
    it('says "away from home", or for a popular entry "popular tradition" (section 11.7)', () => {
      expect(pravasaProblems(e.text, id.startsWith('pravasa.popular.'))).toEqual([]);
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
    const cited = [...e.text.matchAll(/\b(BPHS|Brihat Jataka|Phaladipika) (\d+\.\d+)/g)].map(
      (m) =>
        `verse:${m[1] === 'BPHS' ? 'BPHS' : m[1] === 'Phaladipika' ? 'PD' : 'BJ'} ${m[2] ?? ''}`,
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
    expect(render(cat, 'popular.label').text).toBe(
      'Mangal dosha (a marriage-matching check): popular tradition',
    );
  });
  it('timing rules have records', () => {
    for (const t of DOMAIN_TIMING_RULES) expect(RECORDS).toContain(t.key);
  });
});

/** The period's planet and what it stands for in the chart (build.ts whenRuler). */
const RULER_ARGS = ['Lord', 'grahaKey', 'role', 'roleHouse', 'karakaToo'];
// A plain Now line's end (folded stretches included) and the longer time it sits inside.
const NOW_FOLD_ARGS = ['until', 'within', 'withinEnd'];
const WINDOW_ARGS = [
  'start',
  'end',
  'single',
  'current',
  'within',
  'direction',
  'approx',
  'lord',
  'level',
  'parentName',
  'sameParent',
  'more',
  'others',
  ...RULER_ARGS,
];

/** R2: the arguments buildReport passes to each kind of impact entry. */
const IMPACT_ALLOWED: readonly (readonly [RegExp, readonly string[]])[] = [
  // A rule's reading knows its planet, the frame its finding is read in (lagna, moon, D7, D9,
  // D10), the companion of a "with a harsher planet" finding ('none' when there is none or
  // several), and `again` when the same planet was just read from the other side (domainImpact).
  [/^rule\./, ['grahaKey', 'gender', 'frame', 'companionKey', 'again']],
  [/^row\./, ['gender']],
  [/^pravasa\./, PRAVASA_ARGS],
  // The short form of a later When line: its window args, the kind of time and the domain.
  [
    /^timing\.again$/,
    ['start', 'end', 'single', 'current', 'within', 'kind', 'domain', 'approx', 'ease', 'easeFrom'],
  ],
  // Every hard When line names the easier time that follows it (owner's feedback, 2026-11).
  [timingId('window'), [...WINDOW_ARGS, 'ease', 'easeFrom']],
  // A stretch no listed period covers: its years and whether it runs at asOf.
  [timingId('quiet'), ['start', 'end', 'current']],
  [timingId('empty'), ['from']],
  [timingId('none'), []],
  [
    timingId('now'),
    [
      'md',
      'mdSince',
      'mdEnd',
      'ad',
      'adSince',
      'adEnd',
      'reading',
      'direction',
      'approx',
      'ease',
      'easeFrom',
      ...NOW_FOLD_ARGS,
      ...RULER_ARGS,
    ],
  ],
  [/^popular\.mangal\.(present|absent)$/, ['classical']],
];

/** Every combination of select values of an ICU message, as argument records. */
function selectCombos(els: readonly MessageFormatElement[]): Record<string, string>[] {
  const keys = new Map<string, Set<string>>();
  const walk = (xs: readonly MessageFormatElement[]): void => {
    for (const el of xs)
      if (el.type === TYPE.select) {
        const set = keys.get(el.value) ?? new Set<string>();
        for (const [k, o] of Object.entries(el.options)) {
          set.add(k === 'other' ? '_other' : k);
          walk(o.value);
        }
        keys.set(el.value, set);
      }
  };
  walk(els);
  let out: Record<string, string>[] = [{}];
  for (const [k, vs] of keys) out = out.flatMap((o) => [...vs].map((v) => ({ ...o, [k]: v })));
  return out;
}

const RULE_KEYS = [
  ...RULES.map((r) => `${r.id}@${String(r.version)}`),
  ...DOMAIN_SPECS.flatMap((sp) =>
    Object.values(sp.vargottama).map((v) => `${v.ruleId}@${String(v.ruleVersion)}`),
  ),
];
const DIRECTION = new Map(RULES.map((r) => [`${r.id}@${String(r.version)}`, r.direction]));
const withImpact = entries.filter((e) => e.impact !== undefined);
/** A When line's selects multiply to thousands of combinations; rendering them all takes seconds. */
const RENDER_ALL_TIMEOUT = 60_000;

describe('impact layer (R2): every rule, row and period reading has a plain line', () => {
  it('every production rule and vargottama ref has an impact sentence', () => {
    for (const k of RULE_KEYS) expect(cat.entries.get(`rule.${k}`)?.impact, k).toBeTruthy();
  });
  it('every decision-table row has an impact line', () => {
    for (const id of ROWS) expect(cat.entries.get(`row.${id}`)?.impact, id).toBeTruthy();
  });
  it('every rule line and row summary in the catalogue has one', () => {
    for (const e of [...byKind('rule.'), ...byKind('row.')]) expect(e.impact, e.id).toBeTruthy();
  });
  it('every period reading and the popular block have one', () => {
    for (const id of [
      'timing.marriage.window',
      'timing.marriage.none',
      'timing.marriage.empty',
      'timing.marriage.now',
      'popular.mangal.present',
      'popular.mangal.absent',
    ])
      expect(cat.entries.get(id)?.impact, id).toBeTruthy();
    const window = parse(cat.entries.get('timing.marriage.window')?.impact ?? '');
    const dirs = new Set(selectCombos(window).map((c) => c.direction));
    for (const d of ['supports', 'afflicts', '_other']) expect(dirs, d).toContain(d);
  });
  it('the content version is the R2 one', () => {
    expect(cat.contentVersion).toBe('en@0.4.1-r24');
  });
});

describe.each(withImpact.map((e) => [e.id, e] as const))('impact of %s', (id, e) => {
  const ast = parse(e.impact ?? '');
  const combos = selectCombos(ast);
  // rendered once per entry: a When line's selects multiply to thousands of combinations
  const one = { ...cat, entries: new Map([[id, { ...e, text: e.impact ?? '' }]]) };
  let rendered: Promise<string[]> | undefined;
  const renderAll = (): Promise<string[]> =>
    (rendered ??= (async () => {
      const out: string[] = [];
      await eachYielding(combos, (c) => {
        out.push(
          render(one, id, {
            start: '1912',
            end: '1932',
            from: '2026',
            easeFrom: '1940',
            until: '3 Mar 2029',
            withinEnd: '2034',
            gender: 'other',
            grahaKey: 'Sun',
            md: 'Jupiter',
            mdSince: '8 years before 20 Oct 2026',
            mdEnd: '21 Aug 2034',
            ad: 'Saturn',
            adSince: '4 months before 20 Oct 2026',
            adEnd: '3 Mar 2029',
            lord: 'Venus',
            Lord: 'Venus',
            parentName: 'Saturn',
            others: 'Jupiter',
            ...c,
          }).text,
        );
      });
      return out;
    })());

  it('uses only the arguments the report supplies', () => {
    const allowed = IMPACT_ALLOWED.find(([re]) => re.test(id))?.[1];
    expect(allowed, `no impact placeholder policy for ${id}`).toBeDefined();
    expect([...placeholders(ast)].filter((p) => !(allowed ?? []).includes(p))).toEqual([]);
  });

  // The "Now:" line names the running periods (mahadasha, antardasha), their starts and ends,
  // then one plain sentence: up to four sentences, and the only plain line with those two words.
  const isNow = /^timing\.[a-z]+\.now$/.test(id);

  it(
    'passes the impact lint (no jargon, citations, fate, LLM tells) in every branch',
    async () => {
      await eachYielding(await renderAll(), (t) => {
        expect((isNow || isWindow ? nowProblems : impactProblems)(t), t).toEqual([]);
      });
    },
    RENDER_ALL_TIMEOUT,
  );

  // The user's decision (2026-11-16, STYLE.md section 6): "What this means for you" names no
  // planet. Rule and row impacts, and the popular block's first sentence; not When or Now.
  const isPopular = /^popular\.mangal\.(present|absent)$/.test(id);
  if (/^(rule|row)\./.test(id) || isPopular)
    it(
      'names no planet, not even by a stand-in, in every branch',
      async () => {
        await eachYielding(await renderAll(), (t) => {
          const said = isPopular ? (sentences(t)[0] ?? '') : t;
          expect(planetNameProblems(said), t).toEqual([]);
        });
      },
      RENDER_ALL_TIMEOUT,
    );

  // The user's length decision (2026-11, STYLE.md section 6): a rule's plain reading is up to
  // three sentences, a row's closing passage up to four; a When line names its period, the
  // planet's role and what the stretch tends to bring.
  const isWindow = /^timing\.[a-z]+\.window$/.test(id);
  // The short form: its years, the kind of time, and for health when it eases; years approximate.
  const isAgain = id === 'timing.again';
  // Away from home (section 11.7): the paragraph is three sentences, a When line up to three.
  const isPravasa = id.startsWith('pravasa.');
  const maxSentences = id.startsWith('rule.')
    ? 3
    : id === 'pravasa.row' || id === 'pravasa.when'
      ? 3
      : id.startsWith('row.')
        ? 4
        : isNow
          ? 7
          : isWindow
            ? 6
            : isAgain
              ? 3
              : 2;

  it(
    'has the sentence count STYLE.md section 6 allows',
    async () => {
      await eachYielding(await renderAll(), (t) => {
        const n = sentences(t).length;
        expect(n, t).toBeGreaterThanOrEqual(1);
        expect(n, t).toBeLessThanOrEqual(maxSentences);
      });
    },
    RENDER_ALL_TIMEOUT,
  );

  // Plain language (owner's feedback, 2026-11-18; STYLE.md section 6): for a domain in
  // PLAIN_DOMAINS every branch passes the plain lint, and a When, Now, none or empty line says
  // no period, planet, lord or house.
  const plain = PLAIN_DOMAINS.includes(domainOf(id) ?? '');
  const isTimingLine = /^timing\.[a-z]+\.(window|now|quiet)$/.test(id);
  if (plain || isAgain)
    it(
      'passes the plain-language lint in every branch',
      async () => {
        await eachYielding(await renderAll(), (t) => {
          const problems = isAgain
            ? plainTimingProblems(t, true)
            : (isTimingLine ? plainTimingProblems : plainProblems)(t);
          expect(problems, t).toEqual([]);
        });
      },
      RENDER_ALL_TIMEOUT,
    );

  // Away from home (section 11.7, owner's ruling 2026-11): every plain line passes the plain
  // lint (a When line the When lint) and names no planet; the classical lines say "away from
  // home" and never "abroad" or a move; every popular line says it is popular tradition.
  if (isPravasa)
    it(
      'passes the plain and away-from-home lints in every branch',
      async () => {
        const popular = id.startsWith('pravasa.popular.');
        await eachYielding(await renderAll(), (t) => {
          const problems = [
            ...(id === 'pravasa.when' ? plainTimingProblems(t) : plainProblems(t)),
            ...planetNameProblems(t),
            ...pravasaProblems(t, popular),
          ];
          expect(problems, t).toEqual([]);
        });
      },
      RENDER_ALL_TIMEOUT,
    );

  if (isWindow && !plain)
    it(
      'is a When line of 2 to 3 lines (about 35-60 words)',
      async () => {
        await eachYielding(await renderAll(), (t) => {
          expect(whenProblems(t), t).toEqual([]);
        });
      },
      RENDER_ALL_TIMEOUT,
    );

  it(
    'is no stronger than its finding: a finding against says "may", "asks" or "tends"',
    async () => {
      const dir = id.startsWith('rule.') ? DIRECTION.get(id.slice('rule.'.length)) : undefined;
      await eachYielding(await renderAll(), (t) => {
        if (dir === 'afflicts') expect(t, t).toMatch(/\b(may|asks?|tends?|need)\b/);
        if (dir === 'supports') expect(t, t).not.toMatch(/\b(strain|friction|patience|effort)\b/);
      });
    },
    RENDER_ALL_TIMEOUT,
  );
});

/**
 * The rows a domain's table can reach with every input n/a or insufficient: no finding speaks.
 * The insufficient rows (no birth time, a frame missing) are left out: they say only that the
 * chart cannot be judged, and padding that to a full paragraph would be filler (STYLE.md 6).
 */
function rowsWithoutFindings(): Set<string> {
  const out = new Set<string>();
  for (const sp of DOMAIN_SPECS) {
    const syms = Object.keys(sp.table.inputs);
    for (let bits = 0; bits < 2 ** syms.length; bits++)
      for (const lagnaAvailable of [true, false]) {
        const inputs = Object.fromEntries(
          syms.map((s, i) => [s, (bits >> i) & 1 ? 'insufficient' : 'n/a'] as const),
        );
        const d = decide(sp.table, { lagnaAvailable, inputs });
        if (d.ok && d.value.state !== 'insufficient') out.add(d.value.row.id);
      }
  }
  return out;
}

describe('impact length: a row with no findings is the whole paragraph (R2)', () => {
  const rows = rowsWithoutFindings();
  const short = (id: string): boolean =>
    ['male', 'female', 'other'].some(
      (gender) => wordCount(renderImpact(cat, `row.${id}`, { gender }).text) < IMPACT_MIN_WORDS,
    );
  it('reaches IMPACT_MIN_WORDS on its own, apart from SHORT_ROWS_TODO', () => {
    expect(rows.size).toBeGreaterThan(0);
    expect([...rows].filter((id) => short(id) && !SHORT_ROWS_TODO.includes(id))).toEqual([]);
  });
  it('SHORT_ROWS_TODO lists only such rows that are still short', () => {
    expect(SHORT_ROWS_TODO.filter((id) => !rows.has(id) || !short(id))).toEqual([]);
  });
});

describe('impact lint: the patterns themselves (R2)', () => {
  it('catches the technical text it replaces', () => {
    const before =
      'Saturn, lord of the seventh house from your lagna, is in the sign of an enemy. The texts read this as a weakness in what marriage brings (BPHS 18.5).';
    const p = impactProblems(before).join(' | ');
    expect(p).toMatch(/jargon/);
    expect(p).toMatch(/citation/);
    for (const w of [
      'Mercury is debilitated in your navamsa.',
      'Venus is the karaka of marriage.',
      'The antardasha of Saturn begins.',
      'A benefic aspects your lagna.',
      'Mars is combust and retrograde.',
      'Jupiter is vargottama in a kendra.',
    ])
      expect(impactProblems(w).join(' '), w).toMatch(/jargon/);
  });
  it('catches fate words, parting, illness, stacked hedges and LLM tells', () => {
    expect(impactProblems('You will marry late.').join(' ')).toMatch(/fate/);
    expect(impactProblems('Divorce may follow.').join(' ')).toMatch(/parting/);
    expect(impactProblems('You may suffer a chronic disease.').join(' ')).toMatch(/illness/);
    expect(impactProblems('It may possibly tend to ease.').join(' ')).toMatch(/stacked/);
    expect(impactProblems('Embrace the journey of married life.').join(' ')).toMatch(/banned/);
    expect(impactProblems("It's important to note that support is there.").join(' ')).toMatch(
      /banned phrase/,
    );
    expect(impactProblems('Married life has support \u2014 and strain.').join(' ')).toMatch(
      /em dash/,
    );
  });
  it('catches a planet name or a stand-in, but not a word that contains one', () => {
    for (const w of [
      'Jupiter looks kindly on your home.',
      'As read from your Moon, you feel at ease.',
      'A gentle planet sits where partnership shows.',
      'The planet of love is strong.',
      'Another harsher planet adds to it.',
    ])
      expect(planetNameProblems(w), w).not.toEqual([]);
    for (const w of [
      'The honeymoon years tend to be easy.',
      'A sunny temper helps at home.',
      'A martial streak may show at work.',
    ])
      expect(planetNameProblems(w), w).toEqual([]);
  });
  it('accepts a plain impact sentence', () => {
    expect(
      impactProblems('Married life may ask for more patience and support from both of you.'),
    ).toEqual([]);
  });
});

describe('plain-language lint: the patterns themselves (STYLE.md section 6)', () => {
  it('catches the stilted words the owner flagged, but not their plain uses', () => {
    for (const w of [
      'This bears on marriage.',
      'A stretch that asks for more patience in marriage matters.',
      'Your seventh house speaks well for marriage.',
      'The lord of your seventh house is under strain.',
      'Saturn governs partnership.',
      'Taken together, this is a settled reading.',
      'Your chart holds both kinds of sign for marriage.',
      'This counts as a good point.',
      'The later part falls under Venus.',
    ])
      expect(plainProblems(w), w).not.toEqual([]);
    for (const w of [
      'Affection comes easily to you, and you bring warmth to a partnership.',
      'Overall, your chart has points on both sides for marriage.',
      'Shared pleasures often draw you closer.',
    ])
      expect(plainProblems(w), w).toEqual([]);
  });
  it('holds a sentence to 25 words and "tends to" to one an entry', () => {
    const long = `${Array.from({ length: 26 }, () => 'word').join(' ')}.`;
    expect(plainProblems(long).join(' ')).toMatch(/25/);
    const fine = Array.from({ length: 25 }, (_, i) => (i % 2 ? 'calm' : 'days')).join(' ');
    expect(plainProblems(`${fine}.`)).toEqual([]);
    expect(tendCount('You tend to rest. It tends to help. Tending to it helps.')).toBe(2);
    expect(plainProblems('You tend to rest. It tends to help.')).not.toEqual([]);
    expect(plainProblems('You tend to rest well, and it helps.')).toEqual([]);
  });
  it('keeps astrological terms and planet names out of a When or Now line', () => {
    for (const w of [
      '1912 to 1932: the mahadasha of Venus, a good time for married life and for plans made together.',
      '1912 to 1932: a good time for married life, since the lord of your seventh house is strong then.',
      'Right now, until 20 Jan 1911: Saturn makes this a slower, harder time for married life, so be patient.',
      '1912 to 1932: a good time for married life, as the planet of love is strong in these years.',
      '1912 to 1932: a good time.',
    ])
      expect(plainTimingProblems(w), w).not.toEqual([]);
    for (const w of [
      '1990 to 2000: a good time for married life. Affection and agreement come more easily, and plans you make together are more likely to hold.',
      'Right now, until 20 Jan 1911: a slower, harder time for married life. Things may take longer than you hope, and patience and honest talk help most.',
    ])
      expect(plainTimingProblems(w), w).toEqual([]);
  });
  it('keeps foreign travel and moves out of a classical away-from-home line (section 11.7)', () => {
    for (const w of [
      'Time spent abroad may suit you.',
      'A time of foreign travel for work.',
      'Work overseas may come up.',
      'You may emigrate in these years.',
      'You may settle in another place.',
      'A visa may come through.',
      'You will travel for work.',
      'You will move for work.',
    ]) {
      expect(pravasaProblems(w), w).not.toEqual([]);
      expect(pravasaProblems(`In popular tradition: ${w}`, true), w).toEqual([]);
    }
    expect(pravasaProblems('A time that may take you away from home for work.')).toEqual([]);
    expect(pravasaProblems('Travel abroad is a common belief.', true)).not.toEqual([]);
  });
  it('catches repeated openings, too many "tends to" and long sentences across a domain', () => {
    const same = 'Your chart is kind. Your chart is warm. Your chart is calm. Your chart is fair.';
    expect(plainDomainProblems(same, []).join(' ')).toMatch(/your chart is/);
    const tends =
      'You tend to rest. You often tend to sleep. Days tend to pass. Talk tends to help.';
    expect(plainDomainProblems(tends, [])).not.toEqual([]);
    const wordy = `${Array.from({ length: 22 }, () => 'word').join(' ')}. ${Array.from({ length: 22 }, () => 'word').join(' ')}.`;
    expect(plainDomainProblems(wordy, [])).not.toEqual([]);
    expect(
      plainDomainProblems(
        'Affection comes easily to you. Shared pleasures often draw you closer.',
        [
          '1990 to 2000: a good time for married life. Plans you make together are more likely to hold.',
        ],
      ),
    ).toEqual([]);
  });
});

describe('summary.part labels', () => {
  for (const sp of DOMAIN_SPECS) {
    it(`${sp.domain}: every table input id renders a non-empty part label`, () => {
      for (const sym of Object.keys(sp.table.inputs)) {
        const text = render(cat, `summary.part.${sp.domain}`, { part: sym }).text;
        expect(text.trim(), `${sp.domain} input ${sym}`).not.toBe('');
      }
    });
  }

  it('no committed review output has a double space before "speak"', () => {
    const dir = new URL('./review/__out__/', import.meta.url);
    for (const f of readdirSync(dir)) {
      if (!f.endsWith('.txt')) continue;
      expect(readFileSync(new URL(f, dir), 'utf8'), f).not.toMatch(/ {2}speak/);
    }
  });
});

/**
 * Plain language for the descriptive readings ("Your placements") and the glossary (owner's
 * feedback, 2026-11-18; STYLE.md section 6.1). These were rewritten to the plain standard in one
 * pass, so unlike the domains they are not gated by PLAIN_DOMAINS: every entry passes now.
 */
describe('plain-language lint: descriptive readings and the glossary', () => {
  const DESC = new URL('../content/en/descriptive/', import.meta.url);
  for (const f of readdirSync(DESC).filter((x) => x.endsWith('.json'))) {
    it(`every ${f} entry passes the plain lint`, () => {
      const texts = JSON.parse(readFileSync(new URL(f, DESC), 'utf8')) as Record<string, string>;
      const bad = Object.entries(texts).flatMap(([id, t]) =>
        plainProblems(t).map((p) => `${id}: ${p}`),
      );
      expect(bad).toEqual([]);
    });
  }
  // A glossary entry exists to explain the technical words, so it has to name them ("house",
  // "lord", "lagna") and their sources (BPHS, Parashara): the jargon and citation checks of the
  // impact layer do not apply. For the same reason "sign" here is the zodiac sign, not the vague
  // "signs read for" the stilted-word check is after. Every other plain check holds.
  const GLOSSARY_EXEMPT = /^(jargon|citation) |^stilted "signs?" \(signs \(not zodiac\)\)$/i;
  it('every glossary entry passes the plain lint, less the checks a glossary cannot meet', () => {
    const bad = glossary('en').flatMap((g) =>
      plainProblems(g.text)
        .filter((p) => !GLOSSARY_EXEMPT.test(p))
        .map((p) => `${g.id}: ${p}`),
    );
    expect(bad).toEqual([]);
  });
});
