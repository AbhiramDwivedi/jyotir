/** The production rule catalogue (M3b): marriage and personality. */
import type { Rule } from '../types.js';
import { EDUCATION_RULES } from './education/catalog.js';
import { SEVENTH_LORD_OWN_OR_EXALTED } from './marriage/bhavesh-7th-lord-own-or-exalted.js';
import { MARRIAGE_RULES } from './marriage/catalog.js';
import { PERSONALITY_RULES } from './personality/catalog.js';

export const RULES: readonly Rule[] = [
  SEVENTH_LORD_OWN_OR_EXALTED,
  ...MARRIAGE_RULES,
  ...PERSONALITY_RULES,
  ...EDUCATION_RULES,
];
