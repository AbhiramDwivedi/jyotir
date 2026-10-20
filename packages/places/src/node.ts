import type { TextFetcher } from './index.js';

/**
 * TextFetcher that reads the bundled data directory with Node's fs. For tests
 * and build tools only; it touches no Node API until called, so importing this
 * module in a browser is harmless. Uses process.getBuiltinModule (Node >= 22.3)
 * so the package needs no @types/node.
 */
export function nodeFsFetcher(dataDir?: string): TextFetcher {
  type Fs = { readFileSync(p: string | URL, enc: 'utf8'): string };
  const proc = (globalThis as { process?: { getBuiltinModule?: (id: string) => unknown } }).process;
  const fs = proc?.getBuiltinModule?.('node:fs') as Fs | undefined;
  if (!fs) throw new Error('nodeFsFetcher needs Node >= 22.3 (process.getBuiltinModule)');
  const base = dataDir ?? new URL('../data/', (import.meta as unknown as { url: string }).url).href;
  return (rel) => {
    if (rel.includes('..')) return Promise.reject(new Error(`bad path ${rel}`));
    const target = base.startsWith('file:') ? new URL(rel, base) : `${base}/${rel}`;
    try {
      return Promise.resolve(fs.readFileSync(target, 'utf8'));
    } catch (e) {
      return Promise.reject(e instanceof Error ? e : new Error(String(e)));
    }
  };
}
