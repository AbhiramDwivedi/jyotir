/**
 * Every rule fixture in fixtures/v3/rules/ against the production catalogue.
 * Fixtures are written from the verse (each case quotes the clause it rests on
 * in `derivedFrom`); charts are positions, every fact is derived by the engine.
 */
import { describe, expect, it } from 'vitest';
import type { RuleMatch } from '@jyotir/engine';
import {
  DOMAIN_SPECS,
  DOMAIN_TIMING_RULES,
  RULES,
  evaluateDomain,
  factsView,
  MANGAL_POPULAR,
  isInsufficient,
  periodLines,
  popularMangal,
  ruleKey,
  snapshotAt,
} from '../src/index.js';
import {
  FIXTURE_FILES,
  INDEPENDENT2_FILES,
  INDEPENDENT3_FILES,
  INDEPENDENT_FILES,
  chartOf,
} from './fixtures/load.js';
import type { ExpectedMatch, FixtureCase, FixtureFile } from './fixtures/load.js';
import { vargottamaInput } from './helpers.js';
import { positionsChart } from './positions.js';

const norm = (ms: readonly ExpectedMatch[]) =>
  ms.map((m) => `${m.direction}:${m.varga}:${[...m.grahas].sort().join('+')}`).sort();
const actual = (ms: readonly RuleMatch[]) =>
  ms
    .map(
      (m) =>
        `${m.direction}:${m.baseFacts[0].varga}:${m.baseFacts
          .map((b) => b.graha)
          .sort()
          .join('+')}`,
    )
    .sort();

function runPopular(file: FixtureFile, c: FixtureCase): void {
  expect(file.rule).toBe(`${MANGAL_POPULAR}@1`);
  const f = positionsChart(chartOf(c));
  const p = popularMangal(snapshotAt(f, Date.parse(f.resolved.utc)));
  if (typeof c.expect === 'object' && 'present' in c.expect) {
    expect(p.present).toBe(c.expect.present);
    expect([...p.frames].sort()).toEqual([...c.expect.frames].sort());
    expect(p.classical).toBe(c.expect.classical);
  } else if (typeof c.expect === 'object' && 'matches' in c.expect) {
    expect(actual(p.match ? [p.match] : [])).toEqual(norm(c.expect.matches));
  } else throw new Error('popular runner needs present/frames or matches');
  if (p.match) expect(p.match.family).toBe('popular');
}

function runRule(file: FixtureFile, c: FixtureCase): void {
  if (file.rule === `${MANGAL_POPULAR}@1`) {
    runPopular(file, c);
    return;
  }
  const rule = RULES.find((r) => ruleKey({ ruleId: r.id, ruleVersion: r.version }) === file.rule);
  if (!rule) throw new Error(`no production rule ${file.rule}`);
  expect(rule.frames, `${file.rule} is not evaluated in ${c.frame}`).toContain(c.frame);
  const f = positionsChart(chartOf(c));
  const out = rule.evaluate(factsView(snapshotAt(f, Date.parse(f.resolved.utc))), c.frame);
  if (c.expect === 'insufficient') {
    expect(isInsufficient(out)).toBe(true);
    return;
  }
  if (isInsufficient(out)) throw new Error(`unexpected insufficient: ${out.missing.join(', ')}`);
  if (!('matches' in c.expect)) throw new Error('rule runner needs `matches`');
  expect(actual(out)).toEqual(norm(c.expect.matches));
  for (const m of out) {
    expect(m.ruleId).toBe(rule.id);
    expect(m.precedence).toBe(rule.precedence);
    expect(m.provenance).toEqual(rule.provenanceRef);
  }
}

function runVargottama(file: FixtureFile, c: FixtureCase): void {
  if (typeof c.expect !== 'object' || !('match' in c.expect)) throw new Error('needs `match`');
  const { spec, family, house } = vargottamaInput(file);
  const r = evaluateDomain(spec, RULES, positionsChart(chartOf(c)));
  if (!r.ok) throw new Error(r.diagnostics.map((d) => d.message).join('; '));
  const v = r.value.stated.families.find(
    (x) => x.family === family && x.frame === 'lagna' && x.house === house,
  );
  const all = [...(v?.because ?? []), ...(v?.countedUnder ?? []), ...(v?.overriddenBy ?? [])];
  const hit = all.filter((m) => ruleKey(m) === file.rule);
  expect(hit.length > 0, 'vargottama match').toBe(c.expect.match);
  if (c.expect.match)
    expect(hit[0]?.baseFacts).toEqual([
      { graha: c.expect.graha, varga: 'D1' },
      { graha: c.expect.graha, varga: 'D9' },
    ]);
  expect(v?.vargottama?.includes(c.expect.graha) ?? false, 'listed').toBe(c.expect.listed);
}

