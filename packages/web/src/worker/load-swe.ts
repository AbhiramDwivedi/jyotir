/**
 * Composition root of the engine: the only web module allowed to import @jyotir/swe-wasm
 * (an explicit dependency-cruiser exception). The worker loads the WASM from public/swe/
 * under the site's base path; tests pass the bytes. Computation goes through @jyotir/predict.
 */
import { loadSwe } from '@jyotir/swe-wasm';

export type LoadedSwe = Awaited<ReturnType<typeof loadSwe>>;

export type SweSource = { readonly wasmUrl: string } | { readonly wasmBinary: Uint8Array };

export function loadSweFrom(source: SweSource): Promise<LoadedSwe> {
  return 'wasmUrl' in source
    ? loadSwe({ locateFile: () => source.wasmUrl })
    : loadSwe({ wasmBinary: source.wasmBinary });
}
