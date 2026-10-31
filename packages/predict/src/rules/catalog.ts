/** The production rule catalogue (M3b): marriage and personality. */
import type { Rule } from '../types.js';
import { CAREER_RULES } from './career/catalog.js';
import { EDUCATION_RULES } from './education/catalog.js';
import { SEVENTH_LORD_OWN_OR_EXALTED } from './marriage/bhavesh-7th-lord-own-or-exalted.js';
import { CHILDREN_RULES } from './children/catalog.js';
import { MARRIAGE_RULES } from './marriage/catalog.js';
import { HEALTH_RULES } from './health/catalog.js';
import { PERSONALITY_RULES } from './personality/catalog.js';
import { WEALTH_RULES } from './wealth/catalog.js';

export const RULES: readonly Rule[] = [
  SEVENTH_LORD_OWN_OR_EXALTED,
  ...MARRIAGE_RULES,
  ...PERSONALITY_RULES,
  ...CAREER_RULES,
  ...WEALTH_RULES,
  ...HEALTH_RULES,
  ...CHILDREN_RULES,
  ...EDUCATION_RULES,
];
