/** Reads tables straight out of docs/spec/decision-tables.md, so transcription is checked against the spec text. */
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The repository root: the nearest ancestor with pnpm-workspace.yaml (also from a Stryker sandbox). */
function findRoot(): string {
  let d = dirname(fileURLToPath(import.meta.url));
  while (!existsSync(join(d, 'pnpm-workspace.yaml'))) {
    const up = dirname(d);
    if (up === d) throw new Error('repository root not found');
    d = up;
  }
  return d;
}
export const ROOT = findRoot();
export const repoFile = (rel: string): string => join(ROOT, rel);
export const readRepo = (rel: string): string => readFileSync(repoFile(rel), 'utf8');

export const SPEC = readRepo('docs/spec/decision-tables.md');

/** The markdown table rows (cells, trimmed) of the first table after `heading`. */
export function tableAfter(heading: string): string[][] {
  const start = SPEC.indexOf(heading);
  if (start < 0) throw new Error(`heading not found: ${heading}`);
  const lines = SPEC.slice(start).split('\n');
  const first = lines.findIndex((l) => l.startsWith('|'));
  const rows: string[][] = [];
  for (const l of lines.slice(first)) {
    if (!l.startsWith('|')) break;
    rows.push(
      l
        .split('|')
        .slice(1, -1)
        .map((c) => c.trim()),
    );
  }
  return rows.slice(2); // header + separator
}

export const unbold = (s: string): string => s.replace(/\*\*/g, '');
