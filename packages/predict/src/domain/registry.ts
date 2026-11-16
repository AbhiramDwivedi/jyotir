/**
 * The domains, in report order. Code and tests that go over every domain read this list.
 * A new domain adds its spec file in ./specs/ and one import plus one list entry here.
 */
import type { TimingRule } from '../timing/period-lines.js';
import type { DomainSpec } from './spec.js';
import { CAREER } from './specs/career.js';
import { HEALTH } from './specs/health.js';
import { CHILDREN } from './specs/children.js';
import { EDUCATION } from './specs/education.js';
import { MARRIAGE } from './specs/marriage.js';
import { PERSONALITY } from './specs/personality.js';
import { WEALTH } from './specs/wealth.js';

/**
 * The single-chart report reads the person first: personality, work, money, health and
 * learning, then marriage and children. (Marriage leads only in the guna milan view.)
 */
export const DOMAIN_SPECS: readonly DomainSpec[] = [
  PERSONALITY,
  CAREER,
  WEALTH,
  HEALTH,
  EDUCATION,
  MARRIAGE,
  CHILDREN,
];

/** Every domain's timing rules, in registry order. */
export const DOMAIN_TIMING_RULES: readonly TimingRule[] = DOMAIN_SPECS.flatMap(
  (s) => s.timing?.rules ?? [],
);