function runTiming(file: FixtureFile, c: FixtureCase): void {
  if (
    typeof c.expect !== 'object' ||
    'match' in c.expect ||
    'matches' in c.expect ||
    'present' in c.expect
  )
    throw new Error('needs windows');
  const spec = DOMAIN_SPECS.find((s) => s.timing?.rules.some((r) => r.key === file.rule))?.timing;
  if (!spec) throw new Error(`no domain has timing rule ${file.rule}`);
  const t = periodLines(positionsChart(chartOf(c)), spec);
  const mine = t.windows.filter((w) => w.ruleIds.includes(file.rule));
  if (c.expect.none) expect(mine).toEqual([]);
  for (const w of c.expect.windows ?? []) {
    const hit = mine.find((x) => x.period.level === w.level && x.period.lord === w.lord);
    expect(hit, `${w.level} ${w.lord}`).toBeDefined();
    if (w.direction) expect(hit?.direction).toBe(w.direction);
    // `reasons` are the activations, in the order owns, occupies, karaka (section 10.3).
    if (w.reasons) expect(hit?.activates).toEqual(w.reasons);
    // One line per lord listing every role: the rule keys of all its roles, in order.
    if (w.ruleIds) expect(hit?.ruleIds).toEqual(w.ruleIds);
    if (w.roles) expect(hit?.roles).toEqual(w.roles);
    if (w.karakaOnly !== undefined) expect(hit?.karakaOnly).toBe(w.karakaOnly);
    if (w.caution !== undefined) expect(hit?.caution).toBe(w.caution);
    // ...and no second line for the same period.
    expect(t.windows.filter((x) => x.period === hit?.period).length, 'one line per lord').toBe(1);
  }
  for (const w of c.expect.absent ?? [])
    expect(mine.some((x) => x.period.level === w.level && x.period.lord === w.lord)).toBe(false);
}

function run(file: FixtureFile, c: FixtureCase): void {
  if (file.runner === 'rule') runRule(file, c);
  else if (file.runner === 'vargottama') runVargottama(file, c);
  else if (file.runner === 'popular') runPopular(file, c);
  else runTiming(file, c);
}

describe.each(FIXTURE_FILES.map((f) => [f.rule, f] as const))('%s', (_k, file) => {
  it.each(file.cases.map((c) => [c.id, c] as const))('%s', (_id, c) => {
    run(file, c);
  });

  it('has a positive, a negative and a boundary case, each with its verse clause', () => {
    for (const k of ['positive', 'negative', 'boundary'] as const)
      expect(file.cases.some((c) => c.kind === k)).toBe(true);
    for (const c of file.cases) expect(c.derivedFrom.length).toBeGreaterThan(20);
  });
});

describe.each(INDEPENDENT_FILES.map((f) => [f.rule, f] as const))(
  'independent fixture (separate agent, no rule code): %s',
  (_k, file) => {
    it.each(file.cases.map((c) => [c.id, c] as const))('%s', (_id, c) => {
      expect(file.author).toMatch(/independent/);
      run(file, c);
    });
  },
);

describe.each(INDEPENDENT2_FILES.map((f) => [f.rule, f] as const))(
  'second independent fixture (verse only, no rule code): %s',
  (_k, file) => {
    for (const c of file.cases) {
      const t = c.expectedFailure ? it.fails : it;
      t(c.expectedFailure ? `${c.id} [expected failure ${c.finding ?? '?'}]` : c.id, () => {
        expect(file.author).toMatch(/independent/);
        run(file, c);
      });
    }
    it('every expected failure names its finding', () => {
      for (const c of file.cases) if (c.expectedFailure) expect(c.finding).toMatch(/^F\d+$/);
    });
  },
);

describe.each(INDEPENDENT3_FILES.map((f) => [f.rule, f] as const))(
  'third independent fixture (verse only, no rule code): %s',
  (_k, file) => {
    for (const c of file.cases) {
      const t = c.expectedFailure ? it.fails : it;
      t(c.expectedFailure ? `${c.id} [expected failure ${c.finding ?? '?'}]` : c.id, () => {
        expect(file.author).toMatch(/independent/);
        run(file, c);
      });
    }
    it('every expected failure names its finding', () => {
      for (const c of file.cases) if (c.expectedFailure) expect(c.finding).toMatch(/^F\d+$/);
    });
  },
);

describe('fixture coverage', () => {
  it('every production rule, vargottama ref and timing rule has a fixture file', () => {
    const keys = new Set(FIXTURE_FILES.map((f) => f.rule));
    for (const r of RULES) expect(keys, r.id).toContain(`${r.id}@${String(r.version)}`);
    for (const spec of DOMAIN_SPECS)
      for (const ref of Object.values(spec.vargottama))
        expect(keys).toContain(`${ref.ruleId}@${String(ref.ruleVersion)}`);
    for (const t of DOMAIN_TIMING_RULES) expect(keys).toContain(t.key);
    expect(keys).toContain(`${MANGAL_POPULAR}@1`);
  });
  it('fixture files are named after their rule id', () => {
    for (const f of FIXTURE_FILES) expect(f.file).toBe(`${f.rule.replace(/@\d+$/, '')}.json`);
  });
});
