/* global console */
// Copies the gazetteer and tzdata the engine reads, and the landing page, into public/.
import { cpSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const pkg = join(here, '..');
const out = join(pkg, 'public');
rmSync(out, { recursive: true, force: true });
mkdirSync(join(out, 'data'), { recursive: true });
cpSync(join(pkg, '..', 'places', 'data'), join(out, 'data', 'places'), { recursive: true });
cpSync(join(pkg, '..', 'tzdata', 'data'), join(out, 'data', 'tzdata'), { recursive: true });
cpSync(join(pkg, 'static'), out, { recursive: true });
console.log(`assets ready in ${out}`);
