# M4p handoff: offline place search (`packages/places`)

## What exists

- `packages/places` (`@jyotir/places`): `createPlaceSearch(fetchText)` with `search(query, limit)` and
  `nearest(lat, lon)`; `normalizeQuery`; Node fetcher at `@jyotir/places/node` (`nodeFsFetcher()`).
  Same loader-with-fetcher shape as `@jyotir/tzdata`. Results are `{ok, value} | {ok:false, error}` with
  `fetch-failed | invalid-data | bad-input`. Shards are cached in-memory; failed fetches are retried.
- `tools/places/build.py` (Python, stdlib only): `uv run --no-project python -I tools/places/build.py fetch|build [--repin]`.
- Data in `packages/places/data/` (committed): `manifest.json`, `s/NNNN.json` (search), `g/NNNN.json` (nearest grid),
  `SOURCE.json`, `ATTRIBUTION.md`.
- depcruise rule `places-isolated`; `.prettierignore` covers generated data and the download cache.
- `pnpm-lock.yaml` changed (new importer `packages/places`, devDependency `@types/node`), outside the stated scope but unavoidable.

## Pipeline

1. `fetch` downloads four GeoNames files into `tools/places/cache/` (git-ignored) and records dates in `cache/fetch.json`.
2. `build` verifies each cached file's sha256 against `data/SOURCE.json` (refuses on mismatch unless `--repin`), then:
   - reads `cities1000` (171,399 places), maps admin1 names (`admin1CodesASCII`) and country names (`countryInfo`);
   - picks alternate names from `alternateNamesV2`: up to 2 Devanagari `hi`, up to 2 `en`/historic (Latin), plus a curated
     list (Bombay, Calcutta, Madras, Banaras/Benares/Kashi, Poona, Allahabad/Prayagraj, Gurgaon/Gurugram, Bangalore,
     Trivandrum, Cochin, Baroda, Mysore, Pondicherry, Simla, Cawnpore, Calicut, Trichy, Vizag, Rangoon, Dacca, Saigon,
     Constantinople, Peking, ...). Postal codes, links, IATA/ICAO are never read;
   - writes one search row per distinct normalised name: `[key,id,name,ascii|"",admin1,cc,lat,lon,tzIdx,pop]`;
   - rows are sorted by key and cut into shards by size (<= 36 KB gz, hard budget 40). Each shard is a contiguous key
     range; the manifest holds the shortest prefix that starts each shard. A run of equal keys is never split. This is
     the "balanced prefix shard" scheme: dense prefixes get several shards, sparse prefixes share one;
   - writes a 1-degree grid (cell id = (floor(lat)+90)*360 + floor(lon)+180), packed into files by contiguous cell range.
3. Query side: normalise, binary-search the manifest for the shard containing the key, read forward while shard
   starts can still hold the prefix; rank exact, then prefix, then population; dedupe per place.
   `nearest` searches rings of cells and stops when the best hit is closer than the distance to the block edge (conservative at high latitude), max 6 rings (~650 km), else `null`.

`normalize()` (Python) and `normalizeQuery()` (TS) must stay identical; a test checks every shipped key.

## Pinned sources (see `data/SOURCE.json`; downloaded 2026-10-20)

| File                 | bytes       | sha256                                                           |
| -------------------- | ----------- | ---------------------------------------------------------------- |
| cities1000.zip       | 11,069,789  | afb4a82283e78bfb821486109be27062c620a994ad29d54feb2856dcee0db4ff |
| admin1CodesASCII.txt | 151,583     | b577baa3476bbe94f0454545e517e1835401d79c5b1105c8e02cf1d4a505e8ec |
| countryInfo.txt      | 31,690      | c55f638cfaafb4fe45a9aa15120a0f1f78e8a34a8e1847d7b9320cf740fbc9ab |
| alternateNamesV2.zip | 204,948,246 | cd0dc6c4c8ed82dc2cd223469c147ac614781b1743c20195bc70a442b4a118a7 |

`lastModified` is null (files were fetched with curl before the script recorded headers).

## Sizes

- Data total: 26.7 MB raw, 9.32 MB gzipped (193 search shards + 95 grid files + manifest); 27 MB on disk.
- Manifest: 18,669 B raw, 6,844 B gz (budget 20 KB gz).
- Largest file: 36,863 B gz (budget 40 KB). A query loads one to a few shards (<= 5 asserted for "san jose").
- 171,399 places, 185,413 search rows (14k alternate-name rows; 5,323 Devanagari rows), 8,066 Indian rows.

## Tests (`packages/places/test`, vitest) and `pnpm verify`

14 tests pass; `pnpm verify` exit 0 (351 TS tests, 35 Python tests). Covered: Allahabad and Prayagraj resolve to one
place; Bombay -> Mumbai (Asia/Kolkata); Calcutta/Madras/Benares/Banaras/Poona/Gurgaon; Shillong; Porbandar; Manali
(small town); Devanagari `दिल्ली` -> Delhi (alternate names do include it); London -> Europe/London; `sao paulo` ->
Sao Paulo; ranking; bad input; fetch failure; shard caching; nearest(25.45, 81.85) -> Prayagraj area (< 10 km);
nearest equals brute force over all grid rows for 11 points (incl. antimeridian, Iceland, Tierra del Fuego); open ocean ->
null; every shard row tz exists in `packages/tzdata/data/index.json` (zone or link); shard ordering and normalisation
of every key; gz budgets.

## Open issues

1. Villages below ~1000 people (and many hamlets) are not in cities1000. The UI needs the manual lat/lon + tz flow;
   `nearest` shows the closest town and its tz, which can be wrong near zone borders.
2. Search matches the start of the whole name only ("delhi" finds "New Delhi" only if that place has "delhi"
   as a name). No word-prefix or typo tolerance. Queries under 2 characters return [].
3. Hindi coverage is whatever GeoNames has (5,323 Devanagari rows over 171k places). No other Indic scripts.
4. Size: 9.3 MB gz committed. The grid duplicates place data already in the search shards; if repo size matters,
   derive nearest from search rows or drop alternate-name rows for tiny places.
5. Historical LMT or old zone rules are not in this package; `tz` is the current GeoNames zone. Historic offsets come from tzdata.
6. Rebuilds change the data daily upstream; re-pin deliberately (`--repin`) and re-run tests. A rename like
   Allahabad -> Prayagraj is handled both ways by the curated list.
7. The web footer must show the GeoNames attribution (`data/ATTRIBUTION.md`).
8. `build.py` takes about 80 s (alternateNamesV2 scan plus gz-driven shard sizing).
