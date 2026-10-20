// After `next build` (output: 'export'): inserts a Content-Security-Policy <meta http-equiv>
// right after the charset meta (kept within the first 1024 bytes), before any script, in every
// exported HTML file (GitHub Pages cannot send
// headers). Next's static export has inline bootstrap / RSC-payload scripts, so script-src
// lists the sha256 hash of each inline script of that file instead of 'unsafe-inline'.
// The tag is added here rather than rendered by React so hydration never touches it.
// 'wasm-unsafe-eval' allows WebAssembly compilation only, not eval(). frame-ancestors is not
// honoured in a meta tag, so it is not listed.
/* global console */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const csp = (scriptHashes) =>
  [
    "default-src 'self'",
    ["script-src 'self' 'wasm-unsafe-eval'", ...scriptHashes].join(' '),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    "connect-src 'self'",
    "worker-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'out');
const walk = (d) =>
  readdirSync(d).flatMap((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : [];
  });

let pages = 0;
for (const file of walk(out)) {
  const html = readFileSync(file, 'utf8');
  if (html.includes('http-equiv="Content-Security-Policy"'))
    throw new Error(`${file}: CSP already set`);
  const hashes = new Set();
  for (const m of html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)) {
    const body = m[1] ?? '';
    if (body.length > 0)
      hashes.add(`'sha256-${createHash('sha256').update(body, 'utf8').digest('base64')}'`);
  }
  const charset = /<head><meta charSet="utf-8"\/>/.exec(html);
  if (!charset) throw new Error(`${file}: <head> does not start with the charset meta`);
  const at = charset.index + charset[0].length;
  if (html.lastIndexOf('<script', at) >= 0) throw new Error(`${file}: a script precedes the CSP`);
  const meta = `<meta http-equiv="Content-Security-Policy" content="${csp([...hashes])}"/>`;
  writeFileSync(file, html.slice(0, at) + meta + html.slice(at));
  pages++;
}
console.log(
  `postbuild-csp: CSP meta with inline-script hashes added to ${String(pages)} HTML files`,
);
