/**
 * Provenance registry: every record under packages/predict/provenance/ is
 * valid against docs/spec/provenance.schema.json (ajv, JSON Schema 2020-12),
 * and every production rule has exactly one record that agrees with it.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { Ajv2020 } from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { describe, expect, it } from 'vitest';
import type { Rule } from '../src/index.js';
import { RULES, formatLocator } from '../src/index.js';
import { execFileSync } from 'node:child_process';
import { DOMAIN_SPECS, DOMAIN_TIMING_RULES, MANGAL_POPULAR } from '../src/index.js';
import { FIXTURE_CASES } from './fixtures/load.js';
import { lintProblems, sentences } from './lint.js';
import { repoFile } from './spec-text.js';

const dir = (rel: string) => fileURLToPath(new URL(rel, import.meta.url));
const schema = JSON.parse(
  readFileSync(repoFile('docs/spec/provenance.schema.json'), 'utf8'),
) as object;
const ajv = new Ajv2020({ allErrors: true, strict: false });
(addFormats as unknown as (a: Ajv2020) => void)(ajv);
const validate = ajv.compile(schema);

interface Record_ {
  rule: string;
  family: string;
  domain: string;
  frames: string[];
  direction: string;
  sources: {
    text: string;
    locator: { scheme: string; chapter: number; verse: string };
    translationEn: string | null;
  }[];
  noteEn: string;
  exceptions: string[];
  tests: string[];
  review: { status: string };
}

const PROV_DIR = dir('../provenance/');
const records = new Map<string, Record_>(
  readdirSync(PROV_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => [
      f.replace(/\.json$/, ''),
      JSON.parse(readFileSync(PROV_DIR + f, 'utf8')) as Record_,
    ]),
);

/** All problems that make a rule's provenance invalid; [] when it is valid. */
function provenanceProblems(rule: Rule, recs: ReadonlyMap<string, Record_>): string[] {
  const key = `${rule.id}@${String(rule.version)}`;
  const rec = recs.get(key);
  if (!rec) return [`no provenance record for ${key}`];
  const errs: string[] = [];
  if (!validate(rec)) errs.push(`schema: ${ajv.errorsText(validate.errors)}`);
  if (rec.rule !== key) errs.push(`record.rule ${rec.rule} != ${key}`);
  if (rec.family !== rule.family) errs.push('family differs');
  if (rec.domain !== rule.domain) errs.push('domain differs');
  if (JSON.stringify([...rec.frames].sort()) !== JSON.stringify([...rule.frames].sort()))
    errs.push('frames differ');
  if (rec.direction !== rule.direction) errs.push('direction differs');
  const ref = rule.provenanceRef;
  if (ref.ruleId !== rule.id || ref.ruleVersion !== rule.version)
    errs.push('provenanceRef names another rule');
  if (ref.reviewStatus !== rec.review.status) errs.push('reviewStatus differs');
  const src = rec.sources[0];
  if (src && ref.locator !== formatLocator(src))
    errs.push(`locator ${ref.locator} != ${formatLocator(src)}`);
  if (rule.precedence === 'exception' && !recs.has(rule.exceptionOf))
    errs.push(`exceptionOf ${rule.exceptionOf} has no record`);
  return errs;
}

