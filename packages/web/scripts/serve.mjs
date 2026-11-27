// Serves the static export (out/) like GitHub Pages: mounted under NEXT_PUBLIC_BASE_PATH,
// directory URLs map to index.html, unknown paths get 404.html. No dependencies.
// Usage: NEXT_PUBLIC_BASE_PATH=/horoscope PORT=4173 node scripts/serve.mjs
/* global process, console, URL */
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const out = join(dirname(fileURLToPath(import.meta.url)), '..', 'out');
const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
const port = Number(process.env.PORT ?? 4173);
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.wasm': 'application/wasm',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
};

const send = (res, status, file) => {
  res.writeHead(status, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(res);
};

createServer((req, res) => {
  const path = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
  if (base && path === '/') {
    res.writeHead(302, { location: `${base}/` });
    res.end();
    return;
  }
  if (!path.startsWith(`${base}/`)) return send(res, 404, join(out, '404.html'));
  let file = normalize(join(out, path.slice(base.length)));
  if (!file.startsWith(out)) return send(res, 404, join(out, '404.html'));
  if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
  if (!existsSync(file)) return send(res, 404, join(out, '404.html'));
  send(res, 200, file);
}).listen(port, () => {
  console.log(`serving ${out} at http://localhost:${String(port)}${base}/`);
});
