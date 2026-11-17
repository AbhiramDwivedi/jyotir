/**
 * The provenance records (one per rule version), written against the verses in verses.mjs.
 * gen-provenance.mjs turns them into packages/predict/provenance/*.json.
 * The records live in one module per domain in ./records/; a new domain adds
 * records/<domain>.mjs (exporting RECORDS) and one import plus one list entry here.
 * The M0b spec example (marriage.bhavesh.7th-lord-own-or-exalted@1) is not here: its
 * JSON is the spec example verbatim and is edited by hand only.
 * `interpretation` is the developers' account (rule ids, rungs, open questions); `noteEn` is
 * the reader's: one to three plain sentences, no software or process terms, shown in Why?.
 */
import { RECORDS as CAREER } from './records/career.mjs';
import { RECORDS as CHILDREN } from './records/children.mjs';
import { RECORDS as EDUCATION } from './records/education.mjs';
import { RECORDS as MARRIAGE } from './records/marriage.mjs';
import { RECORDS as HEALTH } from './records/health.mjs';
import { RECORDS as PERSONALITY } from './records/personality.mjs';
import { RECORDS as WEALTH } from './records/wealth.mjs';
import { RECORDS as YOGA_READINGS } from './records/yoga-readings.mjs';

const PARTS = [MARRIAGE, PERSONALITY, CAREER, WEALTH, HEALTH, CHILDREN, EDUCATION, YOGA_READINGS];

/** @type {import('./records/marriage.mjs').RECORDS} */
export const RECORDS = PARTS.flat();

const seen = new Set();
for (const r of RECORDS) {
  if (seen.has(r.rule)) throw new Error(`RECORDS: rule ${r.rule} is defined twice`);
  seen.add(r.rule);
}
