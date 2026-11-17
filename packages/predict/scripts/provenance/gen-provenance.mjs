#!/usr/bin/env node
/**
 * Writes packages/predict/provenance/<rule>.json from records.mjs + verses.mjs, and the reader
 * subset of every record (the M0b example too) to packages/predict/provenance-reader/<rule>.json:
 * what the Why? panel shows (the Sanskrit, the shown translation, the omission flag, the note),
 * so the web never ships the full translations or the developers' interpretation (R1a B1).
 *   node scripts/provenance/gen-provenance.mjs          write the files (then run prettier)
 *   node scripts/provenance/gen-provenance.mjs --check  exit 1 if a file differs (as parsed JSON)
 * The M0b example record is not generated (it is the spec example verbatim).
 */
/* global process, console, URL */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { RECORDS } from './records.mjs';
import { RETRIEVED, SHOWN, VERSES } from './verses.mjs';

const OUT = fileURLToPath(new URL('../../provenance/', import.meta.url));
const READER = fileURLToPath(new URL('../../provenance-reader/', import.meta.url));
const EXAMPLE = 'marriage.bhavesh.7th-lord-own-or-exalted@1';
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

/** What the Why? panel shows of a verse: the record's own choice, else the verse's, else all. */
function shownOf(key, own) {
  const v = VERSES[key];
  const s = own?.[key] ?? SHOWN[key] ?? { en: v.en, omitted: false };
  return { translationShownEn: s.en, ...(s.omitted ? { omitted: true } : {}) };
}

function source(key, own) {
  const v = VERSES[key];
  if (!v) throw new Error(`unknown verse ${key}`);
  if (v.verse === 'NOT LOCATED')
    return {
      text: v.src.text,
      edition: null,
      etext: {
        url: v.src.url,
        commit: v.src.commit,
        licence: v.src.licence,
        retrieved: v.retrieved ?? RETRIEVED,
      },
      locator: { scheme: v.src.scheme, chapter: v.chapter, verse: v.verse, searched: v.searched },
      verseSa: null,
      normalisation: v.normalisation,
      uncertainReadings: v.uncertain,
      translationEn: null,
      ...shownOf(key, own),
    };
  return {
    text: v.src.text,
    edition: null,
    etext: {
      url: v.src.url,
      commit: v.src.commit,
      lines: v.lines,
      licence: v.src.licence,
      retrieved: v.retrieved ?? RETRIEVED,
    },
    locator: { scheme: v.src.scheme, chapter: v.chapter, verse: v.verse },
    verseSa: v.sa,
    // A verse not read from the e-text (PD 7.26) has no lines or verbatim to quote.
    normalisation:
      v.verbatim === undefined
        ? v.normalisation
        : `E-text verbatim (lines ${v.lines}): «${v.verbatim}». ${v.normalisation}`,
    uncertainReadings: v.uncertain,
    translationEn: v.en,
    ...shownOf(key, own),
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
    sources: r.sources.map((k) => source(k, r.shown)),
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

/** The verse key ('BPHS 12.11') of a record's source, for the hand-edited example record. */
function keyOf(src) {
  const hit = Object.entries(VERSES).find(
    ([, v]) =>
      v.src.text === src.text && v.chapter === src.locator.chapter && v.verse === src.locator.verse,
  );
  if (!hit) throw new Error(`no verse for ${src.text} ${src.locator.chapter}.${src.locator.verse}`);
  return hit[0];
}

/** The reader subset of a record: no full translation, interpretation or uncertain readings. */
export function readerRecord(rec) {
  return {
    rule: rec.rule,
    sources: rec.sources.map((s) => ({
      text: s.text,
      locator: s.locator,
      verseSa: s.verseSa,
      ...(s.translationShownEn !== undefined
        ? {
            translationShownEn: s.translationShownEn,
            ...(s.omitted ? { omitted: true } : {}),
          }
        : shownOf(keyOf(s))),
    })),
    noteEn: rec.noteEn,
    ...(rec.popularTradition ? { popularTradition: true } : {}),
    review: { status: rec.review.status },
  };
}

const check = process.argv.includes('--check');
let bad = 0;
const seen = new Set();
function emit(file, rec, name) {
  if (check) {
    const cur = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : undefined;
    if (JSON.stringify(cur) !== JSON.stringify(rec)) {
      bad++;
      console.error(`stale: ${name} (run gen-provenance.mjs)`);
    }
  } else writeFileSync(file, `${JSON.stringify(rec, null, 2)}\n`);
}
if (!check) mkdirSync(READER, { recursive: true });
for (const r of RECORDS) {
  if (seen.has(r.rule)) throw new Error(`duplicate record ${r.rule}`);
  seen.add(r.rule);
  const rec = buildRecord(r);
  emit(`${OUT}${r.rule}.json`, rec, `${r.rule}.json`);
  emit(`${READER}${r.rule}.json`, readerRecord(rec), `reader ${r.rule}.json`);
}
const example = JSON.parse(readFileSync(`${OUT}${EXAMPLE}.json`, 'utf8'));
emit(`${READER}${EXAMPLE}.json`, readerRecord(example), `reader ${EXAMPLE}.json`);
if (check) {
  if (bad) process.exit(1);
  console.log(`${RECORDS.length} generated records up to date`);
} else console.log(`wrote ${RECORDS.length} records`);
