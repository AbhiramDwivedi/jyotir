import { defineConfig } from 'vitest/config';

export default defineConfig({
  // packages/web components are .tsx with the automatic JSX runtime
  esbuild: { jsx: 'automatic' },
  test: {
    // Under whole-suite load (pnpm verify) heavy tests drift past the 5 s default, a different
    // one each run. The explicit per-test timeouts above 20 s stay where they are.
    testTimeout: 20_000,
    // yields to the event loop between tests; see the file for why
    setupFiles: ['./vitest.setup.ts'],
    include: [
      'packages/*/src/**/*.test.ts',
      'packages/*/src/**/*.test.tsx',
      'packages/*/test/**/*.test.ts',
    ],
  },
});