describe('provenance records', () => {
  it('the directory holds at least the example record', () => {
    expect([...records.keys()]).toContain('marriage.bhavesh.7th-lord-own-or-exalted@1');
  });

  it('V18: a record citing BPHS 24.109-120 stays draft and says the e-text was not checked in print', () => {
    const cites = [...records.values()].filter((r) =>
      r.sources.some((s) => {
        const v = Number.parseInt(s.locator.verse, 10);
        return (
          s.text.startsWith('Brihat Parashara') && s.locator.chapter === 24 && v >= 109 && v <= 120
        );
      }),
    );
    expect(cites.map((r) => r.rule).sort()).toEqual([
      'career.bhavesh.10th-lord-in-dusthana@1',
      'career.bhavesh.10th-lord-in-good-house@1',
      'education.bhava.10th-lord-in-5th@1',
    ]);
    for (const r of cites) {
      expect(r.review.status, r.rule).toBe('draft');
      expect(r.noteEn, r.rule).toContain('e-text only; printed edition not checked');
    }
  });

  it.each([...records.entries()])('%s validates against provenance.schema.json', (_f, rec) => {
    const ok = validate(rec);
    expect(ok, ajv.errorsText(validate.errors)).toBe(true);
  });

  it.each([...records.entries()])(
    '%s: file name = rule id, own id not in exceptions',
    (file, rec) => {
      expect(rec.rule).toBe(file);
      expect(rec.exceptions).not.toContain(rec.rule);
    },
  );

  it.each([...records.entries()])('%s: exceptions resolve to a record', (_f, rec) => {
    for (const x of rec.exceptions) expect(records.has(x), x).toBe(true);
  });

  it.each([...records.entries()])(
    '%s: every test id resolves to a case of fixtures/v3/rules/<ruleId>.json',
    (_f, rec) => {
      for (const t of rec.tests) {
        const hit = FIXTURE_CASES.get(t);
        expect(hit, t).toBeDefined();
        expect(hit?.file.rule, t).toBe(rec.rule);
      }
    },
  );

  it('the generated records are up to date (scripts/provenance/gen-provenance.mjs --check)', () => {
    const out = execFileSync(
      process.execPath,
      [
        fileURLToPath(new URL('../scripts/provenance/gen-provenance.mjs', import.meta.url)),
        '--check',
      ],
      { encoding: 'utf8' },
    );
    expect(out).toMatch(/up to date/);
  }, 60_000); // spawns node; heavy: past the 5 s default under whole-suite load

  it('every record belongs to a production rule, a vargottama ref, a timing rule or the popular block', () => {
    const owners = new Set<string>([
      ...RULES.map((r) => `${r.id}@${String(r.version)}`),
      ...DOMAIN_SPECS.flatMap((s) =>
        Object.values(s.vargottama).map((v) => `${v.ruleId}@${String(v.ruleVersion)}`),
      ),
      ...DOMAIN_TIMING_RULES.map((t) => t.key),
      `${MANGAL_POPULAR}@1`,
    ]);
    expect([...records.keys()].filter((k) => !owners.has(k))).toEqual([]);
  });

  it.each(
    DOMAIN_SPECS.flatMap((s) => Object.values(s.vargottama).map((v) => [v.ruleId, v] as const)),
  )('vargottama ref %s has a record that agrees with it', (_id, ref) => {
    const rec = records.get(`${ref.ruleId}@${String(ref.ruleVersion)}`);
    expect(rec).toBeDefined();
    const src = rec?.sources[0];
    if (!rec || !src) return;
    expect(ref.provenance.locator).toBe(formatLocator(src));
    expect(ref.provenance.reviewStatus).toBe(rec.review.status);
    expect(rec.direction).toBe('supports');
  });

  it.each(DOMAIN_TIMING_RULES.map((t) => [t.key, t] as const))(
    'timing rule %s has a record that agrees with it',
    (key, t) => {
      const rec = records.get(key);
      expect(rec).toBeDefined();
      const src = rec?.sources[0];
      if (!rec || !src) return;
      expect(t.provenanceRef.locator).toBe(formatLocator(src));
      expect(rec.family).toBe(t.family);
    },
  );

  it('the example record is the spec example verbatim', () => {
    const spec = JSON.parse(
      readFileSync(
        repoFile('docs/spec/examples/provenance.marriage.bhavesh.7th-lord-own-or-exalted.json'),
        'utf8',
      ),
    ) as unknown;
    expect(records.get('marriage.bhavesh.7th-lord-own-or-exalted@1')).toEqual(spec);
  });
});

