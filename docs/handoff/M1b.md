# M1b handoff: bundled tzdata and civil time -> UTC

Branch `worktree-agent-adefdb209c81455b9` (from `main` at ae85b26). Scope: `packages/tzdata`,
`packages/engine/src/time`, `tools/tzdata`, `tools/fixtures/gen_tz_fixtures.py`,
`fixtures/v2/tz.json`. `contracts.ts` is unchanged.

## 1. What was built

- **`packages/tzdata`** (ADR 0006): IANA tzdata **2026e** compiled to one JSON table per
  canonical zone (`data/zones/<Area>/<City>.json`, 344 zones) plus `data/index.json` (version,
  source hashes, zone names, 253 links such as `Asia/Calcutta -> Asia/Kolkata`). Each table
  covers UTC 1800-01-01 .. 2101-01-01: an `initial` type (LMT for every zone that had one),
  then `t` (transition UTC seconds) and `i` (type index), with types `[offsetSec, isDst, abbr]`.
  Offsets keep their seconds (Kolkata LMT `+05:53:28` = 21208).
- **Loader** (`packages/tzdata/src/index.ts`): `createZoneLoader(fetchText)` takes any
  `TextFetcher = (relPath) => Promise<string>`, so the web app can fetch static assets and tests
  read files. It resolves aliases, caches per canonical zone, and returns
  `{ok:false, error:'unknown-zone'|'fetch-failed'|'invalid-data'}` instead of throwing.
  `parseZoneFile` validates shape and order. `nodeFsFetcher()` uses
  `process.getBuiltinModule('node:fs')` (Node >= 22.3), so neither package needs `@types/node`
  and importing the module in a browser does nothing until it is called. No network at runtime.
- **`packages/engine/src/time`**:
  - `resolveBirthTime(input, zoneTable?) -> Result<Resolved>` and
    `resolveBirthTimeWith(input, loader)` (loads `place.tz`, maps load errors to
    `TZ_UNKNOWN_ZONE`).
  - Offset source, in priority order: `offsetOverrideSec` -> `'override'` (+`OFFSET_OVERRIDE_USED`);
    `lmt` -> `'lmt'`, lon/15 h rounded like Python `round()` (ties to even), plus `LMT_USED`;
    `tz` + table -> `'tzdb'`. Setting both an override and `lmt` gives `INVALID_INPUT`.
    `parseOffset("+05:30" | "-0400" | "UTC+5:53:28")` matches the Python regex for UI and CLI use.
  - Ambiguity: `resolveLocal` returns `unique | fold | gap`. Without `ambiguityChoice`, a fold
    gives error `TZ_AMBIGUOUS` and a gap gives error `TZ_GAP`. Both carry `earlierUtc/laterUtc`,
    the offsets, abbreviations and local renderings in `data`. With a choice, the result is ok
    and an info diagnostic records the choice. Gap semantics follow RFC 9557 / Temporal:
    `earlier` = wall time read with the post-transition offset (e.g. NY 02:30 -> 01:30 EST),
    `later` = read with the pre-transition offset (-> 03:30 EDT). Python's fold=0 equals
    `later` in a gap and `earlier` in a fold.
  - `Resolved.offsetSec` is the offset in force at the resolved instant.
  - `window`: exact `[utc, utc]`; `window` is `utc +- plusMinusMin`; unknown time covers the
    whole local day (first instant at or after local 00:00 to first instant at or after the next
    00:00, so DST days span 23 h or 25 h). Unknown time is anchored at local noon, or at the
    window midpoint if noon itself is ambiguous.
  - Julian Day: `2440587.5 + days + secOfDay/86400`, using Hinnant's days_from_civil.
    **Calendar: proleptic Gregorian for every year.** Julian-calendar dates are not converted.
    Accepted local dates are 1800-01-01..2100-12-31 with tzdb (otherwise `DATE_OUT_OF_RANGE`) and
    0001..9999 with an override or LMT.
  - `tzdbVersion` is the table's version, or `'none'` when no table was used.
  - No `tz` and no override: `TZ_UNKNOWN_ZONE`. Coordinate-to-zone lookup is the GeoNames step
    (ADR 0005) and is not built yet.
- **Known gaps** (`known-gaps.ts`): see section 5.

## 2. Build and pin

```bash
node tools/tzdata/build.mjs     # re-generates packages/tzdata/data/ (deterministic; no diff on re-run)
```

