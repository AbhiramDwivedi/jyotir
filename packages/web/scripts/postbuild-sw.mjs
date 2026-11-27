// After `next build` (static export): writes out/sw.js from scripts/sw-template.js with the
// build id as cache version, the base path, and the precache list (the app shell). Run after
// postbuild-flatten-rsc and postbuild-csp so the list matches the final files.
/* global console, process */
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const web = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(web, 'out');
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const buildId = readFileSync(join(web, '.next', 'BUILD_ID'), 'utf8').trim();
const walk = (d) =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });

/**
 * Lazily fetched data, cached at runtime instead (zone files, place shards), and files only
 * crawlers and link previews fetch (social card, llms.txt, robots.txt, sitemap).
 */
const CRAWLER_ONLY = new Set(['og-image.png', 'llms.txt', 'robots.txt', 'sitemap.xml']);
const runtimeOnly = (rel) =>
  CRAWLER_ONLY.has(rel) ||
  (rel.startsWith('tzdata/') && rel !== 'tzdata/index.json') ||
  (rel.startsWith('places/') && rel !== 'places/manifest.json');

const urls = [];
let bytes = 0;
for (const file of walk(out)) {
  const rel = relative(out, file).split(sep).join('/');
  if (rel === 'sw.js' || runtimeOnly(rel)) continue;
  bytes += statSync(file).size;
  if (rel === 'index.html') urls.push(`${base}/`);
  else if (rel.endsWith('/index.html')) urls.push(`${base}/${rel.slice(0, -'index.html'.length)}`);
  else urls.push(`${base}/${rel}`);
}
urls.sort();

const template = readFileSync(join(web, 'scripts', 'sw-template.js'), 'utf8');
const sw = template
  .replace("'__VERSION__'", JSON.stringify(buildId))
  .replace("'__BASE__'", JSON.stringify(base))
  .replace("JSON.parse('__PRECACHE__')", JSON.stringify(urls, null, 2));
writeFileSync(join(out, 'sw.js'), sw);
console.log(
  `postbuild-sw: out/sw.js, build ${buildId}, ${String(urls.length)} files precached (${(bytes / 1024).toFixed(0)} KB raw)`,
);
