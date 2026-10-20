// Review harness only (generate.review.ts); the merge gate runs the root vitest config.
import { defineConfig } from 'vitest/config';

export default defineConfig({ test: { include: ['test/review/generate.review.ts'] } });
