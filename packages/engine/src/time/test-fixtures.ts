/**
 * Reads a JSON file from the repo-root fixtures/ directory in tests, without
 * @types/node (engine src is compiled with types: []). Node >= 22.3.
 */
export function readJsonFixture(relPath: string): unknown {
  type Fs = { readFileSync(p: URL, enc: 'utf8'): string };
  const proc = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
  const fs = proc?.getBuiltinModule?.('node:fs') as Fs | undefined;
  if (!fs) throw new Error('readJsonFixture needs Node >= 22.3');
  const url = new URL(
    `../../../../fixtures/${relPath}`,
    (import.meta as unknown as { url: string }).url,
  );
  return JSON.parse(fs.readFileSync(url, 'utf8'));
}
