/**
 * Long synchronous loops that hand the event loop back every 200 ms. The vitest worker reads the
 * replies to its RPC calls only at a macrotask boundary, and birpc gives up after a fixed 60 s:
 * a report sweep built at module load, or a render loop over thousands of select combinations,
 * run as one block under whole-suite load ends the run with an unhandled
 * `Timeout calling "onTaskUpdate"`. Order and results are those of the plain loop.
 */
const SLICE_MS = 200;

const yieldToWorker = (): Promise<void> => new Promise((r) => setImmediate(r));

/** `for (const x of xs) fn(x)`, yielding between slices. */
export async function eachYielding<T>(xs: Iterable<T>, fn: (x: T) => void): Promise<void> {
  let last = performance.now();
  for (const x of xs) {
    if (performance.now() - last > SLICE_MS) {
      await yieldToWorker();
      last = performance.now();
    }
    fn(x);
  }
}

/** `Array.from({ length }, (_, i) => fn(i))`, yielding between slices. */
export async function fromYielding<T>(length: number, fn: (i: number) => T): Promise<T[]> {
  const out: T[] = [];
  await eachYielding(
    Array.from({ length }, (_, i) => i),
    (i) => {
      out.push(fn(i));
    },
  );
  return out;
}