| Item            | Value                                                                                                                                                                                  |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| IANA release    | **2026e** (latest on https://data.iana.org/time-zones/releases/ on 2026-10-19)                                                                                                         |
| Tarball         | `tzdata2026e.tar.gz`, sha256 `b26882805f26aac59d5b222978e6580484b834ccdc98be89df2f05a6dc53a652`                                                                                        |
| Compiler output | PyPI `tzdata` **2026.5** wheel (`IANA_VERSION = "2026e"`, asserted), sha256 `b683bd1b6659ddcd810ff02ad09ba821d4bf1065072805063eb35c49617905ac` (same hash as reference/python/uv.lock) |

How it is compiled, and why: I did not reimplement `zic`. The PyPI wheel holds TZif files that
the reference `zic` compiled from this exact release. `extract.py` parses the TZif v2 64-bit
block, folds transitions before 1800 into the initial type, and expands the POSIX TZ footer
rule (Mm.w.d / Jn / n, extended hours) up to 2101. It then checks every table against Python
`zoneinfo.ZoneInfo.from_file` on the same bytes, at each transition +-1 s and at 300 random
instants per zone: 177,090 probes, all equal (offset and abbreviation). The tarball is the
pinned source of zone names (`Zone` lines) and links (`Link` lines, including `backward`; not
`backzone`). The build asserts that every name exists in the wheel. The sha256 values are
computed pins. I did not verify IANA's PGP signature.

## 3. Sizes

|                                   | raw                            | gzip -9                          |
| --------------------------------- | ------------------------------ | -------------------------------- |
| All 345 files (344 zones + index) | 545,100 B                      | 221,740 B (sum of per-file gzip) |
| Same, as one stream               |                                | 94,947 B                         |
| `zones/Asia/Kolkata.json`         | 280 B                          | 213 B                            |
| `index.json`                      | 15,157 B                       | 4,440 B                          |
| `zones/America/New_York.json`     | 4,861 B                        | 1,725 B                          |
| Largest zone                      | Europe/London, 368 transitions |                                  |

The data directory is excluded from Prettier (`.prettierignore`).

## 4. Test results (`pnpm verify` green: 60 TS tests, 35 Python tests)

Time tests: 37 (tzdata loader 5, V1 12, unit 12, cross-check/V2 4, properties 4).

- **V1 correctness** (`v1-correctness.test.ts`). Each expectation is quoted from the 2026e zic
  source lines (not from our tables), with the UTC worked out by hand:
  - Kolkata 1943-06-01 12:00 -> +06:30 (05:30Z).
  - Kolkata 1900 -> +05:21:10 MMT (06:38:50Z).
  - Kolkata 1950 -> +05:30.
  - Kolkata 1850 -> LMT +05:53:28.
  - `Asia/Calcutta` resolves to the same table.
  - New York 2021-03-14 02:30 -> `TZ_GAP` (06:30Z / 07:30Z), and 2021-11-07 01:30 ->
    `TZ_AMBIGUOUS` (05:30Z EDT / 06:30Z EST, one hour apart). Both choices resolve.
  - New York 1880 LMT -4:56:02.
  - London 1941-06-15 -> +02:00 BDST.
  - Sydney: January +11, July +10; 2021-04-04 02:30 is a fold, 2021-10-03 02:30 is a gap.
- **Unit** (`resolve.test.ts`):
  - `julianDayUt` equals swe-wasm `swe_julday` (Gregorian) to < 1e-9 day on 8 dates
    (year 1 .. 2100), and J2000 is exactly 2451545.0.
  - Day counts round-trip over 0001..9999.
  - Override, LMT, input errors, windows, and 23 h / 25 h DST days.
  - Known-gap matching by box, by label, by period and by equal offset.
- **CROSS-CHECK vs Intl (not correctness evidence)**: 2,000 seeded samples over 40 zones, all
  unambiguous. Node 22.17.1 ICU tzdata is **2025b**. There were **39 mismatches**, all future
  instants (2027 or later) in four zones that IANA changed after 2025b. The test allows a
  mismatch only for a listed zone on or after its change date, and logs every one:
  - Africa/Casablanca (18): 2026c, permanent UTC from 2026-09-20.
  - America/Edmonton (8): 2026c, permanent -06.
  - America/Winnipeg (7): 2026e, permanent -05.
  - America/Vancouver (6): 2026b, permanent -07.

  Every other sample agreed to the second.

- **V2 fidelity vs reference/python (not correctness evidence)**: `fixtures/v2/tz.json` from
  `uv run --project reference/python python tools/fixtures/gen_tz_fixtures.py`. Python's
  zoneinfo uses PyPI tzdata **2026.5 (IANA 2026e)** from uv.lock (`zoneinfo.TZPATH` is empty on
  Windows, so it reads the package). That is the same release we bundle, so no version
  mismatches are expected, and none occurred:
  - 2,640/2,640 unambiguous zone samples (44 zones incl. the Calcutta alias, 1900-2100) equal.
  - 6/6 fixed offsets and 200/200 LMT longitudes equal.

  Ambiguous samples are excluded on purpose (0 drawn), because Python silently takes fold=0.

- **Properties** (fast-check, seeded, all 344 zones, half the samples within 3 h of a real
  transition):
  - A UTC instant's own local rendering resolves back to that instant (in a fold, one candidate
    is it).
  - Gap candidates never display the requested wall time.
  - Folds and gaps were each hit more than 10 times (asserted).
  - Offsets stay inside the bounds below.

