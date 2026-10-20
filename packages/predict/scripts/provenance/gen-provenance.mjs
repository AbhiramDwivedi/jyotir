#!/usr/bin/env node
/**
 * Writes packages/predict/provenance/<rule>.json from records.mjs + verses.mjs.
 *   node scripts/provenance/gen-provenance.mjs          write the files (then run prettier)
 *   node scripts/provenance/gen-provenance.mjs --check  exit 1 if a file differs (as parsed JSON)
 * The M0b example record is not generated (it is the spec example verbatim).
 */
/* global process, console, URL */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RECORDS } from './records.mjs';
import { RETRIEVED, VERSES } from './verses.mjs';

const OUT = fileURLToPath(new URL('../../provenance/', import.meta.url));
const FIXTURES = fileURLToPath(new URL('../../../../fixtures/v3/rules/', import.meta.url));

/** Every case id of the rule's fixture file (fixtures/v3/rules/<ruleId>.json). */
function fixtureIds(id) {
  const file = `${FIXTURES}${id}.json`;
  if (!existsSync(file)) throw new Error(`no fixture file for ${id}`);
  return JSON.parse(readFileSync(file, 'utf8')).cases.map((c) => c.id);
}
const INDEPENDENT = fileURLToPath(
  new URL('../../../../fixtures/v3/rules-independent/', import.meta.url),
);

/** The first case id of the rule's independent fixture file, if a separate agent wrote one. */
function independentId(id) {
  const file = `${INDEPENDENT}${id}.json`;
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')).cases[0]?.id : undefined;
}
const REVIEW = { status: 'draft', by: ['claude (M3b rules agent)'], date: '2026-10-20' };

function source(key) {
  const v = VERSES[key];
  if (!v) throw new Error(`unknown verse ${key}`);
  return {
    text: v.src.text,
    edition: null,
    etext: {
      url: v.src.url,
      commit: v.src.commit,
      lines: v.lines,
      licence: v.src.licence,
      retrieved: RETRIEVED,
    },
    locator: { scheme: v.src.scheme, chapter: v.chapter, verse: v.verse },
    verseSa: v.sa,
    normalisation: `E-text verbatim (lines ${v.lines}): «${v.verbatim}». ${v.normalisation}`,
    uncertainReadings: v.uncertain,
    translationEn: v.en,
  };
}

export function buildRecord(r) {
  const id = r.rule.replace(/@\d+$/, '');
  return {
    schemaVersion: '1.0.0',
    rule: r.rule,
    family: r.family,
    domain: r.rule.split('.')[0],
    frames: r.frames,
    direction: r.direction,
    ...(r.popularTradition ? { popularTradition: true, definition: r.definition } : {}),
    sources: r.sources.map(source),
    interpretation: r.interpretation,
    noteEn: r.noteEn,
    exceptions: r.exceptions ?? [],
    crossChecks: [],
    tests: [...fixtureIds(id), ...(independentId(id) ? [independentId(id)] : [])],
    ...(independentId(id) ? { independentFixture: independentId(id) } : {}),
    review: REVIEW,
    ...(r.disputes ? { disputes: r.disputes } : {}),
  };
}

const check = process.argv.includes('--check');
let bad = 0;
const seen = new Set();
for (const r of RECORDS) {
  if (seen.has(r.rule)) throw new Error(`duplicate record ${r.rule}`);
  seen.add(r.rule);
  const file = `${OUT}${r.rule}.json`;
  const rec = buildRecord(r);
  if (check) {
    const cur = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined;
    if (JSON.stringify(cur) !== JSON.stringify(rec)) {
      bad++;
      console.error(`stale: ${r.rule}.json (run gen-provenance.mjs)`);
    }
  } else writeFileSync(file, `${JSON.stringify(rec, null, 2)}\n`);
}
if (check) {
  if (bad) process.exit(1);
  console.log(`${RECORDS.length} generated records up to date`);
} else console.log(`wrote ${RECORDS.length} records`);
