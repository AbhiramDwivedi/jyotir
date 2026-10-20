import { defineConfig } from 'vitest/config';

export default defineConfig({
  // packages/web components are .tsx with the automatic JSX runtime
  esbuild: { jsx: 'automatic' },
  test: {
    include: [
      'packages/*/src/**/*.test.ts',
      'packages/*/src/**/*.test.tsx',
      'packages/*/test/**/*.test.ts',
    ],
  },
});