describe('every production rule has a valid provenance record', () => {
  it.each(RULES.map((r) => [`${r.id}@${String(r.version)}`, r] as const))('%s', (_k, rule) => {
    expect(provenanceProblems(rule, records)).toEqual([]);
  });

  it('rule ids are unique', () => {
    const keys = RULES.map((r) => `${r.id}@${String(r.version)}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('a rule without a record fails', () => {
    const first = RULES[0];
    if (!first) throw new Error('empty catalogue');
    expect(provenanceProblems({ ...first, id: 'marriage.bhavesh.no-such-rule' }, records)).toEqual([
      'no provenance record for marriage.bhavesh.no-such-rule@1',
    ]);
  });

  it('a rule whose record disagrees fails', () => {
    const first = RULES[0];
    if (!first) throw new Error('empty catalogue');
    const bad: Rule = {
      ...first,
      direction: 'afflicts',
      provenanceRef: { ...first.provenanceRef, locator: 'BPHS 18.2 (x)' },
    };
    expect(provenanceProblems(bad, records)).toEqual([
      'direction differs',
      'locator BPHS 18.2 (x) != BPHS 18.1 (etext:sanskrit/raw_etexts@1ee0342b)',
    ]);
  });

  it('a schema-invalid record fails', () => {
    const first = RULES[0];
    if (!first) throw new Error('empty catalogue');
    const key = `${first.id}@${String(first.version)}`;
    const rec = records.get(key);
    if (!rec) throw new Error('missing');
    const broken = new Map(records);
    broken.set(key, { ...rec, tests: [] });
    expect(provenanceProblems(first, broken)[0]).toMatch(/^schema: /);
  });
});

/**
 * Reader text of the Why? panel: noteEn and translationEn are shown verbatim, so they carry no
 * software or process terms (M4b section 7 items 1 and 2) and no translators' "the native".
 */
const PROCESS_TERMS: readonly RegExp[] = [
  /FactsView/i,
  /\bprofiles?\b/i,
  /\brungs?\b/i,
  /\bmatch(es|ed)?\b/i,
  /\bOQ-/,
  /decision-tables/i,
  /\bengine\b/i,
  /\b[\w-]+\.(md|ts|mjs|json|py)\b/i,
  /\bframes?\b/i,
  /\b(D1|D9|D10)\b/,
  /\bvarga\b/i,
  /\bexceptionOf\b|\boverriddenBy\b/,
  /\bbase facts?\b/i,
  /\bfixtures?\b/i,
  /\bschema\b/i,
  /\bhandoff\b/i,
  /\bplan section\b|\bsection \d/i,
  /\bfinding F\d/i,
  /\bM\d[a-z]?\b/,
  /@\d/,
  /\b(computed?|algorithm\w*|software|code)\b/i,
];
const NATIVE = /\bthe natives?\b/i;

/** Process terms and the translators' "the native" found in a piece of Why? panel text. */
export function whyTextProblems(text: string): string[] {
  const out = PROCESS_TERMS.filter((re) => re.test(text)).map((re) => `process term ${String(re)}`);
  if (NATIVE.test(text)) out.push('"the native"');
  return out;
}

describe('reader text of the Why? panel', () => {
  it.each([...records.entries()])('%s: noteEn is one to three plain sentences', (_f, rec) => {
    expect(rec.noteEn.trim().length).toBeGreaterThan(0);
    const n = sentences(rec.noteEn).length;
    expect(n).toBeGreaterThanOrEqual(1);
    expect(n).toBeLessThanOrEqual(3);
    expect(whyTextProblems(rec.noteEn)).toEqual([]);
    expect(lintProblems(rec.noteEn)).toEqual([]);
  });

  it.each([...records.entries()])(
    '%s: translations carry no "the native" or process terms',
    (_f, rec) => {
      for (const s of rec.sources)
        if (s.translationEn !== null) expect(whyTextProblems(s.translationEn)).toEqual([]);
    },
  );

  it('the lint catches what it bans', () => {
    expect(whyTextProblems('the native is wealthy')).toEqual(['"the native"']);
    for (const bad of [
      'FactsView.nature reads it',
      'profile north-indian@1',
      "a placement-rung 'afflicts' match",
      'decision-tables.md section 7.2',
      'OQ-DT-5 is open',
      'the engine computes aspects',
      'the D9 frame',
    ])
      expect(whyTextProblems(bad), bad).not.toEqual([]);
    expect(whyTextProblems('The verse can be read two ways; we follow the first.')).toEqual([]);
  });
});

/**
 * R1a B1: what the Why? panel shows. Each source carries translationShownEn (only the clause the
 * rule uses) and the reader files under provenance-reader/ carry nothing else of the verse; no
 * shown text or note states or hints at death, killing, widowhood, longevity, a sickly spouse or
 * several spouses (plan section 2).
 */
const SENSITIVE: readonly RegExp[] = [
  /\b(death|deaths|die|dies|dying|dead|kill\w*|widow\w*|longevity|long-lived|lifespan|fatal|maraka\w*|destroy\w*)\b/i,
  /\bsickly\b/i,
  /\b(several|many|more than one) (wives|husbands|spouses)\b/i,
  /\bfear of\b/i,
  /\bno bodily happiness\b/i,
];
/** Notes that only point at an out-of-policy clause ("what it says of the husband"). */
const HINTS: readonly RegExp[] = [
  /\bwhat (it|the verse|the verses) says? of the (husband|wife|spouse)\b/i,
  /\bharm to the (husband|wife|spouse)\b/i,
  /\bharsher outcomes?\b/i,
  /\bon principle\b/i,
  /\bleft out\b/i,
  /\b(husband|wife|wives)\b/i,
];

export function sensitiveProblems(text: string, note = false): string[] {
  return [...SENSITIVE, ...(note ? HINTS : [])]
    .filter((re) => re.test(text))
    .map((re) => `sensitive ${String(re)}`);
}

interface ReaderRecord_ {
  rule: string;
  sources: { translationShownEn: string; omitted?: boolean; [k: string]: unknown }[];
  noteEn: string;
  [k: string]: unknown;
}
const READER_DIR = dir('../provenance-reader/');
const readers = new Map<string, ReaderRecord_>(
  readdirSync(READER_DIR)
    .filter((f) => f.endsWith('.json'))
    .map((f) => [
      f.replace(/\.json$/, ''),
      JSON.parse(readFileSync(READER_DIR + f, 'utf8')) as ReaderRecord_,
    ]),
);
const EXAMPLE = 'marriage.bhavesh.7th-lord-own-or-exalted@1';

describe('what the Why? panel shows (R1a B1)', () => {
  it('every record has a reader file and nothing else is there', () => {
    expect([...readers.keys()].sort()).toEqual([...records.keys()].sort());
  });

  it.each([...records.entries()].filter(([k]) => k !== EXAMPLE))(
    '%s: every source has a shown translation',
    (_f, rec) => {
      for (const s of rec.sources as { translationShownEn?: string }[])
        expect(s.translationShownEn?.length ?? 0).toBeGreaterThan(0);
    },
  );

  it.each([...readers.entries()])(
    '%s: the reader file holds no full translation, interpretation or uncertain readings',
    (_f, r) => {
      expect(Object.keys(r).sort()).toEqual(
        [
          'noteEn',
          'review',
          'rule',
          'sources',
          ...(r.popularTradition ? ['popularTradition'] : []),
        ].sort(),
      );
      for (const s of r.sources) {
        expect(
          Object.keys(s).filter(
            (k) => !['text', 'locator', 'verseSa', 'translationShownEn', 'omitted'].includes(k),
          ),
        ).toEqual([]);
        expect(s.translationShownEn.length).toBeGreaterThan(0);
        expect(whyTextProblems(s.translationShownEn)).toEqual([]);
      }
    },
  );

  it.each([...readers.entries()])('%s: shown text and note are within policy', (_f, r) => {
    for (const s of r.sources) expect(sensitiveProblems(s.translationShownEn)).toEqual([]);
    expect(sensitiveProblems(r.noteEn, true)).toEqual([]);
  });

  it('a shown clause shorter than the verse is flagged omitted', () => {
    for (const [, rec] of records)
      for (const s of rec.sources as {
        translationEn: string | null;
        translationShownEn?: string;
        omitted?: true;
      }[])
        if (
          s.translationEn !== null &&
          s.translationShownEn !== undefined &&
          s.translationShownEn.length <
            s.translationEn.replace(/ \[the connective[^\]]*\]/, '').length - 10
        )
          expect(s.omitted, s.translationShownEn).toBe(true);
  });

  it('the lint catches the M4b and R1a review examples', () => {
    for (const bad of [
      '[the girl] kills the husband, no doubt.',
      'trouble concerning the wife and fear of death',
      'his wife too is sickly, and the man may have several wives.',
      'one born with this placement is long-lived, wealthy',
      'the person has no bodily happiness.',
      'of those in the maraka places',
    ])
      expect(sensitiveProblems(bad), bad).not.toEqual([]);
    for (const bad of [
      'The verse is quoted for its definition only; what it says of the husband is not taken up here.',
      'Where the verse speaks of harm to the wife, we say only that married life may meet strain.',
      'One promise of the verse is left out on principle.',
    ])
      expect(sensitiveProblems(bad, true), bad).not.toEqual([]);
  });
});
