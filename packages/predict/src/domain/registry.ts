/** The domains, in report order. Code and tests that go over every domain read this list. */
import type { TimingRule } from '../timing/period-lines.js';
import type { DomainSpec } from './spec.js';
import { MARRIAGE, PERSONALITY } from './spec.js';

export const DOMAIN_SPECS: readonly DomainSpec[] = [MARRIAGE, PERSONALITY];

/** Every domain's timing rules, in registry order. */
export const DOMAIN_TIMING_RULES: readonly TimingRule[] = DOMAIN_SPECS.flatMap(
  (s) => s.timing?.rules ?? [],
);