**Deviation from the brief:** "offsets within [-15 h, +15 h]" is false for real tzdata.
2026e has LMT of -15:56:08 (Asia/Manila, before 1845) and +15:13:42 (America/Metlakatla,
before 1867), from before those places changed sides of the date line. The test asserts
|offset| < 16 h for all instants and [-12 h, +14 h] from 1900 on. `parseZoneFile` rejects
offsets of 16 h or more.

## 5. Known tzdata gaps (`packages/engine/src/time/known-gaps.ts`)

An entry matches when all four hold:

- the canonical zone is listed;
- the place is inside the bounding box, or `place.label` matches the city pattern (a
  GeoNames-style name hint: current or historical name);
- the local date is inside the range;
- the tzdb offset differs from the suggested offset.

A match leaves the result unchanged and adds a `TZDATA_KNOWN_GAP` warning. The warning carries
`suggestedOffsetSec`, `fromDate`/`toDate`, `approximate`, and the first source URL. Its message
says the period is approximate and tells the user to re-run with `offsetOverrideSec`.

| id              | Zone         | Box [S,W,N,E]              | Period (local, inclusive)                 | Suggested | Sources                                                                                                                                                                                                                                                                                                                                                                                        |
| --------------- | ------------ | -------------------------- | ----------------------------------------- | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `bombay-time`   | Asia/Kolkata | 18.85, 72.75, 19.30, 73.05 | 1870-01-01 .. 1955-12-31, **approximate** | +04:51:00 | tzdata 2026e `asia` India commentary (Prasad 2016: in 1870 "Calcutta, Bombay, and Karachi, were to be allowed to continue with their local time for civil purposes"; Beacock, The Atlantic 2015: the dispute "lasted nearly half a century"); `backzone` (The Hindu 2014: Bombay and Calcutta civil times from 1884); Wikipedia "Bombay Time" oldid 1309313629: +4:51, "maintained until 1955" |
| `calcutta-time` | Asia/Kolkata | 22.40, 88.20, 22.70, 88.50 | 1870-01-01 .. 1948-12-31, **approximate** | +05:53:20 | tzdata 2026e `asia`: government time +05:53:20 (Shanks) or +05:54 (Indian Year Book 1936-37), and "the time in Calcutta continued to depend on whether you were at the railway station or at government offices"; Wikipedia "Calcutta Time" oldid 1333233443: "remained in effect until 1948"; Science 23(588), 1906, doi:10.1126/science.23.588.558                                           |

What the pinned tzdata actually says:

- It uses railway time for Asia/Kolkata 1870-1941: MMT +05:21:10 until 1906, then IST.
- Before 1870 it uses HMT +05:53:20, so no Calcutta warning is raised for that period.
- It gives **no** start or end dates for Bombay or Calcutta civil time.

The end years 1955 and 1948 come only from Wikipedia (secondary, citing a dead community post
and the IRFCA FAQ). So both ranges are marked approximate and the dates within those years are
unknown. Plan section 17's assumption "tzdata indeed lacks Bombay Time" is **confirmed** for
2026e: no zone and no backzone entry models it, and `backzone` says Asia/Chennai is "[not
enough info to complete]".

## 6. Open issues

1. **Merge note:** `packages/engine/package.json` now depends on `@jyotir/tzdata` and
   `@jyotir/swe-wasm` (the latter only for the JD cross-check test), with a `fast-check` devDep.
   The sibling chart agent probably adds `@jyotir/swe-wasm` too, which means a trivial
   package.json / pnpm-lock conflict.
2. **War time in Bombay and Calcutta 1942-45:** the known-gap entries suggest the peacetime
   local offset even during the war years. Whether Bombay Time also moved +1 h is unsourced.
   The warning is advisory only.
3. **Linked zones lose pre-1970 history:** for example Europe/Amsterdam is now a link to
   Europe/Brussels. That is a tzdata policy, and it matters for historical births in merged
   zones. Building with `backzone` (PACKRATDATA) would restore much of it. Owner decision: the
   PyPI wheel does not include backzone, so this would need a real `zic` run.
4. **Unknown-time anchor:** if local noon itself falls in a fold or gap, the anchor is the
   window midpoint (no user choice is asked). This never happens in the sampled zones, but some
   historical transitions occur at noon.
5. **`window` for +- inputs** is `utc +- minutes` in physical time. Across a DST change, wall
   time inside the window can jump by an hour; the window stays physical.
6. **tzdata cadence:** 2026 has had five releases (Canada and Morocco). The update procedure is
   to bump the four constants in `tools/tzdata/build.mjs`, re-run, then regenerate
   `fixtures/v2/tz.json` after bumping reference/python's tzdata, and update
   `ICU_TZDATA_DIFFS` if Node's ICU changes.
7. 2026e temporarily models the Canadian permanent-time changes from 2026-11-01 02:00 (NEWS:
   "temporary hack" for CLDR). A later release may move them, so re-pin when one appears.

## 7. Re-run

```bash
node tools/tzdata/build.mjs
uv run --project reference/python python tools/fixtures/gen_tz_fixtures.py
pnpm vitest run packages/tzdata packages/engine/src/time
pnpm verify
```
