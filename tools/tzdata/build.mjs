#!/usr/bin/env node
// Builds packages/tzdata/data/ from a pinned IANA tzdata release.
//
//   node tools/tzdata/build.mjs
//
// 1. Downloads the IANA tarball and the PyPI `tzdata` wheel of the same
//    release, and checks both against the pinned sha256 values below.
// 2. Extracts the tarball (zone names from Zone lines, aliases from Link lines).
// 3. Runs tools/tzdata/extract.py (via `uv run --no-project`) which reads the
//    zic-compiled TZif files from the wheel, writes one JSON table per zone and
//    an index, and cross-checks every table against Python's zoneinfo.
//
// Why the wheel and not a JS zic: the wheel's TZif files are produced by the
// reference zic from exactly this release (its IANA_VERSION is asserted), so
// we reuse the reference compiler instead of re-implementing the zic rule
// language. The tarball stays the pinned source of names and links.
/* global fetch, Buffer, console, process */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

export const TZDATA_VERSION = '2026e';
const TARBALL_URL = `https://data.iana.org/time-zones/releases/tzdata${TZDATA_VERSION}.tar.gz`;
const TARBALL_SHA256 = 'b26882805f26aac59d5b222978e6580484b834ccdc98be89df2f05a6dc53a652';
const PYPI_VERSION = '2026.5';
const WHEEL_URL =
  'https://files.pythonhosted.org/packages/94/21/1e5995a1c920cce14e4bffae20c665ec10e7ed03ab25e006cd741092b718/tzdata-2026.5-py2.py3-none-any.whl';
const WHEEL_SHA256 = 'b683bd1b6659ddcd810ff02ad09ba821d4bf1065072805063eb35c49617905ac';

const here = dirname(fileURLToPath(import.meta.url));
const repo = resolve(here, '../..');
const outDir = join(repo, 'packages/tzdata/data');
const work = join(tmpdir(), `jyotir-tzdata-${TZDATA_VERSION}`);

async function fetchPinned(url, sha256, file) {
  let buf;
  if (existsSync(file)) {
    buf = readFileSync(file);
  } else {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`GET ${url}: ${res.status}`);
    buf = Buffer.from(await res.arrayBuffer());
  }
  const got = createHash('sha256').update(buf).digest('hex');
  if (got !== sha256) throw new Error(`${url}: sha256 ${got} != pinned ${sha256}`);
  writeFileSync(file, buf);
  return buf;
}

/** Minimal ustar reader: regular files only, top-level names (the tzdata tarball is flat). */
function untar(buf, dest) {
  for (let off = 0; off + 512 <= buf.length;) {
    const name = buf
      .subarray(off, off + 100)
      .toString('utf8')
      .replace(/\0.*$/s, '');
    if (!name) break;
    const size = parseInt(
      buf
        .subarray(off + 124, off + 136)
        .toString('utf8')
        .trim(),
      8,
    );
    const type = String.fromCharCode(buf[off + 156] || 48);
    const body = off + 512;
    if (type === '0' && !name.includes('/') && !name.includes('..')) {
      writeFileSync(join(dest, name), buf.subarray(body, body + size));
    }
    off = body + Math.ceil(size / 512) * 512;
  }
}

async function main() {
  mkdirSync(work, { recursive: true });
  const tgz = await fetchPinned(TARBALL_URL, TARBALL_SHA256, join(work, 'tzdata.tar.gz'));
  const wheel = join(work, `tzdata-${PYPI_VERSION}.whl`);
  await fetchPinned(WHEEL_URL, WHEEL_SHA256, wheel);
  const src = join(work, 'src');
  rmSync(src, { recursive: true, force: true });
  mkdirSync(src);
  untar(gunzipSync(tgz), src);

  rmSync(outDir, { recursive: true, force: true });
  mkdirSync(outDir, { recursive: true });
  const r = spawnSync(
    'uv',
    [
      'run',
      '--no-project',
      'python',
      '-I',
      join(here, 'extract.py'),
      wheel,
      src,
      outDir,
      TZDATA_VERSION,
      TARBALL_SHA256,
      WHEEL_SHA256,
    ],
    { stdio: 'inherit' },
  );
  if (r.status !== 0) throw new Error(`extract.py failed (status ${r.status})`);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
