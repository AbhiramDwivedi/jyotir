import { defineConfig, devices } from '@playwright/test';

/**
 * E2E smoke against the static export served under the GitHub Pages base path.
 * Run with `pnpm --filter @jyotir/web e2e` (scripts/e2e.mjs builds with the base path first).
 * Chromium only for now (plan section 11 adds WebKit and Firefox in M4a2).
 */
const BASE = process.env.NEXT_PUBLIC_BASE_PATH ?? '/horoscope';
const PORT = Number(process.env.PORT ?? 4173);

export default defineConfig({
  testDir: './e2e',
  timeout: 60_000,
  fullyParallel: false,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${String(PORT)}${BASE}/`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: 'node scripts/serve.mjs',
    url: `http://localhost:${String(PORT)}${BASE}/`,
    env: { NEXT_PUBLIC_BASE_PATH: BASE, PORT: String(PORT) },
    reuseExistingServer: false,
    stdout: 'pipe',
    stderr: 'pipe',
  },
});
