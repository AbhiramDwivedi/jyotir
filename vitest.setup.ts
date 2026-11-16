import { afterEach } from 'vitest';

// The vitest worker reads replies to its RPC calls (the throttled "onTaskUpdate" sent as tests
// start and finish) only at a macrotask boundary, and birpc gives up after a fixed 60 s. The
// runner moves from one test to the next with microtask awaits only, so a file of synchronous
// tests is one unbroken block: past 60 s under whole-suite load, the run ends with an unhandled
// `Timeout calling "onTaskUpdate"` although every test passed. Hand the event loop back between
// tests, at most once a second, so the worker answers in time.
let last = performance.now();
afterEach(async () => {
  if (performance.now() - last < 1000) return;
  await new Promise((r) => setImmediate(r));
  last = performance.now();
});
