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
import { RULE_FIXTURES } from './fixtures/rule-fixtures.js';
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
  sources: { text: string; locator: { scheme: string; chapter: number; verse: string } }[];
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

/**
 * Exception targets named by records whose rules arrive in M3b. Each entry is
 * a known gap (handoff section 6), not a silent pass.
 */
const PENDING_M3B = new Set(['marriage.bhavesh.7th-lord-combust@1']);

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
  if (
    rule.precedence === 'exception' &&
    !recs.has(rule.exceptionOf) &&
    !PENDING_M3B.has(rule.exceptionOf)
  )
    errs.push(`exceptionOf ${rule.exceptionOf} has no record`);
  return errs;
}

describe('provenance records', () => {
  it('the directory holds at least the example record', () => {
    expect([...records.keys()]).toContain('marriage.bhavesh.7th-lord-own-or-exalted@1');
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

  it.each([...records.entries()])(
    '%s: exceptions resolve to a record or a listed M3b gap',
    (_f, rec) => {
      for (const x of rec.exceptions) expect(records.has(x) || PENDING_M3B.has(x), x).toBe(true);
    },
  );

  it.each([...records.entries()])('%s: every test id resolves to a fixture', (_f, rec) => {
    for (const t of rec.tests) expect(Object.keys(RULE_FIXTURES), t).toContain(t);
  });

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
