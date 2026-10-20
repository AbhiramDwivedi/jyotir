// Used by StrykerJS only (stryker.conf.json); the merge gate runs the root vitest config.
import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { include: ['test/**/*.test.ts'] } });
