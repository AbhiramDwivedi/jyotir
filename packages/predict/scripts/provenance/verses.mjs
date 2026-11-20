/**
 * Every verse the rules cite, merged from the per-domain modules in ./verses/ (the sources and
 * their retrieval date are in ./verses/sources.mjs). A new domain adds its own
 * verses/<domain>.mjs (exporting VERSES and SHOWN) and one import plus one list entry here.
 * A verse several domains cite may be defined in more than one module only if the entries are
 * deep-equal; otherwise this throws.
 *
 * SHOWN is what the Why? panel shows of each verse (R1a B1): `en` is a faithful translation of
 * only the clause the rules use, and `omitted` is true when the verse says more than that. The
 * full `en` in VERSES stays in the records for developers and is not shipped to readers. A verse
 * missing from SHOWN is shown whole. Records may narrow it further (records.mjs `shown`).
 * Clauses on death, longevity, the spouse's health or several spouses are never shown
 * (plan section 2); nor is the bracketed note on 18.4's connective (a developer note).
 */
import { mergeKeyed } from './merge.mjs';
import * as common from './verses/common.mjs';
import * as career from './verses/career.mjs';
import * as children from './verses/children.mjs';
import * as health from './verses/health.mjs';
import * as education from './verses/education.mjs';
import * as marriage from './verses/marriage.mjs';
import * as personality from './verses/personality.mjs';
import * as wealth from './verses/wealth.mjs';
import * as yogaReadings from './verses/yoga-readings.mjs';
import * as pravasa from './verses/pravasa.mjs';

const MODULES = [
  common,
  marriage,
  personality,
  career,
  wealth,
  health,
  children,
  education,
  yogaReadings,
  pravasa,
];

export { BJ, BPHS, RETRIEVED } from './verses/sources.mjs';
export const VERSES = mergeKeyed(
  'VERSES',
  MODULES.map((m) => m.VERSES),
);
export const SHOWN = mergeKeyed(
  'SHOWN',
  MODULES.map((m) => m.SHOWN),
);
