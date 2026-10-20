// Generates src/data/functional-nature.ts from docs/spec/functional-nature.json.
// Run: node packages/predict/scripts/gen-functional-nature.mjs
// test/functional-nature.test.ts fails if the two drift.
/* global process */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as prettier from 'prettier';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '../../..');
const src = resolve(root, 'docs/spec/functional-nature.json');
const out = resolve(here, '../src/data/functional-nature.ts');

const data = JSON.parse(readFileSync(src, 'utf8'));
const body = `/**
 * GENERATED from docs/spec/functional-nature.json by
 * packages/predict/scripts/gen-functional-nature.mjs. Do not edit by hand.
 */
import type { FunctionalNatureTable } from '../functional-nature/types.js';

export const FUNCTIONAL_NATURE: FunctionalNatureTable = ${JSON.stringify(data)};
`;
const options = (await prettier.resolveConfig(out)) ?? {};
writeFileSync(out, await prettier.format(body, { ...options, filepath: out }));
process.stdout.write(`wrote ${out}\n`);
