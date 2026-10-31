/**
 * The domains, in report order. Code and tests that go over every domain read this list.
 * A new domain adds its spec file in ./specs/ and one import plus one list entry here.
 */
import type { TimingRule } from '../timing/period-lines.js';
import type { DomainSpec } from './spec.js';
import { EDUCATION } from './specs/education.js';
import { MARRIAGE } from './specs/marriage.js';
import { PERSONALITY } from './specs/personality.js';

export const DOMAIN_SPECS: readonly DomainSpec[] = [MARRIAGE, PERSONALITY, EDUCATION];

/** Every domain's timing rules, in registry order. */
export const DOMAIN_TIMING_RULES: readonly TimingRule[] = DOMAIN_SPECS.flatMap(
  (s) => s.timing?.rules ?? [],
);
