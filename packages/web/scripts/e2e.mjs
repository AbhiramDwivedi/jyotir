// `pnpm --filter @jyotir/web e2e`: builds the static export with the GitHub Pages base path,
// then runs Playwright against scripts/serve.mjs. Extra arguments go to `playwright test`.
// Cross-platform (no shell env syntax). Set E2E_SKIP_BUILD=1 to reuse an existing out/.
/* global process */
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const env = {
  ...process.env,
  NEXT_PUBLIC_BASE_PATH: process.env.NEXT_PUBLIC_BASE_PATH ?? '/horoscope',
};
const run = (cmd, args) => {
  const r = spawnSync(cmd, args, {
    cwd: web,
    env,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
  if (r.status !== 0) process.exit(r.status ?? 1);
};
if (process.env.E2E_SKIP_BUILD !== '1') run('pnpm', ['run', 'build']);
run('pnpm', ['exec', 'playwright', 'test', ...process.argv.slice(2)]);
