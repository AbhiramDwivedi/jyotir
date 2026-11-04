import { readdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const DIR = fileURLToPath(new URL('../scripts/provenance/verses/', import.meta.url));

/** The text of every per-domain verse module (scripts/provenance/verses/*.mjs), concatenated. */
export function versesSource(): string {
  return readdirSync(DIR)
    .filter((f) => f.endsWith('.mjs'))
    .sort()
    .map((f) => readFileSync(DIR + f, 'utf8'))
    .join('\n');
}
